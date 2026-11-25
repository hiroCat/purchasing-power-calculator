/* =========================================================
   Dades per defecte (base 2025 = 100)
   Font: INE, IPC general, mitjana anual.
   Edita aquest objecte per canviar els valors per defecte.
   ========================================================= */
const IPC_DEFAULTS = {
  2005: 64.383, 2006: 66.745, 2007: 68.725, 2008: 71.535,
  2009: 71.649, 2010: 73.109, 2011: 75.488, 2012: 77.664,
  2013: 79.006, 2014: 79.113, 2015: 78.976, 2016: 79.024,
  2017: 80.755, 2018: 82.24,  2019: 82.945, 2020: 82.599,
  2021: 85.012, 2022: 91.812, 2023: 94.921, 2024: 97.615,
  2025: 100,    2026: 103.32
};

const STORAGE_KEY = "pac_ipc_v1";

const eur = new Intl.NumberFormat("ca-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct = new Intl.NumberFormat("ca-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const ipcFmt = new Intl.NumberFormat("ca-ES", { minimumFractionDigits: 0, maximumFractionDigits: 3 });

/* ---------- Estat ---------- */
let IPC = loadIPC();

function loadIPC() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...IPC_DEFAULTS };
    const parsed = JSON.parse(raw);
    // Validació mínima
    const clean = {};
    for (const [k, v] of Object.entries(parsed)) {
      const y = Number(k), n = Number(v);
      if (Number.isInteger(y) && y > 1900 && y < 2200 && isFinite(n) && n > 0) clean[y] = n;
    }
    return Object.keys(clean).length ? clean : { ...IPC_DEFAULTS };
  } catch {
    return { ...IPC_DEFAULTS };
  }
}

function saveIPC() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(IPC));
}

function anyActual() {
  return Math.max(...Object.keys(IPC).map(Number));
}

/* ---------- Refs ---------- */
const anySel   = document.getElementById("pac-anyAnterior");
const inAnt    = document.getElementById("pac-salariAnterior");
const inAct    = document.getElementById("pac-salariActual");
const btn      = document.getElementById("pac-btnCalcular");
const resultat = document.getElementById("pac-resultat");

const formulaNums = document.getElementById("pac-formula-nums");
const f = name => formulaNums.querySelector(`[data-field="${name}"]`);

/* ---------- Població del select ---------- */
function refreshYearSelect() {
  const actual = anyActual();
  const anys = Object.keys(IPC).map(Number).filter(y => y < actual).sort((a, b) => a - b);

  const prev = anySel.value;
  anySel.innerHTML = '<option value="">Selecciona un any</option>' +
    anys.map(y => `<option value="${y}">${y}</option>`).join("");
  if (prev && anys.includes(Number(prev))) anySel.value = prev;

  // Actualitza etiquetes "2026" etc.
  document.querySelectorAll(".pac-any-actual-label").forEach(el => {
    el.textContent = actual;
  });
}

/* ---------- Càlcul ---------- */
function calcular() {
  const any = anySel.value;
  const anterior = Number(inAnt.value);
  const actual   = Number(inAct.value);

  if (!any || !isFinite(anterior) || !isFinite(actual) || anterior <= 0 || actual <= 0) {
    resultat.innerHTML = '<span class="pac-perdua">Si us plau, emplena tots els camps amb valors vàlids.</span>';
    formulaNums.hidden = true;
    return;
  }

  const ipcAnt = IPC[any];
  const ipcAct = IPC[anyActual()];
  if (!ipcAnt || !ipcAct) {
    resultat.innerHTML = '<span class="pac-perdua">No s\'han trobat les dades d\'IPC per a l\'any seleccionat.</span>';
    formulaNums.hidden = true;
    return;
  }

  const equivalent       = (anterior / ipcAnt) * ipcAct;
  const diff             = actual - equivalent;
  const pctDiff          = (diff / equivalent) * 100;
  const pujadaNecessaria = ((equivalent - actual) / actual) * 100;

  // ----- Text del resultat -----
  if (diff < 0) {
    resultat.innerHTML =
      'Has <strong>perdut</strong> un <span class="pac-perdua">' + pct.format(Math.abs(pctDiff)) + '%</span> de poder adquisitiu ' +
      '(equival a cobrar <span class="pac-perdua">' + eur.format(Math.abs(diff)) + ' €</span> menys a l\'any).<br><br>' +
      'Per mantenir el poder adquisitiu del ' + any + ', el ' + anyActual() + ' hauries de cobrar ' +
      '<span class="pac-guany">' + eur.format(equivalent) + ' €</span>, una pujada del ' +
      '<span class="pac-guany">' + pct.format(pujadaNecessaria) + '%</span> sobre el que cobres ara.';
  } else if (diff > 0) {
    resultat.innerHTML =
      'Per mantenir el poder adquisitiu del ' + any + ', el ' + anyActual() + ' hauries de cobrar ' +
      '<span class="pac-guany">' + eur.format(equivalent) + ' €</span>.<br><br>' +
      'Has <strong>guanyat</strong> un <span class="pac-guany">' + pct.format(pctDiff) + '%</span> de poder adquisitiu ' +
      '(equival a cobrar <span class="pac-guany">' + eur.format(diff) + ' €</span> més a l\'any).';
  } else {
    resultat.textContent = 'El teu salari s\'ha ajustat exactament a l\'IPC. Has mantingut el teu poder adquisitiu intacte.';
  }

  // ----- Desglossament numèric de la fórmula -----
  f("any-anterior").textContent   = any;
  f("ipc-anterior").textContent   = ipcFmt.format(ipcAnt);
  f("any-actual").textContent     = anyActual();
  f("ipc-actual").textContent     = ipcFmt.format(ipcAct);
  f("salari-anterior").textContent = eur.format(anterior);
  f("ipc-anterior-2").textContent = ipcFmt.format(ipcAnt);
  f("ipc-actual-2").textContent   = ipcFmt.format(ipcAct);
  f("equivalent").textContent     = eur.format(equivalent);
  f("salari-actual").textContent  = eur.format(actual);
  f("equivalent-2").textContent   = eur.format(equivalent);
  f("diferencia").textContent     = eur.format(diff);
  f("diferencia-2").textContent   = eur.format(diff);
  f("equivalent-3").textContent   = eur.format(equivalent);
  f("percentatge").textContent    = pct.format(pctDiff);
  formulaNums.hidden = false;
}

/* ---------- IPC editor ---------- */
const ipcForm    = document.getElementById("pac-ipc-form");
const ipcAny     = document.getElementById("pac-ipc-any");
const ipcValor   = document.getElementById("pac-ipc-valor");
const ipcMsg     = document.getElementById("pac-ipc-msg");
const ipcTbody   = document.getElementById("pac-ipc-tbody");
const ipcExport  = document.getElementById("pac-ipc-export");
const ipcImportBtn  = document.getElementById("pac-ipc-import-btn");
const ipcImportFile = document.getElementById("pac-ipc-import-file");
const ipcReset   = document.getElementById("pac-ipc-reset");

function renderIPCTable() {
  const anys = Object.keys(IPC).map(Number).sort((a, b) => a - b);
  const actual = anyActual();
  ipcTbody.innerHTML = anys.map(y => {
    const isActual = y === actual;
    return `<tr>
      <td>${y}${isActual ? ' <small style="color:#8b6670">(any actual)</small>' : ''}</td>
      <td>${ipcFmt.format(IPC[y])}</td>
      <td>${isActual ? '' : `<button type="button" class="pac-del" data-year="${y}">Elimina</button>`}</td>
    </tr>`;
  }).join("");

  ipcTbody.querySelectorAll(".pac-del").forEach(btn => {
    btn.addEventListener("click", () => {
      const y = btn.dataset.year;
      if (!confirm(`Eliminar l'IPC de ${y}?`)) return;
      delete IPC[y];
      saveIPC();
      refreshAll();
      setMsg(`IPC de ${y} eliminat.`, "ok");
    });
  });
}

function setMsg(text, kind) {
  ipcMsg.textContent = text;
  ipcMsg.className = "pac-ipc-msg " + (kind === "ok" ? "pac-ok" : kind === "err" ? "pac-err" : "");
}

function refreshAll() {
  refreshYearSelect();
  renderIPCTable();
}

ipcForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const y = Number(ipcAny.value);
  const v = Number(ipcValor.value);
  if (!Number.isInteger(y) || y < 1990 || y > 2100) {
    setMsg("Any no vàlid (ha de ser un enter entre 1990 i 2100).", "err");
    return;
  }
  if (!isFinite(v) || v <= 0) {
    setMsg("Valor d'IPC no vàlid (ha de ser > 0).", "err");
    return;
  }
  const existed = y in IPC;
  IPC[y] = v;
  saveIPC();
  refreshAll();
  setMsg(existed ? `IPC de ${y} actualitzat a ${ipcFmt.format(v)}.` : `IPC de ${y} afegit (${ipcFmt.format(v)}).`, "ok");
  ipcAny.value = "";
  ipcValor.value = "";
  ipcAny.focus();
});

ipcExport.addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(IPC, null, 2)], { type: "application/json" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href = url;
  a.download = `ipc-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
});

ipcImportBtn.addEventListener("click", () => ipcImportFile.click());

ipcImportFile.addEventListener("change", async () => {
  const file = ipcImportFile.files[0];
  if (!file) return;
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const clean = {};
    for (const [k, v] of Object.entries(parsed)) {
      const y = Number(k), n = Number(v);
      if (Number.isInteger(y) && y > 1900 && y < 2200 && isFinite(n) && n > 0) clean[y] = n;
    }
    if (!Object.keys(clean).length) throw new Error("Cap dada vàlida");
    IPC = clean;
    saveIPC();
    refreshAll();
    setMsg(`Importats ${Object.keys(clean).length} anys.`, "ok");
  } catch (err) {
    setMsg("Error important el fitxer: " + err.message, "err");
  } finally {
    ipcImportFile.value = "";
  }
});

ipcReset.addEventListener("click", () => {
  if (!confirm("Restaurar els valors per defecte? Les dades actuals es perdran.")) return;
  localStorage.removeItem(STORAGE_KEY);
  IPC = { ...IPC_DEFAULTS };
  refreshAll();
  setMsg("Valors per defecte restaurats.", "ok");
});

/* ---------- Init ---------- */
refreshAll();
btn.addEventListener("click", calcular);
inAnt.addEventListener("keydown", e => { if (e.key === "Enter") calcular(); });
inAct.addEventListener("keydown", e => { if (e.key === "Enter") calcular(); });
