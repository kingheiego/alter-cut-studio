// 移除背景：保留原片解像度、格數同聲音，出一條透明片（圖片就出透明 PNG）。原片唔會改動。
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { maskPeople } from './person-mask.mjs';

const pending = new Map(), even = (n) => Math.max(2, Math.round(n / 2) * 2), r3 = (n) => Math.round(n * 1000) / 1000;
export const CUTOUT_MAX = 180;
// 進度停咗一段時間就終止，重試一次；再停就報錯，唔會無限等
const stalled = () => Object.assign(Error('stalled'), { code: 'STALLED' });
const twice = async (job) => { try { return await job(); } catch (e) { if (e.code !== 'STALLED') throw e; return job(); } };
const ffmpeg = (args, stallMs) => twice(() => new Promise((ok, no) => {
  const c = spawn('ffmpeg', ['-nostdin', '-loglevel', 'error', '-nostats', '-progress', 'pipe:1', '-y', ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
  let at = Date.now(), seen = '', err = '', dead = false;
  const watch = setInterval(() => { if (Date.now() - at > stallMs) { dead = true; c.kill('SIGKILL'); } }, 500);
  c.stdout.on('data', (d) => { const f = /(?:frame|total_size)=\s*\d+/g, now = (String(d).match(f) || []).join(); if (now && now !== seen) { seen = now; at = Date.now(); } });
  c.stderr.on('data', (d) => { err = (err + d).slice(-2000); });
  c.once('error', (e) => { clearInterval(watch); no(e); });
  c.once('close', (code) => { clearInterval(watch); dead ? no(stalled()) : code ? no(Error(`ffmpeg ${code}: ${err.trim()}`)) : ok(); });
}));
const madeSoFar = async (masks) => { let n = 0; for (const e of await fs.readdir(masks, { withFileTypes: true }).catch(() => [])) n += e.isDirectory() ? (await fs.readdir(path.join(masks, e.name)).catch(() => [])).length : 1; return n; };
const maskAll = (frames, masks, total, stallMs, onProgress) => twice(async () => {
  await fs.rm(masks, { recursive: true, force: true });
  const stop = new AbortController(); let at = Date.now(), last = -1;
  const watch = setInterval(async () => { const n = await madeSoFar(masks); if (n !== last) { last = n; at = Date.now(); onProgress?.(Math.min(0.8, (n / total) * 0.8)); } else if (Date.now() - at > stallMs) stop.abort(); }, 700);
  try { await maskPeople(frames, masks, 3600000, stop.signal); } catch (e) { throw stop.signal.aborted ? stalled() : e; } finally { clearInterval(watch); }
});
export const cutoutName = (asset, from, to) => `${createHash('sha256').update(JSON.stringify([asset.id, asset.still ? 0 : r3(from), asset.still ? 0 : r3(to), 'cut1'])).digest('hex').slice(0, 24)}-cut.${asset.still ? 'png' : 'webm'}`;

// 邊位嘅顏色由人物入面推出去，唔會帶住舊背景嘅淺色邊
const graph = (w, h, blur) => `[0:v]scale=${w}:${h}:flags=bicubic,setsar=1,format=gbrp,split=2[i1][i2];[1:v]scale=${w}:${h}:flags=bicubic,format=gray,split=4[a1][a2][a3][a4];[a1]format=gbrp[m1];[i1][m1]premultiply,gblur=sigma=${blur}[pb];[a2]format=gbrp,gblur=sigma=${blur}[mb];[pb][mb]unpremultiply[fb];[a3]format=gbrp[m3];[fb][i2][m3]maskedmerge[fg];[fg][a4]alphamerge`;

export async function makeCutout(root, asset, start, end, { onProgress, still, stallMs = 60000 } = {}) {
  const from = asset?.still ? 0 : r3(start), to = asset?.still ? 0 : r3(end);
  if (!asset?.file || (!asset.still && (!Number.isFinite(from) || !Number.isFinite(to) || from < 0 || to > asset.duration + 0.04 || to - from < 1 / 30 || to - from > CUTOUT_MAX))) throw Error('range');
  const name = cutoutName(asset, from, to), out = path.join(root, name);
  if (fsSync.existsSync(out)) return { id: asset.id, file: name, from, to };
  if (!pending.has(name)) {
    if (pending.size) throw Error('busy');
    pending.set(name, (async () => {
      const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'alter-cutout-')), frames = path.join(dir, 'f'), masks = path.join(dir, 'm');
      try {
        await fs.mkdir(root, { recursive: true }); await fs.mkdir(frames);
        const ff = (args) => ffmpeg(args, stallMs);
        const k = Math.min(1, 1920 / Math.max(asset.width, asset.height)), w = even(asset.width * k), h = even(asset.height * k), q = Math.min(1, 640 / Math.max(asset.width, asset.height)), small = `scale=${even(asset.width * q)}:${even(asset.height * q)}`;
        const rate = asset.still ? 1 : Math.min(60, Math.max(10, Number(asset.fps) || 30)), src = asset.still ? ['-i', still || asset.file] : ['-ss', String(from), '-t', String(r3(to - from)), '-i', asset.file];
        await ff([...src, ...(asset.still ? ['-frames:v', '1'] : []), '-vf', `${asset.still ? '' : `fps=${rate},`}${small}`, '-q:v', '2', path.join(frames, '%06d.jpg')]);
        const total = (await fs.readdir(frames)).length; if (!total) throw Error('range');
        await maskAll(frames, masks, total, stallMs, onProgress); onProgress?.(0.82);
        const tmp = path.join(dir, name), blur = Math.max(2, Math.round(Math.max(w, h) * 0.008)), mask = ['-framerate', String(rate), '-start_number', '1', '-i', path.join(masks, '%06d.png')];
        if (asset.still) await ff([...src, ...mask, '-filter_complex', `${graph(w, h, blur)},format=rgba[v]`, '-map', '[v]', '-frames:v', '1', '-update', '1', tmp]);
        else {
          const g = graph(w, h, blur).replace('[0:v]', `[0:v]fps=${rate},`);
          await ff([...src, ...mask, '-filter_complex', `${g},scale=out_color_matrix=bt709:out_range=tv,format=yuva420p[v]`, '-map', '[v]', ...(asset.audio ? ['-map', '0:a:0?', '-c:a', 'libopus', '-b:a', '160k'] : ['-an']),
            '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '20', '-deadline', 'realtime', '-cpu-used', '6', '-row-mt', '1', '-g', '30', '-auto-alt-ref', '0', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-metadata:s:v:0', 'alpha_mode=1', tmp]);
        }
        await fs.copyFile(tmp, `${out}.part`); await fs.rename(`${out}.part`, out); onProgress?.(1);
        return name;
      } finally { await fs.rm(dir, { recursive: true, force: true }).catch(() => {}); }
    })().finally(() => pending.delete(name)));
  }
  await pending.get(name);
  return { id: asset.id, file: name, from, to };
}
