// 匯入圖片：原圖（連透明）另存一份俾舞台同匯出用；同時整一條靜態片，令時間軸、縮圖同後備匯出照樣用得。
import fs from 'node:fs';
import path from 'node:path';

export const STILL_SECONDS = 300;
export const stillName = (id, ext) => `${id}-still.${ext}`;
export function pictureKind(file) {
  const fd = fs.openSync(file, 'r'), b = Buffer.alloc(16);
  try { fs.readSync(fd, b, 0, 16, 0); } finally { fs.closeSync(fd); }
  if (b.readUInt32BE(0) === 0x89504e47) return 'png';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return '';
}
// 手機相會用 EXIF 記住方向；自己讀，唔靠 FFmpeg 版本
export function jpegTurn(buf) {
  let i = 2;
  while (i + 4 < buf.length && buf[i] === 0xff) {
    const tag = buf[i + 1], len = buf.readUInt16BE(i + 2);
    if (tag === 0xda || len < 2) break;
    if (tag === 0xe1 && buf.toString('latin1', i + 4, i + 8) === 'Exif') {
      const t = i + 10, end = Math.min(buf.length, i + 2 + len); if (t + 8 > end) return 1;
      const le = buf.toString('latin1', t, t + 2) === 'II', u16 = (o) => (o + 2 <= end ? (le ? buf.readUInt16LE(o) : buf.readUInt16BE(o)) : 0), u32 = (o) => (o + 4 <= end ? (le ? buf.readUInt32LE(o) : buf.readUInt32BE(o)) : 0);
      const dir = t + u32(t + 4), n = u16(dir);
      for (let k = 0; k < n; k++) if (u16(dir + 2 + k * 12) === 0x0112) { const v = u16(dir + 10 + k * 12); return v >= 1 && v <= 8 ? v : 1; }
      return 1;
    }
    i += 2 + len;
  }
  return 1;
}
const TURN = { 2: 'hflip', 3: 'hflip,vflip', 4: 'vflip', 5: 'transpose=0', 6: 'transpose=1', 7: 'transpose=3', 8: 'transpose=2' };

export async function importStill({ run, src, dir, id, kind }) {
  const demux = { png: 'png_pipe', jpeg: 'jpeg_pipe', webp: 'webp_pipe' }[kind], open = ['-protocol_whitelist', 'file,pipe', '-f', demux, '-i', src];
  let v; try { v = JSON.parse((await run('ffprobe', ['-v', 'error', ...open, '-show_entries', 'stream=width,height,pix_fmt', '-of', 'json'], { timeout: 20000 })).stdout).streams[0]; } catch { throw Error('format'); }
  if (!v?.width || !v.height) throw Error('format');
  if (v.width * v.height > 120e6) throw Error('limit');
  const alpha = kind !== 'jpeg' && /^(rgba|bgra|argb|abgr|rgba64|ya|yuva|gbrap|pal8)/.test(v.pix_fmt || ''), ext = alpha ? 'png' : 'jpg', still = path.join(dir, stillName(id, ext)), mp4 = path.join(dir, `${id}.mp4`);
  const turn = kind === 'jpeg' ? TURN[jpegTurn(fs.readFileSync(src))] : '';
  const vf = [turn, "scale='min(3840,iw)':'min(3840,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2", alpha ? 'format=rgba' : ''].filter(Boolean).join(',');
  try {
    await run('ffmpeg', ['-nostdin', '-loglevel', 'error', '-y', '-noautorotate', ...open, '-frames:v', '1', '-map_metadata', '-1', '-vf', vf, ...(alpha ? [] : ['-q:v', '2']), '-update', '1', still], { timeout: 60000 });
    const s = JSON.parse((await run('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'json', still], { timeout: 20000 })).stdout).streams[0];
    // 透明部分喺縮圖同後備片用淺灰底，深色標誌先睇得到
    const graph = `color=c=0xD8D8DC:s=${s.width}x${s.height}:r=1:d=${STILL_SECONDS}[b];[b][0:v]overlay=shortest=1,scale='min(1920,iw)':'min(1920,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2,format=yuv420p[v]`;
    await run('ffmpeg', ['-nostdin', '-loglevel', 'error', '-y', '-loop', '1', '-framerate', '1', '-t', String(STILL_SECONDS), '-i', still, '-filter_complex', graph, '-map', '[v]', '-r', '1', '-c:v', 'libx264', '-preset', 'veryfast', '-tune', 'stillimage', '-crf', '20', '-movflags', '+faststart', mp4], { timeout: 180000 });
    return { still: ext, ...(alpha ? { alpha: true } : {}), width: s.width, height: s.height };
  } catch (e) { for (const f of [still, mp4]) fs.rmSync(f, { force: true }); throw e; }
}
