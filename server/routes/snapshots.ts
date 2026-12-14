import type { Express } from "express";
import { db } from "../db/connection";
import { ValidationError, isoDate } from "../utils/validate";

const AMOUNTS = ["netWorth", "cash", "bank", "bonds", "etf", "stock", "other", "liabilities"] as const;
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

type Row = Record<string, unknown> & { forecast: string };
const parse = (r: Row | null) => {
  if (!r) return r;
  let forecast: unknown = [];
  try { forecast = JSON.parse(r.forecast || "[]"); } catch { /* sérült mező: üres előrejelzés */ }
  return { ...r, forecast };
};
export const listSnapshots = () => (db.prepare("SELECT * FROM snapshots ORDER BY month").all() as Row[]).map(parse);

export function registerSnapshotRoutes(app: Express) {
  // A hónap pillanatképét a kliens számolja és küldi; ugyanarra a hónapra mindig felülírja (a hónap utolsó állapota marad)
  app.post("/api/snapshots", (req, res) => {
    const x = req.body || {};
    const month = String(x.month ?? "");
    if (!MONTH.test(month)) throw new ValidationError("Érvénytelen hónap.");
    const takenAt = isoDate(x.takenAt, "Érvénytelen rögzítési dátum.");
    const amounts = AMOUNTS.map((k) => {
      const n = Number(x[k]);
      if (x[k] === null || x[k] === undefined || x[k] === "" || !Number.isFinite(n)) throw new ValidationError(`Érvénytelen érték: ${k}.`);
      return n;
    });
    const forecast = (Array.isArray(x.forecast) ? x.forecast : [])
      .slice(0, 24)
      .filter((p: unknown) => Array.isArray(p) && MONTH.test(String(p[0])) && Number.isFinite(Number(p[1])))
      .map((p: unknown[]) => [String(p[0]), Number(p[1])]);
    db.prepare(
      `INSERT INTO snapshots (month, takenAt, ${AMOUNTS.join(", ")}, forecast) VALUES (?, ?, ${AMOUNTS.map(() => "?").join(", ")}, ?)
       ON CONFLICT(month) DO UPDATE SET takenAt = excluded.takenAt, ${AMOUNTS.map((k) => `${k} = excluded.${k}`).join(", ")}, forecast = excluded.forecast`,
    ).run(month, takenAt, ...amounts, JSON.stringify(forecast));
    res.json(parse(db.prepare("SELECT * FROM snapshots WHERE month=?").get(month) as Row));
  });
}
