import type { Express } from "express";
import { db } from "../db/connection";
import { numOrNull } from "../utils/coerce";
import { ASSET_CATEGORIES, CURRENCIES, nonNegative, oneOf, optionalText, requiredText } from "../utils/validate";

const assetArgs = (x: any) => [
  requiredText(x.name, "Add meg a megnevezést."), oneOf(x.category, ASSET_CATEGORIES, "Érvénytelen kategória."),
  nonNegative(x.amount, "Az összeg legyen nemnegatív szám."), oneOf(x.currency ?? "HUF", CURRENCIES, "Érvénytelen pénznem."),
  optionalText(x.note), numOrNull(x.quantity), numOrNull(x.price),
];

export function registerAssetRoutes(app: Express) {
  app.post("/api/assets", (req, res) => {
    const r = db.prepare("INSERT INTO assets (name,category,amount,currency,note,quantity,price) VALUES (?,?,?,?,?,?,?)").run(...(assetArgs(req.body) as any[]));
    res.json(db.prepare("SELECT * FROM assets WHERE id=?").get(Number(r.lastInsertRowid)));
  });
  app.put("/api/assets/:id", (req, res) => {
    const r = db.prepare("UPDATE assets SET name=?, category=?, amount=?, currency=?, note=?, quantity=?, price=? WHERE id=?").run(...(assetArgs(req.body) as any[]), req.params.id);
    if (!r.changes) return res.status(404).json({ message: "Az eszköz nem található." });
    res.json(db.prepare("SELECT * FROM assets WHERE id=?").get(req.params.id));
  });
  app.delete("/api/assets/:id", (req, res) => {
    db.prepare("DELETE FROM assets WHERE id=?").run(req.params.id);
    res.json({ ok: true });
  });
}
