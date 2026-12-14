import path from "path";
import fs from "fs";

// Lefordított exe esetén az exe mappája az alap, fejlesztéskor (bun server/server.ts) a projekt mappája.
// Korábban fejlesztéskor a bun.exe mappájába került az adatbázis.
const isCompiled = !/^bun(\.exe)?$/i.test(path.basename(process.execPath));
export const baseDir = isCompiled ? path.dirname(process.execPath) : process.cwd();
export const dataDir = path.join(baseDir, "data");
fs.mkdirSync(dataDir, { recursive: true });

export const publicDir = fs.existsSync(path.join(baseDir, "public"))
  ? path.join(baseDir, "public")
  : path.join(process.cwd(), "public");

export const PORT = 3000;
export const APP_URL = `http://127.0.0.1:${PORT}`;
// Csak ezekről a címekről fogadunk kérést (DNS-rebinding és más weboldalak kizárása)
export const ALLOWED_HOSTS = [`127.0.0.1:${PORT}`, `localhost:${PORT}`];
