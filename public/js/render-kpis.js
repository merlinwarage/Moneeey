/* Moneeey – KPI rendering */
/* ================= KPI-k ================= */
function renderKpis() {
  const set = (sel, v) => { const el = qs(sel); if (el) el.textContent = v; };
  const y = theoreticalYield();
  set("#net-worth", money(currentNetWorth()));
  set("#daily-yield", money(y.daily)); set("#weekly-yield", money(y.weekly)); set("#monthly-yield", money(y.monthly)); set("#yearly-yield", money(y.annual));
  set("#accrued-interest", money(accruedInterest()));
  set("#next-coupon", nextCouponInfo());
  set("#year-coupon", money(thisYearCoupons()));
  set("#bond-market-value", money(bondMarketValue()));
  set("#fx-side", `1 EUR = ${num(state.settings.eurHufRate).toFixed(2)} HUF`);
  set("#view-side", state.view === "basic" ? "Alap" : "Teljes");
  set("#savings-rate", `${savingsRate().toFixed(1)}%`);
  set("#monthly-net-display", money(monthlyNet()));
  const liquid = liquidTotal(), exp = monthlyExpense(), target = exp * 6;
  set("#emergency-fund", target > 0 ? `${((liquid / target) * 100).toFixed(0)}%` : "N/A");
  set("#monthly-income-display", money(monthlyIncome()));
  set("#monthly-expense-display", money(exp));
  set("#liquid-assets-display", money(liquid));
  set("#emergency-target", money(target));
  set("#months-covered", exp > 0 ? (liquid / exp).toFixed(1) : "–");
}

/* ================= Passzív jövedelem ================= */
const runwayText = (months) => {
  const y = Math.floor(months / 12), m = Math.floor(months % 12);
  return y >= 100 ? "100+ év" : y ? `${y} év ${m} hónap` : `${m} hónap`;
};
function renderPassiveIncome() {
  const set = (sel, v) => { const el = qs(sel); if (el) el.textContent = v; };
  const passive = theoreticalYield().monthly, exp = monthlyExpense(), nw = currentNetWorth();
  const coverage = exp > 0 ? (passive / exp) * 100 : null;
  set("#passive-coverage", coverage === null ? "–" : pct(coverage, 0));
  const bar = qs("#passive-coverage-bar"); if (bar) bar.style.width = `${Math.min(100, Math.max(0, coverage ?? 0))}%`;
  set("#passive-monthly", money(passive));
  set("#passive-cash", money(monthlyBondCouponIncome()));
  set("#passive-expense", money(exp));
  set("#passive-runway", exp > 0 && nw > 0 ? runwayText(nw / exp) : "–");
}
