from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path
import csv
import io
import re
from typing import Any


STX = "\x02"
ETX = "\x03"
HEADER_LEN = 43
CHECKSUM_LEN = 5

RESULTS_HEADERS = ["place", "label_no", "horse_name", "time", "margin"]
RESULTS_META_HEADERS = ["race_no", "race_title", "clear_status", "scratchings"]
POOLS_HEADERS = ["pool", "combo", "payout", "carry_forward"]

PRICE_STATUS_CHARS = "ABCFNPRVPabcfnprvp"
POOL_CODE_MAP = {
    "EX": "FCT",
    "EXA": "FCT",
    "FCT": "FCT",
    "PER": "FCT",
    "TRI": "TRF",
    "TRF": "TRF",
    "TRO": "TRF",
    "QAT": "QAT",
}


@dataclass
class SdlMessage:
    raw: str
    header: dict[str, str]
    data: str
    checksum: str
    checksum_ok: bool | None
    parsed: dict[str, Any] = field(default_factory=dict)
    error: str = ""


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
    for row in rows:
        writer.writerow([(row.get(h, "") or "") for h in headers])
    return buf.getvalue()


def _digits_to_int(value: str, default: int = 0) -> int:
    try:
        clean = re.sub(r"\D", "", value or "")
        return int(clean) if clean else default
    except Exception:
        return default


def _clean_label(value: str) -> str:
    digits = re.sub(r"\D", "", value or "")
    if not digits:
        return ""
    return str(int(digits))


def _format_amount(value: str) -> str:
    digits = re.sub(r"\D", "", value or "")
    if not digits:
        return ""
    cents = int(digits)
    if cents == 0:
        return ""
    amount = cents / 100
    return f"{amount:.2f}".rstrip("0").rstrip(".")


def _normalize_pool_code(value: str) -> str:
    code = (value or "").strip().upper()
    return POOL_CODE_MAP.get(code, code)


def _format_combo(value: str) -> str:
    raw = (value or "").strip()
    if not raw:
        return ""
    raw = raw.replace("[", "").replace("]", "")
    groups = []
    for group in raw.split("/"):
        labels = [_clean_label(part) for part in group.split(",")]
        labels = [x for x in labels if x]
        if labels:
            groups.append(",".join(labels))
    return " - ".join(groups)


def _format_race_time(value: str) -> str:
    raw = (value or "").strip()
    if not raw:
        return ""
    m = re.search(r"(\d+)\s*[:.]\s*(\d{1,2})\s*[,.]\s*(\d{1,2})", raw)
    if m:
        return f"{int(m.group(1))}:{int(m.group(2)):02d},{int(m.group(3)):02d}"
    m = re.search(r"(\d+)\s*[:.]\s*(\d{1,2})", raw)
    if m:
        return f"{int(m.group(1))}:{int(m.group(2)):02d},00"
    digits = re.sub(r"\D", "", raw)
    if not digits:
        return ""
    cc = digits[-2:].rjust(2, "0")
    ss = digits[-4:-2].rjust(2, "0")
    mm = digits[:-4] or "0"
    return f"{int(mm)}:{ss},{cc}"


def _checksum_for(message_without_checksum: str) -> str:
    total = sum(ord(ch) for ch in message_without_checksum) % 32768
    return f"{total:05d}"


def extract_transmissions(text: str) -> list[str]:
    if not text:
        return []

    normalized = text.replace("<STX>", STX).replace("<ETX>", ETX)
    found = []
    for match in re.finditer(re.escape(STX) + r"(.*?)" + re.escape(ETX), normalized, re.S):
        body = match.group(1)
        body = body.replace("\r", "").replace("\n", "")
        body = body.replace("*", "")
        if body:
            found.append(body)

    if found:
        return found

    one_line = text.replace("\r", "").replace("\n", "").replace("*", "")
    # Allows a single pasted message without visible STX/ETX framing.
    candidates = re.findall(r"\d\.\d[A-Z]{2}\d{4}[A-Z0-9]{2}.{30,}", one_line)
    return [c.strip() for c in candidates if c.strip()]


def parse_header(body: str) -> tuple[dict[str, str], str, str, bool | None]:
    if len(body) < HEADER_LEN:
        raise ValueError("Message shorter than SDL header")

    checksum = ""
    checksum_ok = None
    content = body
    if len(body) >= HEADER_LEN + CHECKSUM_LEN and re.fullmatch(r"\d{5}", body[-5:]):
        checksum = body[-5:]
        content = body[:-5]
        checksum_ok = _checksum_for(content) == checksum

    header_text = content[:HEADER_LEN]
    data = content[HEADER_LEN:]
    header = {
        "version": header_text[0:3].strip(),
        "source_id": header_text[3:5].strip(),
        "session": header_text[5:9].strip(),
        "message_type": header_text[9:11].strip(),
        "meet_name": header_text[11:19].strip(),
        "meet_no": header_text[19:24].strip(),
        "tra_meet_id": header_text[24:27].strip(),
        "performance_no": header_text[27:31].strip(),
        "performance_type": header_text[31:35].strip(),
        "race_no": _clean_label(header_text[35:37]),
        "length": header_text[37:43].strip(),
    }
    return header, data, checksum, checksum_ok


def parse_finish_data(data: str, start: int = 0) -> tuple[dict[str, Any], int]:
    i = start
    if len(data) < i + 2:
        raise ValueError("Finish data missing position count")

    position_count = _digits_to_int(data[i:i + 2])
    i += 2
    rows = []
    for _ in range(position_count):
        if len(data) < i + 4:
            break
        place = _clean_label(data[i:i + 2])
        runner_count = _digits_to_int(data[i + 2:i + 4])
        i += 4
        for _runner_idx in range(runner_count):
            if len(data) < i + 4:
                break
            runner_token = data[i:i + 4]
            i += 4
            label = _clean_label(runner_token[:2])
            if label:
                rows.append({"place": place, "label_no": label})

    scratches = []
    if len(data) >= i + 2:
        scratch_count = _digits_to_int(data[i:i + 2])
        i += 2
        for _ in range(scratch_count):
            if len(data) < i + 2:
                break
            label = _clean_label(data[i:i + 2])
            i += 2
            if label:
                scratches.append(label)

    substitute = _clean_label(data[i:i + 2]) if len(data) >= i + 2 else ""
    if len(data) >= i + 2:
        i += 2
    sp_fav = _clean_label(data[i:i + 2]) if len(data) >= i + 2 else ""
    if len(data) >= i + 2:
        i += 2

    return {
        "positions": rows,
        "scratchings": scratches,
        "substitute": substitute,
        "sp_fav": sp_fav,
    }, i


def _looks_like_rs_block(data: str, idx: int) -> bool:
    chunk = data[idx:idx + 21]
    return bool(re.fullmatch(r"[A-Z0-9 ]{3}\d{9}\d{7}\d{2}", chunk))


def _find_next_rs_block(data: str, start: int) -> int:
    for idx in range(start, max(start, len(data) - 20)):
        if _looks_like_rs_block(data, idx):
            return idx
    return -1


def parse_result_data(data: str, start: int = 0, end: int | None = None) -> tuple[dict[str, Any], int]:
    limit = len(data) if end is None else min(end, len(data))
    if limit - start < 21:
        raise ValueError("Result data too short")

    i = start
    pool_code = data[i:i + 3]
    i += 3
    carry_out = data[i:i + 9]
    i += 9
    posting_price = data[i:i + 7]
    i += 7
    price_count = _digits_to_int(data[i:i + 2])
    i += 2

    tail = data[i:limit]
    records = []
    pattern = re.compile(
        rf"([{PRICE_STATUS_CHARS}])(\d{{2}})(.*?)(\d{{9}})(\d{{12}})(?=([{PRICE_STATUS_CHARS}]\d{{2}})|$)"
    )
    for match in pattern.finditer(tail):
        status = match.group(1)
        num_required = match.group(2)
        result_list = match.group(3).strip()
        amount = match.group(4)
        winning_money = match.group(5)
        records.append({
            "status": status,
            "official": status.isupper(),
            "num_required": _digits_to_int(num_required),
            "result_list": result_list,
            "combo": _format_combo(result_list),
            "payout": _format_amount(amount),
            "winning_money": _format_amount(winning_money),
        })

    return {
        "pool": _normalize_pool_code(pool_code),
        "raw_pool": pool_code.strip(),
        "carry_out": _format_amount(carry_out),
        "carry_forward": "1" if _digits_to_int(carry_out) > 0 else "",
        "posting_price": _format_amount(posting_price),
        "price_count": price_count,
        "prices": records[:price_count] if price_count else records,
    }, limit


def parse_pay_data(data: str) -> dict[str, Any]:
    finish, idx = parse_finish_data(data, 0)
    pool_count = _digits_to_int(data[idx:idx + 2]) if len(data) >= idx + 2 else 0
    idx += 2 if len(data) >= idx + 2 else 0

    pools = []
    for pool_idx in range(pool_count):
        next_start = _find_next_rs_block(data, idx + 21)
        end = next_start if pool_idx < pool_count - 1 and next_start != -1 else len(data)
        result, idx = parse_result_data(data, idx, end)
        pools.append(result)
    return {"finish": finish, "pools": pools}


def parse_judges_data(data: str) -> dict[str, Any]:
    upper = (data or "").upper()
    if "COF" in upper or "OFF" in upper:
        clear_status = "ALL CLEAR"
    elif "OBJ" in upper or "INQ" in upper:
        clear_status = "OBJECTION IN PROGRESS"
    elif "COB" in upper:
        clear_status = "OBJECTION OVERRULED"
    elif "PHT" in upper:
        clear_status = "PHOTO FINISH"
    else:
        clear_status = "NOT CLEAR"
    return {"clear_status": clear_status, "raw_status": data.strip()}


def parse_teletimer_data(data: str) -> dict[str, Any]:
    count = _digits_to_int(data[:2]) if len(data) >= 2 else 0
    idx = 2
    times = []
    for _ in range(count):
        if len(data) < idx + 16:
            break
        distance = data[idx:idx + 8].strip()
        race_time = data[idx + 8:idx + 16].strip()
        idx += 16
        times.append({"distance": distance, "time": _format_race_time(race_time)})
    return {"times": times, "winning_time": times[-1]["time"] if times else ""}


def parse_sdl_text(text: str) -> list[SdlMessage]:
    messages = []
    for body in extract_transmissions(text):
        try:
            header, data, checksum, checksum_ok = parse_header(body)
            msg = SdlMessage(
                raw=body,
                header=header,
                data=data,
                checksum=checksum,
                checksum_ok=checksum_ok,
            )
            msg_type = header.get("message_type", "")
            try:
                if msg_type == "FN":
                    msg.parsed = {"finish": parse_finish_data(data)[0]}
                elif msg_type == "RS":
                    msg.parsed = {"pools": [parse_result_data(data)[0]]}
                elif msg_type == "PY":
                    msg.parsed = parse_pay_data(data)
                elif msg_type == "JM":
                    msg.parsed = parse_judges_data(data)
                elif msg_type == "TT":
                    msg.parsed = parse_teletimer_data(data)
                elif msg_type == "PT":
                    msg.parsed = {"pool_totals": data}
                else:
                    msg.parsed = {"ignored": True}
            except Exception as exc:
                msg.error = f"Could not parse {msg_type} data: {exc}"
            messages.append(msg)
        except Exception as exc:
            messages.append(SdlMessage(
                raw=body,
                header={},
                data="",
                checksum="",
                checksum_ok=None,
                error=str(exc),
            ))
    return messages


def _load_runner_names(runners_path: Path) -> dict[str, str]:
    headers, rows = parse_csv_simple(runners_path.read_text(encoding="utf-8") if runners_path.exists() else "")
    names = {}
    for row in rows:
        label = _clean_label(row.get("label_no", ""))
        if label:
            names[label] = (row.get("horse_name", "") or "").strip()
    return names


def _result_rows_from_finish(finish: dict[str, Any], runner_names: dict[str, str], winning_time: str = ""):
    rows = []
    for idx, item in enumerate(finish.get("positions") or []):
        label = _clean_label(item.get("label_no", ""))
        if not label:
            continue
        rows.append({
            "place": str(item.get("place") or idx + 1),
            "label_no": label,
            "horse_name": runner_names.get(label, ""),
            "time": winning_time if idx == 0 else "",
            "margin": "",
        })
    return rows


def _scratchings_text(labels: list[str], runner_names: dict[str, str]) -> str:
    parts = []
    for label in labels:
        clean = _clean_label(label)
        if not clean:
            continue
        name = runner_names.get(clean, "")
        parts.append(f"{clean} - {name}" if name else clean)
    return ", ".join(parts)


def summarize_messages(messages: list[SdlMessage]) -> dict[str, Any]:
    counts: dict[str, int] = {}
    errors = []
    for msg in messages:
        msg_type = msg.header.get("message_type", "UNKNOWN") if msg.header else "UNKNOWN"
        counts[msg_type] = counts.get(msg_type, 0) + 1
        if msg.error:
            errors.append({"type": msg_type, "error": msg.error})
    return {"message_count": len(messages), "types": counts, "errors": errors}


def apply_messages(
    messages: list[SdlMessage],
    runners_path: Path,
    results_path: Path,
    results_meta_path: Path,
    pools_path: Path,
) -> dict[str, Any]:
    runner_names = _load_runner_names(runners_path)
    applied = {
        "results": False,
        "pools": False,
        "meta": False,
        "result_rows": 0,
        "pool_rows": 0,
    }

    finish = None
    winning_time = ""
    pools: list[dict[str, Any]] = []
    clear_status = ""
    scratchings: list[str] = []
    race_no = ""

    for msg in messages:
        if msg.error:
            continue
        if msg.header.get("race_no"):
            race_no = msg.header["race_no"]
        parsed = msg.parsed or {}
        if "finish" in parsed:
            finish = parsed["finish"]
            scratchings = parsed["finish"].get("scratchings") or scratchings
        if "pools" in parsed:
            pools.extend(parsed.get("pools") or [])
        if "winning_time" in parsed and parsed["winning_time"]:
            winning_time = parsed["winning_time"]
        if "clear_status" in parsed and parsed["clear_status"]:
            clear_status = parsed["clear_status"]

    if finish:
        rows = _result_rows_from_finish(finish, runner_names, winning_time)
        results_path.write_text(write_csv_simple(RESULTS_HEADERS, rows), encoding="utf-8")
        applied["results"] = True
        applied["result_rows"] = len(rows)

    if pools:
        existing_headers, existing_rows = parse_csv_simple(
            pools_path.read_text(encoding="utf-8") if pools_path.exists() else ""
        )
        if not existing_headers:
            existing_headers = POOLS_HEADERS
            existing_rows = []
        for header in POOLS_HEADERS:
            if header not in existing_headers:
                existing_headers.append(header)

        by_pool = {
            (row.get("pool", "") or "").strip().upper(): dict(row)
            for row in existing_rows
            if (row.get("pool", "") or "").strip()
        }
        order = [(row.get("pool", "") or "").strip().upper() for row in existing_rows]
        for pool in pools:
            prices = pool.get("prices") or []
            first_price = prices[0] if prices else {}
            name = (pool.get("pool") or pool.get("raw_pool") or "").strip().upper()
            if not name:
                continue
            row = by_pool.get(name, {"pool": name})
            row.update({
                "pool": name,
                "combo": first_price.get("combo", "") or row.get("combo", ""),
                "payout": first_price.get("payout", "") or row.get("payout", ""),
                "carry_forward": pool.get("carry_forward", "") or row.get("carry_forward", ""),
            })
            by_pool[name] = row
            if name not in order:
                order.append(name)

        rows = [by_pool[name] for name in order if name in by_pool]
        pools_path.write_text(write_csv_simple(existing_headers, rows), encoding="utf-8")
        applied["pools"] = True
        applied["pool_rows"] = len(rows)

    if clear_status or scratchings or race_no:
        headers, rows = parse_csv_simple(
            results_meta_path.read_text(encoding="utf-8") if results_meta_path.exists() else ""
        )
        if not headers:
            headers = RESULTS_META_HEADERS
            rows = [{}]
        if not rows:
            rows = [{}]
        for header in RESULTS_META_HEADERS:
            if header not in headers:
                headers.append(header)
        row = dict(rows[0])
        if race_no:
            row["race_no"] = race_no
        if clear_status:
            row["clear_status"] = clear_status
        if scratchings:
            row["scratchings"] = _scratchings_text(scratchings, runner_names)
        results_meta_path.write_text(write_csv_simple(headers, [row]), encoding="utf-8")
        applied["meta"] = True

    return applied


def messages_to_json(messages: list[SdlMessage]) -> list[dict[str, Any]]:
    out = []
    for msg in messages:
        out.append({
            "header": msg.header,
            "data": msg.data,
            "checksum": msg.checksum,
            "checksum_ok": msg.checksum_ok,
            "parsed": msg.parsed,
            "error": msg.error,
        })
    return out
