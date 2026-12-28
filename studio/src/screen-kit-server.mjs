// Screen-kit HTTP routes. Mounted from server.mjs; owns its own files under <state>/screen-kit-files.
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { randomUUID } from 'node:crypto';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { pipeline } from 'node:stream/promises';
import { Transform } from 'node:stream';
import {
  defaultScreenKit, normalizeScreenKit, parseCursorLog, suggestZoomsFromCursor, clicksFromCursor,
  realizeSpeeds, normZoom, skUid, applySkUpdate, syncMicToRecording,
} from './screen-kit.mjs';

const run = promisify(execFile);

// Frame differencing: low-res grayscale frames via ffmpeg, per-pixel change mask, then
// activity groups (where the screen keeps changing in one area) become zoom suggestions.
// Whole-screen changes (page switches, scrolls) end a group instead of creating one.
export async function motionZoomSuggestions(file, { duration, maxZooms = 8, scale = 2 } = {}) {
  const FPS = 6, W = 192, H = 108, GX = 16, GY = 9;
  const raw = await new Promise((ok, no) => {
    const ch = spawn('ffmpeg', ['-nostdin', '-v', 'error', '-i', file, '-vf', `fps=${FPS},scale=${W}:${H}:flags=area,format=gray`, '-f', 'rawvideo', '-']);
    const parts = [];
    ch.stdout.on('data', (d) => parts.push(d));
    ch.on('error', no);
    ch.on('close', (code) => (code === 0 ? ok(Buffer.concat(parts)) : no(Error('motion_analysis_failed'))));
  });
  const n = Math.floor(raw.length / (W * H));
  const frames = [];
  for (let f = 1; f < n; f++) {
    const a = raw.subarray((f - 1) * W * H, f * W * H), b = raw.subarray(f * W * H, (f + 1) * W * H);
    const cells = new Float32Array(GX * GY);
    let cnt = 0, tot = 0;
    for (let i = 0; i < W * H; i++) {
      const d = Math.abs(a[i] - b[i]);
      if (d <= 10) continue;
      cnt++; tot += d;
      cells[Math.floor(Math.floor(i / W) * GY / H) * GX + Math.floor((i % W) * GX / W)] += d;
    }
    frames.push({ t: f / FPS, cnt, tot, cells, cut: cnt > W * H * 0.22 });
  }
  const groups = [];
  let g = null;
  const close = () => { if (g) groups.push(g); g = null; };
  for (const fr of frames) {
    if (fr.cut) { close(); continue; }
    if (fr.cnt < 4) { if (g && fr.t - g.end > 1.0) close(); continue; }
    let cx = 0, cy = 0;
    fr.cells.forEach((v, i) => { cx += ((i % GX) + 0.5) / GX * v; cy += (Math.floor(i / GX) + 0.5) / GY * v; });
    cx /= fr.tot; cy /= fr.tot;
    if (g && (fr.t - g.end > 1.0 || Math.hypot(cx - g.x, cy - g.y) > 0.3)) close();
    if (!g) g = { start: fr.t, end: fr.t, x: cx, y: cy, w: 0, heat: new Float32Array(GX * GY), frames: 0 };
    g.end = fr.t; g.frames++;
    g.x = (g.x * g.w + cx * fr.tot) / (g.w + fr.tot); g.y = (g.y * g.w + cy * fr.tot) / (g.w + fr.tot); g.w += fr.tot;
    fr.cells.forEach((v, i) => { g.heat[i] += v; });
  }
  close();
  const scored = groups.filter((x) => x.frames >= 2 || x.w > 4000).map((x) => {
    const peak = Math.max(...x.heat);
    const hot = [...x.heat].map((v, i) => [v, i]).filter(([v]) => v > peak * 0.18);
    const xs = hot.map(([, i]) => (i % GX) / GX), ys = hot.map(([, i]) => Math.floor(i / GX) / GY);
    const spread = Math.max(Math.max(...xs) - Math.min(...xs) + 1 / GX, (Math.max(...ys) - Math.min(...ys) + 1 / GY) * 16 / 9 * 0.5625 * 1.0);
    // Prefer sustained, localized activity.
    return { ...x, spread, score: Math.log1p(x.w) * Math.min(4, x.end - x.start + 0.4) / Math.max(0.15, spread) };
  }).filter((x) => x.spread < 0.8);
  const picked = scored.sort((a, b) => b.score - a.score).slice(0, maxZooms).sort((a, b) => a.start - b.start);
  const out = [];
  for (const x of picked) {
    const prev = out.at(-1);
    const start = Math.max(0, x.start - 0.8, prev ? prev.end + 0.3 : 0), end = Math.min(duration || Infinity, Math.max(x.end + 1.0, start + 2.2));
    if (end - start < 1.6) continue;
    out.push(normZoom({ id: skUid('zm'), start, end, x: x.x * 100, y: x.y * 100, scale: Math.max(1.4, Math.min(scale, 0.75 / Math.max(0.18, x.spread) + 0.6)), source: 'motion', easeIn: 0.6, easeOut: 0.7 }));
  }
  return out;
}

async function audioStreams(file) {
  const { stdout } = await run('ffprobe', ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index,channels', '-of', 'json', file], { timeout: 20000 });
  return JSON.parse(stdout).streams || [];
}

export function createScreenKitRoutes({ state, assets, readProject, writeProject, checked, broadcast, json, body, ingest, audioDir, initial }) {
  const filesDir = path.join(state, 'screen-kit-files');
  fs.mkdirSync(filesDir, { recursive: true });

  const save = async (projectId, p, summary, src = 'screen-kit') => {
    let doc;
    try { doc = await readProject(projectId); } catch { doc = { id: projectId, p: initial(), notes: '' }; }
    const saved = await writeProject({ ...doc, p: checked(p), updatedAt: Date.now(), agent: doc.agent || 'Screen kit' });
    broadcast('project-updated', { projectId: saved.id, project: saved, source: src, summary });
    return saved;
  };
  const load = async (data) => {
    if (data.p) return checked(data.p);
    const doc = await readProject(data.projectId);
    return doc.p;
  };
  const withSk = (p) => ({ ...p, screenKit: normalizeScreenKit(p.screenKit || defaultScreenKit()) });

  // Store an upload (or a local file for MCP) then split audio streams: stream 0 stays with the
  // video as "system", the second stream becomes a separate "mic" audio file.
  // Register a split audio file in the local audio catalog (meta sidecar) so waveform,
  // preview and export resolve it by id like any other custom sound.
  async function registerAudio(id, name, kind) {
    const file = path.join(audioDir, id + '.wav');
    const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]);
    const duration = Number(stdout) || 1;
    await fsp.writeFile(file + '.json', JSON.stringify({ id, name, category: 'voice', source: 'screen-kit', license: 'Local / User', duration, use_for: [kind === 'mic' ? '麥克風旁白' : '錄影聲音'], tags: ['screen-kit', kind] }));
    broadcast('audio-changed', {});
    return { id, name, url: `/audio-custom/${id}.wav`, duration, role: kind };
  }

  async function importFile(src, name, role) {
    const streams = await audioStreams(src).catch(() => []);
    const extra = [];
    if (role === 'audio') {
      const id = `sk-audio-${randomUUID().slice(0, 8)}`;
      await run('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-i', src, '-vn', '-ac', '2', '-ar', '48000', path.join(audioDir, id + '.wav')], { timeout: 300000 });
      return { audio: await registerAudio(id, name, 'mic') };
    }
    for (let k = 1; k < streams.length && k < 4; k++) {
      const id = `sk-${k === 1 ? 'mic' : 'aux' + k}-${randomUUID().slice(0, 8)}`;
      await run('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-i', src, '-map', `0:a:${k}`, '-ac', '2', '-ar', '48000', path.join(audioDir, id + '.wav')], { timeout: 300000 });
      extra.push(await registerAudio(id, `${name} · ${k === 1 ? 'mic' : 'audio ' + (k + 1)}`, k === 1 ? 'mic' : 'aux'));
    }
    const media = await ingest(fs.createReadStream(src), name);
    return { media, audioStreams: streams.length, extraAudio: extra };
  }

  function placeMic(p, audio, gainDb = 0) {
    const sk = p.screenKit;
    const old = sk.audio.micLayerId;
    const layers = (p.layers || []).filter((l) => !old || !(l.id === old || l.id.startsWith(old + '-')));
    const id = `sk-mic-${Date.now().toString(36)}`;
    layers.push({ id, track: 'A2', kind: 'sfx', presetId: audio.id, label: audio.name, audioUrl: audio.url, start: 0, duration: Math.round(audio.duration * 100) / 100, gainDb });
    return syncMicToRecording({ ...p, layers, audioTracks: Math.max(2, p.audioTracks || 1), screenKit: { ...sk, audio: { ...sk.audio, micLayerId: id, micGain: gainDb } } });
  }

  function setup(p, data) {
    p = withSk(p);
    let sk = { ...p.screenKit };
    const recId = data.recordingId || sk.recordingId;
    if (recId) {
      const a = assets.get(recId);
      if (!a) throw Error('missing');
      sk = { ...sk, enabled: true, recordingId: recId, recW: a.width || 1920, recH: a.height || 1080 };
      const has = p.clips.some((c) => c.id === recId);
      if (!has || data.replace) {
        const keep = data.replace ? p.clips.filter((c) => c.id !== sk.recordingId && c.id !== recId) : p.clips;
        p = { ...p, clips: [{ id: recId, start: 0, end: Math.round(a.duration * 1000) / 1000, track: 1, at: 0, fit: 'contain' }, ...keep.map((c) => ({ ...c, track: Math.max(2, c.track || 1) }))], videoTracks: Math.max(p.videoTracks || 1, keep.length ? 2 : 1) };
      }
    }
    if (data.webcamId !== undefined) {
      if (data.webcamId && !assets.has(data.webcamId)) throw Error('missing');
      sk.camera = { ...sk.camera, mediaId: data.webcamId || '', enabled: !!data.webcamId };
    }
    if (data.size && ['tall', 'wide', 'square'].includes(data.size)) p = { ...p, size: data.size };
    if (data.name && !p.name) p = { ...p, name: String(data.name).slice(0, 80) };
    return { ...p, screenKit: normalizeScreenKit(sk) };
  }

  async function autoZoom(p, data) {
    p = withSk(p);
    const sk = p.screenKit;
    const a = assets.get(sk.recordingId);
    if (!a) throw Error('missing');
    const mode = data.mode || 'auto';
    let zooms = [], used = mode;
    if ((mode === 'auto' || mode === 'cursor') && sk.cursor.log.length > 2) {
      zooms = suggestZoomsFromCursor(sk.cursor.log, { duration: a.duration, scale: data.scale || 2 }); used = 'cursor';
    } else if (mode === 'cursor') throw Error('range');
    else { zooms = await motionZoomSuggestions(a.file, { duration: a.duration, maxZooms: data.maxZooms || 8, scale: data.scale || 2 }); used = 'motion'; }
    if (data.maxZooms) zooms = zooms.slice(0, data.maxZooms);
    const keepManual = data.keepManual !== false ? sk.zooms.filter((z) => z.source === 'manual' && !zooms.some((n) => n.start < z.end && z.start < n.end)) : [];
    const clicks = used === 'cursor' && data.withClicks !== false && !sk.clicks.length ? clicksFromCursor(sk.cursor.log, sk.clickStyle) : sk.clicks;
    return { p: { ...p, screenKit: normalizeScreenKit({ ...sk, zooms: [...keepManual, ...zooms], clicks }) }, used, count: zooms.length };
  }

  async function streamToTemp(req, limit) {
    const scratch = await fsp.mkdtemp(path.join(os.tmpdir(), 'alter-sk-'));
    const file = path.join(scratch, 'input');
    let n = 0;
    await pipeline(req, new Transform({ transform(c, _, cb) { n += c.length; cb(n > limit ? Error('limit') : null, c); } }), fs.createWriteStream(file, { flags: 'wx' }));
    return { file, scratch };
  }

  return async function handle(req, res, r, u, { isMcpLocal = false, trusted = false } = {}) {
    if (!r.startsWith('/api/screen-kit/') && !r.startsWith('/screen-kit-files/')) return false;
    if (req.method === 'GET' || req.method === 'HEAD') {
      const m = /^\/screen-kit-files\/([\w-]{4,80}\.(?:png|jpe?g|webp|gif))$/.exec(r);
      if (!m) return false;
      const f = path.join(filesDir, m[1]);
      if (!fs.existsSync(f)) { res.writeHead(404).end(); return true; }
      const type = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif' }[m[1].split('.').pop()];
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'max-age=3600' });
      if (req.method === 'HEAD') res.end(); else fs.createReadStream(f).pipe(res);
      return true;
    }
    if (req.method !== 'POST') return false;
    if (!isMcpLocal && !trusted) { res.writeHead(403).end(); return true; }
    try {
      if (r === '/api/screen-kit/import') {
        const name = decodeURIComponent(req.headers['x-file-name'] || 'Screen recording').slice(0, 120);
        const role = ['recording', 'webcam', 'audio'].includes(req.headers['x-sk-role']) ? req.headers['x-sk-role'] : 'recording';
        const { file, scratch } = await streamToTemp(req, 600 * 1024 * 1024);
        try { json(res, await importFile(file, name, role)); } finally { await fsp.rm(scratch, { recursive: true, force: true }).catch(() => {}); }
        return true;
      }
      if (r === '/api/screen-kit/file') {
        const ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' }[String(req.headers['content-type'] || '').split(';')[0]];
        if (!ext) throw Error('format');
        const name = `img-${randomUUID().slice(0, 12)}.${ext}`;
        await pipeline(req, new Transform({ n: 0, transform(c, _, cb) { this.n = (this.n || 0) + c.length; cb(this.n > 20 * 1024 * 1024 ? Error('limit') : null, c); } }), fs.createWriteStream(path.join(filesDir, name)));
        json(res, { url: `/screen-kit-files/${name}` });
        return true;
      }
      const data = await body(req, 2_000_000);
      if (r === '/api/screen-kit/setup') {
        let p;
        try { p = await load(data); } catch (e) { if (e.message !== 'missing' || data.p) throw e; p = { ...initial(), size: data.size || 'wide' }; }
        // MCP can attach local files by path.
        const fromPath = async (fp, role) => {
          if (!isMcpLocal || typeof fp !== 'string' || !path.isAbsolute(fp) || !fs.existsSync(fp)) throw Error('missing');
          return importFile(fp, path.basename(fp), role);
        };
        const extra = {};
        if (data.recordingPath) { const r1 = await fromPath(data.recordingPath, 'recording'); data.recordingId = r1.media.id; extra.recording = r1; }
        if (data.webcamPath) { const r2 = await fromPath(data.webcamPath, 'webcam'); data.webcamId = r2.media.id; extra.webcam = r2; }
        if (data.micPath) extra.mic = (await fromPath(data.micPath, 'audio')).audio;
        let next = setup(p, data);
        const mic = extra.mic || data.micAudio || extra.recording?.extraAudio?.[0];
        if (mic) next = placeMic(next, mic, Number(data.micGain) || 0);
        if (data.autoZoom) next = (await autoZoom(next, { mode: 'auto' })).p;
        const out = checked(next);
        const saved = data.projectId && !data.dryRun ? await save(data.projectId, out, '已設定螢幕錄影素材') : null;
        json(res, { ok: true, p: out, project: saved, imported: extra });
        return true;
      }
      if (r === '/api/screen-kit/cursor') {
        const p = withSk(await load(data));
        const sk = p.screenKit;
        const log = parseCursorLog(data.text ?? data.samples ?? '', data.width || sk.recW, data.height || sk.recH);
        if (!log.length) throw Error('format');
        let next = { ...p, screenKit: normalizeScreenKit({ ...sk, cursor: { ...sk.cursor, log, show: true } }) };
        if (data.makeClicks !== false) next.screenKit = normalizeScreenKit({ ...next.screenKit, clicks: clicksFromCursor(log, sk.clickStyle) });
        if (data.autoZoom) next = (await autoZoom(next, { mode: 'cursor' })).p;
        const out = checked(next);
        const saved = data.projectId && !data.p ? await save(data.projectId, out, '已匯入游標紀錄') : null;
        json(res, { ok: true, p: out, project: saved, samples: log.length, clicks: log.filter((s) => s[3]).length });
        return true;
      }
      if (r === '/api/screen-kit/auto-zoom') {
        const result = await autoZoom(await load(data), data);
        const out = checked(result.p);
        const saved = data.projectId && !data.p && !data.dryRun ? await save(data.projectId, out, `已自動建議 ${result.count} 個放大區段`) : null;
        json(res, { ok: true, p: out, project: saved, used: result.used, count: result.count, zooms: out.screenKit.zooms });
        return true;
      }
      if (r === '/api/screen-kit/update') {
        const out = checked(applySkUpdate(await load(data), data));
        const saved = data.projectId && !data.p ? await save(data.projectId, out, data.summary || '已更新螢幕錄影設定') : null;
        json(res, { ok: true, p: out, project: saved, screenKit: out.screenKit });
        return true;
      }
      if (r === '/api/screen-kit/state') {
        const p = withSk(await load(data));
        const { cursor, ...rest } = p.screenKit;
        json(res, { ok: true, screenKit: { ...rest, cursor: { ...cursor, log: undefined, samples: cursor.log.length } }, clips: p.clips.filter((c) => c.id === p.screenKit.recordingId), size: p.size });
        return true;
      }
      res.writeHead(404).end();
      return true;
    } catch (e) {
      json(res, { error: e.message === 'missing' ? 'missing' : e.message || 'failed' }, e.message === 'missing' ? 404 : 400);
      return true;
    }
  };
}
