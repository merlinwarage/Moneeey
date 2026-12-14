import type { Express } from "express";
import { db } from "../db/connection";
import { flag } from "../utils/coerce";
import {
  CASHFLOW_INTERVALS, CASHFLOW_KINDS, EXPENSE_CATEGORIES, INCOME_CATEGORIES, ValidationError,
  isoDate, nonNegative, normCat, oneOf, optionalIsoDate, optionalText, requiredText,
} from "../utils/validate";

const cfArgs = (x: any) => {
  const kind = oneOf(x.kind, CASHFLOW_KINDS, "Érvénytelen típus (bevétel/kiadás).");
  const startDate = isoDate(x.startDate, "Adj meg érvényes kezdő dátumot.");
  const endDate = optionalIsoDate(x.endDate, "A záró dátum érvénytelen.");
  if (endDate && endDate < startDate) throw new ValidationError("A záró dátum nem lehet a kezdő dátum előtt.");
  // Ismeretlen kategória helyett üres (a kliens "Nincs kategória"-ként jeleníti meg)
  const cats: readonly string[] = kind === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const category = cats.includes(normCat(x.category)) ? normCat(x.category) : "";
  return [
    kind, requiredText(x.name, "Add meg a megnevezést."), nonNegative(x.amount, "Az összeg legyen nemnegatív szám."),
    flag(x.recurring), oneOf(x.interval ?? "monthly", CASHFLOW_INTERVALS, "Érvénytelen intervallum."), startDate,
    optionalText(x.note), category, endDate, x.enabled === undefined ? 1 : flag(x.enabled),
  ];
};

export function registerCashflowRoutes(app: Express) {
  app.post("/api/cashflows", (req, res) => {
    const r = db
      .prepare("INSERT INTO cashflows (kind,name,amount,recurring,interval,startDate,note,category,endDate,enabled) VALUES (?,?,?,?,?,?,?,?,?,?)")
      .run(...(cfArgs(req.body) as any[]));
    res.json(db.prepare("SELECT * FROM cashflows WHERE id=?").get(Number(r.lastInsertRowid)));
  });
  app.put("/api/cashflows/:id", (req, res) => {
    const r = db
      .prepare("UPDATE cashflows SET kind=?, name=?, amount=?, recurring=?, interval=?, startDate=?, note=?, category=?, endDate=?, enabled=? WHERE id=?")
      .run(...(cfArgs(req.body) as any[]), req.params.id);
    if (!r.changes) return res.status(404).json({ message: "A tétel nem található." });
    res.json(db.prepare("SELECT * FROM cashflows WHERE id=?").get(req.params.id));
  });
  app.delete("/api/cashflows/:id", (req, res) => {
    db.prepare("DELETE FROM cashflows WHERE id=?").run(req.params.id);
    res.json({ ok: true });
  });
}
