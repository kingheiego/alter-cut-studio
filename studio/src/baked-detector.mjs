// 離線預燒後期元素偵測器（v6.6.0）：用 ffmpeg + ffprobe 抽樣原片灰階像素，完全唔依賴第三方 OCR／雲端。
// 偵測三類預燒問題：1) flat_graphic_plate_backdrop（整張平面紙卡／介面底板燒死在影片內）
// 2) persistent_burned_caption_band（底部字幕帶持續高對比筆畫）
// 3) static_corner_hud_or_badge（角落靜止角標／浮水印，同時中央畫面有明顯動態）
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { placement } from './edit-geometry.mjs';

const run = promisify(execFile);
const W = 160;
const H = 90;

async function sampleGrayFrames(videoPath, startSec, endSec, count = 5) {
  const dur = Math.max(0.2, endSec - startSec);
  const frames = [];
  const n = Math.max(2, Math.min(8, Math.round(count)));
  for (let i = 0; i < n; i++) {
    const t = startSec + (dur * (i + 0.5)) / n;
    try {
      const { stdout } = await run(
        'ffmpeg',
        ['-nostdin', '-v', 'error', '-ss', t.toFixed(3), '-i', videoPath, '-frames:v', '1', '-vf', `scale=${W}:${H},format=gray`, '-f', 'rawvideo', 'pipe:1'],
        { encoding: 'buffer', maxBuffer: W * H * 2, timeout: 15000 }
      );
      if (stdout.length === W * H) frames.push({ t, buf: stdout });
    } catch {}
  }
  return frames;
}

function regionStats(buf, x0, y0, x1, y1) {
  let sum = 0;
  let sq = 0;
  let edges = 0;
  let count = 0;
  for (let y = y0; y < y1; y++) {
    const row = y * W;
    for (let x = x0; x < x1; x++) {
      const v = buf[row + x];
      sum += v;
      sq += v * v;
      if (x + 1 < x1 && Math.abs(buf[row + x + 1] - v) > 28) edges++;
      if (y + 1 < y1 && Math.abs(buf[(y + 1) * W + x] - v) > 28) edges++;
      count++;
    }
  }
  const mean = count ? sum / count : 0;
  const variance = count ? Math.max(0, sq / count - mean * mean) : 0;
  const std = Math.sqrt(variance);
  const edgeRatio = count ? edges / (count * 2) : 0;
  return { mean, std, edgeRatio };
}

function regionDiff(a, b, x0, y0, x1, y1) {
  let diff = 0;
  let count = 0;
  for (let y = y0; y < y1; y++) {
    const row = y * W;
    for (let x = x0; x < x1; x++) {
      diff += Math.abs(a[row + x] - b[row + x]);
      count++;
    }
  }
  return count ? diff / count : 0;
}

function analyzeFrames(frames) {
  if (frames.length < 2) return [];
  const findings = [];

  // 1. Flat graphic plate backdrop (outer perimeter dominated by a single flat color, resilient to badges/bars)
  const plateScores = frames.map(({ buf }) => {
    const bins = new Uint32Array(32);
    let total = 0;
    let sum = 0;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (y < 6 || y >= H - 6 || x < 8 || x >= W - 8) {
          const v = buf[y * W + x];
          bins[v >> 3]++;
          sum += v;
          total++;
        }
      }
    }
    let best = 0;
    let bestBin = 0;
    for (let b = 0; b < 32; b++) {
      const triple = bins[b] + (b > 0 ? bins[b - 1] : 0) + (b < 31 ? bins[b + 1] : 0);
      if (triple > best) { best = triple; bestBin = b; }
    }
    const modeShare = total ? best / total : 0;
    const bright = total ? sum / total : 0;
    return { ok: modeShare >= 0.68 && bright > 35 && bestBin >= 4, avgStd: Math.round((1 - modeShare) * 40), modeShare };
  });
  const plateHits = plateScores.filter((s) => s.ok).length;
  if (plateHits >= Math.max(2, Math.floor(frames.length * 0.6))) {
    const avgStd = plateScores.reduce((a, s) => a + s.avgStd, 0) / plateScores.length;
    findings.push({
      kind: 'flat_graphic_plate_backdrop',
      confidence: Math.min(0.98, Math.max(0.55, +(1 - avgStd / 40).toFixed(2))),
      detail: `偵測到整段影片四週為高度單一之平面底色（邊框標準差約 ${avgStd.toFixed(1)}），疑似預先燒死之圖卡、簡報或介面動畫影片。`,
      recommendation: '建議以原生背景、文字、外框、游標與波形圖層重建為可展開組合，避免把後期包裝燒入底片。',
    });
  }

  // 2. Persistent burned caption band (bottom 72%..94%)
  const capHits = frames.filter(({ buf }) => {
    const band = regionStats(buf, 24, 65, W - 24, 84);
    return band.edgeRatio > 0.085 && band.std > 26;
  }).length;
  const centerMotion = frames.slice(1).reduce((a, f, i) => a + regionDiff(frames[i].buf, f.buf, 30, 18, W - 30, 62), 0) / (frames.length - 1);
  const capStrong = frames.filter(({ buf }) => { const b = regionStats(buf, 24, 65, W - 24, 84); return b.edgeRatio > 0.11 && b.std > 30; }).length;
  if ((capHits >= Math.max(2, Math.ceil(frames.length * 0.6)) && (centerMotion > 1.5 || plateHits >= Math.max(2, Math.floor(frames.length * 0.6)))) || capStrong >= Math.max(2, Math.ceil(frames.length * 0.8))) {
    findings.push({
      kind: 'persistent_burned_caption_band',
      confidence: Math.min(0.92, +(0.5 + capHits / (frames.length * 2.5)).toFixed(2)),
      detail: `偵測到原片底部字幕帶持續存在高對比筆畫邊緣（${capHits}/${frames.length} 幀命中），即使關閉 T 字幕軌仍可能看到文字。`,
      recommendation: '建議確認來源素材是否已內嵌硬字幕；如屬後期字幕，應改用乾淨原片並放入 Alter Cut 原生 T 字幕軌。',
    });
  }

  // 3. Static corner HUD or badge (high contrast corner, near-zero motion while center moves)
  if (centerMotion > 6) {
    const corners = [
      ['左上角', 2, 2, 42, 18],
      ['右上角', W - 42, 2, W - 2, 18],
      ['左下角', 2, H - 18, 42, H - 2],
      ['右下角', W - 42, H - 18, W - 2, H - 2],
    ];
    for (const [label, x0, y0, x1, y1] of corners) {
      const cStats = regionStats(frames[0].buf, x0, y0, x1, y1);
      const cDiff = frames.slice(1).reduce((a, f, i) => a + regionDiff(frames[i].buf, f.buf, x0, y0, x1, y1), 0) / (frames.length - 1);
      if (cStats.edgeRatio > 0.09 && cStats.std > 28 && cDiff < 2.8) {
        findings.push({
          kind: 'static_corner_hud_or_badge',
          confidence: 0.72,
          detail: `偵測到${label}區域有靜止高對比角標／徽章（幀間差異 ${cDiff.toFixed(1)}，遠低於中央動態 ${centerMotion.toFixed(1)}）。`,
          recommendation: '如屬品牌角標、浮水印或 UI 徽章，建議改用原生 ac-person-lower-third 或 ac-prim-selection 圖層。',
        });
        break;
      }
    }
  }

  return findings;
}

export async function detectBakedElements({ project, assetsMap, videoPath, clipIndices, timeRange, sampleCount = 5 }) {
  const findings = [];
  let checkedClipsCount = 0;

  if (videoPath) {
    if (!existsSync(videoPath)) {
      throw Object.assign(new Error(`找不到影片檔：${videoPath}`), { code: 'SOURCE_MISSING' });
    }
    const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', videoPath], { encoding: 'utf8', timeout: 10000 });
    const total = Math.max(0.5, Number(stdout.trim()) || 1);
    const s0 = Array.isArray(timeRange) && Number.isFinite(Number(timeRange[0])) ? Math.max(0, Number(timeRange[0])) : 0;
    const s1 = Array.isArray(timeRange) && Number.isFinite(Number(timeRange[1])) ? Math.min(total, Number(timeRange[1])) : total;
    const frames = await sampleGrayFrames(videoPath, s0, Math.max(s0 + 0.4, s1), sampleCount);
    checkedClipsCount = 1;
    for (const item of analyzeFrames(frames)) {
      findings.push({ videoPath, timelineStart: +s0.toFixed(3), timelineEnd: +s1.toFixed(3), ...item });
    }
    return { ok: true, clean: findings.length === 0, checkedClipsCount, nativeEditableCount: 0, findings };
  }

  const p = project?.p || project || {};
  const entries = placement(p);
  const layers = Array.isArray(p.layers) ? p.layers : [];
  const cues = Array.isArray(p.captionCues) ? p.captionCues : [];
  const tLo = Array.isArray(timeRange) && Number.isFinite(Number(timeRange[0])) ? Number(timeRange[0]) : -Infinity;
  const tHi = Array.isArray(timeRange) && Number.isFinite(Number(timeRange[1])) ? Number(timeRange[1]) : Infinity;

  for (const e of entries) {
    if (Array.isArray(clipIndices) && clipIndices.length && !clipIndices.includes(e.idx)) continue;
    if (e.at + e.duration <= tLo || e.at >= tHi) continue;
    const asset = assetsMap.get(e.clip.id);
    if (!asset?.file || !existsSync(asset.file)) continue;
    checkedClipsCount++;
    const s0 = Math.max(0, Number(e.clip.start) || 0);
    const s1 = Math.max(s0 + 0.4, Number(e.clip.end) || asset.duration || s0 + 1);
    const frames = await sampleGrayFrames(asset.file, s0, s1, sampleCount);
    const rawHits = analyzeFrames(frames);
    for (const item of rawHits) {
      findings.push({
        clipIndex: e.idx,
        mediaId: e.clip.id,
        mediaName: asset.name || e.clip.id,
        timelineStart: +e.at.toFixed(3),
        timelineEnd: +(e.at + e.duration).toFixed(3),
        ...item,
      });
    }
  }

  const windowLayers = layers.filter((l) => {
    const ls = Number(l.start) || 0;
    const le = ls + (Number(l.duration) || 0);
    return le > tLo && ls < tHi;
  });
  const windowCues = cues.filter((c) => c.end > tLo && c.start < tHi);

  return {
    ok: true,
    clean: findings.length === 0,
    checkedClipsCount,
    nativeEditableCount: windowLayers.length + windowCues.length,
    nativeLayerCount: windowLayers.length,
    nativeCueCount: windowCues.length,
    findings,
  };
}
