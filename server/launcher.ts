import path from "path";
import fs from "fs";
import { spawn, spawnSync } from "child_process";
import type { Express } from "express";
import { dataDir, PORT, APP_URL } from "./config";
import { APP_ID } from "./routes/lifecycle";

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
    [`--app=${APP_URL}`, `--user-data-dir=${path.join(dataDir, "edge-profile")}`, "--no-first-run", "--window-size=1366,928"],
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
    openBrowser();
  });
  server.on("error", (err) => void handleListenError(err as NodeJS.ErrnoException));
}
