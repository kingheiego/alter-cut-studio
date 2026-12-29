#!/usr/bin/env node
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import net from 'node:net';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const STUDIO = path.join(HERE, 'studio');
const SAMPLE = path.join(HERE, 'sample.mp4');
const WANT_FALLBACK = process.argv.includes('--ffmpeg-fallback');
const SKIP_INSTALL = process.argv.includes('--skip-install');

const [maj, min] = process.versions.node.split('.').map(Number);
if (maj < 22 || (maj === 22 && min < 19)) {
  console.error('需要 Node.js 22.19 或以上，目前版本：' + process.versions.node);
  process.exit(1);
}
for (const bin of ['ffmpeg', 'ffprobe']) {
  try {
    execFileSync(bin, ['-version'], { stdio: 'ignore' });
  } catch {
    console.error('找不到 ' + bin + '（Missing ' + bin + '）。請先安裝 FFmpeg：');
    console.error('  macOS:   brew install node ffmpeg');
    console.error('  Windows: winget install OpenJS.NodeJS.LTS Gyan.FFmpeg');
    console.error('  Linux:   sudo apt install ffmpeg');
    process.exit(1);
  }
}

// 依賴清單同上次裝嗰份一樣先跳過；更新後清單有變就會自動重裝
const STAMP = path.join(STUDIO, 'node_modules/.alter-cut-lock');
const LOCK = createHash('sha256').update(readFileSync(path.join(STUDIO, 'package-lock.json'))).digest('hex');
const READY = existsSync(STAMP) && readFileSync(STAMP, 'utf8') === LOCK;
if (!SKIP_INSTALL && !READY) {
  console.log('[1/4] 安裝 Alter Cut Studio 依賴...');
  execFileSync('npm', ['ci', '--ignore-scripts', '--no-audit', '--no-fund'], { cwd: STUDIO, stdio: 'inherit', timeout: 600000, shell: process.platform === 'win32' });
  writeFileSync(STAMP, LOCK);
}

const work = await fs.mkdtemp(path.join(os.tmpdir(), 'altercut-student-smoke-'));
const freePort = () => new Promise((res) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
const port = await freePort();
const url = 'http://127.0.0.1:' + port;
const env = { ...process.env, HOME: work, ALTER_PORT: String(port), ALTER_DATA_DIR: work, ALTER_BIND_HOST: '127.0.0.1', ALTER_BASE_URL: url, ALTER_FALLBACK_URL: url, HYPERFRAMES_NO_TELEMETRY: '1', HYPERFRAMES_NO_UPDATE_CHECK: '1' };

const srv = spawn(process.execPath, ['server.mjs'], { cwd: STUDIO, env, stdio: ['ignore', 'ignore', 'pipe'] });
let srvErr = '';
srv.stderr.on('data', (d) => { srvErr += String(d); });
let mcp;
try {
  for (let i = 0; i < 100; i++) {
    try {
      const r = await fetch(url + '/api/identity', { signal: AbortSignal.timeout(1500) });
      if (r.ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  const doctor = await (await fetch(url + '/api/doctor')).json();
  console.log('[2/4] 環境檢測:', JSON.stringify({ version: doctor.version, edition: doctor.edition, recommendedRenderMode: doctor.env?.recommendedRenderMode, preferredVideoEncoder: doctor.env?.preferredVideoEncoder }));
  if (doctor.edition !== 'free') throw new Error('Expected free edition, got ' + doctor.edition);

  const mediaDir = path.join(work, 'media');
  await fs.mkdir(mediaDir, { recursive: true });
  const id = '11111111-1111-4111-8111-000000000099';
  const buf = await fs.readFile(SAMPLE);
  await fs.writeFile(path.join(mediaDir, id + '.mp4'), buf);
  await fs.writeFile(path.join(mediaDir, id + '.json'), JSON.stringify({ id, name: 'sample.mp4', duration: 4, width: 640, height: 360, fps: 24, audio: true, hasAudio: true }));

  // Restart? No, call /api/import with raw bytes or spawn fresh MCP after seeding!
  srv.kill('SIGTERM');
  await new Promise((r) => setTimeout(r, 300));
  const srv2 = spawn(process.execPath, ['server.mjs'], { cwd: STUDIO, env, stdio: ['ignore', 'ignore', 'pipe'] });
  srv2.stderr.on('data', (d) => { srvErr += String(d); });
  try {
    for (let i = 0; i < 100; i++) {
      try { const r = await fetch(url + '/api/identity', { signal: AbortSignal.timeout(1500) }); if (r.ok) break; } catch {}
      await new Promise((r) => setTimeout(r, 200));
    }
    mcp = spawn(process.execPath, ['mcp-server.mjs'], { cwd: STUDIO, env, stdio: ['pipe', 'pipe', 'pipe'] });
    const rl = readline.createInterface({ input: mcp.stdout });
    const pending = new Map();
    let nid = 1;
    rl.on('line', (line) => { if (!line.trim()) return; const m = JSON.parse(line); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
    const rpc = (method, params = {}) => new Promise((res) => { const reqId = nid++; pending.set(reqId, res); mcp.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: reqId, method, params }) + '\n'); });
    await rpc('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'student-setup', version: '1' } });
    mcp.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
    const tl = await rpc('tools/list');
    const toolCount = tl.result?.tools?.length || 0;
    // Pinned public tool set: the reviewed 79 tools plus resource lookup.
    const names = (tl.result?.tools || []).map(t => t.name).sort();
    if (createHash('sha256').update(JSON.stringify(names)).digest('hex') !== 'e98c60575219ab9cea171666bef7c18a8ceb374bb7dcf35af6ccb1532cc96f76')
      throw new Error('Unexpected tool set; verify this installation.');
    console.log('[3/4] MCP 工具數量:', toolCount);

    await rpc('tools/call', { name: 'altercut_create_project', arguments: {
      id: 'student-smoke', name: '安裝測試', size: 'wide',
      patch: {
        fps: 24, includeAudio: true, muted: false,
        clips: [{ id, start: 0, end: 1.5, at: 0 }, { id, start: 2.0, end: 3.5, at: 1.5 }],
        mediaIds: [id],
        captionCues: [
          { id: 'c1', track: 'T', start: 0, end: 1.4, text: '安裝完成，可以開始剪片' },
          { id: 'c2', track: 'T2', start: 0, end: 1.4, text: 'Setup finished. Ready to edit.' },
        ],
        layers: WANT_FALLBACK ? [{ id: 'fx-note', kind: 'ac', presetId: 'ac-custom-mg', track: 'FX1', start: 0, duration: 1.5, label: '測試動態字卡', props: { ac: { fields: { title: 'DEMO' } } } }] : [],
      },
    } });

    const rj = await rpc('tools/call', { name: 'altercut_render_mp4', arguments: { projectId: 'student-smoke', renderMode: WANT_FALLBACK ? 'ffmpeg' : 'auto', allowFfmpegFallback: true } });
    const job = JSON.parse(rj.result.content[0].text);
    let st;
    for (let i = 0; i < 120; i++) {
      st = await (await fetch(url + '/api/job/' + job.id)).json();
      if (st.status === 'done' || st.status === 'failed') break;
      await new Promise((r) => setTimeout(r, 1000));
    }
    if (st.status !== 'done') throw new Error('Render failed: ' + JSON.stringify(st) + ' ' + srvErr);
    const outMp4 = path.join(HERE, 'first-render.mp4');
    const mp4Buf = Buffer.from(await (await fetch(url + '/export/' + job.id + '.mp4')).arrayBuffer());
    await fs.writeFile(outMp4, mp4Buf);
    console.log('[4/4] 試剪完成:', JSON.stringify({ output: outMp4, bytes: mp4Buf.length, renderEngine: st.renderEngine, unsupportedFeatures: st.unsupportedFeatures, dims: st.actualOutputDimensions }));
  } finally {
    mcp?.kill('SIGTERM');
    srv2.kill('SIGTERM');
  }
} finally {
  srv.kill('SIGTERM');
  await fs.rm(work, { recursive: true, force: true }).catch(() => {});
}
