import path from "path";
import fs from "fs";
import os from "os";
import { spawn, spawnSync } from "child_process";
import type { Express } from "express";
import { dataDir, PORT, APP_URL } from "./config";
import { APP_ID } from "./routes/lifecycle";

// Az Edge-profil eldobható: az oldal nem tárol semmit a böngészőben (minden adat a SQLite-ban van),
// ezért a profil a TEMP-be kerül, és induláskor/kilépéskor töröljük. A data\ mappában csak az adatbázis marad.
const browserProfileDir = path.join(os.tmpdir(), "moneeey-edge-profile");
const legacyProfileDir = path.join(dataDir, "edge-profile");

function removeDir(dir: string) {
  try {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 });
  } catch {
    // zárolt fájl (pl. még leálló Edge): a következő induláskor töröljük
  }
}
export const cleanupBrowserProfile = () => removeDir(browserProfileDir);

// Minél kevesebb lemezírás: nincs gyorsítótár, bővítmény (pl. kívülről telepített böngészővédelem), komponens-frissítés, szinkron
const EDGE_FLAGS = [
  "--no-first-run",
  "--no-default-browser-check",
  "--disable-extensions",
  "--disable-component-update",
  "--disable-background-networking",
  "--disable-sync",
  "--disable-breakpad",
  "--disk-cache-size=1",
  "--media-cache-size=1",
  "--disable-gpu-shader-disk-cache",
  "--window-size=1366,928",
];

function openBrowser() {
  const edge = [
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  ].find(fs.existsSync);
  if (!edge) {
    spawn("cmd", ["/c", "start", "", APP_URL], { detached: true, stdio: "ignore" }).unref();
    return;
  }
  spawn(
    edge,
    [`--app=${APP_URL}`, `--user-data-dir=${browserProfileDir}`, ...EDGE_FLAGS],
    { detached: true, stdio: "ignore" },
  ).unref();
}

// A konzol rejtett (--windows-hide-console), ezért a végzetes hibát ablakban jelezzük
function showError(message: string) {
  console.error(message);
  const ps = `Add-Type -AssemblyName PresentationFramework; [System.Windows.MessageBox]::Show('${message.replace(/'/g, "''")}', 'Moneeey') | Out-Null`;
  spawnSync("powershell", ["-NoProfile", "-Command", ps], { stdio: "ignore", windowsHide: true });
}

// Foglalt port: ha egy már futó Moneeey az, csak új ablakot nyitunk hozzá és kilépünk
async function handleListenError(err: NodeJS.ErrnoException) {
  if (err.code !== "EADDRINUSE") {
    showError(`A Moneeey nem tudott elindulni: ${err.message}`);
    process.exit(1);
  }
  try {
    const data = (await (await fetch(`${APP_URL}/api/ping`)).json()) as { app?: string };
    if (data?.app === APP_ID) {
      openBrowser();
      setTimeout(() => process.exit(0), 1000);
      return;
    }
  } catch {
    // nem Moneeey válaszolt
  }
  showError(`A Moneeey nem tudott elindulni: a ${PORT}-es portot egy másik alkalmazás használja.`);
  process.exit(1);
}

export function startServer(app: Express) {
  const server = app.listen(PORT, "127.0.0.1", () => {
    console.log(APP_URL);
    // Csak az egyetlen futó példány takarít (a második indítás a meglévő ablak profilját nem bántja)
    removeDir(legacyProfileDir);
    cleanupBrowserProfile();
    process.on("exit", cleanupBrowserProfile);
    openBrowser();
  });
  server.on("error", (err) => void handleListenError(err as NodeJS.ErrnoException));
}
