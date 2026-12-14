import type { Express } from "express";

export const APP_ID = "moneeey";
// Nagyobb, mint a kliens 5 mp-es szívverése: ha közben bármelyik nyitott ablak jelentkezik, nem állunk le
const QUIT_GRACE_MS = 8000;

export function registerLifecycleRoutes(app: Express) {
  let lastPing = Date.now();
  let quitTimer: ReturnType<typeof setTimeout> | null = null;
  app.get("/api/ping", (_req, res) => {
    lastPing = Date.now();
    res.json({ ok: true, app: APP_ID });
  });
  // Egy ablak bezárult: csak akkor lépünk ki, ha a türelmi idő alatt egyetlen ablak sem jelentkezett
  app.post("/api/quit", (_req, res) => {
    res.end();
    const requestedAt = Date.now();
    if (quitTimer) clearTimeout(quitTimer);
    quitTimer = setTimeout(() => {
      quitTimer = null;
      if (lastPing <= requestedAt) process.exit(0);
    }, QUIT_GRACE_MS);
  });
}
