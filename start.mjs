#!/usr/bin/env node
// 開啟 Alter Cut Studio：npm start
// 自選連接埠：npm start -- --port 50000（會記住）。同一個 Wi-Fi 嘅手機要用：npm start -- --wifi
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_PORT, freePort, portBusy, savedPort, savePort, validPort } from './studio/src/studio-port.mjs';
import { installId } from './studio/src/update-channel.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), STUDIO = path.join(HERE, 'studio'), args = process.argv.slice(2);
const NO_OPEN = args.includes('--no-open') || process.env.ALTER_NO_OPEN === '1', WIFI = args.includes('--wifi');
const say = (zh, en) => console.log(`[Alter Cut] ${zh}\n[Alter Cut] ${en}`), stop = (zh, en) => { console.error(`[Alter Cut] ${zh}\n[Alter Cut] ${en}`); process.exit(1); };
const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 19)) stop(`需要 Node.js 22.19 或更新版本，而家係 ${process.versions.node}。macOS: brew install node | Windows: winget install OpenJS.NodeJS.LTS`, `Node.js 22.19 or later is required (found ${process.versions.node}). https://nodejs.org/`);
for (const tool of ['ffmpeg', 'ffprobe']) { try { execFileSync(tool, ['-version'], { stdio: 'ignore' }); } catch { stop(`找不到 ${tool}。macOS: brew install ffmpeg | Windows: winget install Gyan.FFmpeg | Linux: sudo apt install ffmpeg`, `Missing required tool: ${tool}.`); } }

const i = args.findIndex((a) => a === '--port' || a.startsWith('--port=')), asked = i < 0 ? process.env.ALTER_PORT || '' : args[i].includes('=') ? args[i].split('=')[1] : args[i + 1] || '';
if ((asked || i >= 0) && !validPort(asked)) stop('連接埠要係 10000 至 59999 之間嘅數字，例如 npm start -- --port 50000', 'The port must be a number from 10000 to 59999, e.g. npm start -- --port 50000');
let port = validPort(asked) || savedPort() || DEFAULT_PORT;
const link = () => `http://127.0.0.1:${port}`;
// 認住係咪呢份安裝；其他程式或者另一份 Alter Cut 都當係佔用咗
const mine = () => fetch(`${link()}/api/identity`, { signal: AbortSignal.timeout(1500) }).then((r) => r.json()).then((j) => j?.app === 'alter.cut/1' && j.install === installId).catch(() => false);
const openBrowser = () => {
  if (NO_OPEN) return;
  const [cmd, a] = process.platform === 'darwin' ? ['open', [link()]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', link()]] : ['xdg-open', [link()]];
  const p = spawn(cmd, a, { detached: true, stdio: 'ignore' }); p.on('error', () => {}); p.unref();
};
if (await mine()) { say(`剪輯器已經開緊：${link()}`, `The editor is already running at ${link()}`); openBrowser(); process.exit(0); }
if (await portBusy(port)) {
  const old = port;
  if (asked) stop(`連接埠 ${old} 已被其他程式使用。可以改用 npm start -- --port ${await freePort(old + 1)}`, `Port ${old} is in use by another program. Try npm start -- --port ${await freePort(old + 1)}`);
  port = await freePort(DEFAULT_PORT + 1);
  say(`連接埠 ${old} 已被其他程式使用，已自動改用 ${port}，之後會記住。`, `Port ${old} is in use by another program, so ${port} is used instead and remembered.`);
}
savePort(port);

// 依賴清單同上次裝嗰份一樣先跳過；更新後清單有變就會自動重裝
const STAMP = path.join(STUDIO, 'node_modules/.alter-cut-lock'), LOCK = createHash('sha256').update(readFileSync(path.join(STUDIO, 'package-lock.json'))).digest('hex');
if (!existsSync(STAMP) || readFileSync(STAMP, 'utf8') !== LOCK) {
  say('正在安裝所需組件…', 'Installing what the editor needs...');
  execFileSync('npm', ['ci', '--ignore-scripts', '--no-audit', '--no-fund'], { cwd: STUDIO, stdio: 'inherit', timeout: 600000, shell: process.platform === 'win32' });
  writeFileSync(STAMP, LOCK);
}
say(`正在開啟：${link()}`, `Starting at ${link()}`);
if (WIFI) say('同一個 Wi-Fi 嘅裝置都可以打開同修改你嘅工程，只應該喺信得過嘅網絡使用。', 'Any device on this Wi-Fi can open and edit your projects. Use this only on a network you trust.');
const child = spawn(process.execPath, ['server.mjs'], { cwd: STUDIO, stdio: 'inherit', env: { ...process.env, ALTER_PORT: String(port), ...(WIFI ? { ALTER_BIND_HOST: '0.0.0.0' } : {}), HYPERFRAMES_NO_TELEMETRY: '1', HYPERFRAMES_NO_UPDATE_CHECK: '1' } });
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => child.kill(sig));
child.on('exit', (code) => process.exit(code ?? 0));
for (let n = 0; n < 120; n++) { if (await mine()) { openBrowser(); break; } await new Promise((r) => setTimeout(r, 250)); }
