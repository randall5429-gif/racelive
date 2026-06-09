// web/js/panel.js

const STATE_URL   = "/api/state";
const RUNNERS_URL = "/api/runners";
const META_URL    = "/api/meta";
const RESULTS_URL = "/api/results";
const RESULTS_META_URL = "/api/results_meta";
const POOLS_URL = "/api/pools";
const TOTE_INGEST_URL = "/api/tote/ingest";
const PREPPED_LIST_URL = "/api/prepped/list";
const PREPPED_LOAD_URL = "/api/prepped/load";

/** ✅ New headers (your latest list) */
const REQUIRED_HEADERS = [
  "sort_no",
  "label_no",
  "status",
  "horse_name",
  "chinese_horse_name",
  "rating",
  "jockey",
  "stable",
  "trainer",
  "jockey_changed",
  "jockey_weight",
  "last_race",
  "form",
  "runs",
  "wins",
  "second",
  "third",
  "stakes",
  "gate_no",
  "prev_weight",
  "current_weight",
  "silk_png"
];

let runnersHeaders = [...REQUIRED_HEADERS];
let runnersRows = [];

/* ===========================
   DOM (cache)
=========================== */
const el = (id) => document.getElementById(id);

// State controls (Racecard)
const autoLoop = el("autoLoop");
const secondsPerView = el("secondsPerView");
const showEA = el("showEA");
const announcementOn = el("announcementOn");
const announcementSpeed = el("announcementSpeed");
const announcementSpeedVal = el("announcementSpeedVal");
const announcementText = el("announcementText");

// Buttons (Racecard)
const btnSaveState = el("saveState");
const btnOpenOverlay = el("openOverlay");
const rc_show = el("rc_show");
const rc_hide = el("rc_hide");

const btnReloadMeta = el("reloadMeta");
const btnSaveMeta = el("saveMeta");

const btnReloadRunners = el("reloadRunners");
const btnAddRunner = el("addRunner");
const btnAddEA = el("addEA");
const btnAutoSilkPaths = el("autoSilkPaths");
const btnSaveRunners = el("saveRunners");

// Meta fields
const meta_race_no = el("meta_race_no");
const meta_race_title = el("meta_race_title");
const meta_track = el("meta_track");
const meta_distance = el("meta_distance");
const meta_race_date = el("meta_race_date");
const meta_race_time = el("meta_race_time");

// Prepared races
const currentRaceDisplay = el("currentRaceDisplay");
const preppedRaceSelect = el("preppedRaceSelect");
const btnLoadPrepped = el("btnLoadPrepped");

// Parade
const paradeHideBtn = el("paradeHide");

/* ===== Before Race controls ===== */
const br_autoLoop = el("br_autoLoop");
const br_secondsPerView = el("br_secondsPerView");
const br_secondsPerViewVal = el("br_secondsPerViewVal");

const br_save = el("br_save");
const br_open = el("br_open");
const br_show = el("br_show");
const br_hide = el("br_hide");

/* Sponsors */
const br_sponsorSeconds = el("br_sponsorSeconds");
const br_sponsorSecondsVal = el("br_sponsorSecondsVal");
const br_sponsorShow = el("br_sponsorShow");
const br_sponsorHide = el("br_sponsorHide");

/* Late scratch */
const br_lateScratchAddInput = el("br_lateScratchAddInput");
const br_lateScratchAddBtn = el("br_lateScratchAddBtn");
const br_lateScratchList = el("br_lateScratchList");
const br_lateShow = el("br_lateShow");
const br_lateHide = el("br_lateHide");

/* Selections sets */
const br_selAddSet = el("br_selAddSet");
const br_selSetsWrap = el("br_selSetsWrap");

/* Minutes to race */
const mtr_start_seconds = el("mtr_start_seconds");
const mtr_start_secondsVal = el("mtr_start_secondsVal");
const mtr_live_time = el("mtr_live_time");
const mtr_minus_5 = el("mtr_minus_5");
const mtr_plus_5 = el("mtr_plus_5");
const mtr_show = el("mtr_show");
const mtr_hide = el("mtr_hide");

/* Before race announcement */
const br_announcementSpeed = el("br_announcementSpeed");
const br_announcementSpeedVal = el("br_announcementSpeedVal");
const br_announcementText = el("br_announcementText");
const br_annShow = el("br_annShow");
const br_annHide = el("br_annHide");

/* During race controls */
const dr_visible = el("dr_visible");
const dr_save = el("dr_save");
const dr_open = el("dr_open");
const dr_timerStart = el("dr_timerStart");
const dr_timerStop = el("dr_timerStop");
const dr_placeSave = el("dr_placeSave");
const dr_placeClear = el("dr_placeClear");
const dr_placeShow = el("dr_placeShow");
const dr_placeHide = el("dr_placeHide");
const dr_placingsGrid = el("dr_placingsGrid");
const dr_unoffClear = el("dr_unoffClear");
const dr_unoffShow = el("dr_unoffShow");
const dr_unoffHide = el("dr_unoffHide");
const dr_unoffGrid = el("dr_unoffGrid");
const dr_winnerButtons = el("dr_winnerButtons");
const dr_winnerShow = el("dr_winnerShow");
const dr_winnerHide = el("dr_winnerHide");
const dr_winnerPreview = el("dr_winnerPreview");
const pr_winnerShow = el("pr_winnerShow");
const pr_winnerHide = el("pr_winnerHide");
const pr_unoffShow = el("pr_unoffShow");
const pr_unoffHide = el("pr_unoffHide");
const pr_clear = el("pr_clear");
const pr_show = el("pr_show");
const pr_show_full = el("pr_show_full");
const pr_hide = el("pr_hide");
const pr_export_csv = el("pr_export_csv");
const pr_export_jpg = el("pr_export_jpg");
const pr_resultsGrid = el("pr_resultsGrid");
const or_meta_race_no = el("or_meta_race_no");
const or_meta_race_title = el("or_meta_race_title");
const or_meta_clear_status = el("or_meta_clear_status");
const or_meta_scratchings = el("or_meta_scratchings");
const or_clearStatusButtons = el("or_clearStatusButtons");
const or_meta_save = el("or_meta_save");
const or_meta_load_current = el("or_meta_load_current");
const or_open = el("or_open");
const or_show = el("or_show");
const or_hide = el("or_hide");
const or_pool_add = el("or_pool_add");
const or_pool_clear = el("or_pool_clear");
const or_pool_save = el("or_pool_save");
const or_poolsGrid = el("or_poolsGrid");
const or_notes_clear = el("or_notes_clear");
const or_notes_empty = el("or_notes_empty");
const or_notes_list = el("or_notes_list");
const tote_sdl_input = el("tote_sdl_input");
const tote_apply = el("tote_apply");
const tote_parse = el("tote_parse");
const tote_ingest = el("tote_ingest");
const tote_clear = el("tote_clear");
const tote_output = el("tote_output");
/* ===========================
   Local state buffers
=========================== */
let stateCache = {};
let brSelectionSets = [];        // [{name, enabled, horses:[a,b,c,d]}]
let brSponsorLogos = [];         // ["ena.png",...]
let brLateScratchLabels = [];    // ["4","8",...]
let drPlacings = [];             // ["10","3","7","1"]
let drUnofficialPlacings = [];   // ["8","4","1","5"]
let prResults = [];              // [{place:"1", label_no:"", horse_name:""}]
let prFocusTarget = null;
let orPools = [];                // [{pool, combo, payout, carry_forward}]
let orQuickNotes = [];
let racecardSaveTimer = null;
let metaSaveTimer = null;
let brSaveTimer = null;
let mtrLiveAdjustTimer = null;
const OR_CLEAR_STATUSES = [
  "NOT CLEAR",
  "ALL CLEAR",
  "OBJECTION IN PROGRESS",
  "OBJECTION OVERRULED",
  "OBJECTION UPHELD"
];

/* ===========================
   Helpers
=========================== */
async function getJSON(url){
  const r = await fetch(url);
  if(!r.ok) throw new Error(`${url} failed (${r.status})`);
  return r.json();
}

async function postJSON(url, payload){
  const r = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  if(!r.ok) throw new Error(`${url} POST failed (${r.status})`);
  return r.json().catch(()=>({}));
}

function safeSilkFileNameFromHorseName(name){
  // Builds "<horse name>.png" safely.
  // Removes characters that break filenames on Windows: \ / : * ? " < > |
  // Trims + collapses spaces.
  const raw = (name ?? "").toString().trim();
  if(!raw) return "";

  const cleaned = raw
    .replace(/[\\\/:*?"<>|]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if(!cleaned) return "";
  return `${cleaned}.png`;
}

function ensureRowHasAllHeaders(row){
  for(const h of runnersHeaders){
    if(!(h in row)) row[h] = "";
  }
  return row;
}

function normalizeLabelNo(v){
  return (v ?? "").toString().trim();
}

function formatCountdownSeconds(val){
  const n = Math.max(0, Number(val) || 0);
  const total = Math.round(n);
  const mm = String(Math.floor(total / 60)).padStart(2, "0");
  const ss = String(total % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

const OR_NOTES_STORAGE_KEY = "rstc_or_quick_notes";

function getCurrentMTRRemaining(state = stateCache){
  const start = Math.max(0, Number(state?.mtr_start_seconds || 0));
  if(!state?.mtr_visible) return start;
  const startedAt = Math.max(0, Number(state?.mtr_started_at || 0));
  if(!startedAt) return start;
  const elapsed = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
  return Math.max(0, start - elapsed);
}

function renderMTRPanelClock(){
  const remaining = getCurrentMTRRemaining();
  if(mtr_live_time) mtr_live_time.textContent = formatCountdownSeconds(remaining);
  const isLive = !!stateCache?.mtr_visible;
  if(mtr_minus_5) mtr_minus_5.disabled = !isLive;
  if(mtr_plus_5) mtr_plus_5.disabled = !isLive;
}

function stripTrailingDotZero(v){
  const s = (v ?? "").toString().trim();
  if(!s) return "";
  return s.replace(/\.0+$/, "");
}

function formatRunnerPanelValue(header, value){
  if(header === "jockey_weight") return value ?? "";
  return stripTrailingDotZero(value);
}

function stripTrailingDotDoubleZero(v){
  const s = (v ?? "").toString().trim();
  if(!s) return "";
  return s.replace(/\.00$/, "");
}

function formatCurrencyNoteValue(value){
  const raw = (value ?? "").toString().trim();
  if(!raw) return "";
  const num = Number(raw.replace(/[^0-9.]/g, ""));
  if(!Number.isFinite(num)) return raw;
  const text = num.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `RM${text.replace(/\.00$/, "")}`;
}

function loadOfficialResultNotes(){
  try{
    const raw = localStorage.getItem(OR_NOTES_STORAGE_KEY);
    const data = raw ? JSON.parse(raw) : [];
    orQuickNotes = Array.isArray(data) ? data.map(x => (x ?? "").toString()).filter(Boolean) : [];
  }catch{
    orQuickNotes = [];
  }
}

function saveOfficialResultNotes(){
  localStorage.setItem(OR_NOTES_STORAGE_KEY, JSON.stringify(orQuickNotes));
}

function renderOfficialResultNotes(){
  if(!or_notes_list || !or_notes_empty) return;
  or_notes_list.innerHTML = "";
  or_notes_empty.style.display = orQuickNotes.length ? "none" : "";

  orQuickNotes.forEach((note, idx) => {
    const row = document.createElement("div");
    row.className = "orNoteRow";

    const text = document.createElement("div");
    text.className = "orNoteText";
    text.textContent = note;

    const del = document.createElement("button");
    del.type = "button";
    del.className = "danger";
    del.textContent = "X";
    del.onclick = () => {
      orQuickNotes.splice(idx, 1);
      saveOfficialResultNotes();
      renderOfficialResultNotes();
    };

    row.appendChild(text);
    row.appendChild(del);
    or_notes_list.appendChild(row);
  });
}

function buildOfficialResultQuickNote(){
  const raceNo = (or_meta_race_no?.value ?? "").toString().trim() || "?";
  const placings = (Array.isArray(prResults) ? prResults : [])
    .slice(0, 4)
    .map(r => ({
      place: Number((r?.place ?? "").toString().trim()),
      label_no: (r?.label_no ?? "").toString().trim()
    }))
    .sort((a, b) => {
      const aNum = Number.isFinite(a.place) ? a.place : Number.MAX_SAFE_INTEGER;
      const bNum = Number.isFinite(b.place) ? b.place : Number.MAX_SAFE_INTEGER;
      return aNum - bNum;
    })
    .map(r => r.label_no)
    .filter(Boolean);

  const header = `(Race ${raceNo} [${placings.join("-")}])`;
  const poolParts = orPools
    .map((row) => {
      const pool = normalizePoolName(row?.pool);
      if(!pool) return "";
      const payout = formatCurrencyNoteValue(row?.payout);
      if(!payout) return "";
      const carry = (row?.carry_forward ?? "").toString().trim() !== "";
      return carry ? `${pool} C/F: ${payout}` : `${pool}: ${payout}`;
    })
    .filter(Boolean);

  if(!poolParts.length) return "";
  return `${header} ${poolParts.join(" | ")}`;
}

function appendOfficialResultQuickNote(note){
  const text = (note ?? "").toString().trim();
  if(!text) return;
  orQuickNotes.unshift(text);
  saveOfficialResultNotes();
  renderOfficialResultNotes();
}

function stripBracketedText(v){
  const s = (v ?? "").toString().trim();
  if(!s) return "";
  return s.replace(/\s*\([^)]*\)\s*/g, " ").replace(/\s+/g, " ").trim();
}

function normalizeRunnerNumberLikeFields(row){
  if(!row || typeof row !== "object") return row;
  row.sort_no = stripTrailingDotZero(row.sort_no);
  row.label_no = stripTrailingDotZero(row.label_no);
  row.gate_no = stripTrailingDotZero(row.gate_no);
  return row;
}

function normalizeRunnerWeightFields(row){
  if(!row || typeof row !== "object") return row;
  row.stakes = stripTrailingDotZero(row.stakes);
  row.prev_weight = stripTrailingDotZero(row.prev_weight);
  row.current_weight = stripTrailingDotZero(row.current_weight);
  return row;
}

function normalizeRunnerPanelFields(row){
  if(!row || typeof row !== "object") return row;
  for(const h of runnersHeaders){
    row[h] = formatRunnerPanelValue(h, row[h]);
  }
  return row;
}

function ensureKgsSuffix(value){
  const raw = (value ?? "").toString().trim();
  if(!raw) return "";
  if(/\bkg?s\b\.?$/i.test(raw)) return raw;
  return `${raw}kgs`;
}

function maybeAutoSilk(row){
  if((row.silk_png ?? "").toString().trim()) return;
  const file = safeSilkFileNameFromHorseName(row.horse_name);
  if(!file) return;
  row.silk_png = `assets/silks/${file}`;
}

function isValidSet(obj){
  return obj && typeof obj === "object" && !Array.isArray(obj);
}

function updateCurrentRaceDisplay(row){
  if(!currentRaceDisplay) return;
  const rno = (row?.race_no ?? "").toString().trim();
  const title = (row?.race_title ?? "").toString().trim();
  const dist = (row?.distance ?? "").toString().trim();
  const track = (row?.track ?? "").toString().trim();
  const date = (row?.race_date ?? "").toString().trim();
  const time = (row?.race_time ?? "").toString().trim();

  const parts = [];
  if(rno) parts.push(`Race ${rno}`);
  if(title) parts.push(title);
  if(dist) parts.push(dist);
  if(track) parts.push(track);
  const dt = [date, time].filter(Boolean).join(" ");
  if(dt) parts.push(dt);

  currentRaceDisplay.textContent = parts.length
    ? `Current race: ${parts.join(" • ")}`
    : "Current race: (not set)";
}

async function loadPreppedRaceList(){
  if(!preppedRaceSelect) return;
  const d = await getJSON(PREPPED_LIST_URL);
  const races = Array.isArray(d.races) ? d.races : [];

  preppedRaceSelect.innerHTML = "";
  for(const folder of races){
    const opt = document.createElement("option");
    opt.value = folder;

    // Friendly label: "Race 1" etc
    const n = (folder || "").toLowerCase().replace("race", "").trim();
    opt.textContent = n ? `Race ${n}` : folder;
    preppedRaceSelect.appendChild(opt);
  }

  if(races.length === 0){
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "(no prepped races found)";
    preppedRaceSelect.appendChild(opt);
  }
}

async function handleLoadPreppedRace(){
  if(!preppedRaceSelect) return;
  const folder = (preppedRaceSelect.value || "").trim();
  if(!folder) return;

  const friendly = preppedRaceSelect.options[preppedRaceSelect.selectedIndex]?.textContent || folder;
  const ok = confirm(`Load ${friendly} into LIVE? This will replace the current race_meta.csv and race_runners.csv.`);
  if(!ok) return;

  await postJSON(PREPPED_LOAD_URL, { race: folder });

  // Refresh UI from live
  await loadMeta();
  await loadRunners();
  alert(`${friendly} loaded into LIVE`);
}

/* ===========================
   STATE (panel settings)
=========================== */
async function loadState(){
  const s = await getJSON(STATE_URL);
  stateCache = s || {};

  // --- Racecard controls
  autoLoop.checked = !!s.autoLoop;
  secondsPerView.value = s.secondsPerView ?? 8;
  showEA.checked = !!s.showEA;

  announcementOn.checked = !!s.announcementOn;
  announcementText.value = s.announcementText ?? "";

  announcementSpeed.value = s.announcementSpeed ?? 140;
  announcementSpeedVal.textContent = announcementSpeed.value;

  updateParadeStatus(s);
  updateRacecardVisibilityButtons();

  // --- Before Race controls
  br_autoLoop.checked = (s.br_autoLoop ?? true) === true;
  br_secondsPerView.value = s.br_secondsPerView ?? 8;
  br_secondsPerViewVal.textContent = br_secondsPerView.value;

  // sponsors
  br_sponsorSeconds.value = s.br_sponsorSeconds ?? 6;
  br_sponsorSecondsVal.textContent = br_sponsorSeconds.value;
  brSponsorLogos = Array.isArray(s.br_sponsorLogos) ? s.br_sponsorLogos.slice() : [];

  // late scratch
  brLateScratchLabels = Array.isArray(s.br_lateScratchLabels) ? s.br_lateScratchLabels.slice() : [];
  renderLateScratchList();

  // selection sets
  brSelectionSets = Array.isArray(s.br_selection_sets) ? s.br_selection_sets.slice() : [];
  renderSelectionSets();

  // minutes to race
  if(mtr_start_seconds) mtr_start_seconds.value = s.mtr_start_seconds ?? 300;
  if(mtr_start_secondsVal) mtr_start_secondsVal.textContent = formatCountdownSeconds(s.mtr_start_seconds ?? 300);
  renderMTRPanelClock();
  // before race announcement
  br_announcementText.value = s.br_announcementText ?? "";
  br_announcementSpeed.value = s.br_announcementSpeed ?? 140;
  br_announcementSpeedVal.textContent = br_announcementSpeed.value;

  updateBeforeRaceVisibilityButtons();

  // during race
  if(dr_visible) dr_visible.checked = !!s.dr_visible;
  drPlacings = normalizePlacings(s.dr_placings);
  drUnofficialPlacings = normalizePlacings(s.dr_unofficial_placings);
  renderDuringRaceGrid();
  renderUnofficialPlacingsGrid();
  updatePlacingsVisibilityButtons();
  renderWinnerButtons();
  updateWinnerVisibilityButtons();
  updateWinnerPreview();
  updateUnofficialVisibilityButtons();
  updatePreResultsVisibilityButtons();
  updateOfficialResultsVisibilityButtons();
}

async function handleSaveState(silent){
  const s = await getJSON(STATE_URL);

  Object.assign(s, {
    autoLoop: autoLoop.checked,
    secondsPerView: Number(secondsPerView.value || 8),
    showEA: showEA.checked,
    announcementOn: announcementOn.checked,
    announcementText: announcementText.value,
    announcementSpeed: Number(announcementSpeed.value || 140)
  });

  await postJSON(STATE_URL, s);
  if(!silent) alert("Panel settings saved");
}

function scheduleRacecardSave(){
  if(racecardSaveTimer) clearTimeout(racecardSaveTimer);
  racecardSaveTimer = setTimeout(() => {
    racecardSaveTimer = null;
    handleSaveState(true);
  }, 300);
}

async function handleSaveBeforeRace(){
  const s = await getJSON(STATE_URL);

  Object.assign(s, buildBeforeRaceStatePatch(s));
  await postJSON(STATE_URL, s);
}

function buildBeforeRaceStatePatch(baseState){
  const s = baseState || {};

  // sanitize selection sets: keep only valid objects
  const cleanedSets = brSelectionSets
    .filter(isValidSet)
    .map(set => ({
      name: (set.name ?? "").toString(),
      enabled: !!set.enabled,
      horses: Array.isArray(set.horses) ? set.horses.map(normalizeLabelNo).slice(0,4) : ["","","",""]
    }));

  return {
    br_visible: !!s.br_visible,
    br_autoLoop: !!br_autoLoop.checked,
    br_secondsPerView: Number(br_secondsPerView.value || 8),
    br_runner_reset_at: Math.max(0, Number(s.br_runner_reset_at || 0)),

    br_sponsorOn: !!s.br_sponsorOn,
    br_sponsorSeconds: Number(br_sponsorSeconds.value || 6),
    br_sponsorLogos: brSponsorLogos.map(x => (x ?? "").toString().trim()).filter(Boolean),

    br_lateScratchOn: !!s.br_lateScratchOn,
    br_lateScratchLabels: brLateScratchLabels.map(x => (x ?? "").toString().trim()).filter(Boolean),

    br_selection_sets: cleanedSets,

    mtr_visible: !!s.mtr_visible,
    mtr_start_seconds: Math.max(0, Number(mtr_start_seconds?.value || 300)),
    mtr_started_at: Math.max(0, Number(s.mtr_started_at || 0)),

    br_announcementOn: !!s.br_announcementOn,
    br_announcementText: br_announcementText.value,
    br_announcementSpeed: Number(br_announcementSpeed.value || 140)
  };
}

function scheduleBeforeRaceSave(){
  if(brSaveTimer) clearTimeout(brSaveTimer);
  brSaveTimer = setTimeout(() => {
    brSaveTimer = null;
    handleSaveBeforeRace();
  }, 300);
}

async function updateStatePatch(patch){
  const s = await getJSON(STATE_URL);
  Object.assign(s, patch);
  await postJSON(STATE_URL, s);
  await loadState();
}

async function updateBeforeRaceStatePatch(patch){
  const s = await getJSON(STATE_URL);
  Object.assign(s, buildBeforeRaceStatePatch(s), patch);
  await postJSON(STATE_URL, s);
  await loadState();
}

async function updateMTRLiveCountdown(nextSeconds){
  const clamped = Math.max(0, Math.round(Number(nextSeconds) || 0));
  if(mtr_start_seconds) mtr_start_seconds.value = String(clamped);
  if(mtr_start_secondsVal) mtr_start_secondsVal.textContent = formatCountdownSeconds(clamped);

  const s = await getJSON(STATE_URL);
  Object.assign(s, buildBeforeRaceStatePatch(s), {
    mtr_visible: true,
    mtr_start_seconds: clamped,
    mtr_started_at: Date.now()
  });
  await postJSON(STATE_URL, s);
  stateCache = s;
  updateBeforeRaceVisibilityButtons();
  renderMTRPanelClock();
}

function scheduleMTRLiveCountdown(nextSeconds){
  if(mtrLiveAdjustTimer) clearTimeout(mtrLiveAdjustTimer);
  mtrLiveAdjustTimer = setTimeout(() => {
    mtrLiveAdjustTimer = null;
    updateMTRLiveCountdown(nextSeconds);
  }, 120);
}

function adjustMTRLiveCountdown(deltaSeconds){
  const next = getCurrentMTRRemaining() + Number(deltaSeconds || 0);
  updateMTRLiveCountdown(next);
}

function updateBeforeRaceVisibilityButtons(){
  const sponsorOn = !!stateCache?.br_sponsorOn;
  const lateOn = !!stateCache?.br_lateScratchOn;
  const annOn = !!stateCache?.br_announcementOn;
  const mtrOn = !!stateCache?.mtr_visible;
  const brOn = !!stateCache?.br_visible;

  if(br_show) br_show.classList.toggle("is-active", brOn);
  if(br_hide) br_hide.classList.toggle("is-active", !brOn);
  if(br_sponsorShow) br_sponsorShow.classList.toggle("is-active", sponsorOn && !lateOn);
  if(br_sponsorHide) br_sponsorHide.classList.toggle("is-active", !sponsorOn || lateOn);
  if(br_lateShow) br_lateShow.classList.toggle("is-active", lateOn);
  if(br_lateHide) br_lateHide.classList.toggle("is-active", !lateOn);
  if(mtr_show) mtr_show.classList.toggle("is-active", mtrOn);
  if(mtr_hide) mtr_hide.classList.toggle("is-active", !mtrOn);
  if(br_annShow) br_annShow.classList.toggle("is-active", annOn);
  if(br_annHide) br_annHide.classList.toggle("is-active", !annOn);

  const disableWhenHidden = !brOn;
  if(mtr_show) mtr_show.disabled = disableWhenHidden;
  if(br_annShow) br_annShow.disabled = disableWhenHidden;
  if(br_sponsorShow) br_sponsorShow.disabled = disableWhenHidden;
  if(br_lateShow) br_lateShow.disabled = disableWhenHidden;
}

function updateRacecardVisibilityButtons(){
  const on = stateCache?.rc_visible !== false;
  if(rc_show) rc_show.classList.toggle("is-active", on);
  if(rc_hide) rc_hide.classList.toggle("is-active", !on);
}

function updateWinnerVisibilityButtons(){
  const on = !!stateCache?.dr_winner_visible;
  if(dr_winnerShow) dr_winnerShow.classList.toggle("is-active", on);
  if(dr_winnerHide) dr_winnerHide.classList.toggle("is-active", !on);
  if(pr_winnerShow) pr_winnerShow.classList.toggle("is-active", on);
  if(pr_winnerHide) pr_winnerHide.classList.toggle("is-active", !on);
}

function updateUnofficialVisibilityButtons(){
  const on = !!stateCache?.dr_unofficial_visible;
  if(dr_unoffShow) dr_unoffShow.classList.toggle("is-active", on);
  if(dr_unoffHide) dr_unoffHide.classList.toggle("is-active", !on);
  if(pr_unoffShow) pr_unoffShow.classList.toggle("is-active", on);
  if(pr_unoffHide) pr_unoffHide.classList.toggle("is-active", !on);
}

function updatePreResultsVisibilityButtons(){
  const boxOn = !!stateCache?.pr_box_visible;
  const fullOn = !!stateCache?.pr_full_visible;
  if(pr_show) pr_show.classList.toggle("is-active", boxOn);
  if(pr_show_full) pr_show_full.classList.toggle("is-active", fullOn);
  if(pr_hide) pr_hide.classList.toggle("is-active", !boxOn && !fullOn);
}

function buildPreResultsVisibilityPatch(mode){
  const boxOn = !!stateCache?.pr_box_visible;
  const fullOn = !!stateCache?.pr_full_visible;
  const now = Date.now();

  if(mode === "box"){
    if(boxOn){
      return {
        pr_box_visible: false,
        pr_visible: fullOn,
        pr_fullscreen: fullOn
      };
    }
    return {
      pr_box_visible: true,
      pr_box_reset_at: now,
      pr_full_visible: false,
      pr_visible: true,
      pr_fullscreen: false,
      pr_reset_at: now
    };
  }

  if(mode === "full"){
    if(fullOn){
      return {
        pr_full_visible: false,
        pr_visible: boxOn,
        pr_fullscreen: false
      };
    }
    return {
      pr_box_visible: false,
      pr_full_visible: true,
      pr_full_reset_at: now,
      pr_visible: true,
      pr_fullscreen: true,
      pr_reset_at: now
    };
  }

  return {
    pr_box_visible: false,
    pr_full_visible: false,
    pr_visible: false,
    pr_fullscreen: false
  };
}

function updateOfficialResultsVisibilityButtons(){
  const on = !!stateCache?.or_visible;
  if(or_show) or_show.classList.toggle("is-active", on);
  if(or_hide) or_hide.classList.toggle("is-active", !on);
}

function updateWinnerPreview(){
  if(!dr_winnerPreview) return;
  const label = (stateCache?.dr_winner_label ?? "").toString().trim();
  const rr = runnerByLabel(label);
  const name = rr?.horse_name ? rr.horse_name : "Horse_Name";
  const lbl = label || "Label_No";
  dr_winnerPreview.textContent = `${lbl} ${name}`;
}

function renderWinnerButtons(){
  if(!dr_winnerButtons) return;
  dr_winnerButtons.innerHTML = "";

  const runners = runnersRows
    .filter(r => (r.status || "").toUpperCase() === "RUNNER")
    .sort((a,b) => Number(a.sort_no) - Number(b.sort_no));

  const active = (stateCache?.dr_winner_label ?? "").toString().trim();

  runners.forEach(r => {
    const label = (r.label_no ?? "").toString().trim();
    if(!label) return;

    const b = document.createElement("button");
    b.className = "pill drWinnerBtn";
    if(label === active) b.classList.add("is-active");
    b.textContent = label;
    b.onclick = async () => {
      const s = await getJSON(STATE_URL);
      s.dr_winner_label = label;
      await postJSON(STATE_URL, s);
      stateCache = s;
      renderWinnerButtons();
      updateWinnerPreview();
    };
    dr_winnerButtons.appendChild(b);
  });
}

async function handleSaveDuringRace(){
  const s = await getJSON(STATE_URL);

  Object.assign(s, {
    dr_visible: !!dr_visible.checked,
    dr_placings: drPlacings.slice(0,4)
  });

  await postJSON(STATE_URL, s);
  alert("During Race settings saved");
}

function normalizePlacings(list){
  const out = Array.isArray(list) ? list.slice(0,4).map(x => (x ?? "").toString().trim()) : [];
  while(out.length < 4) out.push("");
  return out;
}

function normalizeResults(rows, count){
  const cleaned = Array.isArray(rows) ? rows : [];
  const total = Math.max(0, count || 0);
  const out = [];
  for(let i = 0; i < total; i++){
    const row = cleaned[i] || {};
    const place = (row.place ?? "").toString().trim() || String(i + 1);
    const label = (row.label_no ?? "").toString().trim();
    let horse = (row.horse_name ?? "").toString().trim();
    if(label && !horse){
      const rr = runnerByLabel(label);
      horse = rr?.horse_name ? rr.horse_name : "";
    }
    out.push({
      place,
      label_no: label,
      horse_name: horse,
      time: (row.time ?? "").toString().trim(),
      margin: (row.margin ?? "").toString().trim()
    });
  }
  return out;
}

function formatRaceTime(raw){
  const digits = (raw ?? "").toString().replace(/\D/g, "");
  if(!digits) return "";
  const cc = digits.slice(-2).padStart(2, "0");
  const ss = digits.slice(-4, -2).padStart(2, "0");
  const mm = digits.slice(0, -4) || "0";
  return `${mm}:${ss},${cc}`;
}

function runnerByLabel(label){
  const target = (label ?? "").toString().trim();
  if(!target) return null;
  return runnersRows.find(r => (r.label_no ?? "").toString().trim() === target) || null;
}

async function loadResults(){
  const d = await getJSON(RESULTS_URL);
  const rows = Array.isArray(d.rows) ? d.rows : [];
  const total = runnersRows.filter(r => (r.status || "").toUpperCase() === "RUNNER").length;
  prResults = normalizeResults(rows, total);
  renderPreResultsGrid();
  renderPools();
}

async function loadResultsMeta(){
  if(!or_meta_race_no) return;
  const d = await getJSON(RESULTS_META_URL);
  const row = d.row || {};
  or_meta_race_no.value = row.race_no || "";
  or_meta_race_title.value = row.race_title || "";
  or_meta_clear_status.value = row.clear_status || "";
  if(or_meta_scratchings) or_meta_scratchings.value = row.scratchings || "";
  renderClearStatusButtons(or_meta_clear_status.value);
}

async function saveResultsMeta(){
  if(!or_meta_race_no) return;
  const row = {
    race_no: or_meta_race_no.value,
    race_title: or_meta_race_title.value,
    clear_status: or_meta_clear_status.value,
    scratchings: or_meta_scratchings ? or_meta_scratchings.value : ""
  };
  await postJSON(RESULTS_META_URL, { row });
}

function renderClearStatusButtons(active){
  if(!or_clearStatusButtons) return;
  const current = (active ?? "").toString().trim().toUpperCase();
  or_clearStatusButtons.innerHTML = "";

  OR_CLEAR_STATUSES.forEach((label) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "orStatusBtn";
    if(label.toUpperCase() === current) b.classList.add("is-active");
    b.textContent = label;
    b.onclick = () => {
      or_meta_clear_status.value = label;
      renderClearStatusButtons(label);
    };
    or_clearStatusButtons.appendChild(b);
  });
}

async function loadPools(){
  if(!or_poolsGrid) return;
  const d = await getJSON(POOLS_URL);
  orPools = Array.isArray(d.rows) ? d.rows.map((row) => ({
    ...(row || {}),
    payout: stripTrailingDotDoubleZero(row?.payout)
  })) : [];
  renderPools();
}

async function savePools(){
  const rows = orPools.map((row) => {
    const poolName = row.pool || "";
    const autoCombo = buildComboForPool(poolName);
    const combo = autoCombo || row.combo || "";
    return {
      pool: poolName,
      combo: formatComboSpacing(combo),
      payout: stripTrailingDotDoubleZero(row.payout || ""),
      carry_forward: row.carry_forward || ""
    };
  });
  orPools = rows;
  await postJSON(POOLS_URL, { rows });
}

async function saveOfficialResultsAll(){
  await saveResultsMeta();
  await savePools();
  alert("Official results saved");
}

async function loadOfficialResultsFromCurrentRace(){
  const [metaData, runnersData] = await Promise.all([
    getJSON(META_URL),
    getJSON(RUNNERS_URL)
  ]);

  const row = metaData?.row || {};
  const runners = Array.isArray(runnersData?.rows) ? runnersData.rows : [];
  const scratchings = runners
    .filter((r) => (r.status ?? "").toString().trim().toUpperCase() === "SCR")
    .sort((a,b) => Number(a.sort_no || 0) - Number(b.sort_no || 0))
    .map((r) => stripTrailingDotZero(r.label_no))
    .filter(Boolean)
    .join(", ");

  if(or_meta_race_no) or_meta_race_no.value = (row.race_no ?? "").toString().trim();
  if(or_meta_race_title) or_meta_race_title.value = stripBracketedText(row.race_title);
  if(or_meta_scratchings) or_meta_scratchings.value = scratchings;
  await saveResultsMeta();
}

function normalizePoolName(value){
  return (value ?? "").toString().trim().toUpperCase();
}

function getPlacingsByPlace(){
  const rows = prResults.map((r, idx) => ({
    place: (r.place ?? "").toString().trim(),
    label_no: (r.label_no ?? "").toString().trim(),
    idx
  }));

  rows.sort((a, b) => {
    const na = Number(a.place);
    const nb = Number(b.place);
    const aNum = Number.isFinite(na) ? na : Number.MAX_SAFE_INTEGER;
    const bNum = Number.isFinite(nb) ? nb : Number.MAX_SAFE_INTEGER;
    if(aNum !== bNum) return aNum - bNum;
    return a.idx - b.idx;
  });

  return rows.map(r => r.label_no).filter(Boolean);
}

function buildComboForPool(poolName){
  const name = normalizePoolName(poolName);
  const placings = getPlacingsByPlace();

  if(name === "FCT"){
    if(placings.length < 2) return "";
    const nums = placings.slice(0, 2).map(v => ({
      raw: v,
      num: Number(v)
    }));
    nums.sort((a, b) => {
      const aNum = Number.isFinite(a.num) ? a.num : Number.MAX_SAFE_INTEGER;
      const bNum = Number.isFinite(b.num) ? b.num : Number.MAX_SAFE_INTEGER;
      if(aNum !== bNum) return aNum - bNum;
      return a.raw.localeCompare(b.raw);
    });
    return nums.map(x => x.raw).join("-");
  }

  if(name === "TRF"){
    if(placings.length < 3) return "";
    return placings.slice(0, 3).join("-");
  }

  if(name === "QAT"){
    if(placings.length < 4) return "";
    return placings.slice(0, 4).join("-");
  }

  return "";
}

function formatComboSpacing(value){
  return (value ?? "").toString().trim().replace(/\s*-\s*/g, " - ");
}

function renderPools(){
  if(!or_poolsGrid) return;
  or_poolsGrid.innerHTML = "";

  const head = document.createElement("div");
  head.className = "orPoolRow orPoolRowHead";
  head.innerHTML = `
    <div>Pool</div>
    <div>Combo</div>
    <div>Payout</div>
    <div>Carry Forward</div>
    <div></div>
  `;
  or_poolsGrid.appendChild(head);

  orPools.forEach((row, idx) => {
    const r = row || {};
    const line = document.createElement("div");
    line.className = "orPoolRow";

    const pool = document.createElement("input");
    pool.type = "text";
    pool.value = r.pool || "";
    pool.oninput = () => { orPools[idx].pool = pool.value; };
    pool.onblur = () => {
      const nextCombo = buildComboForPool(pool.value);
      if(nextCombo){
        orPools[idx].combo = nextCombo;
        renderPools();
      }
    };

    const combo = document.createElement("input");
    combo.type = "text";
    const comboAuto = buildComboForPool(r.pool);
    combo.value = comboAuto || r.combo || "";
    combo.oninput = () => { orPools[idx].combo = combo.value; };
    combo.onblur = () => {
      const spaced = formatComboSpacing(combo.value);
      combo.value = spaced;
      orPools[idx].combo = spaced;
    };

    const payout = document.createElement("input");
    payout.type = "text";
    payout.placeholder = "RM0.00";
    payout.value = stripTrailingDotDoubleZero(r.payout || "");
    payout.oninput = () => { orPools[idx].payout = payout.value; };
    payout.onblur = () => {
      payout.value = stripTrailingDotDoubleZero(payout.value);
      orPools[idx].payout = payout.value;
    };

    const carry = document.createElement("input");
    carry.type = "checkbox";
    carry.checked = (r.carry_forward || "").toString().trim() !== "";
    carry.onchange = () => { orPools[idx].carry_forward = carry.checked ? "1" : ""; };

    const del = document.createElement("button");
    del.className = "danger";
    del.textContent = "X";
    del.onclick = () => {
      orPools.splice(idx, 1);
      renderPools();
    };

    line.appendChild(pool);
    line.appendChild(combo);
    line.appendChild(payout);
    line.appendChild(carry);
    line.appendChild(del);
    or_poolsGrid.appendChild(line);
  });
}

function renderToteOutput(data){
  if(!tote_output) return;
  const summary = data?.summary || {};
  const applied = data?.applied || null;
  const messages = Array.isArray(data?.messages) ? data.messages : [];
  const lines = [];

  lines.push(`Mode: ${data?.apply ? "APPLY" : "PARSE ONLY"}`);
  lines.push(`Messages: ${summary.message_count ?? messages.length}`);
  lines.push(`Types: ${JSON.stringify(summary.types || {})}`);
  if(applied){
    lines.push(`Applied: ${JSON.stringify(applied)}`);
  }
  if(Array.isArray(summary.errors) && summary.errors.length){
    lines.push("");
    lines.push("Errors:");
    summary.errors.forEach((err) => lines.push(`- ${err.type || "UNKNOWN"}: ${err.error || ""}`));
  }
  lines.push("");
  lines.push("Decoded:");
  messages.forEach((msg, idx) => {
    const hdr = msg.header || {};
    const type = hdr.message_type || "UNKNOWN";
    const race = hdr.race_no ? ` race ${hdr.race_no}` : "";
    const checksum = msg.checksum
      ? ` checksum ${msg.checksum_ok === true ? "OK" : msg.checksum_ok === false ? "BAD" : "n/a"}`
      : "";
    lines.push(`${idx + 1}. ${type}${race}${checksum}`);
    if(msg.error) lines.push(`   error: ${msg.error}`);
    if(msg.parsed) lines.push(`   ${JSON.stringify(msg.parsed)}`);
  });

  tote_output.textContent = lines.join("\n");
}

async function handleToteIngest(forceApply){
  if(!tote_sdl_input) return;
  const text = tote_sdl_input.value || "";
  if(!text.trim()){
    if(tote_output) tote_output.textContent = "(paste SDL first)";
    return;
  }

  const apply = !!forceApply;
  const data = await postJSON(TOTE_INGEST_URL, { text, apply });
  renderToteOutput(data);

  if(apply){
    await Promise.all([
      loadResults(),
      loadResultsMeta(),
      loadPools()
    ]);
  }
}

async function savePlacings(){
  const s = await getJSON(STATE_URL);
  s.dr_placings = drPlacings.slice(0,4);
  await postJSON(STATE_URL, s);
}

async function setDuringRacePlacings(nextPlacings){
  drPlacings = normalizePlacings(nextPlacings);
  renderDuringRaceGrid();
  await savePlacings();
}

function renderDuringRaceGrid(){
  if(!dr_placingsGrid) return;
  dr_placingsGrid.innerHTML = "";

  const runners = runnersRows
    .filter(r => (r.status || "").toUpperCase() === "RUNNER")
    .sort((a,b) => Number(a.sort_no) - Number(b.sort_no));

  const headers = ["1st Place","2nd Place","3rd Place","4th Place"];

  headers.forEach((hdr, idx) => {
    const col = document.createElement("div");
    col.className = "drPlaceCol";

    const title = document.createElement("div");
    title.className = "drPlaceTitle";
    title.textContent = hdr;

    const selected = document.createElement("div");
    selected.className = "drPlaceSelected";

    const label = document.createElement("div");
    label.className = "drPlaceLabel";
    label.textContent = drPlacings[idx] ? drPlacings[idx] : "";

    const img = document.createElement("img");
    img.className = "drPlaceSilk";
    img.alt = "silk";
    const rr = runnerByLabel(drPlacings[idx]);
    if(rr?.silk_png){
      img.src = `/${rr.silk_png.replace(/^\//, "")}`;
    }else{
      img.src = "/assets/silks/Empty.png";
    }

    selected.appendChild(label);
    selected.appendChild(img);

    const buttons = document.createElement("div");
    buttons.className = "drPlaceButtons";

    const clearBtn = document.createElement("button");
    clearBtn.className = "pill drPlaceBtn drPlaceClearBtn";
    clearBtn.textContent = `Clear ${headers[idx]}`;
    clearBtn.onclick = async () => {
      const next = drPlacings.slice();
      next[idx] = "";
      await setDuringRacePlacings(next);
    };
    buttons.appendChild(clearBtn);

    runners.forEach(r => {
      const rLabel = (r.label_no ?? "").toString().trim();
      if(!rLabel) return;
      const rName = (r.horse_name ?? "").toString().trim();
      const b = document.createElement("button");
      b.className = "pill drPlaceBtn";
      if(drPlacings[idx] === rLabel) b.classList.add("is-active");
      b.textContent = `${rLabel} - ${rName || "Unknown"}`;
      b.onclick = async () => {
        const next = drPlacings.slice();
        const dupIdx = next.findIndex((v, i) => v === rLabel && i !== idx);
        if(dupIdx >= 0) next[dupIdx] = "";
        next[idx] = rLabel;
        await setDuringRacePlacings(next);
      };
      buttons.appendChild(b);
    });

    col.appendChild(title);
    col.appendChild(selected);
    col.appendChild(buttons);
    dr_placingsGrid.appendChild(col);
  });
}

async function setUnofficialPlacings(nextPlacings){
  drUnofficialPlacings = normalizePlacings(nextPlacings);
  renderUnofficialPlacingsGrid();
  const s = await getJSON(STATE_URL);
  s.dr_unofficial_placings = drUnofficialPlacings.slice(0,4);
  await postJSON(STATE_URL, s);
  stateCache = s;
}

function renderUnofficialPlacingsGrid(){
  if(!dr_unoffGrid) return;
  dr_unoffGrid.innerHTML = "";

  const runners = runnersRows
    .filter(r => (r.status || "").toUpperCase() === "RUNNER")
    .sort((a,b) => Number(a.sort_no) - Number(b.sort_no));

  const headers = ["1st Place","2nd Place","3rd Place","4th Place"];

  headers.forEach((hdr, idx) => {
    const col = document.createElement("div");
    col.className = "drPlaceCol";

    const title = document.createElement("div");
    title.className = "drPlaceTitle";
    title.textContent = hdr;

    const selected = document.createElement("div");
    selected.className = "drPlaceSelected";

    const label = document.createElement("div");
    label.className = "drPlaceLabel";
    label.textContent = drUnofficialPlacings[idx] ? drUnofficialPlacings[idx] : "";

    selected.appendChild(label);

    const buttons = document.createElement("div");
    buttons.className = "drPlaceButtons";

    const clearBtn = document.createElement("button");
    clearBtn.className = "pill drPlaceBtn drPlaceClearBtn";
    clearBtn.textContent = `Clear ${headers[idx]}`;
    clearBtn.onclick = async () => {
      const next = drUnofficialPlacings.slice();
      next[idx] = "";
      await setUnofficialPlacings(next);
    };
    buttons.appendChild(clearBtn);

    runners.forEach(r => {
      const rLabel = (r.label_no ?? "").toString().trim();
      if(!rLabel) return;
      const rName = (r.horse_name ?? "").toString().trim();

      const b = document.createElement("button");
      b.className = "pill drPlaceBtn";
      if(drUnofficialPlacings[idx] === rLabel) b.classList.add("is-active");
      b.textContent = `${rLabel} - ${rName || "Unknown"}`;
      b.onclick = async () => {
        const next = drUnofficialPlacings.slice();
        const dupIdx = next.findIndex((v, i) => v === rLabel && i !== idx);
        if(dupIdx >= 0) next[dupIdx] = "";
        next[idx] = rLabel;
        await setUnofficialPlacings(next);
      };
      buttons.appendChild(b);
    });

    col.appendChild(title);
    col.appendChild(selected);
    col.appendChild(buttons);
    dr_unoffGrid.appendChild(col);
  });
}

async function savePreResults(rows){
  const cleaned = rows.map((r, idx) => ({
    place: (r.place ?? "").toString().trim() || String(idx + 1),
    label_no: (r.label_no ?? "").toString().trim(),
    horse_name: (r.horse_name ?? "").toString().trim(),
    time: (r.time ?? "").toString().trim(),
    margin: idx === 0 ? "" : (r.margin ?? "").toString().trim()
  }));
  await postJSON(RESULTS_URL, { rows: cleaned });
}

async function savePreResultField(idx, patch){
  const next = prResults.map((x) => ({ ...x }));
  next[idx] = { ...next[idx], ...patch };
  prResults = next;
  renderPools();
  await savePreResults(prResults);
}

async function setPreResults(nextResults, focusTarget){
  const total = runnersRows.filter(r => (r.status || "").toUpperCase() === "RUNNER").length;
  prResults = normalizeResults(nextResults, total);
  if(prResults.length > 0){
    prResults[0] = { ...prResults[0], margin: "" };
  }
  prFocusTarget = focusTarget || null;
  renderPreResultsGrid();
  renderPools();
  await savePreResults(prResults);
}

function renderPreResultsGrid(){
  if(!pr_resultsGrid) return;
  pr_resultsGrid.innerHTML = "";

  const runners = runnersRows
    .filter(r => (r.status || "").toUpperCase() === "RUNNER")
    .sort((a,b) => Number(a.sort_no) - Number(b.sort_no));

  const total = runners.length;
  if(prResults.length !== total){
    prResults = normalizeResults(prResults, total);
  }

  const head = document.createElement("div");
  head.className = "prResultsRow prResultsHead";
  head.innerHTML = `
    <div>Place</div>
    <div>Label No</div>
    <div>Horse Name</div>
    <div>Time</div>
    <div>Margin</div>
  `;
  pr_resultsGrid.appendChild(head);

  prResults.forEach((row, idx) => {
    const r = row || { place: String(idx + 1), label_no: "", horse_name: "", time: "", margin: "" };
    const placeNo = String(idx + 1);
    const placeValue = (r.place ?? "").toString().trim() || placeNo;

    const line = document.createElement("div");
    line.className = "prResultsRow";

    const placeCell = document.createElement("div");
    placeCell.className = "prResultsCell";
    const placeInput = document.createElement("input");
    placeInput.type = "text";
    placeInput.value = placeValue;
    placeInput.dataset.row = placeNo;
    placeInput.dataset.col = "place";
    placeInput.onblur = async () => {
      const next = prResults.map((x) => ({ ...x }));
      next[idx] = { ...next[idx], place: placeInput.value.trim() || placeNo };
      await setPreResults(next);
    };
    placeInput.onkeydown = async (e) => {
      if(e.key === "Enter"){
        e.preventDefault();
        e.stopPropagation();
        prFocus({ row: String(idx + 2), col: "place" });
        return;
      }
      if(e.key === "ArrowDown"){
        e.preventDefault();
        prFocus({ row: String(idx + 2), col: "place" });
        return;
      }
      if(e.key === "ArrowUp"){
        e.preventDefault();
        prFocus({ row: String(idx), col: "place" });
        return;
      }
      if(e.key === "ArrowRight"){
        e.preventDefault();
        prFocus({ row: placeNo, col: "label" });
      }
    };
    placeCell.appendChild(placeInput);

    const labelCell = document.createElement("div");
    labelCell.className = "prResultsCell";
    const labelInput = document.createElement("input");
    labelInput.type = "text";
    labelInput.value = r.label_no || "";
    labelInput.placeholder = "label_no";
    labelInput.dataset.row = placeNo;
    labelInput.dataset.col = "label";

    const updateRow = async (nextLabel, prevLabel, focusTarget) => {
      const clean = (nextLabel ?? "").toString().trim();
      if(clean){
        const dup = prResults.findIndex((x, i) => i !== idx && (x.label_no || "") === clean);
        if(dup >= 0){
          labelInput.classList.add("dup");
          labelInput.value = prevLabel || "";
          setTimeout(() => labelInput.classList.remove("dup"), 800);
          labelInput.focus();
          labelInput.select();
          return;
        }
      }

      const rr = runnerByLabel(clean);
      const cur = prResults[idx] || {};
      const next = prResults.map((x) => ({ ...x }));
      next[idx] = {
        place: (placeInput.value || placeNo).toString().trim() || placeNo,
        label_no: clean,
        horse_name: rr?.horse_name ? rr.horse_name : (clean ? "" : ""),
        time: (cur.time ?? "").toString().trim(),
        margin: (cur.margin ?? "").toString().trim()
      };
      prResults = next;
      labelInput.value = clean;
      nameText.textContent = next[idx].horse_name || "";
      renderPools();
      await savePreResults(prResults);
      if(focusTarget) prFocus(focusTarget);
    };

    labelInput.onblur = async () => {
      const prev = r.label_no || "";
      await updateRow(labelInput.value, prev);
    };
    labelInput.onkeydown = async (e) => {
      if(e.key === "Enter"){
        e.preventDefault();
        e.stopPropagation();
        const prev = r.label_no || "";
        await updateRow(labelInput.value, prev, { row: String(idx + 2), col: "label" });
        return;
      }
      if(e.key === "ArrowDown"){
        e.preventDefault();
        prFocus({ row: String(idx + 2), col: "label" });
        return;
      }
      if(e.key === "ArrowUp"){
        e.preventDefault();
        prFocus({ row: String(idx), col: "label" });
        return;
      }
      if(e.key === "ArrowRight"){
        e.preventDefault();
        prFocus({ row: placeNo, col: "time" });
        return;
      }
      if(e.key === "ArrowLeft"){
        e.preventDefault();
        prFocus({ row: placeNo, col: "place" });
      }
    };

    labelCell.appendChild(labelInput);

    const nameCell = document.createElement("div");
    nameCell.className = "prResultsCell";
    const nameText = document.createElement("div");
    nameText.className = "readonly";
    nameText.textContent = r.horse_name || "";
    nameCell.appendChild(nameText);

    const timeCell = document.createElement("div");
    timeCell.className = "prResultsCell";
    const timeInput = document.createElement("input");
    timeInput.type = "text";
    timeInput.placeholder = "0:00,00";
    timeInput.value = r.time || "";
    timeInput.dataset.row = placeNo;
    timeInput.dataset.col = "time";
    timeInput.onblur = async () => {
      const formatted = formatRaceTime(timeInput.value);
      timeInput.value = formatted;
      await savePreResultField(idx, { time: formatted });
    };
    timeInput.onkeydown = async (e) => {
      if(e.key === "Enter"){
        e.preventDefault();
        e.stopPropagation();
        const formatted = formatRaceTime(timeInput.value);
        timeInput.value = formatted;
        await savePreResultField(idx, { time: formatted });
        prFocus({ row: String(idx + 2), col: "time" });
        return;
      }
      if(e.key === "ArrowDown"){
        e.preventDefault();
        prFocus({ row: String(idx + 2), col: "time" });
        return;
      }
      if(e.key === "ArrowUp"){
        e.preventDefault();
        prFocus({ row: String(idx), col: "time" });
        return;
      }
      if(e.key === "ArrowRight"){
        e.preventDefault();
        prFocus({ row: placeNo, col: "margin" });
        return;
      }
      if(e.key === "ArrowLeft"){
        e.preventDefault();
        prFocus({ row: placeNo, col: "label" });
      }
    };
    timeCell.appendChild(timeInput);

    const marginCell = document.createElement("div");
    marginCell.className = "prResultsCell";
    const marginInput = document.createElement("input");
    marginInput.type = "text";
    marginInput.placeholder = "margin";
    marginInput.value = r.margin || "";
    if(idx === 0){
      marginInput.value = "";
      marginInput.placeholder = "-";
      marginInput.disabled = true;
    }
    marginInput.dataset.row = placeNo;
    marginInput.dataset.col = "margin";
    marginInput.onblur = async () => {
      await savePreResultField(idx, { margin: marginInput.value });
    };
    marginInput.onkeydown = async (e) => {
      if(e.key === "Enter"){
        e.preventDefault();
        e.stopPropagation();
        await savePreResultField(idx, { margin: marginInput.value });
        prFocus({ row: String(idx + 2), col: "margin" });
        return;
      }
      if(e.key === "ArrowDown"){
        e.preventDefault();
        prFocus({ row: String(idx + 2), col: "margin" });
        return;
      }
      if(e.key === "ArrowUp"){
        e.preventDefault();
        prFocus({ row: String(idx), col: "margin" });
        return;
      }
      if(e.key === "ArrowRight"){
        e.preventDefault();
        prFocus({ row: placeNo, col: "margin" });
        return;
      }
      if(e.key === "ArrowLeft"){
        e.preventDefault();
        prFocus({ row: placeNo, col: "time" });
      }
    };
    marginCell.appendChild(marginInput);

    line.appendChild(placeCell);
    line.appendChild(labelCell);
    line.appendChild(nameCell);
    line.appendChild(timeCell);
    line.appendChild(marginCell);
    pr_resultsGrid.appendChild(line);
  });

  if(prFocusTarget){
    const target = prFocusTarget;
    prFocusTarget = null;
    prFocus(target);
  }
}

function prFocus(target){
  if(!target || !pr_resultsGrid) return;
  const row = (target.row ?? "").toString();
  const col = (target.col ?? "").toString();
  const sel = `input[data-row="${row}"][data-col="${col}"]`;
  const el = pr_resultsGrid.querySelector(sel);
  if(el){
    el.focus();
    el.select();
  }
}

async function handleDrClear(){
  await setDuringRacePlacings(["","","",""]);
}

async function handleDrUnoffClear(){
  await setUnofficialPlacings(["","","",""]);
}

async function handlePrClear(){
  const total = runnersRows.filter(r => (r.status || "").toUpperCase() === "RUNNER").length;
  const next = [];
  for(let i = 1; i <= total; i++){
    next.push({ place: String(i), label_no: "", horse_name: "", time: "", margin: "" });
  }
  await setPreResults(next);
}

function downloadBlob(blob, filename){
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function rowsToCSV(rows){
  const headers = ["place","label_no","horse_name","time","margin"];
  const lines = [headers.join(",")];
  rows.forEach((r) => {
    const row = headers.map((h) => {
      const value = (r[h] ?? "").toString().replace(/"/g, '""');
      return `"${value}"`;
    });
    lines.push(row.join(","));
  });
  return lines.join("\n");
}

async function exportPreResultsCSV(){
  const res = await postJSON("/api/exports/pre_results_csv", {});
  if(res?.ok){
    alert(`Exported CSV: ${res.filename}\n${res.path}`);
    return;
  }
  alert("CSV export failed.");
}

async function exportPreResultsJPG(){
  if(typeof window.html2canvas !== "function"){
    alert("JPG export not available (html2canvas not loaded).");
    return;
  }

  const frame = document.createElement("iframe");
  frame.style.position = "fixed";
  frame.style.right = "-9999px";
  frame.style.bottom = "0";
  frame.style.width = "1920px";
  frame.style.height = "4000px";
  frame.style.border = "0";
  frame.src = "/pre_results?export=1&layout=full";
  document.body.appendChild(frame);

  await new Promise((resolve) => {
    frame.onload = () => resolve();
  });

  const doc = frame.contentDocument;
  const target = doc.getElementById("prResultsFull");
  const rowsViewport = doc.querySelector(".prFullRowsViewport");
  const rowsWrap = doc.getElementById("prRowsFull");
  if(!target){
    frame.remove();
    alert("Pre Results export failed (target not found).");
    return;
  }

  target.classList.add("is-visible");
  target.style.opacity = "1";
  target.style.transition = "none";
  target.style.animation = "none";

  let prevViewportHeight = "";
  let prevRowsTransform = "";
  if(rowsViewport && rowsWrap){
    prevViewportHeight = rowsViewport.style.height;
    prevRowsTransform = rowsWrap.style.transform;
    rowsWrap.style.transform = "translateY(0)";
    rowsViewport.style.height = `${rowsWrap.scrollHeight}px`;
  }

  await new Promise((resolve) => setTimeout(resolve, 300));

  const canvas = await window.html2canvas(target, { backgroundColor: "#000" });
  const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
  const res = await postJSON("/api/exports/pre_results_jpg", { data_url: dataUrl });
  if(rowsViewport && rowsWrap){
    rowsViewport.style.height = prevViewportHeight;
    rowsWrap.style.transform = prevRowsTransform;
  }
  frame.remove();
  if(res?.ok){
    alert(`Exported JPG: ${res.filename}\n${res.path}`);
    return;
  }
  alert("JPG export failed.");
}

function updatePlacingsVisibilityButtons(){
  const placeOn = !!stateCache?.dr_place_visible;
  if(dr_placeShow) dr_placeShow.classList.toggle("is-active", placeOn);
  if(dr_placeHide) dr_placeHide.classList.toggle("is-active", !placeOn);
}

async function handleDrTimerStart(){
  const s = await getJSON(STATE_URL);
  s.dr_timer_base_ms = 0;
  s.dr_timer_running = true;
  s.dr_timer_started_at = Date.now();
  await postJSON(STATE_URL, s);
}

function stopDrTimerInState(s){
  s.dr_timer_running = false;
  s.dr_timer_base_ms = 0;
  s.dr_timer_started_at = 0;
}

async function handleDrTimerStop(){
  const s = await getJSON(STATE_URL);
  stopDrTimerInState(s);
  await postJSON(STATE_URL, s);
}


/* ===========================
   META
=========================== */
async function loadMeta(){
  const d = await getJSON(META_URL);
  const row = d.row || {};

  meta_race_no.value = row.race_no || "";
  meta_race_title.value = row.race_title || "";
  meta_track.value = row.track || "";
  meta_distance.value = row.distance || "";
  meta_race_date.value = row.race_date || "";
  meta_race_time.value = row.race_time || "";

  updateCurrentRaceDisplay(row);
}

async function handleSaveMeta(silent){
  const row = {
    race_no: meta_race_no.value,
    race_title: meta_race_title.value,
    track: meta_track.value,
    distance: meta_distance.value,
    race_date: meta_race_date.value,
    race_time: meta_race_time.value
  };

  await postJSON(META_URL, { headers: Object.keys(row), row });
  updateCurrentRaceDisplay(row);
  if(!silent) alert("Meta saved");
}

function scheduleMetaSave(){
  if(metaSaveTimer) clearTimeout(metaSaveTimer);
  metaSaveTimer = setTimeout(() => {
    metaSaveTimer = null;
    handleSaveMeta(true);
  }, 300);
}

/* ===========================
   RUNNERS
=========================== */
async function loadRunners(){
  const d = await getJSON(RUNNERS_URL);

  // Force your desired column order in the UI:
  runnersHeaders = [...REQUIRED_HEADERS];

  // Merge rows with required headers
  let silkAutoFilled = false;
  runnersRows = (d.rows || []).map(r => {
    const row = ensureRowHasAllHeaders(r);
    normalizeRunnerNumberLikeFields(row);
    normalizeRunnerWeightFields(row);
    normalizeRunnerPanelFields(row);
    const before = (row.silk_png ?? "").toString().trim();
    maybeAutoSilk(row);
    if(!before && (row.silk_png ?? "").toString().trim()){
      silkAutoFilled = true;
    }
    return row;
  });

  renderRunners();
  renderDuringRaceGrid();
  renderWinnerButtons();
  renderUnofficialPlacingsGrid();
  renderPreResultsGrid();
  renderSelectionSets();

  // If user is currently on Parade tab, refresh buttons
  const paradeTab = document.getElementById("tab-parade");
  if (paradeTab && !paradeTab.classList.contains("hidden")) {
    loadParadeButtons();
  }

  if(silkAutoFilled){
    await handleSaveRunners();
  }
}

function renderRunners(){
  const t = document.getElementById("runnersTable");
  const thead = t.querySelector("thead");
  const tbody = t.querySelector("tbody");

  thead.innerHTML =
    "<tr>" +
    runnersHeaders.map(h => `<th>${h}</th>`).join("") +
    "<th>Actions</th>" +
    "</tr>";

  tbody.innerHTML = "";

  runnersRows.forEach((row, i) => {
    const tr = document.createElement("tr");

    runnersHeaders.forEach((h) => {
      const td = document.createElement("td");

      if (h === "status") {
        const sel = document.createElement("select");
        ["RUNNER", "EA", "SCR", ""].forEach(optVal => {
          const opt = document.createElement("option");
          opt.value = optVal;
          opt.textContent = optVal || "(blank)";
          if ((row[h] || "") === optVal) opt.selected = true;
          sel.appendChild(opt);
        });
        sel.onchange = () => row[h] = sel.value;
        sel.dataset.row = String(i);
        sel.dataset.col = String(runnersHeaders.indexOf(h));
        td.appendChild(sel);
      }
      else if (h === "jockey_changed") {
        const sel = document.createElement("select");
        ["", "YES", "NO"].forEach(optVal => {
          const opt = document.createElement("option");
          opt.value = optVal;
          opt.textContent = optVal || "(blank)";
          if ((row[h] || "") === optVal) opt.selected = true;
          sel.appendChild(opt);
        });
        sel.onchange = () => row[h] = sel.value;
        sel.dataset.row = String(i);
        sel.dataset.col = String(runnersHeaders.indexOf(h));
        td.appendChild(sel);
      }
      else {
        const inp = document.createElement("input");
        inp.value = formatRunnerPanelValue(h, row[h]);
        inp.oninput = () => {
          row[h] = inp.value;
          if(h === "horse_name"){
            maybeAutoSilk(row);
            renderRunners();
          }
        };
        if(h === "jockey_weight" || h === "stakes" || h === "prev_weight" || h === "current_weight"){
          inp.onblur = () => {
            if(h === "jockey_weight"){
              const raw = (inp.value ?? "").toString().trim();
              const m = raw.match(/^(\d+(?:\.\d+)?)$/);
              if(m){
                inp.value = raw.includes(".") ? raw : `${raw}.0`;
              }else{
                inp.value = raw;
              }
            }else{
              inp.value = stripTrailingDotZero(inp.value);
            }
            row[h] = inp.value;
          };
        }
        inp.dataset.row = String(i);
        inp.dataset.col = String(runnersHeaders.indexOf(h));
        inp.onkeydown = (e) => {
          if(e.key !== "Enter") return;
          e.preventDefault();
          const col = inp.dataset.col;
          const next = tbody.querySelector(`input[data-row="${i + 1}"][data-col="${col}"], select[data-row="${i + 1}"][data-col="${col}"]`);
          if(next){
            next.focus();
            next.select?.();
          }
        };
        td.appendChild(inp);
      }

      tr.appendChild(td);
    });

    const actions = document.createElement("td");

    const del = document.createElement("button");
    del.textContent = "Delete";
    del.className = "danger";
    del.onclick = () => {
      runnersRows.splice(i, 1);
      renderRunners();
    };

    actions.appendChild(del);
    tr.appendChild(actions);

    tbody.appendChild(tr);
  });
}

async function handleSaveRunners(){
  runnersRows.forEach(normalizeRunnerPanelFields);
  renderRunners();
  await postJSON(RUNNERS_URL, { headers: runnersHeaders, rows: runnersRows });
  alert("Runners saved");

  // Refresh parade buttons after save
  const paradeTab = document.getElementById("tab-parade");
  if (paradeTab && !paradeTab.classList.contains("hidden")) {
    loadParadeButtons();
  }
}

/* Add runner / EA */
function addRunnerRow(status){
  const row = {};
  runnersHeaders.forEach(h => row[h] = "");

  row.status = status;
  row.sort_no = String(runnersRows.length + 1);
  row.label_no = "";

  runnersRows.push(row);
  renderRunners();
}
function handleAddRunner(){ addRunnerRow("RUNNER"); }
function handleAddEA(){ addRunnerRow("EA"); }

/* Auto silk paths (kept as-is for your existing racecard workflow) */
function handleAutoSilkPaths(){
  let changed = 0;

  runnersRows.forEach(r => {
    const horse = (r.horse_name ?? "").toString();
    const file = safeSilkFileNameFromHorseName(horse);
    if (!file) return;

    const newPath = `assets/silks/${file}`;
    if ((r.silk_png || "") !== newPath) {
      r.silk_png = newPath;
      changed++;
    }
  });

  renderRunners();
  alert(`Auto silk paths done. Updated ${changed} row(s).`);
}

/* ===========================
   BEFORE RACE UI RENDERERS
=========================== */
function pill(label, onRemove){
  const d = document.createElement("div");
  d.className = "pill";

  const c = document.createElement("code");
  c.textContent = label;

  const x = document.createElement("button");
  x.className = "pillX";
  x.textContent = "X";
  x.onclick = onRemove;

  d.appendChild(c);
  d.appendChild(x);
  return d;
}


/* Late scratch list */
function renderLateScratchList(){
  if(!br_lateScratchList) return;
  br_lateScratchList.innerHTML = "";
  brLateScratchLabels.forEach((no, idx)=>{
    br_lateScratchList.appendChild(
      pill(no, ()=>{
        brLateScratchLabels.splice(idx,1);
        renderLateScratchList();
        scheduleBeforeRaceSave();
      })
    );
  });
}
function handleAddLateScratch(){
  const v = normalizeLabelNo(br_lateScratchAddInput.value);
  if(!v) return;
  brLateScratchLabels.push(v);
  br_lateScratchAddInput.value = "";
  renderLateScratchList();
  scheduleBeforeRaceSave();
}

/* Selection sets editor */
function renderSelectionSets(){
  if(!br_selSetsWrap) return;
  br_selSetsWrap.innerHTML = "";

  const labelToStatus = new Map(
    runnersRows.map(r => [(r.label_no ?? "").toString().trim(), (r.status ?? "").toString().trim().toUpperCase()])
  );

  brSelectionSets.forEach((set, idx)=>{
    const card = document.createElement("div");
    card.className = "setCard";

    const top = document.createElement("div");
    top.className = "setTop";

    const left = document.createElement("div");
    left.className = "setTopLeft";

    const enabled = document.createElement("input");
    enabled.type = "checkbox";
    enabled.checked = !!set.enabled;
    enabled.onchange = ()=> {
      set.enabled = enabled.checked;
      scheduleBeforeRaceSave();
    };

    const name = document.createElement("input");
    name.className = "setName";
    name.type = "text";
    name.placeholder = "Whoever";
    name.value = (set.name ?? "").toString();
    name.oninput = ()=> {
      set.name = name.value;
      scheduleBeforeRaceSave();
    };

    left.appendChild(enabled);
    left.appendChild(name);

    const right = document.createElement("div");
    right.className = "setTopRight";

    const err = document.createElement("div");
    err.className = "setErr";

    const del = document.createElement("button");
    del.className = "setDel";
    del.textContent = "Delete";
    del.onclick = ()=>{
      brSelectionSets.splice(idx,1);
      renderSelectionSets();
    };

    top.appendChild(left);
    right.appendChild(err);
    right.appendChild(del);
    top.appendChild(right);

    const grid = document.createElement("div");
    grid.className = "setGrid";

    const horses = Array.isArray(set.horses) ? set.horses : ["","","",""];
    set.horses = horses;

    const inputEls = [];
    const updateErrors = () => {
      const values = inputEls.map(i => (i.value ?? "").toString().trim()).filter(Boolean);
      const counts = new Map();
      values.forEach(v => counts.set(v, (counts.get(v) || 0) + 1));

      const errors = [];
      inputEls.forEach((inp) => {
        const v = (inp.value ?? "").toString().trim();
        const dup = v && counts.get(v) > 1;
        const status = v ? labelToStatus.get(v) : "";
        const scr = status && status.startsWith("SCR");
        inp.classList.toggle("setInputError", dup || scr);
        if(dup) errors.push(`Duplicate ${v}`);
        if(scr) errors.push(`SCR ${v}`);
      });

      if(errors.length){
        err.textContent = Array.from(new Set(errors)).join(" • ");
      }else{
        err.textContent = "";
      }
    };

    for(let i=0;i<4;i++){
      const lbl = document.createElement("div");
      lbl.textContent = `Horse ${i+1}`;

      const inp = document.createElement("input");
      inp.type = "text";
      inp.placeholder = "label_no";
      inp.value = horses[i] ?? "";
      inp.oninput = ()=> {
        set.horses[i] = normalizeLabelNo(inp.value);
        scheduleBeforeRaceSave();
        updateErrors();
      };
      inputEls.push(inp);

      grid.appendChild(lbl);
      grid.appendChild(inp);
    }
    updateErrors();

    card.appendChild(top);
    card.appendChild(grid);

    br_selSetsWrap.appendChild(card);
  });
}

function handleAddSelectionSet(){
  brSelectionSets.push({
    name: "",
    enabled: true,
    horses: ["","","",""]
  });
  renderSelectionSets();
}

/* ===========================
   PARADE CONTROLS
=========================== */
function updateParadeStatus(state){
  const elStatus = document.getElementById("paradeStatus");
  if(!elStatus) return;

  const visible = !!state.parade_visible;
  const idx = Number(state.parade_index ?? -1);

  const runner = idx >= 0 ? runnersRows
    .filter(r => (r.status || "").toUpperCase() === "RUNNER")
    .sort((a,b) => Number(a.sort_no) - Number(b.sort_no))[idx] : null;

  elStatus.textContent = visible
    ? `ON AIR${runner ? `: ${((runner.label_no ?? "").toString().trim() || "?")} ${(runner.horse_name ?? "").toString().trim()}` : ` (index ${idx})`}`
    : "OFF AIR";
}

function createParadePreviewButton(r, i, isActive){
  const b = document.createElement("button");
  b.type = "button";
  b.className = "parade-btn" + (isActive ? " active" : "");

  const middle = document.createElement("div");
  middle.className = "parade-btn-core";

  const num = document.createElement("div");
  num.className = "parade-no";
  num.textContent = (r.label_no || String(i + 1)).toString().trim();

  const silkWrap = document.createElement("div");
  silkWrap.className = "parade-silk-wrap";
  const silk = document.createElement("img");
  silk.className = "parade-silk";
  silk.alt = "";
  const rel = (r.silk_png || "").toString().replace(/^\/+/, "");
  silk.src = rel ? `/${rel}` : "";
  silkWrap.appendChild(silk);

  const name = document.createElement("div");
  name.className = "parade-name";
  name.textContent = (r.horse_name || "").toString().trim().toUpperCase() || "HORSE";

  middle.appendChild(num);
  middle.appendChild(silkWrap);
  middle.appendChild(name);
  b.appendChild(middle);
  return b;
}

async function loadParadeButtons(){
  if (!runnersRows.length) {
    await loadRunners();
  }

  const state = await getJSON(STATE_URL);
  const activeIndex = state.parade_index ?? -1;
  const isVisible = !!state.parade_visible;

  updateParadeStatus(state);

  const runners = runnersRows
    .filter(r => (r.status || "").toUpperCase() === "RUNNER")
    .sort((a,b) => Number(a.sort_no) - Number(b.sort_no));

  const box = document.getElementById("parade-buttons");
  box.innerHTML = "";

  runners.forEach((r, i) => {
    const b = createParadePreviewButton(r, i, isVisible && i === activeIndex);

    b.onclick = async () => {
      const s = await getJSON(STATE_URL);

      if (s.parade_visible && s.parade_index === i) {
        s.parade_visible = false;
      } else {
        s.parade_index = i;
        s.parade_visible = true;
      }

      await postJSON(STATE_URL, s);
      loadParadeButtons();
    };

    box.appendChild(b);
  });
}

async function handleHideParade(){
  const s = await getJSON(STATE_URL);
  s.parade_visible = false;
  await postJSON(STATE_URL, s);
  loadParadeButtons();
}

/* ===========================
   TABS
=========================== */
function setActiveTab(tabName){
  const btn = document.querySelector(`.tabBtn[data-tab="${tabName}"]`);
  const panel = document.getElementById(`tab-${tabName}`);
  if(!btn || !panel) return false;

  document.querySelectorAll(".tabBtn").forEach(x=>x.classList.remove("active"));
  document.querySelectorAll(".graphicsTab").forEach(x=>x.classList.add("hidden"));

  btn.classList.add("active");
  panel.classList.remove("hidden");
  localStorage.setItem("rstc_active_tab", tabName);

  if(tabName === "parade") loadParadeButtons();
  return true;
}

document.querySelectorAll(".tabBtn").forEach(b=>{
  b.onclick=()=> setActiveTab(b.dataset.tab);
});

/* ===========================
   WIRE UP
=========================== */
btnSaveState.onclick = () => handleSaveState(false);
btnOpenOverlay.onclick = () => window.open("/overlay", "_blank");
if(rc_show) rc_show.onclick = () => updateStatePatch({ rc_visible: true });
if(rc_hide) rc_hide.onclick = () => updateStatePatch({ rc_visible: false });

btnReloadMeta.onclick = loadMeta;
btnSaveMeta.onclick = () => handleSaveMeta(false);

if(autoLoop) autoLoop.onchange = scheduleRacecardSave;
if(secondsPerView) secondsPerView.oninput = scheduleRacecardSave;
if(showEA) showEA.onchange = scheduleRacecardSave;
if(announcementOn) announcementOn.onchange = scheduleRacecardSave;
if(announcementSpeed) announcementSpeed.oninput = scheduleRacecardSave;
if(announcementText) announcementText.oninput = scheduleRacecardSave;

if(meta_race_no) meta_race_no.oninput = scheduleMetaSave;
if(meta_race_title) meta_race_title.oninput = scheduleMetaSave;
if(meta_track) meta_track.oninput = scheduleMetaSave;
if(meta_distance) meta_distance.oninput = scheduleMetaSave;
if(meta_race_date) meta_race_date.oninput = scheduleMetaSave;
if(meta_race_time) meta_race_time.oninput = scheduleMetaSave;
if(meta_race_date && meta_race_time){
  meta_race_date.onkeydown = (e) => {
    if(e.key !== "Enter") return;
    e.preventDefault();
    meta_race_time.focus();
    meta_race_time.select();
  };
}

if(btnLoadPrepped) btnLoadPrepped.onclick = handleLoadPreppedRace;

btnReloadRunners.onclick = loadRunners;
btnSaveRunners.onclick = handleSaveRunners;

btnAddRunner.onclick = handleAddRunner;
btnAddEA.onclick = handleAddEA;

btnAutoSilkPaths.onclick = handleAutoSilkPaths;

announcementSpeed.oninput = () => {
  announcementSpeedVal.textContent = announcementSpeed.value;
};

if (paradeHideBtn) paradeHideBtn.onclick = handleHideParade;

// Enter key moves to the next input (skips checkboxes/range/buttons and textareas)
document.addEventListener("keydown", (e) => {
  if(e.key !== "Enter") return;
  if(e.defaultPrevented) return;
  const target = e.target;
  if(!target || target.tagName !== "INPUT") return;
  const type = (target.type || "").toLowerCase();
  if(["checkbox", "range", "button", "submit"].includes(type)) return;

  const inputs = Array.from(
    document.querySelectorAll('input:not([type="checkbox"]):not([type="range"]):not([type="button"]):not([type="submit"])')
  ).filter(el => !el.disabled && el.offsetParent !== null);

  const idx = inputs.indexOf(target);
  if(idx === -1) return;
  const next = inputs[idx + 1];
  if(!next) return;
  e.preventDefault();
  next.focus();
  next.select?.();
});

/* Before race wiring */
if(br_secondsPerView){
  br_secondsPerView.oninput = ()=> br_secondsPerViewVal.textContent = br_secondsPerView.value;
}
if(mtr_start_seconds){
  mtr_start_seconds.oninput = ()=> {
    if(mtr_start_secondsVal) mtr_start_secondsVal.textContent = formatCountdownSeconds(mtr_start_seconds.value);
    if(stateCache?.mtr_visible){
      scheduleMTRLiveCountdown(mtr_start_seconds.value);
    }else{
      scheduleBeforeRaceSave();
    }
  };
}
if(br_sponsorSeconds){
  br_sponsorSeconds.oninput = ()=> br_sponsorSecondsVal.textContent = br_sponsorSeconds.value;
}
if(br_announcementSpeed){
  br_announcementSpeed.oninput = ()=> br_announcementSpeedVal.textContent = br_announcementSpeed.value;
}

if(br_save) br_save.onclick = handleSaveBeforeRace;
if(br_open) br_open.onclick = () => window.open("/before_race", "_blank");
if(br_show) br_show.onclick = () => updateBeforeRaceStatePatch({ br_visible: true, br_runner_reset_at: Date.now() });
if(br_hide) br_hide.onclick = () => updateBeforeRaceStatePatch({
  br_visible: false,
  mtr_visible: false,
  mtr_start_seconds: 300,
  mtr_started_at: 0,
  br_announcementOn: false,
  br_sponsorOn: false,
  br_lateScratchOn: false
});

if(br_lateScratchAddBtn) br_lateScratchAddBtn.onclick = handleAddLateScratch;

if(br_selAddSet) br_selAddSet.onclick = handleAddSelectionSet;

if(br_sponsorShow) br_sponsorShow.onclick = () => updateBeforeRaceStatePatch({ br_sponsorOn: true, br_lateScratchOn: false });
if(br_sponsorHide) br_sponsorHide.onclick = () => updateBeforeRaceStatePatch({ br_sponsorOn: false });
if(br_lateShow) br_lateShow.onclick = () => updateBeforeRaceStatePatch({ br_lateScratchOn: true, br_sponsorOn: false });
if(br_lateHide) br_lateHide.onclick = () => updateBeforeRaceStatePatch({ br_lateScratchOn: false });
if(mtr_show) mtr_show.onclick = () => updateBeforeRaceStatePatch({
  mtr_visible: true,
  mtr_start_seconds: Math.max(0, Number(mtr_start_seconds?.value || 300)),
  mtr_started_at: Date.now()
});
if(mtr_hide) mtr_hide.onclick = () => updateBeforeRaceStatePatch({
  mtr_visible: false,
  mtr_start_seconds: 300,
  mtr_started_at: 0
});
if(mtr_minus_5) mtr_minus_5.onclick = () => adjustMTRLiveCountdown(-5);
if(mtr_plus_5) mtr_plus_5.onclick = () => adjustMTRLiveCountdown(5);
if(br_annShow) br_annShow.onclick = () => updateBeforeRaceStatePatch({ br_announcementOn: true });
if(br_annHide) br_annHide.onclick = () => updateBeforeRaceStatePatch({ br_announcementOn: false });

if(dr_save) dr_save.onclick = handleSaveDuringRace;
if(dr_open) dr_open.onclick = () => window.open("/during_race", "_blank");
if(dr_timerStart) dr_timerStart.onclick = handleDrTimerStart;
if(dr_timerStop) dr_timerStop.onclick = handleDrTimerStop;
if(dr_placeSave) dr_placeSave.onclick = savePlacings;
if(dr_placeClear) dr_placeClear.onclick = handleDrClear;
if(dr_unoffClear) dr_unoffClear.onclick = handleDrUnoffClear;
if(dr_placeShow) dr_placeShow.onclick = async () => {
  const s = await getJSON(STATE_URL);
  s.dr_place_visible = true;
  await postJSON(STATE_URL, s);
  stateCache = s;
  updatePlacingsVisibilityButtons();
};
if(dr_placeHide) dr_placeHide.onclick = async () => {
  const s = await getJSON(STATE_URL);
  s.dr_place_visible = false;
  s.dr_placings = ["","","",""];
  await postJSON(STATE_URL, s);
  stateCache = s;
  drPlacings = ["","","",""];
  renderDuringRaceGrid();
  updatePlacingsVisibilityButtons();
};
if(dr_unoffShow) dr_unoffShow.onclick = async () => {
  const s = await getJSON(STATE_URL);
  s.dr_unofficial_visible = true;
  s.dr_winner_visible = false;
  await postJSON(STATE_URL, s);
  stateCache = s;
  updateUnofficialVisibilityButtons();
  updateWinnerVisibilityButtons();
};
if(pr_unoffShow) pr_unoffShow.onclick = async () => {
  const s = await getJSON(STATE_URL);
  s.dr_unofficial_visible = true;
  s.dr_winner_visible = false;
  await postJSON(STATE_URL, s);
  stateCache = s;
  updateUnofficialVisibilityButtons();
  updateWinnerVisibilityButtons();
};
if(dr_unoffHide) dr_unoffHide.onclick = async () => {
  const s = await getJSON(STATE_URL);
  s.dr_unofficial_visible = false;
  await postJSON(STATE_URL, s);
  stateCache = s;
  updateUnofficialVisibilityButtons();
};
if(pr_unoffHide) pr_unoffHide.onclick = async () => {
  const s = await getJSON(STATE_URL);
  s.dr_unofficial_visible = false;
  await postJSON(STATE_URL, s);
  stateCache = s;
  updateUnofficialVisibilityButtons();
};
if(dr_winnerShow) dr_winnerShow.onclick = async () => {
  const s = await getJSON(STATE_URL);
  s.dr_winner_visible = true;
  s.dr_unofficial_visible = false;
  stopDrTimerInState(s);
  await postJSON(STATE_URL, s);
  stateCache = s;
  updateWinnerVisibilityButtons();
  updateUnofficialVisibilityButtons();
  updateWinnerPreview();
};
if(pr_winnerShow) pr_winnerShow.onclick = async () => {
  const s = await getJSON(STATE_URL);
  s.dr_winner_visible = true;
  s.dr_unofficial_visible = false;
  stopDrTimerInState(s);
  await postJSON(STATE_URL, s);
  stateCache = s;
  updateWinnerVisibilityButtons();
  updateUnofficialVisibilityButtons();
  updateWinnerPreview();
};
if(dr_winnerHide) dr_winnerHide.onclick = async () => {
  const s = await getJSON(STATE_URL);
  s.dr_winner_visible = false;
  await postJSON(STATE_URL, s);
  stateCache = s;
  updateWinnerVisibilityButtons();
};
if(pr_winnerHide) pr_winnerHide.onclick = async () => {
  const s = await getJSON(STATE_URL);
  s.dr_winner_visible = false;
  await postJSON(STATE_URL, s);
  stateCache = s;
  updateWinnerVisibilityButtons();
};
if(pr_clear) pr_clear.onclick = handlePrClear;
if(pr_show) pr_show.onclick = () => updateStatePatch(buildPreResultsVisibilityPatch("box"));
if(pr_show_full) pr_show_full.onclick = () => updateStatePatch(buildPreResultsVisibilityPatch("full"));
if(pr_hide) pr_hide.onclick = () => updateStatePatch(buildPreResultsVisibilityPatch("hide"));
if(pr_export_csv) pr_export_csv.onclick = exportPreResultsCSV;
if(pr_export_jpg) pr_export_jpg.onclick = exportPreResultsJPG;
if(or_meta_save) or_meta_save.onclick = saveOfficialResultsAll;
if(or_meta_load_current) or_meta_load_current.onclick = loadOfficialResultsFromCurrentRace;
if(or_open) or_open.onclick = () => window.open("/official_results", "_blank");
if(or_show) or_show.onclick = () => updateStatePatch({ or_visible: true });
if(or_hide) or_hide.onclick = () => updateStatePatch({ or_visible: false });
if(or_pool_add) or_pool_add.onclick = () => {
  orPools.push({ pool: "", combo: "", payout: "", carry_forward: "" });
  renderPools();
};
if(or_pool_clear) or_pool_clear.onclick = async () => {
  const ok = confirm("Clear all pools?");
  if(!ok) return;
  appendOfficialResultQuickNote(buildOfficialResultQuickNote());
  await handlePrClear();
  orPools = [
    { pool: "FCT", combo: "", payout: "", carry_forward: "" },
    { pool: "TRF", combo: "", payout: "", carry_forward: "" },
    { pool: "QAT", combo: "", payout: "", carry_forward: "" }
  ];
  renderPools();
  await savePools();
  if(or_meta_clear_status){
    or_meta_clear_status.value = "NOT CLEAR";
    renderClearStatusButtons("NOT CLEAR");
  }
  if(or_meta_scratchings) or_meta_scratchings.value = "";
  await saveResultsMeta();
};
if(or_notes_clear) or_notes_clear.onclick = () => {
  const ok = confirm("Clear all quick notes?");
  if(!ok) return;
  orQuickNotes = [];
  saveOfficialResultNotes();
  renderOfficialResultNotes();
};
if(tote_parse) tote_parse.onclick = () => handleToteIngest(false);
if(tote_ingest) tote_ingest.onclick = () => handleToteIngest(!!tote_apply?.checked);
if(tote_clear) tote_clear.onclick = () => {
  if(tote_sdl_input) tote_sdl_input.value = "";
  if(tote_output) tote_output.textContent = "(no SDL parsed)";
};

/* ===========================
   INIT
=========================== */
(async function init(){
  try{
    loadOfficialResultNotes();
    renderOfficialResultNotes();
    await loadPreppedRaceList();
    await loadState();
    await loadMeta();
    await loadRunners();
    await loadResults();
    await loadResultsMeta();
    await loadPools();
    const savedTab = localStorage.getItem("rstc_active_tab");
    if(savedTab){
      setActiveTab(savedTab);
    }
    setInterval(renderMTRPanelClock, 250);
  }catch(e){
    console.error("Panel init error:", e);
    alert("Panel failed to load. Check console.");
  }
})();
