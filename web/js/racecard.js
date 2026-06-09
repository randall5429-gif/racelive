// web/js/racecard.js

const META_URL = "/data/race_meta.csv";
const RUNNERS_URL = "/data/race_runners.csv";
const STATE_URL = "/api/state";

let meta = null;
let runners = [];
let state = null;

let pageIndex = 0;     // which 4-row chunk
let viewIsA = true;    // true=Page1, false=Page2
let timer = null;

/* For stable marquee (avoid re-start every poll tick) */
let lastAnnKey = "";
let lastAnnClipW = 0;
const wrap = document.getElementById("wrap");

function applyRacecardVisibility(){
  if(!wrap) return;
  wrap.classList.toggle("is-hidden", state && state.rc_visible === false);
}

/* -----------------------
   CSV (simple, auto-detect tab/comma; strips UTF-8 BOM)
------------------------ */
function parseCSV(text) {
  const clean = (text || "")
    .replace(/\r/g, "")
    .replace(/^\uFEFF/, "") // strip BOM if present
    .trim();

  if (!clean) return [];
  const lines = clean.split("\n").filter(Boolean);
  if (lines.length < 2) return [];

  const headerLine = lines[0];
  const delim = (headerLine.includes("\t") && headerLine.split("\t").length > headerLine.split(",").length)
    ? "\t"
    : ",";

  const headers = headerLine.split(delim).map(h => h.trim());

  return lines.slice(1).map(line => {
    const cols = line.split(delim);
    const row = {};
    headers.forEach((h, i) => row[h] = (cols[i] ?? "").trim());
    return row;
  });
}

async function fetchText(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return res.text();
}

/* -----------------------
   Auto-fit text
------------------------ */
function fitText(el, maxPx, minPx){
  if (!el) return;
  el.style.fontSize = maxPx + "px";
  el.offsetHeight; // force layout
  while (el.scrollWidth > el.clientWidth && parseFloat(el.style.fontSize) > minPx) {
    el.style.fontSize = (parseFloat(el.style.fontSize) - 1) + "px";
  }
}

/* -----------------------
   Weight formatting
------------------------ */
function fmtJockeyWeight(v){
  const s = (v ?? "").toString().trim();
  if (!s) return "";
  const n = Number(s);
  if (!Number.isFinite(n)) return s;
  return n.toFixed(1);
}

function fmtHorseWeight(v){
  const s = (v ?? "").toString().trim();
  if (!s) return "";
  return s.replace(/\.0+$/, "");
}

function stripTrailingDotZero(v){
  const s = (v ?? "").toString().trim();
  if (!s) return "";
  return s.replace(/\.0+$/, "");
}

function normalizeRunnerNumberLikeFields(row){
  if(!row || typeof row !== "object") return row;
  row.sort_no = stripTrailingDotZero(row.sort_no);
  row.label_no = stripTrailingDotZero(row.label_no);
  row.gate_no = stripTrailingDotZero(row.gate_no);
  return row;
}

/* -----------------------
   Header title split (Line1 + (Line2))
------------------------ */
function splitTitle(title){
  const t = (title || "").trim();
  const m = t.match(/^(.*?)(\s*\(.*\))\s*$/);
  if (m) return { line1: m[1].trim(), line2: m[2].trim() };
  return { line1: t, line2: "" };
}

function renderHeader() {
  if (!meta) return;

  // LEFT
  const raceNo = (meta.race_no ?? "").trim();
  document.getElementById("raceNo").textContent = raceNo ? `RACE ${raceNo}` : "RACE";

  const { line1, line2 } = splitTitle(meta.race_title ?? "");
  const l1 = document.getElementById("raceTitleLine1");
  const l2 = document.getElementById("raceTitleLine2");

  l1.textContent = line1 || "";
  l2.textContent = line2 || "";

  fitText(l1, 58, 34);
  fitText(l2, 46, 26);

  // RIGHT (2 lines)
  const track = (meta.track ?? "").trim();
  const dist  = (meta.distance ?? "").trim();
  const date  = (meta.race_date ?? "").trim();
  const time  = (meta.race_time ?? "").trim();

  const r1 = document.getElementById("raceMetaLine1");
  const r2 = document.getElementById("raceMetaLine2");

  r1.textContent = `${track} ${dist}`.trim();
  r2.textContent = `${date} ${time}`.trim();

  fitText(r1, 46, 30);
  fitText(r2, 40, 28);
}

/* -----------------------
   Announcement (fade + stable marquee + preserves spaces)
   Uses state.announcementSpeed (pixels per second), default 140
------------------------ */
function renderAnnouncement() {
  const box = document.getElementById("announcement");
  const clip = document.getElementById("announcementClip");
  const track = document.getElementById("announcementTrack");
  const textEl = document.getElementById("announcementText");
  const cloneEl = document.getElementById("announcementTextClone");

  const on = !!state?.announcementOn;
  const txt = (state?.announcementText ?? ""); // DO NOT trim (preserve spaces)

  // Fade on/off
  if (on && txt.length) {
    box.classList.add("on");
    box.classList.remove("off");
  } else {
    box.classList.add("off");
    box.classList.remove("on");

    // stop marquee when off
    track.classList.remove("marquee");
    track.style.removeProperty("--annLoopDist");
    track.style.removeProperty("--annDur");
    track.style.removeProperty("--annGap");
    track.style.transform = "translateX(0px)";

    lastAnnKey = "";
    lastAnnClipW = 0;
    textEl.textContent = "";
    cloneEl.textContent = "";
    return;
  }

  // Always update text
  textEl.textContent = txt;
  cloneEl.textContent = txt;

  const clipWNow = clip.clientWidth;

  // include speed in the key so slider changes rebuild immediately
  const pxPerSec = Number(state?.announcementSpeed || 140);
  const keyNow = `${on}|${txt}|${pxPerSec}`;

  if (keyNow === lastAnnKey && clipWNow === lastAnnClipW) return;

  lastAnnKey = keyNow;
  lastAnnClipW = clipWNow;

  // Layout tick
  setTimeout(() => {
    track.classList.remove("marquee");

    // hard reset animation
    track.style.animation = "none";
    track.offsetHeight;
    track.style.animation = "";

    const clipW = clip.clientWidth;
    const textW = textEl.scrollWidth;

    const safeSpeed = Math.max(20, pxPerSec);
    const gap = Math.max(40, Math.floor(clipW * 0.12));
    const distance = textW + gap;
    const durationSec = Math.max(6, distance / safeSpeed);

    track.style.setProperty("--annGap", `${gap}px`);
    track.style.setProperty("--annLoopDist", `${distance}px`);
    track.style.setProperty("--annDur", `${durationSec.toFixed(2)}s`);

    track.classList.add("marquee");
  }, 0);
}

/* -----------------------
   Runners selection + paging
------------------------ */
function visibleRows() {
  const showEA = !!state?.showEA;

  const rows = runners.filter(r => {
    const st = (r.status || "").toUpperCase();
    if (st === "EA") return showEA;
    return st === "RUNNER" || st === "SCR";
  });

  rows.sort((a, b) => Number(a.sort_no || 0) - Number(b.sort_no || 0));
  return rows;
}

function chunk4(rows) {
  const out = [];
  for (let i = 0; i < rows.length; i += 4) out.push(rows.slice(i, i + 4));
  return out.length ? out : [[]];
}

function setColumnHeaders() {
  const mid = document.getElementById("midH1");
  const jkyH = document.getElementById("jkyH");
  const end = document.getElementById("endH1");

  if (viewIsA) {
    mid.textContent = "RTG";
    jkyH.textContent = "JOCKEY";
    end.textContent = "J'WGT";
  } else {
    mid.textContent = "LAST RACE";
    jkyH.textContent = "PREV H'WGT";
    end.textContent = "CURRENT H'WGT";
  }
}

/* -----------------------
   Row builder
------------------------ */
function isJockeyChangedFlag(v){
  const s = (v ?? "").toString().trim().toUpperCase();
  return ["1","Y","YES","TRUE","T","ON"].includes(s);
}

function makeRow(r, viewA) {
  const st = (r.status || "").toUpperCase();
  const isSCR = st === "SCR";

  const row = document.createElement("div");
  row.className = "row" + (isSCR ? " scr" : "");

  // Number
  const num = document.createElement("div");
  num.className = "numBox";
  num.textContent = (r.label_no || "").trim();
  row.appendChild(num);

  // Silk (or spacer when SCR)
  if (!isSCR) {
    const img = document.createElement("img");
    img.className = "silk";
    const rel = (r.silk_png || "").replace(/^\/+/, "");
    img.src = rel ? ("/" + rel) : "";
    img.alt = "";
    row.appendChild(img);
  } else {
    const spacer = document.createElement("div");
    spacer.className = "silkSpacer";
    row.appendChild(spacer);
  }

  // Name
  const name = document.createElement("div");
  name.className = "name";
  name.textContent = isSCR ? "SCRATCHED" : (r.horse_name || "");
  row.appendChild(name);

  // Columns
  const mid = document.createElement("div");
  mid.className = "mid";

  const jky = document.createElement("div");
  jky.className = "jky";

  const end = document.createElement("div");
  end.className = "end";

  // highlight ONLY jockey cell on Page A
  if (viewA && isJockeyChangedFlag(r.jockey_changed)) {
    jky.classList.add("isJkyChanged");
  }

  if (isSCR) {
    mid.textContent = "";
    jky.textContent = "";
    end.textContent = "";
  } else if (viewA) {
    mid.textContent = r.rating || "";
    jky.textContent = r.jockey || "";
    end.textContent = fmtJockeyWeight(r.jockey_weight);
  } else {
    mid.textContent = r.last_race || "";
    jky.textContent = fmtHorseWeight(r.prev_weight);
    end.textContent = fmtHorseWeight(r.current_weight);
  }

  row.appendChild(mid);
  row.appendChild(jky);
  row.appendChild(end);

  // Auto-fit text
  fitText(name, 42, 26);

  if (!isSCR) {
    if (viewA) {
      fitText(mid, 46, 30);
      fitText(jky, 44, 26);
      fitText(end, 46, 30);
    } else {
      fitText(mid, 38, 22);
      fitText(jky, 42, 26);
      fitText(end, 42, 26);
    }
  }

  return row;
}

function renderChunkInto(container, chunk, viewA) {
  container.innerHTML = "";
  chunk.forEach(r => container.appendChild(makeRow(r, viewA)));
}

function renderCurrentView() {
  const rows = visibleRows();
  const pages = chunk4(rows);
  if (pageIndex >= pages.length) pageIndex = 0;

  setColumnHeaders();

  const chunk = pages[pageIndex];

  const pageA = document.querySelector("#pageA .rows");
  const pageB = document.querySelector("#pageB .rows");

  renderChunkInto(pageA, chunk, true);
  renderChunkInto(pageB, chunk, false);

  document.getElementById("pageA").classList.toggle("show", viewIsA);
  document.getElementById("pageB").classList.toggle("show", !viewIsA);
}

/* -----------------------
   Loop logic
------------------------ */
function advance() {
  if (viewIsA) {
    viewIsA = false;
  } else {
    viewIsA = true;
    pageIndex += 1;
  }
  renderCurrentView();
}

function restartLoop() {
  if (timer) clearInterval(timer);
  if (!state?.autoLoop) return;

  const secs = Number(state.secondsPerView || 8);
  const ms = Math.max(2, secs) * 1000;
  timer = setInterval(advance, ms);
}

/* -----------------------
   CSV refresh (no timer reset)
------------------------ */
async function refreshCSV() {
  try {
    const t = Date.now();
    const [mText, rText] = await Promise.all([
      fetchText(`${META_URL}?t=${t}`),
      fetchText(`${RUNNERS_URL}?t=${t}`)
    ]);

    meta = parseCSV(mText)[0] ?? null;
    runners = parseCSV(rText).map(normalizeRunnerNumberLikeFields);

    renderHeader();
    renderCurrentView();
  } catch (e) {
    console.error(e);
  }
}

/* -----------------------
   State polling
------------------------ */
async function pollState() {
  try {
    const s = await fetch(`${STATE_URL}?t=${Date.now()}`).then(r => r.json());

    const loopChanged =
      !state ||
      s.autoLoop !== state.autoLoop ||
      Number(s.secondsPerView || 0) !== Number(state.secondsPerView || 0);

    state = s;

    renderAnnouncement();
    renderCurrentView();
    applyRacecardVisibility();

    if (loopChanged) restartLoop();
  } catch {
    // ignore transient errors
  }
  setTimeout(pollState, 1000);
}

/* -----------------------
   Init
------------------------ */
(async function init(){
  try {
    state = await fetch(`${STATE_URL}?t=${Date.now()}`).then(r => r.json());
  } catch {
    state = { autoLoop:true, secondsPerView:8, showEA:false, announcementOn:false, announcementText:"", announcementSpeed:140 };
  }

  await refreshCSV();
  renderAnnouncement();
  applyRacecardVisibility();
  restartLoop();

  setInterval(refreshCSV, 3000);
  pollState();
})();
