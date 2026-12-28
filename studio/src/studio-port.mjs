// 剪輯器用邊個連接埠：記喺 studio/studio-port，更新唔會掂；剪輯器、AI 連接同更新程式都睇同一份。
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
export const DEFAULT_PORT = 48173;
const file = fileURLToPath(new URL('../studio-port', import.meta.url));
export const validPort = (v) => (/^[1-5]\d{4}$/.test(String(v ?? '').trim()) ? Number(v) : 0);
export const savedPort = () => (existsSync(file) ? validPort(readFileSync(file, 'utf8')) : 0);
export const savePort = (p) => { if (!validPort(p)) throw new Error('port'); if ((savedPort() || DEFAULT_PORT) !== Number(p)) writeFileSync(file, `${p}\n`); };
// 連得入或者霸唔到都當有人用緊；兩樣都要試，因為有啲系統容許兩個程式重疊
export async function portBusy(p) {
  const answered = await new Promise((done) => { const s = net.connect({ port: p, host: '127.0.0.1' }); const end = (v) => { s.destroy(); done(v); }; s.once('connect', () => end(true)); s.once('error', () => end(false)); s.setTimeout(800, () => end(false)); });
  if (answered) return true;
  return new Promise((done) => { const s = net.createServer(); s.once('error', () => done(true)); s.listen(p, '127.0.0.1', () => s.close(() => done(false))); });
}
export async function freePort(from = DEFAULT_PORT) { for (let p = from; p < from + 200 && validPort(p); p++) if (!(await portBusy(p))) return p; throw new Error('no free port'); }
