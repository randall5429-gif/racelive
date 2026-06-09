// web/js/pre_results.js

const STATE_URL = "/api/state";
const RESULTS_URL = "/api/results";

const params = new URLSearchParams(window.location.search);
const exportMode = params.get("export") === "1";
const exportLayout = params.get("layout") === "box" ? "box" : "full";
const layoutConfigs = [
  {
    key: "box",
    root: document.getElementById("prResultsBox"),
    rows: document.getElementById("prRowsBox"),
    viewport: document.querySelector(".prBoxRowsViewport"),
    rowClass: "prBoxRow",
    cellClass: "prBoxCell",
    placeClass: "prBoxCellPlace",
    noClass: "prBoxCellNo",
    nameClass: "prBoxCellName",
    timeClass: "prBoxCellTime",
    marginClass: "prBoxCellMargin",
    showMargin: false,
    pageSize: 8,
    visibleRows: 8,
    stateVisibleKey: "pr_box_visible",
    stateResetKey: "pr_box_reset_at"
  },
  {
    key: "full",
    root: document.getElementById("prResultsFull"),
    rows: document.getElementById("prRowsFull"),
    viewport: document.querySelector(".prFullRowsViewport"),
    rowClass: "prFullRow",
    cellClass: "prFullCell",
    placeClass: "prFullCellPlace",
    noClass: "prFullCellNo",
    nameClass: "prFullCellName",
    timeClass: "prFullCellTime",
    marginClass: "prFullCellMargin",
    showMargin: true,
    visibleRows: 9,
    stateVisibleKey: "pr_full_visible",
    stateResetKey: "pr_full_reset_at"
  }
].map((cfg) => ({
  ...cfg,
  runtime: {
    scrollIndex: 0,
    scrollTimer: null,
    lastScrollRowCount: 0,
    lastRowHeight: 0,
    lastVisible: false,
    lastResetAt: 0
  }
})).filter((cfg) => cfg.root && cfg.rows && cfg.viewport);

function setOn(el, on){
  if(!el) return;
  el.classList.toggle("is-visible", on);
}

async function getJSON(url){
  const r = await fetch(url);
  if(!r.ok) throw new Error(`${url} failed (${r.status})`);
  return r.json();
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

function formatPlace(value){
  const num = Number(String(value).replace(/[^0-9]/g, ""));
  if(!Number.isFinite(num) || num <= 0) return value || "-";
  const mod100 = num % 100;
  if(mod100 >= 11 && mod100 <= 13) return `${num}th`;
  switch(num % 10){
    case 1: return `${num}st`;
    case 2: return `${num}nd`;
    case 3: return `${num}rd`;
    default: return `${num}th`;
  }
}

function renderResults(cfg, list, shouldScroll){
  if(cfg?.key === "box"){
    renderBoxResults(cfg, list, shouldScroll);
    return;
  }
  if(!cfg?.rows) return;
  cfg.rows.innerHTML = "";
  list.forEach((row) => {
    const line = document.createElement("div");
    line.className = cfg.rowClass;
    const placeNum = Number(row.place);
    const isFirst = Number.isFinite(placeNum) && placeNum === 1;
    const margin = isFirst ? "" : (row.margin || "-");
    const placeText = formatPlace(row.place);
    const marginCell = cfg.showMargin
      ? `<div class="${cfg.cellClass} ${cfg.marginClass}">${margin}</div>`
      : "";
    line.innerHTML = `
      <div class="${cfg.cellClass} ${cfg.placeClass}">${placeText}</div>
      <div class="${cfg.cellClass} ${cfg.noClass}">${row.label_no || "--"}</div>
      <div class="${cfg.cellClass} ${cfg.nameClass}"><span class="prNameText">${row.horse_name || "-"}</span></div>
      <div class="${cfg.cellClass} ${cfg.timeClass}">${row.time || "-"}</div>
      ${marginCell}
    `;
    cfg.rows.appendChild(line);
  });
  shrinkNameText(cfg);
  if(shouldScroll){
    setupScroll(cfg, list.length);
  }else{
    resetLayoutScroll(cfg);
  }
}

function shrinkNameText(cfg){
  if(!cfg?.root) return;
  cfg.root.querySelectorAll(".prNameText").forEach((el) => {
    el.style.transform = "scaleX(1)";
    const wrap = el.parentElement;
    if(!wrap) return;
    const maxWidth = wrap.clientWidth;
    const textWidth = el.scrollWidth;
    if(textWidth > maxWidth && maxWidth > 0){
      const scale = Math.max(0.7, maxWidth / textWidth);
      el.style.transform = `scaleX(${scale})`;
    }
  });
}

function renderBoxResults(cfg, list, shouldScroll){
  if(!cfg?.rows) return;
  const pageSize = Math.max(1, Number(cfg.pageSize) || 8);
  const totalRows = Math.max(pageSize, Math.ceil(list.length / pageSize) * pageSize);
  renderBoxColumn(cfg, cfg.rows, list, totalRows);
  shrinkNameText(cfg);

  if(shouldScroll){
    setupScroll(cfg, totalRows);
  }else{
    resetLayoutScroll(cfg);
  }
}

function renderBoxColumn(cfg, container, rows, totalRows){
  container.innerHTML = "";
  const rowCount = Math.max(1, Number(totalRows) || Math.max(1, Number(cfg.pageSize) || 8));
  for(let i = 0; i < rowCount; i++){
    const row = rows[i] || null;
    const hasRowData = !!(
      row &&
      (
        (row.place ?? "").toString().trim() ||
        (row.label_no ?? "").toString().trim() ||
        (row.horse_name ?? "").toString().trim() ||
        (row.time ?? "").toString().trim()
      )
    );
    const placeText = hasRowData && row?.place ? formatPlace(row.place) : "";
    const noText = hasRowData ? (row?.label_no || "") : "";
    const nameText = hasRowData ? (row?.horse_name || "") : "";
    const timeText = hasRowData ? (row?.time || "") : "";
    const sepClass = hasRowData ? "prBoxSep" : "prBoxSep is-hidden";
    const noClass = hasRowData
      ? `${cfg.cellClass} ${cfg.noClass}`
      : `${cfg.cellClass} ${cfg.noClass} is-empty`;

    const line = document.createElement("div");
    line.className = cfg.rowClass;
    line.innerHTML = `
      <div class="${cfg.cellClass} ${cfg.placeClass}">${placeText}</div>
      <div class="${sepClass}">|</div>
      <div class="${noClass}">${noText}</div>
      <div class="${sepClass}">|</div>
      <div class="${cfg.cellClass} ${cfg.nameClass}"><span class="prNameText">${nameText}</span></div>
      <div class="${sepClass}">|</div>
      <div class="${cfg.cellClass} ${cfg.timeClass}">${timeText}</div>
    `;
    container.appendChild(line);
  }
}

function resetLayoutScroll(cfg){
  const runtime = cfg.runtime;
  if(runtime.scrollTimer){
    clearInterval(runtime.scrollTimer);
    runtime.scrollTimer = null;
  }
  runtime.scrollIndex = 0;
  runtime.lastScrollRowCount = 0;
  runtime.lastRowHeight = 0;
  if(cfg.rows) cfg.rows.style.transform = "translateY(0)";
}

function setupScroll(cfg, rowCount){
  if(!cfg?.rows || !cfg?.viewport) return;
  const runtime = cfg.runtime;
  const firstRow = cfg.rows.querySelector(`.${cfg.rowClass}`);
  if(!firstRow) return;

  const rowHeight = firstRow.offsetHeight || firstRow.getBoundingClientRect().height;
  if(exportMode){
    if(runtime.scrollTimer){
      clearInterval(runtime.scrollTimer);
      runtime.scrollTimer = null;
    }
    runtime.lastScrollRowCount = rowCount;
    runtime.lastRowHeight = rowHeight;
    cfg.viewport.style.height = `${rowHeight * rowCount}px`;
    cfg.rows.style.transform = "translateY(0)";
    return;
  }

  const visibleRows = cfg.visibleRows;
  const totalPages = Math.ceil(rowCount / visibleRows);
  const scrollPages = Array.from({ length: totalPages }, (_, i) => i * visibleRows);

  const sameLayout = rowCount === runtime.lastScrollRowCount && Math.abs(rowHeight - runtime.lastRowHeight) < 1;
  cfg.viewport.style.height = `${rowHeight * visibleRows}px`;

  if(sameLayout && runtime.scrollTimer){
    return;
  }

  if(runtime.scrollTimer){
    clearInterval(runtime.scrollTimer);
    runtime.scrollTimer = null;
  }

  runtime.lastScrollRowCount = rowCount;
  runtime.lastRowHeight = rowHeight;
  runtime.scrollIndex = 0;
  cfg.rows.style.transform = "translateY(0)";

  if(totalPages <= 1) return;

  runtime.scrollTimer = setInterval(() => {
    const nextPage = (runtime.scrollIndex + 1) % scrollPages.length;
    runtime.scrollIndex = nextPage;
    cfg.rows.style.transform = `translateY(-${rowHeight * scrollPages[runtime.scrollIndex]}px)`;
  }, 12000);
}

async function refresh(){
  const [state, results] = await Promise.all([
    getJSON(STATE_URL),
    getJSON(RESULTS_URL)
  ]);
  const list = normalizeResults(Array.isArray(results.rows) ? results.rows : []);

  layoutConfigs.forEach((cfg) => {
    const runtime = cfg.runtime;
    const isVisible = exportMode ? cfg.key === exportLayout : !!state[cfg.stateVisibleKey];
    const resetAt = Number(state[cfg.stateResetKey] || 0) || 0;

    if(isVisible && resetAt && resetAt !== runtime.lastResetAt){
      resetLayoutScroll(cfg);
      runtime.lastResetAt = resetAt;
    }

    if(!isVisible && runtime.lastVisible){
      resetLayoutScroll(cfg);
    }

    runtime.lastVisible = isVisible;
    setOn(cfg.root, isVisible);
    renderResults(cfg, list, isVisible);
  });
}

(async function init(){
  try{
    await refresh();
    setInterval(refresh, 500);
  }catch(e){
    console.error("PreResults init error:", e);
  }
})();
