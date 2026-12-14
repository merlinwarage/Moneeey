/* Moneeey – Net worth history */
/* ================= Vagyon alakulása =================
   - Havonta egy pillanatkép (HUF): a hónap utolsó ismert állapota felülírja a korábbit
   - Mellé mentjük az akkori 12 havi nominális előrejelzést, hogy később összevethető legyen a ténylegessel
   - A rögzítés minden betöltéskor / módosítás után történik, csak ha változott valami */
const SNAPSHOT_FIELDS = ["netWorth", "cash", "bank", "bonds", "etf", "stock", "other", "liabilities"];
const SNAPSHOT_ROWS = [["Készpénz", "cash"], ["Bankszámla", "bank"], ["Állampapír (tőke + kamat)", "bonds"], ["ETF", "etf"], ["Részvény", "stock"],
  ["Egyéb eszköz", "other"], ["Tartozások", "liabilities"], ["Tiszta vagyon", "netWorth"]];

const shiftMonth = (m, k) => { const [y, mo] = m.split("-").map(Number); return ym(new Date(y, mo - 1 + k, 1)); };
function monthRange(from, to) { const out = []; for (let m = from; m <= to && out.length < 600; m = shiftMonth(m, 1)) out.push(m); return out; }

function buildSnapshot() {
  const t = today0(), r = Math.round, f = forecastSeries(1, 12);
  return {
    month: ym(t), takenAt: toISODate(t), netWorth: r(currentNetWorth()),
    cash: r(sumCat("cash")), bank: r(sumCat("bank")), bonds: r(bondTotalValue()), etf: r(sumCat("etf")), stock: r(sumCat("stock")),
    other: r(sumCat("other")), liabilities: r(Math.abs(sumCat("liability"))),
    forecast: f.labels.map((m, i) => [m, f.nominal[i]]),
  };
}
// Hiba esetén csak naplózunk: az előzmény rögzítése nem akadályozhatja az alkalmazás használatát
async function recordSnapshot() {
  try {
    const s = buildSnapshot();
    const prev = state.snapshots.find((x) => x.month === s.month);
    const same = prev && SNAPSHOT_FIELDS.every((k) => Math.round(num(prev[k])) === s[k]) && JSON.stringify(prev.forecast) === JSON.stringify(s.forecast);
    if (same) return;
    const saved = await api("/api/snapshots", { method: "POST", body: JSON.stringify(s) });
    state.snapshots = [...state.snapshots.filter((x) => x.month !== s.month), saved].sort((a, b) => a.month.localeCompare(b.month));
  } catch (err) { console.error("[snapshot]", err); }
}

// Összehasonlítási alapok: előző rögzített hónap és az év eleje (az előző év utolsó rögzített hónapja)
function historyBaselines() {
  const snaps = state.snapshots, cur = ym(today0()), yearStart = `${cur.slice(0, 4)}-01`;
  const before = snaps.filter((s) => s.month < cur);
  return {
    now: snaps.find((s) => s.month === cur) || null,
    prev: before[before.length - 1] || null,
    ytd: [...before].reverse().find((s) => s.month < yearStart) || before.find((s) => s.month >= yearStart) || null,
  };
}
// Az előrejelzés alapja: a legrégebbi, legfeljebb 12 hónapos korábbi pillanatkép, amelyhez van mentett előrejelzés
function forecastBase() {
  const cur = ym(today0()), from = shiftMonth(cur, -12);
  return state.snapshots.find((s) => s.month >= from && s.month < cur && Array.isArray(s.forecast) && s.forecast.length) || null;
}

function historyChartConfig() {
  const snaps = state.snapshots; if (!snaps.length) return null;
  const cur = ym(today0()), base = forecastBase();
  const labels = monthRange(snaps[0].month, cur);
  const byMonth = Object.fromEntries(snaps.map((s) => [s.month, num(s.netWorth)]));
  const fc = base ? Object.fromEntries(base.forecast) : {};
  const datasets = [{
    label: "Tényleges tiszta vagyon", data: labels.map((m) => byMonth[m] ?? null), spanGaps: true,
    borderColor: "#7fd4cc", backgroundColor: "rgba(127,212,204,.18)", fill: true, tension: 0.24, pointRadius: 4, pointHoverRadius: 6,
  }];
  if (base) datasets.push({
    label: `Előrejelzés (${base.month} állapot szerint)`, data: labels.map((m) => (m === base.month ? num(base.netWorth) : fc[m] ?? null)), spanGaps: true,
    borderColor: "#ffd27a", backgroundColor: "rgba(255,210,122,.12)", borderDash: [6, 4], fill: false, tension: 0.24, pointRadius: 3, pointHoverRadius: 5,
  });
  return {
    type: "line", data: { labels, datasets },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: TXT } }, tooltip: moneyTooltip() }, scales: axisOpts() },
  };
}

function renderHistory() {
  const body = qs("#history-body"); if (!body) return;
  const { now, prev, ytd } = historyBaselines();
  if (!now) { body.innerHTML = `<div class="muted history-note">Még nincs rögzített hónap.</div>`; return; }
  const signed = (d, inverse) => {
    if (d === null) return "–";
    const cls = d === 0 ? "" : (d > 0) !== Boolean(inverse) ? "positive" : "negative";
    return `<span class="${cls}">${d > 0 ? "+" : d < 0 ? "−" : ""}${money(Math.abs(d))}</span>`;
  };
  const diff = (base, k) => (base ? num(now[k]) - num(base[k]) : null);
  const rows = SNAPSHOT_ROWS.filter(([, k]) => k === "netWorth" || num(now[k]) || num(prev?.[k]) || num(ytd?.[k])).map(([label, k]) => {
    const inverse = k === "liabilities", strong = k === "netWorth";
    const cell = (x) => (strong ? `<strong>${x}</strong>` : x);
    return `<tr><td>${cell(label)}</td><td>${cell(money(num(now[k])))}</td><td>${cell(signed(diff(prev, k), inverse))}</td><td>${cell(signed(diff(ytd, k), inverse))}</td></tr>`;
  }).join("");
  const note = state.snapshots.length < 2
    ? "Az előzmény havonta automatikusan rögzül (a hónap utolsó állapota marad meg). Az első összehasonlítás a következő hónaptól látszik."
    : "A változás tartalmazza a megtakarítást, a kamatot, az árfolyamváltozást és a kézi módosításokat is.";
  body.innerHTML = `<table class="history-table"><thead><tr><th>Tétel</th><th>Most</th><th>Előző hónaphoz${prev ? ` (${prev.month})` : ""}</th><th>Év eleje óta${ytd ? ` (${ytd.month})` : ""}</th></tr></thead>
    <tbody>${rows}</tbody></table><div class="muted history-note">${note}</div>`;
}
