/* Moneeey – Event handlers */
/* ================= Események ================= */
qsa(".nav-link").forEach((btn) => btn.addEventListener("click", () => section(btn.dataset.section)));
const setDisplayCurrency = (cur) => guarded(async () => { state.settings.displayCurrency = cur; renderAll(); await saveSettings({ displayCurrency: cur }); });
qs("#currency-huf")?.addEventListener("click", setDisplayCurrency("HUF"));
qs("#currency-eur")?.addEventListener("click", setDisplayCurrency("EUR"));
qs("#view-basic")?.addEventListener("click", () => { state.view = "basic"; renderAll(); });
qs("#view-full")?.addEventListener("click", () => { state.view = "full"; renderAll(); });
document.getElementById("cashflow-kind")?.addEventListener("change", updateCategoryOptions);
["category", "quantity", "price"].forEach((n) => qs("#asset-form")?.elements[n]?.addEventListener("input", syncAssetForm));
qs("#bond-form")?.elements.type?.addEventListener("change", syncBondForm);
// Kézi módosítás után a renderAll ne írja felül a beállítás-űrlapot
qs("#settings-form")?.addEventListener("input", (e) => { e.currentTarget.dataset.dirty = "1"; });

qs("#refresh-fx")?.addEventListener("click", guarded(async () => {
  let rate;
  try {
    const r = await fetch("https://api.frankfurter.dev/v1/latest?from=EUR&to=HUF");
    rate = (await r.json())?.rates?.HUF;
  } catch { throw new Error("Árfolyamfrissítés sikertelen: nincs internetkapcsolat. Az árfolyam a Beállításokban kézzel is megadható."); }
  if (!(Number(rate) > 0)) throw new Error("Árfolyamfrissítés sikertelen.");
  await saveSettings({ eurHufRate: Number(rate) }); renderAll();
}));

qs("#cashflow-cancel")?.addEventListener("click", () => clearForm("cashflow"));
qs("#bond-cancel")?.addEventListener("click", () => clearForm("bond"));
qs("#asset-cancel")?.addEventListener("click", () => clearForm("asset"));

qs("#settings-form")?.addEventListener("submit", guarded(async (e) => {
  e.preventDefault();
  const form = e.currentTarget, fd = new FormData(form);
  const rate = num(fd.get("eurHufRate"), 0);
  if (rate <= 0) { alert("Az EUR/HUF árfolyam legyen pozitív."); return; }
  await saveSettings({
    displayCurrency: String(fd.get("displayCurrency")), eurHufRate: rate,
    incomeGrowth: num(fd.get("incomeGrowth")), expenseGrowth: num(fd.get("expenseGrowth")),
    assetGrowth: num(fd.get("assetGrowth")), inflation: num(fd.get("inflation")),
    interestTax: Math.min(100, Math.max(0, num(fd.get("interestTax")))),
    bondMarketRate: num(fd.get("bondMarketRate")) || 99,
  });
  delete form.dataset.dirty;
  renderAll(); alert("Beállítások mentve");
}));

// Mentés: új tétel (POST) vagy a szerkesztett frissítése (PUT), utána űrlap alaphelyzetbe és újratöltés
async function saveItem(type, path, payload) {
  const editing = state.editing[type];
  if (editing) await api(`/api/${path}/${editing.id}`, { method: "PUT", body: JSON.stringify(payload) });
  else await api(`/api/${path}`, { method: "POST", body: JSON.stringify(payload) });
  clearForm(type); await load();
}

qs("#cashflow-form")?.addEventListener("submit", guarded(async (e) => {
  e.preventDefault();
  const fd = new FormData(e.currentTarget);
  const payload = { kind: String(fd.get("kind")), name: String(fd.get("name")), amount: num(fd.get("amount")), startDate: String(fd.get("startDate")),
    endDate: String(fd.get("endDate") || ""), interval: String(fd.get("interval")), recurring: fd.get("recurring") ? 1 : 0,
    enabled: fd.get("enabled") ? 1 : 0, note: String(fd.get("note") || ""), category: String(fd.get("category") || "") };
  if (!payload.recurring) payload.endDate = "";
  if (payload.endDate && payload.endDate < payload.startDate) { alert("A záró dátum nem lehet a kezdő dátum előtt."); return; }
  await saveItem("cashflow", "cashflows", payload);
}));
qs("#bond-form")?.addEventListener("submit", guarded(async (e) => {
  e.preventDefault();
  const form = e.currentTarget, fd = new FormData(form);
  const steps = String(fd.get("rateSteps") || "").trim();
  if (steps && rateSteps({ rateSteps: steps }).length !== steps.split(/[;,\s]+/).filter(Boolean).length) { alert("A kamatsávok csak számok lehetnek, vesszővel elválasztva (pl. 5.5, 6, 6.5)."); return; }
  const payload = { type: String(fd.get("type")), series: String(fd.get("series")), principal: num(fd.get("principal")), annualRate: num(fd.get("annualRate")),
    purchaseDate: String(fd.get("purchaseDate")), maturityDate: String(fd.get("maturityDate")),
    // a letiltott (típusból adódó) mező nem kerül a FormData-ba, ezért közvetlenül olvassuk
    couponFrequency: form.couponFrequency.value || "quarterly",
    reinvestInterest: fd.get("reinvestInterest") ? 1 : 0, reinvestRate: num(fd.get("reinvestRate")), liquid: fd.get("liquid") ? 1 : 0,
    enabled: fd.get("enabled") ? 1 : 0, rateSteps: steps, notes: "" };
  if (payload.maturityDate <= payload.purchaseDate) { alert("A lejárat legyen a vásárlás után."); return; }
  await saveItem("bond", "bonds", payload);
}));
qs("#asset-form")?.addEventListener("submit", guarded(async (e) => {
  e.preventDefault();
  const fd = new FormData(e.currentTarget);
  const isEq = ["stock", "etf"].includes(String(fd.get("category")));
  const q = num(fd.get("quantity"), 0), p = num(fd.get("price"), 0), useQp = isEq && q > 0 && p > 0;
  const payload = { name: String(fd.get("name")), category: String(fd.get("category")), amount: useQp ? Math.round(q * p * 100) / 100 : num(fd.get("amount")),
    currency: String(fd.get("currency")), note: String(fd.get("note") || ""), quantity: useQp ? q : null, price: useQp ? p : null };
  await saveItem("asset", "assets", payload);
}));

const COLLECTIONS = { cashflow: "cashflows", bond: "bonds", asset: "assets" };
const itemTitle = (kind, x) => (kind === "bond" ? `${x.type} ${x.series}` : x.name);

document.body.addEventListener("click", guarded(async (e) => {
  const btn = e.target.closest("[data-kind][data-id]");
  if (btn) {
    const kind = btn.dataset.kind, id = btn.dataset.id, path = COLLECTIONS[kind];
    const item = state[path].find((x) => String(x.id) === String(id));
    if (!confirm(`Biztosan törlöd${item ? `: „${itemTitle(kind, item)}”` : " ezt a tételt"}?\nA törlés nem vonható vissza.`)) return;
    await api(`/api/${path}/${id}`, { method: "DELETE" });
    if (state.editing[kind] && String(state.editing[kind].id) === String(id)) clearForm(kind);
    await load(); return;
  }
  const row = e.target.closest(".list-item[data-edit-kind][data-id]");
  if (!row) return;
  const kind = row.dataset.editKind, id = Number(row.dataset.id);
  const item = state[COLLECTIONS[kind]]?.find((x) => x.id === id);
  if (!item) return;
  if (kind === "cashflow") fillCashflowForm(item);
  if (kind === "bond") fillBondForm(item);
  if (kind === "asset") fillAssetForm(item);
}));
