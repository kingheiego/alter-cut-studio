// 量底片邊度有人、邊度有空位：抽最多八格做人像遮罩，取最壞情況（個頭最高、身位最闊）。搵唔到人就回傳 null。
import fs from 'node:fs/promises'; import os from 'node:os'; import path from 'node:path'; import { execFile } from 'node:child_process'; import { promisify } from 'node:util';
import { maskPeople } from './person-mask.mjs'; import { cleanSpace } from './v7/space.mjs';
const run = promisify(execFile), r1 = (n) => Math.round(n * 10) / 10;
// 一格遮罩：由人頂向下行，過咗頭最闊嗰行之後，第一個明顯收窄位就係頸；長頭髮冇頸位就用頭闊估
export function readMask(m, w, h) {
  const rows = []; let left = w, right = -1;
  for (let y = 0; y < h; y++) { let a = -1, b = -1, best = 0, from = 0; for (let x = 0, n = 0; x <= w; x++) { if (x < w && m[y * w + x] > 127) { if (!n) from = x; n++; if (x < left) left = x; if (x > right) right = x; if (n > best) { best = n; a = from; b = x; } } else n = 0; } rows.push([best, a, b]); }
  const top = rows.findIndex(([n], y) => n >= w * 0.02 && (rows[y + 1]?.[0] || 0) >= w * 0.02); if (top < 0) return null;
  let last = top; while (last + 1 < h && rows[last + 1][0]) last++; const tall = last - top + 1; if (tall < h * 0.12) return null;
  const crown = Math.max(...rows.slice(top, top + Math.max(3, Math.round(tall * 0.12))).map((r) => r[0])); let wide = top, neck = 0;
  for (let y = top; y < top + tall * 0.55; y++) { if (rows[y][0] >= rows[wide][0]) { if (rows[y][0] > crown * 1.9) break; wide = y; } else if (rows[y][0] < rows[wide][0] * 0.8) { neck = y; break; } }
  const size = neck ? (neck - top) * 1.06 : Math.min(crown * 1.35, tall * 0.4), head = rows.slice(top, Math.round(top + size)).filter((r) => r[0]);
  return { top: top / h, chin: Math.min(1, (top + size) / h), x: head.reduce((s, r) => s + (r[1] + r[2] + 1) / 2, 0) / head.length / w, left: left / w, right: (right + 1) / w };
}
// 一格灰階畫面入面，某個位置最光嗰一成有幾光（線性光度，0 至 100）
export function brightAt(g, w, h, [x0, y0, x1, y1]) {
  const v = []; for (let y = Math.floor(y0 * h); y < Math.ceil(y1 * h); y++) for (let x = Math.floor(x0 * w); x < Math.ceil(x1 * w); x++) if (x >= 0 && x < w && y >= 0 && y < h) v.push(g[y * w + x]);
  if (v.length < 20) return 70; v.sort((a, b) => a - b); return Math.round((v[Math.floor(v.length * 0.9)] / 255) ** 2.2 * 100);
}
export async function measureSpace(asset, start, end) {
  if (!asset?.file || !(asset.width > 0) || !(asset.height > 0)) return null;
  const from = asset.still ? 0 : Math.max(0, Number(start) || 0), to = asset.still ? 0 : Math.min(asset.duration, Number(end) || asset.duration), count = asset.still ? 1 : Math.max(2, Math.min(8, Math.ceil(to - from))), a = asset.width / asset.height, w = a > 1 ? 320 : Math.max(2, Math.round(160 * a) * 2), h = a > 1 ? Math.max(2, Math.round(160 / a) * 2) : 320, dir = await fs.mkdtemp(path.join(os.tmpdir(), 'alter-space-')), frames = path.join(dir, 'f'), masks = path.join(dir, 'm');
  try {
    await fs.mkdir(frames);
    for (let i = 0; i < count; i++) await run('ffmpeg', ['-nostdin', '-loglevel', 'error', '-y', ...(asset.still ? [] : ['-ss', (from + (to - from) * (i + 0.5) / count).toFixed(3)]), '-i', asset.file, '-frames:v', '1', '-vf', `scale=${w * 2}:${h * 2}`, '-q:v', '2', path.join(frames, `${String(i + 1).padStart(6, '0')}.jpg`)], { timeout: 15000 });
    try { await maskPeople(frames, masks, 60000); } catch (e) { if (e.code === 3) return null; throw e; } const seen = []; // 3＝成段都冇人
    for (const f of (await fs.readdir(masks)).sort()) { const { stdout } = await run('ffmpeg', ['-nostdin', '-loglevel', 'error', '-i', path.join(masks, f), '-vf', `scale=${w}:${h},format=gray`, '-f', 'rawvideo', 'pipe:1'], { encoding: 'buffer', maxBuffer: 1 << 22 }), q = readMask(stdout, w, h); if (q) seen.push(q); }
    if (seen.length < Math.ceil(count / 2)) return null;
    const pick = (k, how) => r1(how(...seen.map((q) => q[k])) * 100);
    const top = pick('top', Math.min) / 100, left = pick('left', Math.min) / 100, right = pick('right', Math.max) / 100, spots = [[0.07, 0.04, 0.93, Math.max(0.08, top)], [0.08, 0.68, 0.92, 0.88], [0.02, 0.15, left, 0.85], [right, 0.15, 0.98, 0.85]], lit = [0, 0, 0, 0];
    for (const f of await fs.readdir(frames)) { const { stdout } = await run('ffmpeg', ['-nostdin', '-loglevel', 'error', '-i', path.join(frames, f), '-vf', `scale=${w}:${h},format=gray`, '-f', 'rawvideo', 'pipe:1'], { encoding: 'buffer', maxBuffer: 1 << 22 }); spots.forEach((q, i) => { lit[i] = Math.max(lit[i], brightAt(stdout, w, h, q)); }); }
    return cleanSpace({ id: asset.id, from, to, a, lit, top: pick('top', Math.min), chin: pick('chin', Math.max), x: r1(seen.reduce((s, q) => s + q.x, 0) / seen.length * 100), left: pick('left', Math.min), right: pick('right', Math.max) });
  } finally { await fs.rm(dir, { recursive: true, force: true }).catch(() => {}); }
}
