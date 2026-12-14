/* Moneeey – Cashflow */
/* ================= Cashflow ================= */
const normCat = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]/g, "");
const monthBounds = () => { const n = new Date(); return [new Date(n.getFullYear(), n.getMonth(), 1), new Date(n.getFullYear(), n.getMonth() + 1, 0)]; };
// Egy tétel (havi átlagos) összege az [ms, me] hónapban; ismétlődőnél a kezdő és az opcionális záró dátum számít
function monthlyShare(c, ms, me) {
  if (!c.enabled) return 0;
  const start = parseISO(c.startDate);
  if (c.recurring) return start <= me && (!c.endDate || parseISO(c.endDate) >= ms) ? num(c.amount) / intervalMonths(c.interval) : 0;
  return start >= ms && start <= me ? num(c.amount) : 0;
}
function cashflowMonthly(kind) {
  const [ms, me] = monthBounds();
  return state.cashflows.filter((c) => c.kind === kind).reduce((s, c) => s + monthlyShare(c, ms, me), 0);
}
function monthlyBondCouponIncome() {
  const t = today0();
  return state.bonds.reduce((s, b) => {
    if (!isActiveBond(b, t) || !bondFrequencyMonths(b) || effectiveReinvest(b).on) return s;
    return s + num(b.principal) * rateAt(b, t) / 100 / 12 * taxFactor();
  }, 0);
}
const monthlyIncome = () => cashflowMonthly("income") + monthlyBondCouponIncome();
const monthlyExpense = () => cashflowMonthly("expense");
const monthlyNet = () => monthlyIncome() - monthlyExpense();
const savingsRate = () => { const inc = monthlyIncome(); return inc > 0 ? ((inc - monthlyExpense()) / inc) * 100 : 0; };
