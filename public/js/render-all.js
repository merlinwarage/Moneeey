/* Moneeey – renderAll */
function renderAll() {
  memoCache = new Map();
  try {
    setToggle("#currency-huf", state.settings.displayCurrency === "HUF");
    setToggle("#currency-eur", state.settings.displayCurrency === "EUR");
    setToggle("#view-basic", state.view === "basic");
    setToggle("#view-full", state.view === "full");
    // A beállítás-űrlapot csak akkor frissítjük, ha a felhasználó épp nem szerkeszti
    safe(function syncSettings() { const sf = qs("#settings-form"); if (sf && !sf.dataset.dirty) fillSettingsForm(); });
    [updateCategoryOptions, updateFormHints, renderKpis, renderPassiveIncome, renderHistory, renderLists, renderCharts, renderFullDetail,
      renderBalanceSheet, renderIncomeStatement, renderBondPortfolio, renderExpenseBreakdown, renderIncomeBreakdown].forEach(safe);
  } finally {
    memoCache = null;
  }
}
