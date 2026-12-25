#!/usr/bin/env node
import fs from 'node:fs';
import {version} from '../src/update-channel.mjs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { execFile as execFileCb, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const run = promisify(execFileCb);
const selfPath = fs.realpathSync(fileURLToPath(import.meta.url));
const root = path.resolve(path.dirname(selfPath), '..');
const pub = path.join(root, 'public');
const dataDir = process.env.ALTER_DATA_DIR || path.join(root, 'local-data');
const packsDir = path.join(dataDir, 'packs');
process.env.HYPERFRAMES_NO_TELEMETRY ||= '1';
process.env.HYPERFRAMES_NO_UPDATE_CHECK ||= '1';
const args = process.argv.slice(2);
const wantJson = args.includes('--json');

function getFlag(name, fallback = '') {
  const idx = args.indexOf(name);
  if (idx >= 0 && args[idx + 1] && !args[idx + 1].startsWith('--')) return args[idx + 1];
  const eq = args.find((a) => a.startsWith(`${name}=`));
  return eq ? eq.slice(name.length + 1) : fallback;
}

const preferred=fs.existsSync(path.join(root,'studio-port'))?fs.readFileSync(path.join(root,'studio-port'),'utf8').trim():'';
const port = Number(getFlag('--port', process.env.ALTER_PORT || (/^[1-5]\d{4}$/.test(preferred)?preferred:'48173')));
const base = `http://127.0.0.1:${port}`;
const pos = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && ['--port', '--project', '--out'].includes(args[i - 1])));
const cmd = pos[0] || 'help';

function out(obj, textFallback) {
  if (wantJson) console.log(JSON.stringify(obj, null, 2));
  else console.log(textFallback || JSON.stringify(obj, null, 2));
}

async function checkBin(bin, checkArgs = ['-version']) {
  try {
    const { stdout, stderr } = await run(bin, checkArgs, { timeout: 8000 });
    return { ok: true, version: (stdout || stderr || '').split('\n')[0].trim() };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

async function studioStatus() {
  try {
    const r = await fetch(`${base}/api/${cmd==='doctor'?'status':'identity'}`);
    if (!r.ok) return { running: false };
    const info=await r.json();
    return { ...info, running: info.app==='alter.cut/1' };
  } catch {
    return { running: false };
  }
}

async function api(route, method = 'GET', bodyObj) {
  const r = await fetch(`${base}${route}`, {
    method,
    headers: { 'X-Alter-Local-Client': 'mcp', ...(bodyObj ? { 'Content-Type': 'application/json' } : {}) },
    ...(bodyObj ? { body: JSON.stringify(bodyObj) } : {}),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
  return j;
}

if (cmd === 'doctor') {
  const [ffmpeg, ffprobe, hyperframes, studio] = await Promise.all([
    checkBin('ffmpeg', ['-version']),
    checkBin('ffprobe', ['-version']),
    checkBin(fs.existsSync(path.join(os.homedir(), '.local/bin/hyperframes')) ? path.join(os.homedir(), '.local/bin/hyperframes') : 'npx', ['--version']),
    studioStatus(),
  ]);
  const visionMaskPath = path.join(root, 'bin', 'alter-vision-mask');
  const packs = [];
  if (fs.existsSync(packsDir)) {
    for (const d of await fsp.readdir(packsDir)) {
      const mf = path.join(packsDir, d, 'alterpack.manifest.json');
      if (fs.existsSync(mf)) packs.push(JSON.parse(await fsp.readFile(mf, 'utf8')));
    }
  }
  const report = {
    ok: ffmpeg.ok && ffprobe.ok,
    version,
    engine: 'hyperframes-only',
    root,
    node: process.version,
    ffmpeg: ffmpeg.ok,
    ffprobe: ffprobe.ok,
    visionMask: fs.existsSync(visionMaskPath),
    hyperframesCli: fs.existsSync(path.join(os.homedir(), '.local/bin/hyperframes')) || hyperframes.ok,
    studioRunning: studio.running,
    studioUrl: studio.running ? base : null,
    installedPacks: packs,
    effectsCount: fs.existsSync(path.join(pub, 'library-clean')) ? (await fsp.readdir(path.join(pub, 'library-clean'))).filter((f) => f.endsWith('.jpg')).length : 0,
    showcaseClipsCount: fs.existsSync(path.join(pub, 'showcase-media')) ? (await fsp.readdir(path.join(pub, 'showcase-media'))).filter((f) => f.endsWith('.mp4')).length : 0,
    audioCount: studio.audioCount || 0,
  };
  out(report, `Alter Cut v${version} (HyperFrames Only) · ffmpeg=${report.ffmpeg} hyperframes=${report.hyperframesCli} vision=${report.visionMask} studio=${report.studioRunning ? base : 'stopped'} fx=${report.effectsCount} sfx=${report.audioCount}`);
  process.exit(report.ok ? 0 : 1);
}

if (cmd === 'preview' || cmd === 'start') {
  const cur = await studioStatus();
  if (cur.running) { out({ ok: true, url: base, version: cur.version }); process.exit(0); }
  const bg = args.includes('--background') || cmd === 'start';
  const child = spawn('node', [path.join(root, 'server.mjs')], { cwd: root, env: { ...process.env, ALTER_PORT: String(port) }, detached: bg, stdio: bg ? 'ignore' : 'inherit' });
  if (bg) {
    child.unref();
    for (let i = 0; i < 30; i++) {
      await new Promise((r) => setTimeout(r, 250));
      const st = await studioStatus();
      if (st.running) { out({ ok: true, url: base, version: st.version }); process.exit(0); }
    }
    console.error(`Alter Cut studio failed to become ready on ${base}`);
    process.exit(1);
  }
  process.exit(0);
}

if (cmd === 'skills') {
  const sub = pos[1] || 'install';
  if (sub === 'install') {
    const srcSkills = path.join(root, 'skills');
    const skillDirs = fs.existsSync(srcSkills) ? (await fsp.readdir(srcSkills)).filter((d) => fs.statSync(path.join(srcSkills, d)).isDirectory()) : [];
    const targets = [path.join(os.homedir(), '.codex', 'skills'), path.join(os.homedir(), '.agents', 'skills')];
    const installed = [];
    for (const targetRoot of targets) {
      await fsp.mkdir(targetRoot, { recursive: true });
      for (const name of skillDirs) {
        const dst = path.join(targetRoot, name);
        await fsp.cp(path.join(srcSkills, name), dst, { recursive: true, force: true });
        installed.push(dst);
      }
    }
    out({ ok: true, skills: skillDirs, installed }, `Installed ${skillDirs.length} Alter Cut skills (${skillDirs.join(', ')}) to ~/.codex/skills and ~/.agents/skills`);
    process.exit(0);
  }
}

async function resolveProjectId() {
  const explicit = getFlag('--project', '');
  if (explicit) return explicit;
  const res = await api('/api/projects');
  if (res.projects?.[0]?.id) return res.projects[0].id;
  const created = await api('/api/projects', 'POST', {id:`proj-${Date.now().toString(36)}`,p:{schema:'alter.cut/1',name:'IG Reels Edit',size:'tall',clips:[]}});
  return created.id;
}

if (cmd === 'prompt') {
  const promptText = pos.slice(1).join(' ').trim();
  if (!promptText) { console.error('Usage: altercut prompt "<instruction>" [--project <id>]'); process.exit(1); }
  const projectId = await resolveProjectId();
  const res = await api('/api/prompt-apply', 'POST', { projectId, prompt: promptText });
  out(res, `Applied ${res.matchedPreset || res.mode} onto project "${projectId}"`);
  process.exit(0);
}

if (cmd === 'audio') {
  const sub = pos[1] || 'search';
  const q = pos.slice(2).join(' ').trim();
  if (sub === 'search') {
    const res = await api(`/api/audio/catalog?q=${encodeURIComponent(q)}`);
    out(res, `Matched ${res.items?.length || 0} audio items:\n` + (res.items || []).slice(0, 10).map((x) => `  - ${x.filename} (${x.source}, ${x.duration}s) :: ${x.use_for?.join(', ')}`).join('\n'));
    process.exit(0);
  }
  if (sub === 'synth') {
    const res = await api('/api/audio/earshot-make', 'POST', { prompt: q || 'whoosh transition 0.45s' });
    out(res, `Earshot created: ${res.item?.filename} (${res.item?.duration}s) -> ${res.item?.url}`);
    process.exit(0);
  }
  if (sub === 'openverse') {
    const res = await api(`/api/audio/openverse?q=${encodeURIComponent(q || 'whoosh')}`);
    if (args.includes('--download') && res.results?.[0]) {
      const dl = await api('/api/audio/openverse-download', 'POST', { item: res.results[0] });
      out(dl, `Downloaded Openverse -> ${dl.item?.filename}`);
    } else {
      out(res, `Openverse found ${res.results?.length || 0} tracks`);
    }
    process.exit(0);
  }
  if (sub === 'auto-match') {
    const projectId = await resolveProjectId();
    const res = await api('/api/audio/ai-match', 'POST', { projectId, prompt: q });
    out(res, `Auto-matched ${res.createdLayers?.length || 0} SFX cues onto A1`);
    process.exit(0);
  }
  if (sub === 'plan-cues') {
    const projectId = getFlag('--project', '') || await resolveProjectId();
    const res = await api('/api/audio/plan-cues', 'POST', { projectId });
    out(res, `Planned ${res.totalCues || 0} sound cues (${res.reusableFromVault || 0} in Custom SFX Vault, ${res.needsNewGeneration || 0} ready for OpenAI Sound generation)`);
    process.exit(0);
  }
  if (sub === 'catalog') {
    const filePath = getFlag('--file', pos[2] || '');
    const name = getFlag('--name', '');
    const category = getFlag('--category', '');
    const prompt = getFlag('--prompt', '');
    const projectId = getFlag('--project', '');
    const atRaw = getFlag('--at', '');
    const gainRaw = getFlag('--gain', '');
    const payload = {
      filePath: filePath ? path.resolve(filePath) : '',
      name,
      category,
      prompt,
      ...(projectId ? { projectId } : {}),
      ...(atRaw !== '' ? { at: Number(atRaw) } : {}),
      ...(gainRaw !== '' ? { gainDb: Number(gainRaw) } : {}),
    };
    const res = await api('/api/audio/catalog-sound', 'POST', payload);
    out(res, `Cataloged "${res.item?.name}" [${res.categoryLabel}] (peak @ ${res.syncLeadMs}ms) -> ${res.item?.filename}${res.placedLayers?.length ? ` + synced ${res.placedLayers.length} timeline cue(s)` : ''}`);
    process.exit(0);
  }
}

if (cmd === 'render-fallback') {
  const projArg = getFlag('--project', pos[1] || '');
  const outArg = getFlag('--out', 'render-fallback.mp4');
  if (!projArg) throw new Error('Usage: altercut render-fallback <projectJsonOrId> <out.mp4>');
  const { renderProjectWithFfmpegFallback } = await import('../src/ffmpeg-fallback-render.mjs');
  let doc;
  if (fs.existsSync(projArg)) doc = JSON.parse(await fsp.readFile(projArg, 'utf8'));
  else doc = JSON.parse(await fsp.readFile(path.join(dataDir, 'projects', `${projArg}.json`), 'utf8'));
  const mediaDir = fs.existsSync(projArg) ? path.resolve(path.dirname(projArg), '../media') : path.join(dataDir, 'media');
  const assetsMap = new Map();
  if (fs.existsSync(mediaDir)) {
    for (const f of await fsp.readdir(mediaDir)) {
      if (!f.endsWith('.json')) continue;
      const m = JSON.parse(await fsp.readFile(path.join(mediaDir, f), 'utf8'));
      const mp4 = path.join(mediaDir, `${m.id}.mp4`);
      if (fs.existsSync(mp4)) assetsMap.set(m.id, { ...m, file: mp4 });
    }
  }
  const res = await renderProjectWithFfmpegFallback({ project: doc, assetsMap, outFile: path.resolve(outArg), rootDir: root });
  out(res, `Rendered (${res.renderEngine}) -> ${res.outFile} (${res.duration.toFixed(2)}s)`);
  process.exit(0);
}

// Remote sync commands excluded in public edition.

if (cmd === 'cache-status' || cmd === 'cache-slim') {
  if (cmd === 'cache-status') { out(await api('/api/cache/status')); process.exit(0); }
  const ttlRaw = getFlag('--ttl-hours', '');
  const all = args.includes('--all');
  const res = await api('/api/cache/slim', 'POST', {
    mode: all ? 'all-except-active' : 'idle',
    ...(ttlRaw !== '' ? { ttlHours: Number(ttlRaw) } : {}),
  });
  out(res); process.exit(0);
}

if (cmd === 'pack') {
  const sub = pos[1] || 'list';
  if (sub === 'list') { out(await api('/api/packs')); process.exit(0); }
  if (sub === 'export') { out(await api('/api/packs/export', 'POST', { outFile: getFlag('--out', pos[2] || '') })); process.exit(0); }
  if (sub === 'install') { out(await api('/api/packs/install', 'POST', { packFile: path.resolve(pos[2] || '') })); process.exit(0); }
}

console.log(`Alter Cut CLI v${version} — Pure HyperFrames IG Editor + 3-Engine Audio
Usage:
  altercut doctor [--json]
  altercut preview [--background] | start
  altercut skills install
  altercut prompt "<instruction>" [--project <id>]
  altercut audio search <query>
  altercut audio synth "<prompt>"
  altercut audio openverse <query> [--download]
  altercut audio auto-match [prompt] [--project <id>]
  altercut pack list | export [--out <file>] | install <pack.zip>`);
