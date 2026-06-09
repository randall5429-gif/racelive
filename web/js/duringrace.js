// web/js/duringrace.js

const STATE_URL = "/api/state";
const RUNNERS_URL = "/api/runners";

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const swTime = $("#swTime");
const drStopwatch = $("#drStopwatch");
const drPlacings = $("#drPlacings");
const drWinner = $("#drWinner");
const winnerNo = $("#winnerNo");
const winnerName = $("#winnerName");
const drUnofficial = $("#drUnofficial");

let runners = [];
let lastState = null;
let rafId = null;
let lastPlacings = ["", "", "", ""];
const fadeTimers = new Map();
const fadeMs = 180;
let winnerAnimating = false;
let lastWinnerOn = null;
let lastUnoffOn = null;

function setOn(el, on){
  if(!el) return;
  el.classList.toggle("is-hidden", !on);
}

function setPlacingsVisible(on){
  if(!drPlacings) return;
  if(on){
    drPlacings.classList.remove("is-hidden");
    // Force a reflow so the fade-in transition triggers reliably.
    void drPlacings.offsetHeight;
    requestAnimationFrame(() => drPlacings.classList.add("is-on"));
    return;
  }
  drPlacings.classList.remove("is-on");
  setTimeout(() => drPlacings.classList.add("is-hidden"), 220);
}

function setStopwatchVisible(on){
  if(!drStopwatch) return;
  if(on){
    drStopwatch.classList.remove("is-hidden");
    requestAnimationFrame(() => drStopwatch.classList.add("is-on"));
    return;
  }
  drStopwatch.classList.remove("is-on");
  setTimeout(() => drStopwatch.classList.add("is-hidden"), 220);
}

function setWinnerVisible(on){
  if(!drWinner) return;
  if(on){
    if(winnerAnimating) return;
    if(!drWinner.classList.contains("is-hidden") && drWinner.classList.contains("is-on")) return;
    drWinner.classList.remove("is-hide");
    drWinner.classList.remove("is-hidden");
    drWinner.classList.remove("is-on");
    winnerAnimating = true;
    requestAnimationFrame(() => {
      drWinner.classList.add("is-on");
      setTimeout(() => { winnerAnimating = false; }, 360);
    });
    return;
  }
  drWinner.classList.remove("is-on");
  drWinner.classList.add("is-hide");
  setTimeout(() => drWinner.classList.add("is-hidden"), 260);
}

function setUnofficialVisible(on){
  if(!drUnofficial) return;
  if(on){
    drUnofficial.classList.remove("is-hidden");
    drUnofficial.classList.remove("is-hide");
    drUnofficial.classList.remove("is-on");
    requestAnimationFrame(() => drUnofficial.classList.add("is-on"));
    return;
  }
  drUnofficial.classList.remove("is-on");
  drUnofficial.classList.add("is-hide");
  setTimeout(() => drUnofficial.classList.add("is-hidden"), 240);
}

async function getJSON(url){
  const r = await fetch(url);
  if(!r.ok) throw new Error(`${url} failed (${r.status})`);
  return r.json();
}

function formatTime(ms){
  const total = Math.max(0, Math.floor(ms));
  const minutes = Math.floor(total / 60000);
  const seconds = Math.floor((total % 60000) / 1000);
  const centis = Math.floor((total % 1000) / 10);
  return `${String(minutes).padStart(2,"0")}:${String(seconds).padStart(2,"0")},${String(centis).padStart(2,"0")}`;
}

function runnerByLabel(label){
  const target = (label ?? "").toString().trim();
  if(!target) return null;
  return runners.find(r => (r.label_no ?? "").toString().trim() === target) || null;
}

function setPlacingContent(card, label){
  const noEl = card.querySelector(".horseNo");
  const img = card.querySelector(".silkImg");

  if(!label){
    noEl.textContent = "";
    img.src = "/assets/silks/Empty.png";
    return;
  }

  noEl.textContent = label;
  const rr = runnerByLabel(label);
  if(rr?.silk_png){
    img.src = `/${rr.silk_png.replace(/^\//, "")}`;
  }else{
    img.src = "/assets/silks/Empty.png";
  }
}

function renderPlacings(list){
  const cards = $$(".placingCard");
  cards.forEach((card, idx) => {
    const label = (list[idx] ?? "").toString().trim();
    const prev = (lastPlacings[idx] ?? "").toString().trim();

    if(label === prev){
      setPlacingContent(card, label);
      return;
    }

    const row = card.querySelector(".placingRow");
    row && row.classList.add("is-fading");
    if(fadeTimers.has(card)) clearTimeout(fadeTimers.get(card));

    const t = setTimeout(() => {
      setPlacingContent(card, label);
      row && row.classList.remove("is-fading");
      fadeTimers.delete(card);
    }, fadeMs);

    fadeTimers.set(card, t);
  });

  lastPlacings = list.slice(0, 4);
}

async function loadRunners(){
  const d = await getJSON(RUNNERS_URL);
  const rows = Array.isArray(d.rows) ? d.rows : [];
  runners = rows.slice().sort((a,b)=> Number(a.sort_no||0) - Number(b.sort_no||0));
}

async function refresh(){
  const s = await getJSON(STATE_URL);
  lastState = s;

  const visible = !!s.dr_visible;
  const placingsVisible = !!s.dr_place_visible;
  const winnerVisible = !!s.dr_winner_visible;
  const unofficialVisible = !!s.dr_unofficial_visible;
  const running = !!s.dr_timer_running;
  setStopwatchVisible(visible && running);
  setPlacingsVisible(visible && placingsVisible);
  const winnerOn = visible && winnerVisible;
  if(lastWinnerOn === null || winnerOn !== lastWinnerOn){
    setWinnerVisible(winnerOn);
    lastWinnerOn = winnerOn;
  }
  const unoffOn = visible && unofficialVisible;
  if(lastUnoffOn === null || unoffOn !== lastUnoffOn){
    setUnofficialVisible(unoffOn);
    lastUnoffOn = unoffOn;
  }

  const list = Array.isArray(s.dr_placings) ? s.dr_placings : [];
  renderPlacings(list);

  const lbl = (s.dr_winner_label ?? "").toString().trim();
  if(winnerNo) winnerNo.textContent = lbl || "--";
  if(winnerName){
    const rr = runnerByLabel(lbl);
    winnerName.textContent = rr?.horse_name ? rr.horse_name : "-";
  }

  const u = Array.isArray(s.dr_unofficial_placings) ? s.dr_unofficial_placings : [];
  const unoff = Array.from($$(".unoffNo"));
  unoff.forEach((el, idx) => {
    const val = (u[idx] ?? "").toString().trim();
    el.textContent = val || "--";
  });
}

function tick(){
  if(!lastState){
    rafId = requestAnimationFrame(tick);
    return;
  }

  const base = Number(lastState.dr_timer_base_ms || 0);
  const running = !!lastState.dr_timer_running;
  const startedAt = Number(lastState.dr_timer_started_at || 0);
  const elapsed = running ? base + (Date.now() - startedAt) : base;

  if(swTime) swTime.textContent = formatTime(elapsed);
  rafId = requestAnimationFrame(tick);
}

(async function init(){
  try{
    await loadRunners();
    await refresh();

    setInterval(refresh, 200);
    setInterval(loadRunners, 2000);
    if(!rafId) rafId = requestAnimationFrame(tick);
  }catch(e){
    console.error("DuringRace init error:", e);
  }
})();
