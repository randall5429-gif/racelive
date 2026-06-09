// web/js/beforerace.js

const STATE_URL   = "/api/state";
const RUNNERS_URL = "/api/runners";
const META_URL    = "/api/meta";
const SPONSORS_URL = "/api/sponsors";

const $ = (id) => document.getElementById(id);

/* DOM */
const bottomBar   = $("bottomBar");

const sponsorBox  = $("sponsorBox");
const sponsorTitle= $("sponsorTitle");
const sponsorBody = $("sponsorBody");

const lateScratchBox  = $("lateScratchBox");
const lateScratchTitle= $("lateScratchTitle");
const lateScratchBody = $("lateScratchBody");

const selTitle    = $("selTitle");
const selLines    = $("selLines");

const clubLogo    = $("clubLogo");

const silkImg     = $("silkImg");
const silkNo      = $("silkNo");

const horseName   = $("horseName");
const horseGate   = $("horseGate");
const statForm    = $("statForm");
const statStarts  = $("statStarts");
const statWin     = $("statWin");
const statSecond  = $("statSecond");
const statThird   = $("statThird");
const statStakes  = $("statStakes");

const jotJockey   = $("jotJockey");
const jotStable   = $("jotStable");
const jotTrainer  = $("jotTrainer");

const mtrBox      = $("mtrBox");
const mtrTitle    = $("mtrTitle");
const mtrSub      = $("mtrSub");
const mtrTime     = $("mtrTime");

const annBox      = $("annBox");
const annInner    = document.querySelector(".annInner");
const annTrack    = $("annTrack");
const annText     = $("annText");
const annTextClone= $("annTextClone");

let lastAnnKey = "";
let lastAnnClipW = 0;

function preserveSpaces(str){
  // keep multi-space columns as actual visible spacing
  return str.replace(/ {2,}/g, s => "\u00A0".repeat(s.length));
}

function resetAnnouncementMarquee(){
  if(!annTrack) return;
  annTrack.classList.remove("marquee");
  annTrack.style.removeProperty("--annLoopDist");
  annTrack.style.removeProperty("--annDur");
  annTrack.style.removeProperty("--annGap");
  annTrack.style.transform = "translateX(0px)";
  lastAnnKey = "";
  lastAnnClipW = 0;
}

/* ✅ Fade targets */
if (selLines) selLines.classList.add("fadeSwap");

[
  silkImg, silkNo,
  horseName, horseGate,
  statForm, statStarts, statWin, statSecond, statThird, statStakes,
  jotJockey, jotStable, jotTrainer
].forEach(el => el && el.classList.add("fadeSwap"));

/* Data caches */
let metaRow = {};
let runners = []; // sorted by sort_no
let state = {};
let sponsorFiles = [];

/* timers */
let pollTimer = null;

let runnerLoopTimer = null;
let runnerIndex = 0;

let selectionLoopTimer = null;
let selectionIndex = 0;

let sponsorLoopTimer = null;
let sponsorIndex = 0;
let lastSponsorRenderedSrc = "";
let sponsorFadeCleanupTimer = null;

let mtrTickTimer = null;
let mtrRemaining = 300; // 5:00
let mtrFlashing = false;
let lastMTRStartSeconds = 300;
let lastMTRStartedAt = 0;
let lastRunnerResetAt = 0;

/* remember last loop settings so we can restart only when needed */
let lastRunnerLoopKey = "";
let lastSelLoopKey = "";
let lastSponsorLoopKey = "";

function revealSponsorImage(img){
  if(!img || img.dataset.fadeStarted === "1") return;
  img.dataset.fadeStarted = "1";

  // Force the browser to paint the new image at opacity 0 before fading it in.
  img.offsetWidth;
  requestAnimationFrame(() => {
    img.classList.add("is-visible");

    if(sponsorFadeCleanupTimer) clearTimeout(sponsorFadeCleanupTimer);
    sponsorFadeCleanupTimer = setTimeout(() => {
      sponsorFadeCleanupTimer = null;
      sponsorBody.querySelectorAll(".sponsorImg").forEach(node => {
        if(node !== img) node.remove();
      });
    }, 720);
  });
}

/* -------------------------
   Fade helpers
------------------------- */
function sleep(ms){ return new Promise(r => setTimeout(r, ms)); }

async function fadeSwap(elOrEls, renderFn){
  const els = Array.isArray(elOrEls) ? elOrEls : [elOrEls];
  const targets = els.filter(Boolean);

  targets.forEach(el => el.classList.add("fadeSwap"));

  // fade out
  targets.forEach(el => el.classList.add("is-fading"));
  await sleep(180);

  // render new content
  renderFn();

  // fade in
  await sleep(20);
  targets.forEach(el => el.classList.remove("is-fading"));
}

/* -------------------------
   Helpers
------------------------- */
async function getJSON(url){
  const r = await fetch(url);
  if(!r.ok) throw new Error(`${url} failed (${r.status})`);
  return r.json();
}

function toInt(v, def){
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : def;
}

function isScratched(r){
  const s = (r?.status ?? "").toString().trim().toUpperCase();
  return s === "SCR" || s === "SCRATCHED";
}

function safeFileStemFromHorseName(name){
  const raw = (name ?? "").toString().trim();
  if(!raw) return "";
  return raw
    .replace(/[\\\/:*?"<>|]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function formatMMSS(sec){
  sec = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(sec / 60)).padStart(2, "0");
  const ss = String(sec % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

function formatRMFromDigits(val){
  const s = (val ?? "").toString().trim();
  if(!s) return "—";
  const n = Number(s);
  if(!Number.isFinite(n)) return "—";
  const text = n.toLocaleString("en-US");
  return "RM" + text.replace(/\.0+$/, "");
}

function fitJotLines(){
  const lines = [
    jotJockey?.parentElement,
    jotStable?.parentElement,
    jotTrainer?.parentElement
  ].filter(Boolean);

  lines.forEach(line => {
    const cs = window.getComputedStyle(line);
    const base = parseFloat(cs.fontSize) || 24;
    let size = base;
    line.style.fontSize = `${base}px`;

    while(line.scrollWidth > line.clientWidth && size > 14){
      size -= 1;
      line.style.fontSize = `${size}px`;
    }
  });
}

function setOn(el, on){
  if(!el) return;
  el.classList.toggle("is-on", !!on);
  el.classList.toggle("is-hidden", !on);
}

function setBottomBarVisible(on){
  if(on){
    bottomBar.classList.add("is-on");
    bottomBar.classList.remove("is-hidden");
  }else{
    bottomBar.classList.remove("is-on");
    bottomBar.classList.add("is-hidden");
  }
}

/* Sponsor box: exit left when turning off */
function slideBoxLeft(el, on){
  if(!el) return;
  if(on){
    el.classList.remove("is-exit-left");
    setOn(el, true);
    return;
  }
  el.classList.add("is-exit-left");
  el.classList.remove("is-on");
  el.classList.add("is-hidden");
  setTimeout(()=> el.classList.remove("is-exit-left"), 420);
}

/* -------------------------
   Load data
------------------------- */
async function loadMeta(){
  const d = await getJSON(META_URL);
  metaRow = d.row || {};
}

async function loadRunners(){
  const d = await getJSON(RUNNERS_URL);
  const rows = d.rows || [];

  runners = rows.slice().sort((a,b)=>{
    const sa = Number(a.sort_no || 0);
    const sb = Number(b.sort_no || 0);
    return sa - sb;
  });

  if(runnerIndex >= runners.length) runnerIndex = 0;
}

async function loadState(){
  state = await getJSON(STATE_URL);
}

async function loadSponsors(){
  try{
    const d = await getJSON(SPONSORS_URL);
    const files = Array.isArray(d.files) ? d.files : [];
    sponsorFiles = files.map(x => (x ?? "").toString().trim()).filter(Boolean);
  }catch(e){
    sponsorFiles = [];
  }
}

/* -------------------------
   Render pieces
------------------------- */
function renderRunnerView(){
  if(!runners.length){
    silkNo.textContent = "—";
    horseName.textContent = "—";
    horseGate.textContent = "[—]";
    return;
  }

  const r = runners[Math.max(0, Math.min(runnerIndex, runners.length - 1))];
  const scr = isScratched(r);

  const lbl = (r.label_no ?? "").toString().trim() || "—";
  silkNo.textContent = lbl;

  // Silk: /assets/silks/<horse name>.png
  const stem = safeFileStemFromHorseName(r.horse_name);
  if(stem){
    silkImg.src = `/assets/silks/${encodeURIComponent(stem)}.png`;
    silkImg.style.opacity = "1";
  }else{
    silkImg.removeAttribute("src");
    silkImg.style.opacity = "0";
  }

  // Scratched rules
  if(scr){
    horseName.textContent = "SCRATCHED";
    horseName.classList.add("is-scr");
    horseGate.textContent = "[X]";

    statForm.textContent   = "X";
    statStarts.textContent = "X";
    statWin.textContent    = "X";
    statSecond.textContent = "X";
    statThird.textContent  = "X";
    statStakes.textContent = "X";

    jotJockey.textContent  = "X";
    jotJockey.classList.remove("is-change");
    jotStable.textContent  = "X";
    jotTrainer.textContent = "X";
    return;
  }

  horseName.textContent = (r.horse_name ?? "—").toString();
  horseName.classList.remove("is-scr");

  const gate = (r.gate_no ?? "").toString().trim();
  horseGate.textContent = `[${gate || "—"}]`;

  statForm.textContent   = (r.form ?? "—").toString();
  statStarts.textContent = (r.runs ?? "—").toString();
  statWin.textContent    = (r.wins ?? "—").toString();
  statSecond.textContent = (r.second ?? "—").toString();
  statThird.textContent  = (r.third ?? "—").toString();
  statStakes.textContent = formatRMFromDigits(r.stakes);

  // JOT: trainer defaults N/A if empty
  const jockey = (r.jockey ?? "").toString().trim() || "—";
  const jw = (r.jockey_weight ?? "").toString().trim();

  let w = "—";
  if(jw){
    const num = Number(jw);
    if(Number.isFinite(num)){
      w = (Math.round(num * 2) / 2).toFixed(1); // always .0 or .5
    }else{
      w = jw;
    }
  }

  jotJockey.textContent = `${jockey} (${w})`;

  // highlight if jockey_changed says YES / Y / TRUE / 1
  const jc = (r.jockey_changed ?? "").toString().trim().toUpperCase();
  const changed = (jc === "YES" || jc === "Y" || jc === "TRUE" || jc === "1");
  jotJockey.classList.toggle("is-change", changed);

  jotStable.textContent = (r.stable ?? "—").toString().trim() || "—";
  const tr = (r.trainer ?? "").toString().trim();
  jotTrainer.textContent = tr ? tr : "N/A";
  requestAnimationFrame(fitJotLines);
}

function resolveRunnerByLabel(labelNo){
  const target = (labelNo ?? "").toString().trim();
  if(!target) return null;
  return runners.find(r => (r.label_no ?? "").toString().trim() === target) || null;
}

function renderSelections(){
  const sets = Array.isArray(state.br_selection_sets) ? state.br_selection_sets : [];
  const enabled = sets.filter(s => {
    if(!s?.enabled) return false;
    const name = (s.name ?? "").toString().trim();
    return name.length > 0;
  });

  const activeSet = enabled.length
    ? enabled[Math.max(0, Math.min(selectionIndex, enabled.length - 1))]
    : null;

  const title = activeSet?.name ? `${activeSet.name} Selections` : "";
  selTitle.textContent = title;

  const horses = Array.isArray(activeSet?.horses) ? activeSet.horses : [];
  const four = [horses[0], horses[1], horses[2], horses[3]];

  selLines.innerHTML = "";
  for(const ln of four){
    const no = (ln ?? "").toString().trim();
    const row = document.createElement("div");
    row.className = "selLine";

    const left = document.createElement("div");
    left.className = "selNo";
    left.textContent = no ? `(${no})` : "(—)";

    const right = document.createElement("div");
    right.className = "selHorse";
    const rr = no ? resolveRunnerByLabel(no) : null;
    right.textContent = rr?.horse_name ? rr.horse_name : "—";

    row.appendChild(left);
    row.appendChild(right);
    selLines.appendChild(row);
  }
}

function renderSponsorOrLateScratch(){
  const lateOn = !!state.br_lateScratchOn;

  if(lateOn){
    lastSponsorRenderedSrc = "";
    if(sponsorFadeCleanupTimer) clearTimeout(sponsorFadeCleanupTimer);
    if(lateScratchTitle) lateScratchTitle.textContent = "Late Scratchings:";
    if(lateScratchBody) lateScratchBody.innerHTML = "";

    const labels = Array.isArray(state.br_lateScratchLabels) ? state.br_lateScratchLabels : [];
    const cleaned = labels.map(x => (x ?? "").toString().trim()).filter(Boolean);

    const wrap = document.createElement("div");
    wrap.className = "lateScratchLines";

    if(cleaned.length === 0){
      const line = document.createElement("div");
      line.textContent = "No Late Scratchings";
      wrap.appendChild(line);
    }else{
      for(const no of cleaned){
        const rr = resolveRunnerByLabel(no);
        const name = rr?.horse_name ? rr.horse_name : "—";
        const line = document.createElement("div");
        line.textContent = `${no} - ${name}`;
        wrap.appendChild(line);
      }
    }

    if(lateScratchBody) lateScratchBody.appendChild(wrap);
    return;
  }

  sponsorTitle.textContent = "Sponsors";

  const fallback = Array.isArray(state.br_sponsorLogos) ? state.br_sponsorLogos : [];
  const cleaned = (sponsorFiles.length ? sponsorFiles : fallback)
    .map(x => (x ?? "").toString().trim())
    .filter(Boolean);

  if(!cleaned.length){
    lastSponsorRenderedSrc = "";
    if(sponsorFadeCleanupTimer) clearTimeout(sponsorFadeCleanupTimer);
    sponsorBody.innerHTML = "";
    return;
  }

  const src = cleaned[Math.max(0, Math.min(sponsorIndex, cleaned.length - 1))];
  if(lastSponsorRenderedSrc === src && sponsorBody.querySelector(".sponsorImg")) return;

  const img = document.createElement("img");
  img.className = "sponsorImg";
  img.alt = "sponsor";
  img.dataset.src = src;
  img.addEventListener("load", () => revealSponsorImage(img), { once: true });
  img.addEventListener("error", () => revealSponsorImage(img), { once: true });
  img.src = `/assets/sponsors/${encodeURIComponent(src)}`;
  sponsorBody.appendChild(img);
  lastSponsorRenderedSrc = src;

  if(sponsorFadeCleanupTimer) clearTimeout(sponsorFadeCleanupTimer);
  if(img.complete) revealSponsorImage(img);
}

function renderCountdown(){
  const start = Math.max(0, toInt(state?.mtr_start_seconds, 300));
  const startedAt = Math.max(0, toInt(state?.mtr_started_at, 0));
  if(!!state?.mtr_visible && startedAt > 0){
    const elapsed = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
    mtrRemaining = Math.max(0, start - elapsed);
    mtrFlashing = elapsed >= start;
  }else{
    mtrRemaining = start;
    mtrFlashing = false;
  }

  const raceNo = (metaRow.race_no ?? "").toString().trim() || "—";
mtrTitle.innerHTML = `Minutes to<br>Race ${raceNo}`;
if(mtrSub) mtrSub.textContent = "Please Place your Bets early";

  mtrTime.textContent = formatMMSS(mtrRemaining);
  mtrTime.classList.toggle("is-flash", mtrFlashing);
}

function renderAnnouncement(){
  const on = !!state.br_announcementOn;
  const raw = (state.br_announcementText ?? "").toString();

  if(!on || !raw.trim()){
    resetAnnouncementMarquee();
    setOn(annBox, false);
    return;
  }

  const txt = preserveSpaces(raw);
  if(annText) annText.textContent = txt;
  if(annTextClone) annTextClone.textContent = txt;

  const sp = toInt(state.br_announcementSpeed, 140);
  const pxPerSec = Math.max(40, Math.min(600, sp));
  const keyNow = `${on}|${txt}|${pxPerSec}`;

  setOn(annBox, true);

  const clipW = (annInner?.clientWidth || annBox?.clientWidth || window.innerWidth);
  if(keyNow === lastAnnKey && clipW === lastAnnClipW) return;

  lastAnnKey = keyNow;
  lastAnnClipW = clipW;

  if(!annTrack || !annText) return;

  setTimeout(() => {
    annTrack.classList.remove("marquee");

    annTrack.style.animation = "none";
    annTrack.offsetHeight;
    annTrack.style.animation = "";

    const textW = annText.scrollWidth;
    const gap = Math.max(40, Math.floor(clipW * 0.12));
    const distance = textW + gap;
    const durationSec = Math.max(6, distance / pxPerSec);

    annTrack.style.setProperty("--annGap", `${gap}px`);
    annTrack.style.setProperty("--annLoopDist", `${distance}px`);
    annTrack.style.setProperty("--annDur", `${durationSec.toFixed(2)}s`);

    annTrack.classList.add("marquee");
  }, 0);
}


/* -------------------------
   Loops
------------------------- */
function stopRunnerLoop(){
  if(runnerLoopTimer){ clearInterval(runnerLoopTimer); runnerLoopTimer = null; }
}
function startRunnerLoopIfNeeded(){
  const visible = !!state.br_visible;
  const auto = (state.br_autoLoop ?? true) === true;
  const sec = Math.max(2, toInt(state.br_secondsPerView, 8));

  const key = `${visible}|${auto}|${sec}|${runners.length}`;
  if(key === lastRunnerLoopKey) return;
  lastRunnerLoopKey = key;

  stopRunnerLoop();
  if(!visible || !auto || runners.length <= 1) return;

  runnerLoopTimer = setInterval(async ()=>{
    runnerIndex = (runnerIndex + 1) % runners.length;

    await fadeSwap(
      [
        silkImg, silkNo,
        horseName, horseGate,
        statForm, statStarts, statWin, statSecond, statThird, statStakes,
        jotJockey, jotStable, jotTrainer
      ],
      renderRunnerView
    );
  }, sec * 1000);
}

function stopSelectionLoop(){
  if(selectionLoopTimer){ clearInterval(selectionLoopTimer); selectionLoopTimer = null; }
}
function startSelectionLoopIfNeeded(){
  const visible = !!state.br_visible;
  const sets = Array.isArray(state.br_selection_sets) ? state.br_selection_sets : [];
  const enabled = sets.filter(s => !!s?.enabled);

  const sec = Math.max(2, toInt(state.br_selectionSeconds, 8));

  const key = `${visible}|${sec}|${enabled.length}`;
  if(key === lastSelLoopKey) return;
  lastSelLoopKey = key;

  stopSelectionLoop();

  selectionIndex = Math.min(selectionIndex, Math.max(0, enabled.length - 1));
  renderSelections();

  if(!visible || enabled.length <= 1) return;

  selectionLoopTimer = setInterval(async ()=>{
    selectionIndex = (selectionIndex + 1) % enabled.length;
    await fadeSwap(selLines, renderSelections);
  }, sec * 1000);
}

function stopSponsorLoop(){
  if(sponsorLoopTimer){ clearInterval(sponsorLoopTimer); sponsorLoopTimer = null; }
}
function startSponsorLoopIfNeeded(){
  const lateOn = !!state.br_lateScratchOn;
  const on = !!state.br_sponsorOn && !lateOn;

  const logos = sponsorFiles.length ? sponsorFiles : (Array.isArray(state.br_sponsorLogos) ? state.br_sponsorLogos : []);
  const sec = Math.max(2, toInt(state.br_sponsorSeconds, 6));

  const key = `${on}|${sec}|${logos.length}|${lateOn}`;
  if(key === lastSponsorLoopKey) return;
  lastSponsorLoopKey = key;

  stopSponsorLoop();

  sponsorIndex = Math.min(sponsorIndex, Math.max(0, logos.length - 1));
  renderSponsorOrLateScratch();

  if(!on || logos.length <= 1) return;

  sponsorLoopTimer = setInterval(()=>{
    sponsorIndex = (sponsorIndex + 1) % logos.length;
    renderSponsorOrLateScratch();
  }, sec * 1000);
}

/* -------------------------
   MTR timer
------------------------- */
function stopMTR(){
  if(mtrTickTimer){ clearInterval(mtrTickTimer); mtrTickTimer = null; }
  lastMTRStartSeconds = Math.max(0, toInt(state?.mtr_start_seconds, 300));
  lastMTRStartedAt = Math.max(0, toInt(state?.mtr_started_at, 0));
  renderCountdown();
}

function startMTR(){
  stopMTR();
  lastMTRStartSeconds = Math.max(0, toInt(state?.mtr_start_seconds, 300));
  lastMTRStartedAt = Math.max(0, toInt(state?.mtr_started_at, 0));
  renderCountdown();

  mtrTickTimer = setInterval(()=>{
    renderCountdown();
  }, 250);
}

/* -------------------------
   Apply visibility
------------------------- */
function applyVisibility(){
  setBottomBarVisible(!!state.br_visible);

  const nextRunnerResetAt = Math.max(0, toInt(state?.br_runner_reset_at, 0));
  if(nextRunnerResetAt !== lastRunnerResetAt){
    lastRunnerResetAt = nextRunnerResetAt;
    runnerIndex = 0;
    renderRunnerView();
  }

  setOn(mtrBox, !!state.mtr_visible);
  if(!!state.mtr_visible){
    const nextStart = Math.max(0, toInt(state?.mtr_start_seconds, 300));
    const nextStartedAt = Math.max(0, toInt(state?.mtr_started_at, 0));
    if(!mtrTickTimer || nextStart !== lastMTRStartSeconds || nextStartedAt !== lastMTRStartedAt) startMTR();
  }else{
    stopMTR();
  }

  renderAnnouncement();

  const showSponsor = !!state.br_sponsorOn && !state.br_lateScratchOn;
  const showLate = !!state.br_lateScratchOn;

  slideBoxLeft(sponsorBox, showSponsor);
  slideBoxLeft(lateScratchBox, showLate);
}

/* -------------------------
   Refresh
------------------------- */
async function refreshAll(){
  await loadSponsors();
  await loadState();
  applyVisibility();

  renderSelections();
  renderSponsorOrLateScratch();
  renderRunnerView();
  renderCountdown();

  startRunnerLoopIfNeeded();
  startSelectionLoopIfNeeded();
  startSponsorLoopIfNeeded();

  clubLogo.src = "/assets/logo.png";
}

/* -------------------------
   Init
------------------------- */
async function init(){
  try{
    await loadMeta();
    await loadRunners();
    await refreshAll();

    pollTimer = setInterval(async ()=>{
      try{
        await loadState();
        applyVisibility();

        renderSelections();
        renderSponsorOrLateScratch();
        renderRunnerView();
        renderAnnouncement();
        renderCountdown();

        startRunnerLoopIfNeeded();
        startSelectionLoopIfNeeded();
        startSponsorLoopIfNeeded();
      }catch(e){
        console.error("State poll error:", e);
      }
    }, 350);

    setInterval(async ()=>{
      try{
        await loadMeta();
        await loadRunners();
      }catch(e){
        console.error("Meta/runners refresh error:", e);
      }
    }, 2000);

    setInterval(async ()=>{
      try{
        await loadSponsors();
      }catch(e){
        console.error("Sponsors refresh error:", e);
      }
    }, 5000);

  }catch(e){
    console.error("BeforeRace init error:", e);
  }
}

init();
