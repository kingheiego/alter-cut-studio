import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { maskPeople } from './src/person-mask.mjs';

const run = promisify(execFile);
const pending = new Map();

export const keyOf = (id, start, end, kind) =>
  createHash('sha256').update(JSON.stringify([id, start, end, kind, 'v1'])).digest('hex').slice(0, 24);

export async function derive(root, asset, start, end, kind) {
  if (!['sheet', 'person'].includes(kind) || !asset || !Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end > asset.duration + 0.04 || end - start < 1 / 30 || end - start > 180) {
    throw Error('range');
  }
  const key = keyOf(asset.id, start, end, kind);
  const name = key + (kind === 'sheet' ? '.jpg' : '.webm');
  const out = path.join(root, name);
  const matteName = `${key}-matte.mp4`;
  const matteOut = path.join(root, matteName);

  const hasWebm = fsSync.existsSync(out);
  const hasMatte = kind === 'sheet' || fsSync.existsSync(matteOut);
  if (hasWebm && hasMatte) return name;

  if (!pending.has(key)) {
    if (pending.size > 2) throw Error('busy');
    pending.set(
      key,
      (async () => {
        await fs.mkdir(root, { recursive: true });
        const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'alter-derive-'));
        const frames = path.join(dir, 'frames');
        const masks = path.join(dir, 'masks');
        await fs.mkdir(frames);
        const ff = (args) => run('ffmpeg', ['-nostdin', '-loglevel', 'error', '-threads', '2', ...args], { timeout: 600000 });
        const dur = end - start;
        const tmp = path.join(dir, name);

        if (kind === 'sheet') {
          const shots = [];
          for (let i = 0; i < 9; i++) {
            const f = path.join(dir, `s${i}.jpg`);
            await ff(['-ss', String(Math.max(start, start + Math.max(0, dur - 0.08) * (i / 8))), '-i', asset.file, '-frames:v', '1', '-vf', 'scale=192:108:force_original_aspect_ratio=increase,crop=192:108', '-q:v', '3', f]);
            shots.push(f);
          }
          await ff(['-framerate', '9', '-i', path.join(dir, 's%d.jpg'), '-vf', 'tile=3x3', '-frames:v', '1', '-q:v', '3', tmp]);
          await fs.copyFile(tmp, out);
        } else {
          const width = Math.max(2, Math.round((asset.width * Math.min(1, 640 / Math.max(asset.width, asset.height))) / 2) * 2);
          const height = Math.max(2, Math.round((asset.height * Math.min(1, 640 / Math.max(asset.width, asset.height))) / 2) * 2);

          await ff(['-ss', String(start), '-i', asset.file, '-t', String(dur), '-vf', `fps=30,scale=${width}:${height}`, '-q:v', '3', path.join(frames, '%06d.jpg')]);
          await maskPeople(frames, masks);

          if (!hasWebm) {
            await ff([
              '-framerate', '30', '-start_number', '1', '-i', path.join(frames, '%06d.jpg'),
              '-framerate', '30', '-start_number', '1', '-i', path.join(masks, '%06d.png'),
              '-filter_complex', '[0:v]format=yuv420p[v];[1:v]format=gray[a];[v][a]alphamerge',
              '-pix_fmt', 'yuva420p', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '28',
              '-deadline', 'realtime', '-cpu-used', '6', '-auto-alt-ref', '0', tmp
            ]);
            await fs.copyFile(tmp, out);
          }

          // Generate cross-browser H.264 stacked matte (RGB top, alpha bottom) for deterministic <Player> canvas compositing in Safari & Chromium.
          const tmpMatte = path.join(dir, matteName);
          await ff([
            '-framerate', '30', '-start_number', '1', '-i', path.join(frames, '%06d.jpg'),
            '-framerate', '30', '-start_number', '1', '-i', path.join(masks, '%06d.png'),
            '-filter_complex', '[0:v]format=yuv420p[rgb];[1:v]format=yuv420p[alp];[rgb][alp]vstack=inputs=2',
            '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '22', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', tmpMatte
          ]);
          await fs.copyFile(tmpMatte, matteOut);
        }
        try { await fs.rm(dir, { recursive: true, force: true }); } catch {}
        return name;
      })().finally(() => pending.delete(key))
    );
  }
  return pending.get(key);
}
