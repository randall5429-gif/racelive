// web/js/official_results.js

const STATE_URL = "/api/state";
const RESULTS_URL = "/api/results";
const RESULTS_META_URL = "/api/results_meta";
const POOLS_URL = "/api/pools";

const orResults = document.getElementById("orResults");
const orRows = document.getElementById("orRows");
const orPoolsList = document.getElementById("orPoolsList");
const orWinningTime = document.getElementById("orWinningTime");
const orHeaderLeft = document.getElementById("orHeaderLeft");
const orRaceTitle = document.getElementById("orRaceTitle");
const orRaceNo = document.getElementById("orRaceNo");
const orScratchingsText = document.getElementById("orScratchingsText");
let clearStatusText = "NOT CLEAR";
let clearStatusIsClear = false;
let clearStatusInit = false;
let clearStatusAnimating = false;

function setOn(el, on){
  if(!el) return;
  el.classList.toggle("is-hidden", !on);
}

async function getJSON(url){
  const r = await fetch(url);
  if(!r.ok) throw new Error(`${url} failed (${r.status})`);
  return r.json();
}

function toBool(val){
  return ["1","true","yes","y","on"].includes((val ?? "").toString().trim().toLowerCase());
}

function stripBracketedText(v){
  const s = (v ?? "").toString().trim();
  if(!s) return "";
  return s.replace(/\s*\([^)]*\)\s*/g, " ").replace(/\s+/g, " ").trim();
}

function formatRM(value){
  const raw = (value ?? "").toString().trim();
  if(!raw) return "";
  const num = Number(raw.replace(/[^0-9.]/g, ""));
  if(Number.isNaN(num)) return raw;
  const text = num.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `RM${text.replace(/\.00$/, "")}`;
}

function normalizeResults(rows){
  const cleaned = Array.isArray(rows) ? rows : [];
  const out = [];
  cleaned.forEach((row, idx) => {
    if(!row || typeof row !== "object") return;
    const place = (row.place ?? "").toString().trim() || String(idx + 1);
    out.push({
      place,
      label_no: (row.label_no ?? "").toString().trim(),
      horse_name: (row.horse_name ?? "").toString().trim(),
      time: (row.time ?? "").toString().trim(),
      margin: (row.margin ?? "").toString().trim()
    });
  });
  out.sort((a,b) => Number(a.place || 0) - Number(b.place || 0));
  return out;
}

function toOrdinal(value){
  const num = Number(String(value).replace(/[^0-9]/g, ""));
  if(!Number.isFinite(num) || num <= 0) return value;
  const mod100 = num % 100;
  if(mod100 >= 11 && mod100 <= 13) return `${num}th`;
  switch(num % 10){
    case 1: return `${num}st`;
    case 2: return `${num}nd`;
    case 3: return `${num}rd`;
    default: return `${num}th`;
  }
}

function renderRows(rows){
  if(!orRows) return;
  orRows.innerHTML = "";
  const list = normalizeResults(rows).slice(0, 4);
  list.forEach((row, idx) => {
    const line = document.createElement("div");
    line.className = "orRow";
    const margin = row.place === "1" ? "" : (row.margin || "-");
    const time = idx === 0 ? (row.time || "-") : "";
    line.innerHTML = `
      <div class="orCell orCellPos">${toOrdinal(row.place || "-")}</div>
      <div class="orCell orCellHorse">
        <span class="orHorseNo">${row.label_no || "--"}</span>
        <span class="orHorseName">${row.horse_name || "-"}</span>
      </div>
      <div class="orCell orCellMargin">${margin}</div>
      <div class="orCell orCellTime">
        <div>${time}</div>
      </div>
    `;
    orRows.appendChild(line);
  });
}

function renderPools(rows){
  if(!orPoolsList) return;
  orPoolsList.innerHTML = "";
  const list = Array.isArray(rows) ? rows : [];
  list.forEach((row) => {
    if(!row || typeof row !== "object") return;
    const pool = (row.pool ?? "").toString().trim();
    const combo = (row.combo ?? "").toString().trim();
    const comboDisplay = combo ? combo.replace(/\s*-\s*/g, " - ") : "";
    const payout = (row.payout ?? "").toString().trim();
    const carry = toBool(row.carry_forward);
    if(!pool && !combo && !payout) return;

    const line = document.createElement("div");
    line.className = "orPoolRow";
    line.innerHTML = `
      <div class="orPoolName">${pool || "-"}</div>
      <div class="orPoolCombo">${carry ? "<span class='orPoolCarry'>C/F</span>" : (comboDisplay || "-")}</div>
      <div class="orPoolPayout${carry ? " is-carry" : ""}">${formatRM(payout) || "-"}</div>
    `;
    orPoolsList.appendChild(line);
  });
}

function renderScratchings(text){
  if(!orScratchingsText) return;
  const value = (text ?? "").toString().trim();
  orScratchingsText.textContent = value || "NIL";
}

async function animateClearStatus(el, nextText, nextIsClear, nextIsObjection){
  if(!el) return;
  if(clearStatusAnimating){
    el.textContent = nextText;
    el.classList.toggle("is-clear", nextIsClear);
    el.classList.toggle("is-objection", nextIsObjection);
    clearStatusText = nextText;
    clearStatusIsClear = nextIsClear;
    return;
  }

  if(nextText === clearStatusText && nextIsClear === clearStatusIsClear) return;

  clearStatusAnimating = true;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if(reduceMotion){
    el.textContent = nextText;
    el.classList.toggle("is-clear", nextIsClear);
    el.classList.toggle("is-objection", nextIsObjection);
    clearStatusText = nextText;
    clearStatusIsClear = nextIsClear;
    clearStatusAnimating = false;
    return;
  }

  await el.animate(
    [
      { transform: "scaleY(1)", opacity: 1 },
      { transform: "scaleY(0)", opacity: 0 }
    ],
    { duration: 160, easing: "ease-in", fill: "forwards" }
  ).finished;

  el.textContent = nextText;
  el.classList.toggle("is-clear", nextIsClear);
  el.classList.toggle("is-objection", nextIsObjection);
  clearStatusText = nextText;
  clearStatusIsClear = nextIsClear;

  await el.animate(
    [
      { transform: "scaleY(0)", opacity: 0 },
      { transform: "scaleY(1)", opacity: 1 }
    ],
    { duration: 220, easing: "ease-out", fill: "forwards" }
  ).finished;

  el.style.transform = "";
  el.style.opacity = "";
  clearStatusAnimating = false;
}

async function refresh(){
  const [state, results, meta, pools] = await Promise.all([
    getJSON(STATE_URL),
    getJSON(RESULTS_URL),
    getJSON(RESULTS_META_URL),
    getJSON(POOLS_URL)
  ]);

  setOn(orResults, !!state.or_visible);
  renderRows(Array.isArray(results.rows) ? results.rows : []);
  renderPools(Array.isArray(pools.rows) ? pools.rows : []);

  const metaRow = meta.row || {};
  renderScratchings(metaRow.scratchings);
  if(orRaceTitle) orRaceTitle.textContent = stripBracketedText(metaRow.race_title).toUpperCase() || "RACE TITLE";
  if(orRaceNo) orRaceNo.textContent = metaRow.race_no ? `RACE ${metaRow.race_no}` : "RACE 0";

  const resultList = normalizeResults(Array.isArray(results.rows) ? results.rows : []);
  const winTime = resultList[0]?.time || "0:00,00";
  if(orWinningTime) orWinningTime.textContent = winTime;

  const status = (metaRow.clear_status || "").toString().trim();
  const nextClearText = status || "NOT CLEAR";
  const nextClearIsClear = nextClearText.toUpperCase().includes("ALL CLEAR");
  const nextClearIsObjection = nextClearText.toUpperCase().includes("OBJECTION");

  if(orHeaderLeft){
    const upper = nextClearText.toUpperCase();
    const official = upper.includes("ALL CLEAR");
    orHeaderLeft.textContent = official ? "OFFICIAL RESULTS" : "UNOFFICIAL RESULTS";
  }

  const clearEl = document.getElementById("orClearStatus");
  if(clearEl){
    if(!clearStatusInit){
      clearEl.textContent = nextClearText;
      clearEl.classList.toggle("is-clear", nextClearIsClear);
      clearEl.classList.toggle("is-objection", nextClearIsObjection);
      clearStatusText = nextClearText;
      clearStatusIsClear = nextClearIsClear;
      clearStatusInit = true;
    }else{
      await animateClearStatus(clearEl, nextClearText, nextClearIsClear, nextClearIsObjection);
    }
  }

}

(async function init(){
  try{
    await refresh();
    setInterval(refresh, 500);
  }catch(e){
    console.error("OfficialResults init error:", e);
  }
})();
