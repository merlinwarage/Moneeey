/* Moneeey – Breakdowns */
/* ================= Bontások ================= */
const INCOME_LABELS = { fizetes: "Fizetés", mellekjovedelem: "Mellékjövedelem", betetkamat: "Betét kamat", kamatjovedelem: "Kamatjövedelem", egyebbevetel: "Egyéb bevétel" };
const EXPENSE_LABELS = { altalanoskiadas: "Általános kiadás", elelmiszer: "Élelmiszer", lakas: "Lakás", kozlekedes: "Közlekedés", szorakozas: "Szórakozás", egeszsegugy: "Egészségügy", oktatas: "Oktatás", egyebkiadas: "Egyéb kiadás" };
const translateCategory = (cat) => INCOME_LABELS[normCat(cat)] || EXPENSE_LABELS[normCat(cat)] || esc(cat);
function breakdown(kind) {
  const labels = kind === "income" ? INCOME_LABELS : EXPENSE_LABELS;
  const fallback = kind === "income" ? "Egyéb bevétel" : "Egyéb kiadás";
  const out = {}; Object.values(labels).forEach((l) => (out[l] = 0));
  const [ms, me] = monthBounds();
  for (const c of state.cashflows) {
    if (c.kind !== kind) continue;
    out[labels[normCat(c.category)] || fallback] += monthlyShare(c, ms, me);
  }
  if (kind === "income") out["Állampapír kupon (havi átlag)"] = monthlyBondCouponIncome();
  return out;
}
const spendingBreakdown = () => breakdown("expense");
const incomeBreakdown = () => breakdown("income");
