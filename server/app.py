from flask import Flask, send_from_directory, request, jsonify, redirect
from pathlib import Path
import base64
import csv
import io
import json
import re
import shutil
try:
    from tote_sdl import (
        apply_messages as apply_tote_messages,
        messages_to_json as tote_messages_to_json,
        parse_sdl_text,
        summarize_messages as summarize_tote_messages,
    )
except ImportError:
    from .tote_sdl import (
        apply_messages as apply_tote_messages,
        messages_to_json as tote_messages_to_json,
        parse_sdl_text,
        summarize_messages as summarize_tote_messages,
    )

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "web"
DATA = ROOT / "data"
ASSETS = ROOT / "assets"
SPONSORS_DIR = ASSETS / "sponsors"
EXPORTS_DIR = DATA / "exports"

app = Flask(__name__)

RUNNERS_PATH = DATA / "race_runners.csv"
META_PATH = DATA / "race_meta.csv"
RESULTS_PATH = DATA / "race_results.csv"
RESULTS_META_PATH = DATA / "race_meta_results.csv"
POOLS_PATH = DATA / "race_pools.csv"
STATE_PATH = DATA / "state.json"
PREPPED_DIR = DATA / "prepped"

RUNNERS_HEADERS = [
    "sort_no","label_no","status","horse_name","rating","jockey","jockey_changed","jockey_weight",
    "last_race","prev_weight","current_weight","silk_png"
]

META_HEADERS = ["race_no","race_title","track","distance","race_date","race_time"]
RESULTS_HEADERS = ["place","label_no","horse_name","time","margin"]
RESULTS_META_HEADERS = ["race_no","race_title","clear_status","scratchings"]
POOLS_HEADERS = ["pool","combo","payout","carry_forward"]

# âœ… Default state now includes Before Race keys (and keeps all existing keys)
DEFAULT_STATE = {
    # ===== Racecard defaults =====
    "autoLoop": True,
    "secondsPerView": 8,
    "showEA": False,
    "rc_visible": True,

    "announcementOn": False,
    "announcementText": "",
    "announcementSpeed": 140,

    # ===== Before Race (new page) defaults =====
    "br_visible": False,                 # bottom bar slide up/down
    "br_autoLoop": True,
    "br_secondsPerView": 8,
    "br_runner_reset_at": 0,

    # selections sets: [{name:"James", enabled:true, horses:["13","4","5","9"]}, ...]
    "br_selection_sets": [],

    # sponsor / late scratches
    "br_sponsorOn": False,
    "br_sponsorLogos": [],               # ["ena.png", ...] filenames in /assets
    "br_sponsorSeconds": 6,

    "br_lateScratchOn": False,           # OFF by default
    "br_lateScratchLabels": [],          # ["4","8"]

    # before-race announcement (separate from racecard announcement)
    "br_announcementOn": False,
    "br_announcementText": "",
    "br_announcementSpeed": 140,

    # minutes-to-race box
    "mtr_visible": False,                # when ON, page JS starts at 05:00
    "mtr_start_seconds": 300,
    "mtr_started_at": 0,

    # ===== During Race defaults =====
    "dr_visible": False,
    "dr_place_visible": False,
    "dr_winner_visible": False,
    "dr_winner_label": "",
    "dr_unofficial_visible": False,
    "dr_unofficial_placings": [],
    "dr_timer_running": False,
    "dr_timer_base_ms": 0,
    "dr_timer_started_at": 0,
    "dr_placings": [],

    # ===== Pre Results defaults =====
    "pr_visible": False,
    "pr_reset_at": 0,
    "pr_fullscreen": False,
    "pr_box_visible": False,
    "pr_box_reset_at": 0,
    "pr_full_visible": False,
    "pr_full_reset_at": 0,

    # ===== Official Results defaults =====
    "or_visible": False
}

def read_text(path: Path) -> str:
    return path.read_text(encoding="utf-8") if path.exists() else ""

def parse_csv_simple(text: str):
    text = text.replace("\r", "").strip()
    if not text:
        return [], []
    buf = io.StringIO(text)
    reader = csv.reader(buf)
    try:
        headers = next(reader)
    except StopIteration:
        return [], []
    headers = [h.strip() for h in headers]
    rows = []
    for cols in reader:
        if not cols or all((c or "").strip() == "" for c in cols):
            continue
        row = {}
        for i, h in enumerate(headers):
            row[h] = cols[i] if i < len(cols) else ""
        rows.append(row)
    return headers, rows

def write_csv_simple(headers, rows):
    buf = io.StringIO()
    writer = csv.writer(buf, lineterminator="\n")
    writer.writerow(headers)
    for r in rows:
        writer.writerow([(r.get(h, "") or "") for h in headers])
    return buf.getvalue()


def _safe_filename(name: str) -> str:
    safe = re.sub(r'[\\/:*?"<>|]+', "_", name).strip()
    return safe or "race_results"

def _export_basename():
    text = read_text(META_PATH)
    headers, rows = parse_csv_simple(text)
    row0 = rows[0] if rows else {}
    race_no = str(row0.get("race_no", "") or "").strip() or "0"
    race_date = str(row0.get("race_date", "") or "").strip()
    date_digits = re.sub(r"\D", "", race_date) or "00000000"
    return _safe_filename(f"{date_digits} Race {race_no} Results")


# -------------------------
# STATE (helpers)
# -------------------------
def _to_int(v, default):
    try:
        return int(v)
    except Exception:
        return default

def _to_bool(v, default=False):
    return bool(v) if v is not None else bool(default)

def _to_str(v, default=""):
    try:
        s = "" if v is None else str(v)
        return s
    except Exception:
        return default

def _to_list(v):
    return v if isinstance(v, list) else []

def _sanitize_before_race_selection_sets(val):
    """
    Expected: list of dicts:
      { "name": str, "enabled": bool, "horses": [label_no,...] (first 4 used) }
    """
    out = []
    for item in _to_list(val):
        if not isinstance(item, dict):
            continue
        name = _to_str(item.get("name", "")).strip()
        enabled = bool(item.get("enabled", False))
        horses = _to_list(item.get("horses"))
        horses = [ _to_str(x).strip() for x in horses if _to_str(x).strip() != "" ]
        out.append({
            "name": name,
            "enabled": enabled,
            "horses": horses[:4]
        })
    return out

def _normalize_placings(val):
    items = _to_list(val)
    out = [ _to_str(x).strip() for x in items[:4] ]
    while len(out) < 4:
        out.append("")
    return out

def load_state_merged():
    """
    âœ… Always return a full state with defaults filled in.
    Prevents older state.json missing new keys.
    """
    if not STATE_PATH.exists():
        return dict(DEFAULT_STATE)

    try:
        data = json.loads(STATE_PATH.read_text(encoding="utf-8"))
        if not isinstance(data, dict):
            data = {}
    except Exception:
        data = {}

    merged = dict(DEFAULT_STATE)
    merged.update(data)

    # ---- sanitize core racecard fields
    merged["secondsPerView"] = _to_int(merged.get("secondsPerView"), DEFAULT_STATE["secondsPerView"])
    merged["announcementSpeed"] = _to_int(merged.get("announcementSpeed"), DEFAULT_STATE["announcementSpeed"])

    merged["announcementOn"] = _to_bool(merged.get("announcementOn"), DEFAULT_STATE["announcementOn"])
    merged["autoLoop"] = _to_bool(merged.get("autoLoop"), DEFAULT_STATE["autoLoop"])
    merged["showEA"] = _to_bool(merged.get("showEA"), DEFAULT_STATE["showEA"])
    merged["rc_visible"] = _to_bool(merged.get("rc_visible"), DEFAULT_STATE["rc_visible"])
    merged["announcementText"] = _to_str(merged.get("announcementText"), DEFAULT_STATE["announcementText"])

    # ---- sanitize Before Race fields
    merged["br_visible"] = _to_bool(merged.get("br_visible"), DEFAULT_STATE["br_visible"])
    merged["br_autoLoop"] = _to_bool(merged.get("br_autoLoop"), DEFAULT_STATE["br_autoLoop"])
    merged["br_secondsPerView"] = _to_int(merged.get("br_secondsPerView"), DEFAULT_STATE["br_secondsPerView"])
    merged["br_runner_reset_at"] = max(0, _to_int(merged.get("br_runner_reset_at"), DEFAULT_STATE["br_runner_reset_at"]))

    merged["br_selection_sets"] = _sanitize_before_race_selection_sets(merged.get("br_selection_sets"))

    merged["br_sponsorOn"] = _to_bool(merged.get("br_sponsorOn"), DEFAULT_STATE["br_sponsorOn"])
    merged["br_sponsorSeconds"] = _to_int(merged.get("br_sponsorSeconds"), DEFAULT_STATE["br_sponsorSeconds"])
    merged["br_sponsorLogos"] = [ _to_str(x).strip() for x in _to_list(merged.get("br_sponsorLogos")) if _to_str(x).strip() != "" ]

    merged["br_lateScratchOn"] = _to_bool(merged.get("br_lateScratchOn"), DEFAULT_STATE["br_lateScratchOn"])
    merged["br_lateScratchLabels"] = [ _to_str(x).strip() for x in _to_list(merged.get("br_lateScratchLabels")) if _to_str(x).strip() != "" ]

    merged["br_announcementOn"] = _to_bool(merged.get("br_announcementOn"), DEFAULT_STATE["br_announcementOn"])
    merged["br_announcementSpeed"] = _to_int(merged.get("br_announcementSpeed"), DEFAULT_STATE["br_announcementSpeed"])
    merged["br_announcementText"] = _to_str(merged.get("br_announcementText"), DEFAULT_STATE["br_announcementText"])

    merged["mtr_visible"] = _to_bool(merged.get("mtr_visible"), DEFAULT_STATE["mtr_visible"])
    merged["mtr_start_seconds"] = max(0, _to_int(merged.get("mtr_start_seconds"), DEFAULT_STATE["mtr_start_seconds"]))
    merged["mtr_started_at"] = max(0, _to_int(merged.get("mtr_started_at"), DEFAULT_STATE["mtr_started_at"]))

    # ---- sanitize During Race fields
    merged["dr_visible"] = _to_bool(merged.get("dr_visible"), DEFAULT_STATE["dr_visible"])
    merged["dr_place_visible"] = _to_bool(merged.get("dr_place_visible"), DEFAULT_STATE["dr_place_visible"])
    merged["dr_winner_visible"] = _to_bool(merged.get("dr_winner_visible"), DEFAULT_STATE["dr_winner_visible"])
    merged["dr_winner_label"] = _to_str(merged.get("dr_winner_label"), DEFAULT_STATE["dr_winner_label"])
    merged["dr_unofficial_visible"] = _to_bool(merged.get("dr_unofficial_visible"), DEFAULT_STATE["dr_unofficial_visible"])
    merged["dr_unofficial_placings"] = _normalize_placings(merged.get("dr_unofficial_placings"))
    merged["dr_timer_running"] = _to_bool(merged.get("dr_timer_running"), DEFAULT_STATE["dr_timer_running"])
    merged["dr_timer_base_ms"] = _to_int(merged.get("dr_timer_base_ms"), DEFAULT_STATE["dr_timer_base_ms"])
    merged["dr_timer_started_at"] = _to_int(merged.get("dr_timer_started_at"), DEFAULT_STATE["dr_timer_started_at"])
    merged["dr_placings"] = _normalize_placings(merged.get("dr_placings"))

    # ---- sanitize Pre Results fields
    legacy_pr_visible = _to_bool(merged.get("pr_visible"), DEFAULT_STATE["pr_visible"])
    legacy_pr_fullscreen = _to_bool(merged.get("pr_fullscreen"), DEFAULT_STATE["pr_fullscreen"])
    legacy_pr_reset_at = _to_int(merged.get("pr_reset_at"), DEFAULT_STATE["pr_reset_at"])
    merged["pr_box_visible"] = _to_bool(merged.get("pr_box_visible"), legacy_pr_visible and not legacy_pr_fullscreen)
    merged["pr_box_reset_at"] = _to_int(merged.get("pr_box_reset_at"), legacy_pr_reset_at)
    merged["pr_full_visible"] = _to_bool(merged.get("pr_full_visible"), legacy_pr_visible and legacy_pr_fullscreen)
    merged["pr_full_reset_at"] = _to_int(merged.get("pr_full_reset_at"), legacy_pr_reset_at)
    merged["pr_visible"] = merged["pr_box_visible"] or merged["pr_full_visible"]
    merged["pr_fullscreen"] = merged["pr_full_visible"]
    merged["pr_reset_at"] = max(merged["pr_box_reset_at"], merged["pr_full_reset_at"])

    # ---- sanitize Official Results fields
    merged["or_visible"] = _to_bool(merged.get("or_visible"), DEFAULT_STATE["or_visible"])

    return merged

def save_state(payload: dict):
    """
    âœ… Save merged state so we never lose fields if a partial payload is sent.
    """
    if not isinstance(payload, dict):
        payload = {}

    current = load_state_merged()
    current.update(payload)

    # Sanitize again before writing
    # (We do this by merging onto defaults and then enforcing types)
    merged = dict(DEFAULT_STATE)
    merged.update(current)

    # ---- sanitize core racecard fields
    merged["secondsPerView"] = _to_int(merged.get("secondsPerView"), DEFAULT_STATE["secondsPerView"])
    merged["announcementSpeed"] = _to_int(merged.get("announcementSpeed"), DEFAULT_STATE["announcementSpeed"])

    merged["announcementOn"] = _to_bool(merged.get("announcementOn"), DEFAULT_STATE["announcementOn"])
    merged["autoLoop"] = _to_bool(merged.get("autoLoop"), DEFAULT_STATE["autoLoop"])
    merged["showEA"] = _to_bool(merged.get("showEA"), DEFAULT_STATE["showEA"])
    merged["rc_visible"] = _to_bool(merged.get("rc_visible"), DEFAULT_STATE["rc_visible"])
    merged["announcementText"] = _to_str(merged.get("announcementText"), DEFAULT_STATE["announcementText"])

    # ---- sanitize Before Race fields
    merged["br_visible"] = _to_bool(merged.get("br_visible"), DEFAULT_STATE["br_visible"])
    merged["br_autoLoop"] = _to_bool(merged.get("br_autoLoop"), DEFAULT_STATE["br_autoLoop"])
    merged["br_secondsPerView"] = _to_int(merged.get("br_secondsPerView"), DEFAULT_STATE["br_secondsPerView"])
    merged["br_runner_reset_at"] = max(0, _to_int(merged.get("br_runner_reset_at"), DEFAULT_STATE["br_runner_reset_at"]))

    merged["br_selection_sets"] = _sanitize_before_race_selection_sets(merged.get("br_selection_sets"))

    merged["br_sponsorOn"] = _to_bool(merged.get("br_sponsorOn"), DEFAULT_STATE["br_sponsorOn"])
    merged["br_sponsorSeconds"] = _to_int(merged.get("br_sponsorSeconds"), DEFAULT_STATE["br_sponsorSeconds"])
    merged["br_sponsorLogos"] = [ _to_str(x).strip() for x in _to_list(merged.get("br_sponsorLogos")) if _to_str(x).strip() != "" ]

    merged["br_lateScratchOn"] = _to_bool(merged.get("br_lateScratchOn"), DEFAULT_STATE["br_lateScratchOn"])
    merged["br_lateScratchLabels"] = [ _to_str(x).strip() for x in _to_list(merged.get("br_lateScratchLabels")) if _to_str(x).strip() != "" ]

    merged["br_announcementOn"] = _to_bool(merged.get("br_announcementOn"), DEFAULT_STATE["br_announcementOn"])
    merged["br_announcementSpeed"] = _to_int(merged.get("br_announcementSpeed"), DEFAULT_STATE["br_announcementSpeed"])
    merged["br_announcementText"] = _to_str(merged.get("br_announcementText"), DEFAULT_STATE["br_announcementText"])

    merged["mtr_visible"] = _to_bool(merged.get("mtr_visible"), DEFAULT_STATE["mtr_visible"])
    merged["mtr_start_seconds"] = max(0, _to_int(merged.get("mtr_start_seconds"), DEFAULT_STATE["mtr_start_seconds"]))
    merged["mtr_started_at"] = max(0, _to_int(merged.get("mtr_started_at"), DEFAULT_STATE["mtr_started_at"]))

    # ---- sanitize During Race fields
    merged["dr_visible"] = _to_bool(merged.get("dr_visible"), DEFAULT_STATE["dr_visible"])
    merged["dr_place_visible"] = _to_bool(merged.get("dr_place_visible"), DEFAULT_STATE["dr_place_visible"])
    merged["dr_winner_visible"] = _to_bool(merged.get("dr_winner_visible"), DEFAULT_STATE["dr_winner_visible"])
    merged["dr_winner_label"] = _to_str(merged.get("dr_winner_label"), DEFAULT_STATE["dr_winner_label"])
    merged["dr_unofficial_visible"] = _to_bool(merged.get("dr_unofficial_visible"), DEFAULT_STATE["dr_unofficial_visible"])
    merged["dr_unofficial_placings"] = _normalize_placings(merged.get("dr_unofficial_placings"))
    merged["dr_timer_running"] = _to_bool(merged.get("dr_timer_running"), DEFAULT_STATE["dr_timer_running"])
    merged["dr_timer_base_ms"] = _to_int(merged.get("dr_timer_base_ms"), DEFAULT_STATE["dr_timer_base_ms"])
    merged["dr_timer_started_at"] = _to_int(merged.get("dr_timer_started_at"), DEFAULT_STATE["dr_timer_started_at"])
    merged["dr_placings"] = _normalize_placings(merged.get("dr_placings"))

    # ---- sanitize Pre Results fields
    legacy_pr_visible = _to_bool(merged.get("pr_visible"), DEFAULT_STATE["pr_visible"])
    legacy_pr_fullscreen = _to_bool(merged.get("pr_fullscreen"), DEFAULT_STATE["pr_fullscreen"])
    legacy_pr_reset_at = _to_int(merged.get("pr_reset_at"), DEFAULT_STATE["pr_reset_at"])
    merged["pr_box_visible"] = _to_bool(merged.get("pr_box_visible"), legacy_pr_visible and not legacy_pr_fullscreen)
    merged["pr_box_reset_at"] = _to_int(merged.get("pr_box_reset_at"), legacy_pr_reset_at)
    merged["pr_full_visible"] = _to_bool(merged.get("pr_full_visible"), legacy_pr_visible and legacy_pr_fullscreen)
    merged["pr_full_reset_at"] = _to_int(merged.get("pr_full_reset_at"), legacy_pr_reset_at)
    merged["pr_visible"] = merged["pr_box_visible"] or merged["pr_full_visible"]
    merged["pr_fullscreen"] = merged["pr_full_visible"]
    merged["pr_reset_at"] = max(merged["pr_box_reset_at"], merged["pr_full_reset_at"])

    # ---- sanitize Official Results fields
    merged["or_visible"] = _to_bool(merged.get("or_visible"), DEFAULT_STATE["or_visible"])

    STATE_PATH.write_text(json.dumps(merged, indent=2), encoding="utf-8")
    return merged


# -------------------------
# Pages
# -------------------------
@app.get("/")
def home():
    return send_from_directory(WEB, "panel.html")

@app.get("/panel")
def panel():
    return send_from_directory(WEB, "panel.html")

@app.get("/splitscreen")
def splitscreen():
    return send_from_directory(WEB, "splitscreen.html")

@app.get("/racecard")
def racecard():
    return send_from_directory(WEB, "racecard.html")

@app.get("/before_race")
def before_race():
    # âœ… NEW overlay page
    return send_from_directory(WEB, "beforerace.html")

@app.get("/during_race")
def during_race():
    return send_from_directory(WEB, "duringrace.html")

@app.get("/pre_results")
def pre_results():
    return send_from_directory(WEB, "pre_results.html")

@app.get("/official_results")
def official_results():
    return send_from_directory(WEB, "official_results.html")

@app.route("/parade")
def parade():
    return send_from_directory(WEB, "parade.html")

@app.get("/test")
def test():
    return send_from_directory(WEB, "test.html")


# âœ… Optional: keep old link working (if you used /overlay in OBS bookmarks)
@app.get("/overlay")
def overlay_compat():
    return redirect("/racecard", code=302)

@app.get("/web/<path:filename>")
def web_files(filename):
    return send_from_directory(WEB, filename)

@app.get("/data/<path:filename>")
def data_files(filename):
    return send_from_directory(DATA, filename)

@app.get("/assets/<path:filename>")
def asset_files(filename):
    return send_from_directory(ASSETS, filename)


# -------------------------
# STATE API
# -------------------------
@app.get("/api/state")
def get_state():
    return jsonify(load_state_merged())

@app.post("/api/state")
def set_state():
    payload = request.get_json(force=True) or {}
    saved = save_state(payload)
    return jsonify({"ok": True, "state": saved})


# -------------------------
# SPONSORS API
# -------------------------
@app.get("/api/sponsors")
def get_sponsors():
    if not SPONSORS_DIR.exists():
        return jsonify({"ok": True, "files": []})

    exts = {".png", ".jpg", ".jpeg", ".webp"}
    files = [
        p.name for p in SPONSORS_DIR.iterdir()
        if p.is_file() and p.suffix.lower() in exts
    ]
    files.sort()
    return jsonify({"ok": True, "files": files})


# -------------------------
# PREPPED RACES API
# -------------------------
def _normalize_race_folder(race_val):
    """Accepts 1 / "1" / "race1" and returns folder name like "race1"."""
    if race_val is None:
        return None

    # int-like
    try:
        n = int(str(race_val).strip())
        if n <= 0:
            return None
        return f"race{n}"
    except Exception:
        pass

    s = str(race_val).strip().lower()
    if not s:
        return None
    if s.startswith("race"):
        return s
    return None


@app.get("/api/prepped/list")
def prepped_list():
    if not PREPPED_DIR.exists():
        return jsonify({"ok": True, "races": []})

    races = []
    for p in PREPPED_DIR.iterdir():
        if p.is_dir() and p.name.lower().startswith("race"):
            races.append(p.name)

    # Sort race folders naturally by number if possible
    def _key(name: str):
        try:
            return int(name.lower().replace("race", ""))
        except Exception:
            return 999999

    races = sorted(races, key=_key)
    return jsonify({"ok": True, "races": races})


@app.post("/api/prepped/load")
def prepped_load():
    payload = request.get_json(force=True) or {}
    race_folder = _normalize_race_folder(payload.get("race"))
    if not race_folder:
        return jsonify({"ok": False, "error": "Missing/invalid race"}), 400

    src_dir = PREPPED_DIR / race_folder
    if not src_dir.exists():
        return jsonify({"ok": False, "error": f"Not found: {src_dir}"}), 404

    src_meta = src_dir / "race_meta.csv"
    src_runners = src_dir / "race_runners.csv"
    if not src_meta.exists() or not src_runners.exists():
        return jsonify({
            "ok": False,
            "error": "Prepped folder missing race_meta.csv and/or race_runners.csv"
        }), 400

    try:
        shutil.copyfile(src_meta, META_PATH)
        shutil.copyfile(src_runners, RUNNERS_PATH)
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 500

    return jsonify({"ok": True, "race": race_folder})


# -------------------------
# META API
# -------------------------
@app.get("/api/meta")
def get_meta():
    text = read_text(META_PATH)
    headers, rows = parse_csv_simple(text)

    if not headers:
        headers = META_HEADERS
        rows = [{}]

    if len(rows) == 0:
        rows = [{}]

    for h in META_HEADERS:
        if h not in headers:
            headers.append(h)

    row0 = rows[0]
    return jsonify({"headers": headers, "row": row0})

@app.post("/api/meta")
def set_meta():
    payload = request.get_json(force=True) or {}
    headers = payload.get("headers") or META_HEADERS
    row = payload.get("row") or {}

    for h in META_HEADERS:
        if h not in headers:
            headers.append(h)

    cleaned = {}
    for h in headers:
        cleaned[h] = str(row.get(h, "") or "")

    csv_text = write_csv_simple(headers, [cleaned])
    META_PATH.write_text(csv_text, encoding="utf-8")
    return jsonify({"ok": True})


# -------------------------
# RUNNERS API
# -------------------------
@app.get("/api/runners")
def get_runners():
    text = read_text(RUNNERS_PATH)
    headers, rows = parse_csv_simple(text)
    if not headers:
        headers = RUNNERS_HEADERS
        rows = []
    return jsonify({"headers": headers, "rows": rows})

@app.post("/api/runners")
def set_runners():
    payload = request.get_json(force=True) or {}
    headers = payload.get("headers") or RUNNERS_HEADERS
    rows = payload.get("rows") or []

    for h in RUNNERS_HEADERS:
        if h not in headers:
            headers.append(h)

    cleaned = []
    for r in rows:
        rr = {}
        for h in headers:
            rr[h] = str((r.get(h, "") if isinstance(r, dict) else "") or "")
        cleaned.append(rr)

    csv_text = write_csv_simple(headers, cleaned)
    RUNNERS_PATH.write_text(csv_text, encoding="utf-8")
    return jsonify({"ok": True, "count": len(cleaned)})


# -------------------------
# RESULTS API
# -------------------------
@app.get("/api/results")
def get_results():
    text = read_text(RESULTS_PATH)
    headers, rows = parse_csv_simple(text)
    if not headers:
        headers = RESULTS_HEADERS
        rows = []
    return jsonify({"headers": headers, "rows": rows})

@app.post("/api/results")
def set_results():
    payload = request.get_json(force=True) or {}
    headers = payload.get("headers") or RESULTS_HEADERS
    rows = payload.get("rows") or []

    for h in RESULTS_HEADERS:
        if h not in headers:
            headers.append(h)

    cleaned = []
    for r in rows:
        rr = {}
        for h in headers:
            rr[h] = str((r.get(h, "") if isinstance(r, dict) else "") or "")
        cleaned.append(rr)

    csv_text = write_csv_simple(headers, cleaned)
    RESULTS_PATH.write_text(csv_text, encoding="utf-8")
    return jsonify({"ok": True, "count": len(cleaned)})


# -------------------------
# RESULTS META API
# -------------------------
@app.get("/api/results_meta")
def get_results_meta():
    text = read_text(RESULTS_META_PATH)
    headers, rows = parse_csv_simple(text)
    if not headers:
        headers = RESULTS_META_HEADERS
        rows = [{}]
    if len(rows) == 0:
        rows = [{}]
    for h in RESULTS_META_HEADERS:
        if h not in headers:
            headers.append(h)
    row0 = rows[0]
    return jsonify({"headers": headers, "row": row0})

@app.post("/api/results_meta")
def set_results_meta():
    payload = request.get_json(force=True) or {}
    headers = payload.get("headers") or RESULTS_META_HEADERS
    row = payload.get("row") or {}

    for h in RESULTS_META_HEADERS:
        if h not in headers:
            headers.append(h)

    cleaned = {}
    for h in headers:
        cleaned[h] = str(row.get(h, "") or "")

    csv_text = write_csv_simple(headers, [cleaned])
    RESULTS_META_PATH.write_text(csv_text, encoding="utf-8")
    return jsonify({"ok": True})


# -------------------------
# POOLS API
# -------------------------
@app.get("/api/pools")
def get_pools():
    text = read_text(POOLS_PATH)
    headers, rows = parse_csv_simple(text)
    if not headers:
        headers = POOLS_HEADERS
        rows = []
    return jsonify({"headers": headers, "rows": rows})

@app.post("/api/pools")
def set_pools():
    payload = request.get_json(force=True) or {}
    headers = payload.get("headers") or POOLS_HEADERS
    rows = payload.get("rows") or []

    for h in POOLS_HEADERS:
        if h not in headers:
            headers.append(h)

    cleaned = []
    for r in rows:
        rr = {}
        for h in headers:
            rr[h] = str((r.get(h, "") if isinstance(r, dict) else "") or "")
        cleaned.append(rr)

    csv_text = write_csv_simple(headers, cleaned)
    POOLS_PATH.write_text(csv_text, encoding="utf-8")
    return jsonify({"ok": True, "count": len(cleaned)})


# -------------------------
# TOTE SDL INGEST API
# -------------------------
@app.post("/api/tote/ingest")
def tote_ingest():
    payload = request.get_json(force=True) or {}
    text = payload.get("text") or ""
    should_apply = bool(payload.get("apply", False))

    messages = parse_sdl_text(text)
    summary = summarize_tote_messages(messages)
    applied = None

    if should_apply and messages:
        applied = apply_tote_messages(
            messages,
            RUNNERS_PATH,
            RESULTS_PATH,
            RESULTS_META_PATH,
            POOLS_PATH,
        )

    return jsonify({
        "ok": True,
        "apply": should_apply,
        "summary": summary,
        "applied": applied,
        "messages": tote_messages_to_json(messages),
    })


# -------------------------
# EXPORTS API
# -------------------------
@app.post("/api/exports/pre_results_csv")
def export_pre_results_csv():
    EXPORTS_DIR.mkdir(parents=True, exist_ok=True)
    text = read_text(RESULTS_PATH)
    headers, rows = parse_csv_simple(text)
    if not headers:
        headers = RESULTS_HEADERS
        rows = []
    cleaned = []
    for r in rows:
        rr = dict(r)
        if "time" in rr and rr["time"]:
            rr["time"] = f"'{rr['time']}"
        if "margin" in rr and rr["margin"]:
            rr["margin"] = f"'{rr['margin']}"
        cleaned.append(rr)
    csv_text = write_csv_simple(headers, cleaned)
    filename = f"{_export_basename()}.csv"
    out_path = EXPORTS_DIR / filename
    out_path.write_text(csv_text, encoding="utf-8")
    return jsonify({"ok": True, "filename": filename, "path": str(out_path)})

@app.post("/api/exports/pre_results_jpg")
def export_pre_results_jpg():
    payload = request.get_json(force=True) or {}
    data_url = payload.get("data_url") or ""
    prefix = "data:image/jpeg;base64,"
    if not data_url.startswith(prefix):
        return jsonify({"ok": False, "error": "Expected JPEG data URL"}), 400

    EXPORTS_DIR.mkdir(parents=True, exist_ok=True)
    raw = base64.b64decode(data_url[len(prefix):])
    filename = f"{_export_basename()}.jpg"
    out_path = EXPORTS_DIR / filename
    out_path.write_bytes(raw)
    return jsonify({"ok": True, "filename": filename, "path": str(out_path)})



if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8000, debug=False, use_reloader=False)

