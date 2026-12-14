import type { Express } from "express";
import { db } from "../db/connection";
import { flag } from "../utils/coerce";
import { COUPON_FREQUENCIES, ValidationError, isoDate, nonNegative, oneOf, optionalText, requiredText } from "../utils/validate";

const bondArgs = (x: any) => {
  const purchaseDate = isoDate(x.purchaseDate, "Adj meg érvényes vásárlási dátumot.");
  const maturityDate = isoDate(x.maturityDate, "Adj meg érvényes lejárati dátumot.");
  if (maturityDate <= purchaseDate) throw new ValidationError("A lejárat legyen a vásárlás után.");
  const rateSteps = optionalText(x.rateSteps, 200);
  if (rateSteps && rateSteps.split(/[;,\s]+/).filter(Boolean).some((s) => !(Number(s) >= 0))) {
    throw new ValidationError("A kamatsávok csak nemnegatív számok lehetnek, vesszővel elválasztva.");
  }
  return [
    requiredText(x.type, "Add meg a papír típusát."), requiredText(x.series, "Add meg a sorozatot / címkét."),
    nonNegative(x.principal, "A névérték legyen nemnegatív szám."), nonNegative(x.annualRate, "Az éves kamat legyen nemnegatív szám."),
    purchaseDate, maturityDate, flag(x.reinvestInterest), nonNegative(x.reinvestRate ?? 0, "Az újrabefektetési kamat legyen nemnegatív szám."),
    oneOf(x.couponFrequency ?? "quarterly", COUPON_FREQUENCIES, "Érvénytelen kupongyakoriság."), optionalText(x.notes), flag(x.liquid), rateSteps,
    x.enabled === undefined ? 1 : flag(x.enabled),
  ];
};

export function registerBondRoutes(app: Express) {
  app.post("/api/bonds", (req, res) => {
    const r = db
      .prepare("INSERT INTO bonds (type,series,principal,annualRate,purchaseDate,maturityDate,reinvestInterest,reinvestRate,couponFrequency,notes,liquid,rateSteps,enabled) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)")
      .run(...(bondArgs(req.body) as any[]));
    res.json(db.prepare("SELECT * FROM bonds WHERE id=?").get(Number(r.lastInsertRowid)));
  });
  app.put("/api/bonds/:id", (req, res) => {
    const r = db
      .prepare("UPDATE bonds SET type=?, series=?, principal=?, annualRate=?, purchaseDate=?, maturityDate=?, reinvestInterest=?, reinvestRate=?, couponFrequency=?, notes=?, liquid=?, rateSteps=?, enabled=? WHERE id=?")
      .run(...(bondArgs(req.body) as any[]), req.params.id);
    if (!r.changes) return res.status(404).json({ message: "A papír nem található." });
    res.json(db.prepare("SELECT * FROM bonds WHERE id=?").get(req.params.id));
  });
  app.delete("/api/bonds/:id", (req, res) => {
    db.prepare("DELETE FROM bonds WHERE id=?").run(req.params.id);
    res.json({ ok: true });
  });
}
