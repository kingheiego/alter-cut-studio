#!/usr/bin/env node
// 人像分離（Windows、Linux、Mac 通用，唔使上網）：每格圖輸出一張同名嘅灰階遮罩。
// 用法：person-mask.mjs <格圖資料夾> <遮罩資料夾>；搵唔到人就以代碼 3 結束
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const [, , inDir, outDir] = process.argv, engine = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'engine', 'cutout');
const names = fs.readdirSync(inDir).filter((n) => /\.(jpe?g)$/i.test(n)).sort();
if (!names.length) throw Error('no frames');
fs.mkdirSync(outDir, { recursive: true });
const [w, h] = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', path.join(inDir, names[0])]).toString().trim().split(',').map(Number);
const k = 512 / Math.min(w, h), W = Math.max(32, Math.round((w * k) / 32) * 32), H = Math.max(32, Math.round((h * k) / 32) * 32), px = W * H, bytes = px * 3;

const ort = await import(pathToFileURL(path.join(engine, 'ort.mjs')).href);
ort.env.wasm.numThreads = Math.max(1, Math.min(8, Math.floor(os.cpus().length / 2)));
ort.env.wasm.wasmPaths = pathToFileURL(engine + path.sep).href;
const open = (n) => ort.InferenceSession.create(fs.readFileSync(path.join(engine, n)), { executionProviders: ['wasm'] });
const net = await open('model.onnx'), who = await open('presence.onnx');
// 主模型會將食物、包裹都當成主角，細模型會將街景當成人；兩個要指住同一位置先算有人
const people = async (rgb, mask) => {
  const S = 256, a = new Float32Array(S * S * 3);
  for (let y = 0; y < S; y++) for (let q = 0; q < S; q++) { const i = (Math.floor(((y + 0.5) * H) / S) * W + Math.floor(((q + 0.5) * W) / S)) * 3; for (let c = 0; c < 3; c++) a[c * S * S + y * S + q] = rgb[i + c] / 255; }
  const d = (await who.run({ [who.inputNames[0]]: new ort.Tensor('float32', a, [1, 3, S, S]) }))[who.outputNames[0]].data; let n = 0; for (let y = 0; y < S; y++) for (let q = 0; q < S; q++) if (d[y * S + q] > 0.5 && mask[Math.floor(((y + 0.5) * H) / S) * W + Math.floor(((q + 0.5) * W) / S)] > 0.5) n++; return n / (S * S);
};

const tmp = fs.mkdtempSync(path.join(outDir, '.part-'));
const done = (c) => new Promise((ok, no) => { c.once('error', no); c.once('close', (code) => (code ? no(Error('ffmpeg ' + code)) : ok())); });
const put = (s, b) => (s.write(b) ? null : new Promise((r) => s.once('drain', r)));
const dec = spawn('ffmpeg', ['-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-i', '-', '-vf', `scale=${W}:${H}`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { stdio: ['pipe', 'pipe', 'inherit'] });
const enc = spawn('ffmpeg', ['-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'gray', '-s', `${W}x${H}`, '-framerate', '30', '-i', '-', '-vf', `scale=${w}:${h}`, '-start_number', '0', path.join(tmp, '%06d.png')], { stdio: ['pipe', 'inherit', 'inherit'] });
const ends = [done(dec), done(enc)];
const feed = (async () => { for (const n of names) await put(dec.stdin, fs.readFileSync(path.join(inDir, n))); dec.stdin.end(); })();

const x = new Float32Array(bytes); let prev = null, frame = Buffer.alloc(bytes), at = 0, count = 0, seen = 0;
for await (const chunk of dec.stdout) for (let p = 0; p < chunk.length;) {
  const n = Math.min(bytes - at, chunk.length - p); chunk.copy(frame, at, p, p + n); at += n; p += n;
  if (at < bytes) continue;
  at = 0;
  for (let i = 0; i < px; i++) for (let c = 0; c < 3; c++) x[c * px + i] = frame[i * 3 + c] / 127.5 - 1;
  const a = Float32Array.from((await net.run({ [net.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, H, W]) }))[net.outputNames[0]].data), out = Buffer.alloc(px);
  if (count % 10 === 0) seen = Math.max(seen, await people(frame, a));
  for (let i = 0; i < px; i++) {
    // 兩格之間只差少少就當係邊位閃動，撫平佢；真係郁咗就照跟，唔會拖影
    if (prev && Math.abs(a[i] - prev[i]) < 0.12) a[i] = a[i] * 0.6 + prev[i] * 0.4;
    out[i] = Math.max(0, Math.min(255, Math.round(a[i] * 255)));
  }
  prev = a; count++;
  await put(enc.stdin, out);
}
enc.stdin.end(); await feed; await Promise.all(ends);
if (count !== names.length) throw Error(`expected ${names.length} frames, got ${count}`);
names.forEach((n, i) => fs.renameSync(path.join(tmp, String(i).padStart(6, '0') + '.png'), path.join(outDir, n.replace(/\.\w+$/, '.png'))));
fs.rmSync(tmp, { recursive: true, force: true });
if (seen < 0.008) { console.error('no person'); process.exit(3); }
process.exit(0);
