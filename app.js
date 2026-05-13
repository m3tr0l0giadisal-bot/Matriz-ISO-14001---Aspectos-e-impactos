const rawRows = window.AMBIENTAL_DATA.registros || [];
const anexos = window.AMBIENTAL_ANEXOS || {};

const colors = {
  SIGNIFICATIVO: "#c43e3e",
  MODERADO: "#c97916",
  TOLERABLE: "#16805d",
  "SIN DATO": "#777d83"
};

const els = {
  filters: {
    actividad: document.getElementById("filterActividad"),
    categoria: document.getElementById("filterCategoria"),
    impacto: document.getElementById("filterImpacto"),
    condicion: document.getElementById("filterCondicion"),
    nivelInicial: document.getElementById("filterNivelInicial"),
    riesgoOportunidad: document.getElementById("filterRiesgoOportunidad")
  },
  search: document.getElementById("searchBox"),
  activeCount: document.getElementById("activeCount"),
  reset: document.getElementById("resetFilters"),
  export: document.getElementById("exportCsv"),
  kpiTotal: document.getElementById("kpiTotal"),
  kpiSignificativo: document.getElementById("kpiSignificativo"),
  kpiModerado: document.getElementById("kpiModerado"),
  kpiTolerable: document.getElementById("kpiTolerable"),
  kpiOportunidades: document.getElementById("kpiOportunidades"),
  pctSignificativo: document.getElementById("pctSignificativo"),
  pctModerado: document.getElementById("pctModerado"),
  pctTolerable: document.getElementById("pctTolerable"),
  levelLegend: document.getElementById("levelLegend"),
  priorityCount: document.getElementById("priorityCount"),
  priorityList: document.getElementById("priorityList"),
  rowCount: document.getElementById("rowCount"),
  table: document.getElementById("impactTable"),
  tabs: [...document.querySelectorAll(".tab-button")],
  panels: [...document.querySelectorAll(".tab-panel")],
  listadoTable: document.getElementById("listadoTable"),
  ponderacionTable: document.getElementById("ponderacionTable"),
  listadoCount: document.getElementById("listadoCount"),
  ponderacionCount: document.getElementById("ponderacionCount")
};

const rows = rawRows.map((row) => ({
  ...row,
  nivelInicialNorm: normalize(row.nivelInicial),
  nivelResidualNorm: normalize(row.nivelResidual),
  resultadoInicialNum: Number(String(row.resultadoInicial || "0").replace(",", ".")) || 0,
  resultadoResidualNum: Number(String(row.resultadoResidual || "0").replace(",", ".")) || 0,
  riesgoOportunidadNorm: normalizeRo(row.riesgoOportunidad),
  searchText: [
    row.actividad, row.categoria, row.aspecto, row.impacto, row.etapa,
    row.condicion, row.controles, row.riesgoOportunidad
  ].join(" ").toLowerCase()
}));

function normalize(value) {
  return String(value || "Sin dato").trim().toUpperCase() || "SIN DATO";
}

function normalizeRo(value) {
  const normalized = String(value || "").trim().toUpperCase();
  return normalized === "O" ? "O" : normalized === "R" ? "R" : "";
}

function value(row, key) {
  const val = row[key];
  return val && String(val).trim() ? String(val).trim() : "Sin dato";
}

function percent(part, total) {
  if (!total) return "0%";
  return `${Math.round((part / total) * 100)}%`;
}

function groupCount(data, keyFn) {
  return data.reduce((acc, row) => {
    const key = keyFn(row);
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
}

function sortedEntries(counts, limit = Infinity) {
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "es"))
    .slice(0, limit);
}

function populateSelect(select, data, keyFn, selected) {
  const options = [...new Set(data.map(keyFn).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, "es"));
  select.innerHTML = `<option value="">Todos</option>` + options.map((option) => {
    const safe = escapeHtml(option);
    return `<option value="${safe}" ${option === selected ? "selected" : ""}>${safe}</option>`;
  }).join("");
}

function getFilterState() {
  return {
    actividad: els.filters.actividad.value,
    categoria: els.filters.categoria.value,
    impacto: els.filters.impacto.value,
    condicion: els.filters.condicion.value,
    nivelInicial: els.filters.nivelInicial.value,
    riesgoOportunidad: els.filters.riesgoOportunidad.value,
    search: els.search.value.trim().toLowerCase()
  };
}

function rowMatches(row, state) {
  return (!state.actividad || value(row, "actividad") === state.actividad)
    && (!state.categoria || value(row, "categoria") === state.categoria)
    && (!state.impacto || value(row, "impacto") === state.impacto)
    && (!state.condicion || value(row, "condicion") === state.condicion)
    && (!state.nivelInicial || row.nivelInicialNorm === state.nivelInicial)
    && (!state.riesgoOportunidad || row.riesgoOportunidadNorm === state.riesgoOportunidad)
    && (!state.search || row.searchText.includes(state.search));
}

function refreshFilterOptions(state) {
  const configs = [
    ["actividad", (row) => value(row, "actividad")],
    ["categoria", (row) => value(row, "categoria")],
    ["impacto", (row) => value(row, "impacto")],
    ["condicion", (row) => value(row, "condicion")],
    ["nivelInicial", (row) => row.nivelInicialNorm]
  ];
  configs.forEach(([key, keyFn]) => {
    const scoped = { ...state, [key]: "" };
    populateSelect(els.filters[key], rows.filter((row) => rowMatches(row, scoped)), keyFn, state[key]);
  });
}

function renderKpis(data) {
  const total = data.length;
  const levels = groupCount(data, (row) => row.nivelInicialNorm);
  const significativo = levels.SIGNIFICATIVO || 0;
  const moderado = levels.MODERADO || 0;
  const tolerable = levels.TOLERABLE || 0;
  const oportunidades = data.filter((row) => row.riesgoOportunidadNorm === "O").length;
  els.kpiTotal.textContent = total;
  els.kpiSignificativo.textContent = significativo;
  els.kpiModerado.textContent = moderado;
  els.kpiTolerable.textContent = tolerable;
  els.kpiOportunidades.textContent = oportunidades;
  els.pctSignificativo.textContent = percent(significativo, total);
  els.pctModerado.textContent = percent(moderado, total);
  els.pctTolerable.textContent = percent(tolerable, total);
}

function drawDonut(canvas, entries) {
  const ctx = canvas.getContext("2d");
  const size = Math.min(canvas.width, canvas.height);
  const center = size / 2;
  const radius = size * 0.42;
  const inner = radius * 0.58;
  const total = entries.reduce((sum, item) => sum + item[1], 0);
  let angle = -Math.PI / 2;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!total) return;
  entries.forEach(([label, count]) => {
    const slice = (count / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(center, center);
    ctx.arc(center, center, radius, angle, angle + slice);
    ctx.closePath();
    ctx.fillStyle = colors[label] || colors["SIN DATO"];
    ctx.fill();
    angle += slice;
  });
  ctx.beginPath();
  ctx.arc(center, center, inner, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.fillStyle = "#202423";
  ctx.font = "800 30px Segoe UI, Arial";
  ctx.textAlign = "center";
  ctx.fillText(total, center, center - 2);
  ctx.fillStyle = "#66706c";
  ctx.font = "700 12px Segoe UI, Arial";
  ctx.fillText("aspectos", center, center + 20);
}

function drawBarChart(canvas, entries, options = {}) {
  const ctx = canvas.getContext("2d");
  const width = canvas.clientWidth;
  const height = Number(canvas.getAttribute("height"));
  const ratio = window.devicePixelRatio || 1;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  ctx.scale(ratio, ratio);
  ctx.clearRect(0, 0, width, height);
  const left = options.left || 190;
  const right = 36;
  const top = 18;
  const rowH = Math.max(26, (height - top - 20) / Math.max(entries.length, 1));
  const max = Math.max(...entries.map((entry) => entry[1]), 1);
  ctx.font = "700 12px Segoe UI, Arial";
  entries.forEach(([label, count], index) => {
    const y = top + index * rowH;
    const barW = ((width - left - right) * count) / max;
    ctx.fillStyle = "#4d5752";
    ctx.textAlign = "right";
    ctx.fillText(trimLabel(label, options.labelSize || 26), left - 12, y + 17);
    ctx.fillStyle = options.color || "#2f6fb0";
    ctx.fillRect(left, y + 3, Math.max(3, barW), 16);
    ctx.fillStyle = "#202423";
    ctx.textAlign = "left";
    ctx.fillText(String(count), left + barW + 8, y + 17);
  });
}

function trimLabel(label, size) {
  return label.length > size ? `${label.slice(0, size - 1)}.` : label;
}

function renderCharts(data) {
  const levelEntries = sortedEntries(groupCount(data, (row) => row.nivelInicialNorm));
  drawDonut(document.getElementById("levelDonut"), levelEntries);
  els.levelLegend.innerHTML = levelEntries.map(([label, count]) => `
    <div class="legend-row">
      <span class="dot" style="background:${colors[label] || colors["SIN DATO"]}"></span>
      <span>${escapeHtml(label)}</span>
      <strong>${count} (${percent(count, data.length)})</strong>
    </div>
  `).join("");
  drawBarChart(document.getElementById("categoryChart"), sortedEntries(groupCount(data, (row) => value(row, "categoria")), 8), { color: "#2f6fb0", left: 235, labelSize: 32 });
  drawBarChart(document.getElementById("impactChart"), sortedEntries(groupCount(data, (row) => value(row, "impacto")), 8), { color: "#16805d", left: 240, labelSize: 34 });
}

function renderPriority(data) {
  const priority = [...data].sort((a, b) => b.resultadoInicialNum - a.resultadoInicialNum).slice(0, 6);
  els.priorityCount.textContent = `${priority.length} aspectos`;
  els.priorityList.innerHTML = priority.map((row) => {
    const tone = toneForLevel(row.nivelInicialNorm);
    return `
      <div class="priority-row">
        <span class="score">${escapeHtml(value(row, "resultadoInicial"))}</span>
        <div class="priority-main">
          <strong>${escapeHtml(value(row, "categoria"))}</strong>
          <span>${escapeHtml(value(row, "aspecto"))}</span>
          <span>${escapeHtml(value(row, "actividad"))} · ${escapeHtml(value(row, "condicion"))}</span>
        </div>
        <span class="status-pill ${tone}">${escapeHtml(row.nivelInicialNorm)}</span>
      </div>
    `;
  }).join("");
}

function toneForLevel(level) {
  if (level === "SIGNIFICATIVO") return "danger";
  if (level === "MODERADO") return "warn";
  if (level === "TOLERABLE") return "ok";
  return "neutral";
}

function roLabel(valueRo) {
  if (valueRo === "O") return "Oportunidad";
  if (valueRo === "R") return "Riesgo";
  return "Sin dato";
}

function renderTable(data) {
  els.rowCount.textContent = `${data.length} registros`;
  els.table.innerHTML = data.map((row) => `
    <tr>
      <td class="text-cell">${escapeHtml(value(row, "actividad"))}</td>
      <td class="text-cell">${escapeHtml(value(row, "categoria"))}</td>
      <td class="text-cell">${escapeHtml(value(row, "aspecto"))}</td>
      <td class="text-cell">${escapeHtml(value(row, "impacto"))}</td>
      <td>${escapeHtml(value(row, "condicion"))}</td>
      <td>
        <strong>${escapeHtml(value(row, "resultadoInicial"))}</strong>
        <br><span class="status-pill ${toneForLevel(row.nivelInicialNorm)}">${escapeHtml(row.nivelInicialNorm)}</span>
      </td>
      <td>
        <strong>${escapeHtml(value(row, "resultadoResidual"))}</strong>
        <br><span class="status-pill ${toneForLevel(row.nivelResidualNorm)}">${escapeHtml(row.nivelResidualNorm)}</span>
      </td>
      <td>${escapeHtml(roLabel(row.riesgoOportunidadNorm))}</td>
      <td class="text-cell">${escapeHtml(value(row, "controles"))}</td>
    </tr>
  `).join("");
}

function updateDashboard() {
  const state = getFilterState();
  const data = rows.filter((row) => rowMatches(row, state));
  const active = Object.values(state).filter(Boolean).length;
  els.activeCount.textContent = `${active} ${active === 1 ? "activo" : "activos"}`;
  refreshFilterOptions(state);
  renderKpis(data);
  renderCharts(data);
  renderPriority(data);
  renderTable(data);
}

function resetFilters() {
  Object.values(els.filters).forEach((select) => { select.value = ""; });
  els.search.value = "";
  updateDashboard();
}

function exportCsv() {
  const state = getFilterState();
  const data = rows.filter((row) => rowMatches(row, state));
  const headers = ["actividad", "categoria", "aspecto", "impacto", "etapa", "condicion", "resultadoInicial", "nivelInicial", "controles", "resultadoResidual", "nivelResidual", "riesgoOportunidad"];
  const csv = [headers, ...data.map((row) => headers.map((header) => row[header] || ""))]
    .map((line) => line.map(csvCell).join(";")).join("\n");
  const blob = new Blob([`\ufeff${csv}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "matriz-ambiental-iso14001.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function renderReferenceTable(table, countEl, rowsData) {
  const rows = rowsData || [];
  countEl.textContent = `${rows.length} filas`;
  table.innerHTML = rows.map((row) => `
    <tr>
      ${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}
    </tr>
  `).join("");
}

function activateTab(tabName) {
  const validTabs = new Set(["dashboard", "listado", "ponderacion"]);
  const targetTab = validTabs.has(tabName) ? tabName : "dashboard";
  els.tabs.forEach((button) => button.classList.toggle("active", button.dataset.tab === targetTab));
  els.panels.forEach((panel) => panel.classList.toggle("active", panel.id === `tab-${targetTab}`));
  if (targetTab === "dashboard") {
    window.setTimeout(updateDashboard, 80);
  }
  if (window.location.hash !== `#${targetTab}`) {
    window.history.replaceState(null, "", `#${targetTab}`);
  }
}

function csvCell(value) {
  return `"${String(value).replaceAll('"', '""')}"`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

Object.values(els.filters).forEach((select) => select.addEventListener("change", updateDashboard));
els.search.addEventListener("input", updateDashboard);
els.reset.addEventListener("click", resetFilters);
els.export.addEventListener("click", exportCsv);
els.tabs.forEach((button) => button.addEventListener("click", (event) => {
  event.preventDefault();
  activateTab(button.dataset.tab);
  window.scrollTo({ top: 0, behavior: "smooth" });
}));
window.addEventListener("hashchange", () => activateTab(window.location.hash.replace("#", "")));
window.addEventListener("resize", () => {
  window.clearTimeout(window._chartResize);
  window._chartResize = window.setTimeout(updateDashboard, 120);
});

renderReferenceTable(els.listadoTable, els.listadoCount, anexos.listado?.filas);
renderReferenceTable(els.ponderacionTable, els.ponderacionCount, anexos.ponderacion?.filas);
updateDashboard();
activateTab(window.location.hash.replace("#", "") || "dashboard");
