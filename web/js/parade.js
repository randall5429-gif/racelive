// web/js/parade.js
// Updated to match new span IDs (raceText/handicapText/gateText/etc)

const STATE_URL   = "/api/state";
const RUNNERS_URL = "/api/runners";
const META_URL    = "/api/meta";

let meta = {};
let runners = [];

let lastIndex = null;
let lastVisible = false;

// reload runners/meta periodically so panel edits (SCR/RUNNER etc) reflect live
let lastMetaLoad = 0;
let lastRunnersLoad = 0;

async function loadMeta(){
  const m = await fetch(META_URL).then(r => r.json());
  meta = m.row || {};
  lastMetaLoad = Date.now();
}

async function loadRunners(){
  const data = await fetch(RUNNERS_URL).then(r => r.json());

  runners = (data.rows || [])
    .filter(r => ((r.status || "").toString().trim().toUpperCase() === "RUNNER"))
    .sort((a, b) => {
      const an = Number((a.sort_no ?? "").toString().trim());
      const bn = Number((b.sort_no ?? "").toString().trim());

      const aKey = Number.isFinite(an) ? an : 9999;
      const bKey = Number.isFinite(bn) ? bn : 9999;

      return aKey - bKey;
    });

  lastRunnersLoad = Date.now();
}

function setText(id, val){
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = val ?? "";
}

function shrinkToFit(el, maxScale){
  if(!el) return;
  el.style.transform = "scaleX(1)";
  const parent = el.parentElement;
  if(!parent) return;
  const maxWidth = parent.clientWidth - 24;
  const textWidth = el.scrollWidth;
  if(textWidth > maxWidth && maxWidth > 0){
    const scale = Math.max(maxScale, maxWidth / textWidth);
    el.style.transform = `scaleX(${scale})`;
  }
}

function formatJockeyWeight(val){
  if (val === null || val === undefined) return "";

  const s = String(val).trim();
  if (!s) return "";

  const hasAsterisk = s.includes("*");
  const cleaned = s.replace(/[^0-9.]/g, "");
  const n = Number(cleaned);
  if (!Number.isFinite(n)) return "";

  const rounded = Math.round(n * 2) / 2;
  return `${rounded.toFixed(1)}kg${hasAsterisk ? "*" : ""}`;
}

function setHorse(horse){
  const rn = (meta.race_no ?? "").toString().trim() || "--";
  const handicap = (meta.race_title ?? "").toString().trim();

  // Row 1 (spans)
  setText("raceText", `RACE ${rn}`);
  setText("handicapText", handicap.toUpperCase());
  shrinkToFit(document.getElementById("handicapText"), 0.7);

  // Gate (span)
  const gate = (horse.gate_no ?? "").toString().trim();
  setText("gateText", gate ? `[${gate}]` : `[--]`);

  // Horse number (span)
  setText("horseNoText", (horse.label_no ?? "--").toString().trim());

  // Horse name (span)
  setText("horseNameText", (horse.horse_name || "").toUpperCase());

  // Jockey + weight (already spans)
  setText("jockeyNameText", (horse.jockey || "").toUpperCase());
  setText("jockeyWeightText", formatJockeyWeight(horse.jockey_weight));

  // Stable (span)
  setText("stableText", (horse.stable || "").toUpperCase());

  // Silk (avoid //)
  const rel = (horse.silk_png || "").toString().replace(/^\/+/, "");
  const silkPath = rel ? `/${rel}` : "";
  const img = document.getElementById("silk");
  if (img) img.src = silkPath;
}

async function updateParade(){
  const state = await fetch(STATE_URL).then(r => r.json());

  const idx = Number(state.parade_index ?? 0);
  const visible = !!state.parade_visible;

  const parade = document.getElementById("parade");

  // keep data fresh (so unscratch / runner edits don't shift index)
  const now = Date.now();
  if (!lastRunnersLoad || (now - lastRunnersLoad) > 1500) {
    await loadRunners();
  }
  if (!lastMetaLoad || (now - lastMetaLoad) > 5000) {
    await loadMeta();
  }

  if (!visible){
    parade.classList.remove("visible");
    lastVisible = false;
    return;
  }

  const horse = runners[idx];
  if (!horse) return;

  if (!lastVisible || idx !== lastIndex){
    parade.classList.add("fading-out");
    parade.classList.remove("visible");

    setTimeout(() => {
      setHorse(horse);
      parade.classList.remove("fading-out");
      parade.classList.add("visible");
    }, 250);
  }

  lastIndex = idx;
  lastVisible = true;
}

async function loop(){
  try { await updateParade(); }
  catch(e){ console.error("Parade error:", e); }
  setTimeout(loop, 500);
}

(async function init(){
  await loadMeta();
  await loadRunners();
  loop();
})();
