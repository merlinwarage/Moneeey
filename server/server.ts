import express from "express";
import type { NextFunction, Request, Response } from "express";
import path from "path";
import { publicDir, ALLOWED_HOSTS } from "./config";
import { createTables, migrate } from "./db/schema";
import { seed } from "./db/seed";
import { registerLifecycleRoutes } from "./routes/lifecycle";
import { registerSettingsRoutes } from "./routes/settings";
import { registerCashflowRoutes } from "./routes/cashflows";
import { registerBondRoutes } from "./routes/bonds";
import { registerAssetRoutes } from "./routes/assets";
import { registerSnapshotRoutes } from "./routes/snapshots";
import { startServer } from "./launcher";

createTables();
migrate();
seed();

const app = express();

// Csak a saját, helyi ablakból: egy másik weboldal (a gépen futó böngészőből) ne tudjon írni vagy leállítani,
// és DNS-rebindinggel se lehessen kiolvasni az adatokat.
app.use((req, res, next) => {
  if (!ALLOWED_HOSTS.includes(req.headers.host ?? "")) return res.status(403).json({ message: "Tiltott hozzáférés." });
  const origin = req.headers.origin;
  if (req.method !== "GET" && req.method !== "HEAD" && origin && !ALLOWED_HOSTS.some((h) => origin === `http://${h}`)) {
    return res.status(403).json({ message: "Tiltott hozzáférés." });
  }
  next();
});
app.use(express.json());
// Helyi alkalmazás: a böngésző ne tároljon semmit, így új build után mindig a friss fájlok töltődnek be
app.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});
app.use(express.static(publicDir, { etag: false, lastModified: false, cacheControl: false }));

registerLifecycleRoutes(app);
registerSettingsRoutes(app);
registerCashflowRoutes(app);
registerBondRoutes(app);
registerAssetRoutes(app);
registerSnapshotRoutes(app);

app.get("*", (_req, res) => res.sendFile(path.join(publicDir, "index.html"), { etag: false, lastModified: false, cacheControl: false }));

// Hibák JSON-ként, magyar üzenettel (stack trace nélkül) – a kliens ezt jeleníti meg
app.use((err: Error & { status?: number }, _req: Request, res: Response, _next: NextFunction) => {
  const status = err.status && err.status >= 400 && err.status < 500 ? err.status : 500;
  if (status === 500) console.error(err);
  res.status(status).json({ message: err.name === "ValidationError" ? err.message : status === 500 ? "Szerverhiba: a művelet nem sikerült." : "Hibás kérés." });
});

startServer(app);
