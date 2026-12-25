#!/usr/bin/env node
import { execFileSync, spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const STUDIO = path.join(HERE, 'studio');
const PORT = Number(process.env.ALTER_PORT || 48173);
const URL = `http://127.0.0.1:${PORT}`;
const NO_OPEN = process.argv.includes('--no-open');

function openBrowser(target) {
  if (NO_OPEN) return;
  try {
    if (process.platform === 'darwin') spawn('open', [target], { detached: true, stdio: 'ignore' }).unref();
    else if (process.platform === 'win32') spawn('cmd', ['/c', 'start', '', target], { detached: true, stdio: 'ignore' }).unref();
    else spawn('xdg-open', [target], { detached: true, stdio: 'ignore' }).unref();
  } catch {}
}

async function isAlreadyRunning() {
  try {
    const r = await fetch(`${URL}/api/health`, { signal: AbortSignal.timeout(1200) });
    if (!r.ok) return false;
    const j = await r.json();
    return Boolean(j?.ok);
  } catch {
    return false;
  }
}

const [nvMaj, nvMin] = process.versions.node.split('.').map(Number);
if (nvMaj < 22 || (nvMaj === 22 && nvMin < 19)) {
  console.error(`[Alter Cut] Node.js >= 22.19 is required (found v${process.versions.node}).`);
  console.error('[Alter Cut] 需要 Node.js 22.19 或更新版本：macOS: brew install node | Windows: winget install OpenJS.NodeJS.LTS | Linux: https://nodejs.org/');
  process.exit(1);
}
for (const tool of ['ffmpeg', 'ffprobe']) {
  try { execFileSync(tool, ['-version'], { stdio: 'ignore' }); }
  catch {
    console.error(`[Alter Cut] Missing required tool: ${tool}.`);
    console.error('[Alter Cut] 找不到 ' + tool + '。macOS: brew install ffmpeg | Windows: winget install Gyan.FFmpeg | Linux: sudo apt install ffmpeg');
    process.exit(1);
  }
}
function checkPortFree(p) {
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.once('error', () => resolve(false));
    srv.once('listening', () => srv.close(() => resolve(true)));
    srv.listen(p, '127.0.0.1');
  });
}

if (!existsSync(path.join(STUDIO, 'node_modules'))) {
  console.log('[Alter Cut] First launch detected — installing studio dependencies...');
  execFileSync('npm', ['ci', '--ignore-scripts', '--no-audit', '--no-fund'], {
    cwd: STUDIO,
    stdio: 'inherit',
    timeout: 600000,
    shell: process.platform === 'win32',
  });
}

if (await isAlreadyRunning()) {
  console.log(`[Alter Cut] Editor is already running at ${URL}`);
  openBrowser(URL);
  process.exit(0);
}
if (!(await checkPortFree(PORT))) {
  console.error(`[Alter Cut] Port ${PORT} is already in use by another app. / 連接埠 ${PORT} 已被其他程式佔用。`);
  console.error(`[Alter Cut] Retry with another port: ALTER_PORT=${PORT + 1} npm start`);
  process.exit(1);
}

console.log(`[Alter Cut] Starting Alter Cut Studio on ${URL} ...`);
const child = spawn(process.execPath, ['server.mjs'], {
  cwd: STUDIO,
  env: { ...process.env, ALTER_PORT: String(PORT), HYPERFRAMES_NO_TELEMETRY: '1', HYPERFRAMES_NO_UPDATE_CHECK: '1' },
  stdio: 'inherit',
});

(async () => {
  for (let i = 0; i < 60; i++) {
    if (await isAlreadyRunning()) {
      openBrowser(URL);
      break;
    }
    await new Promise((r) => setTimeout(r, 250));
  }
})();

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => { child.kill(sig); });
}
child.on('exit', (code) => process.exit(code ?? 0));
