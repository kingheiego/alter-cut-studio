// 自動偵測目前執行環境、可用渲染引擎與儲存後端（不暴露任何密鑰值）。
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { EDITION, isOwnerEdition } from './edition-runtime.mjs';

const run = promisify(execFile);

let cached = null;
let cachedAt = 0;

export function findChromiumPath() {
  const candidates = [
    process.env.CHROME_EXECUTABLE,
    process.env.PUPPETEER_EXECUTABLE_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    // Windows 10／11 一定有 Edge，冇裝 Chrome 都用得
    ...(process.platform === 'win32' ? [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA].filter(Boolean).flatMap((d) => [path.join(d, 'Google/Chrome/Application/chrome.exe'), path.join(d, 'Microsoft/Edge/Application/msedge.exe')]) : []),
    '/usr/local/bin/chromium',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
    path.join(os.homedir(), '.cache/ms-playwright/chromium-1255/chrome-linux-arm64/chrome'),
  ].filter(Boolean);
  return candidates.find((p) => existsSync(p)) || '';
}

export async function detectEnvironment({ force = false, nasRoot = '', hubUrl = '', hasPersonalMedia = false, hasNativeMedia = false } = {}) {
  if (!force && cached && Date.now() - cachedAt < 30000) {
    return { ...cached, nasRootConfigured: Boolean(nasRoot), hubConfigured: Boolean(hubUrl) };
  }
  const encoders = { libx264: false, libopenh264: false, libvpxVp9: false, aac: false };
  const filters = { ass: false, subtitles: false, drawtext: false, amix: false, atempo: false };
  let ffmpegOk = false;
  let ffprobeOk = false;

  try {
    await run('ffprobe', ['-version'], { timeout: 6000 });
    ffprobeOk = true;
  } catch {}

  try {
    const { stdout } = await run('ffmpeg', ['-hide_banner', '-encoders'], { timeout: 8000 });
    ffmpegOk = true;
    encoders.libx264 = /\blibx264\b/.test(stdout);
    encoders.libopenh264 = /\blibopenh264\b/.test(stdout);
    encoders.libvpxVp9 = /\blibvpx-vp9\b/.test(stdout);
    encoders.aac = /\baac\b/.test(stdout);
  } catch {}

  if (ffmpegOk) {
    try {
      const { stdout } = await run('ffmpeg', ['-hide_banner', '-filters'], { timeout: 8000 });
      filters.ass = /\bass\s+V->V/.test(stdout);
      filters.subtitles = /\bsubtitles\s+V->V/.test(stdout);
      filters.drawtext = /\bdrawtext\s+V->V/.test(stdout);
      filters.amix = /\bamix\s+N->A/.test(stdout);
      filters.atempo = /\batempo\s+A->A/.test(stdout);
    } catch {}
  }

  let hyperframesBin = false;
  for (const bin of [path.join(os.homedir(), '.local/bin/hyperframes'), 'hyperframes']) {
    try {
      await run(bin, ['--version'], { timeout: 6000 });
      hyperframesBin = true;
      break;
    } catch {}
  }

  const chromiumPath = findChromiumPath();
  const storageBackend = isOwnerEdition() && nasRoot
    ? 'nas-canonical'
    : (isOwnerEdition() && hubUrl ? 'nas-hub-http' : 'local-workspace');

  cached = {
    edition: EDITION,
    isOwner: isOwnerEdition(),
    platform: process.platform,
    arch: process.arch,
    node: process.version,
    storageBackend,
    nasRootConfigured: Boolean(nasRoot),
    hubConfigured: Boolean(hubUrl),
    preferredVideoEncoder: encoders.libx264 ? 'libx264' : (encoders.libopenh264 ? 'libopenh264' : ''),
    renderEngines: {
      hyperframes: Boolean(hyperframesBin && (chromiumPath || process.platform === 'darwin')),
      hyperframesCli: hyperframesBin,
      chromiumFound: Boolean(chromiumPath),
      ffmpegFallback: Boolean(ffmpegOk && ffprobeOk && (encoders.libx264 || encoders.libopenh264)),
      encoders,
      filters,
    },
    optionalIntegrations: {
      personalMedia: Boolean(hasPersonalMedia),
      nativeTransitions: Boolean(hasNativeMedia),
    },
    recommendedRenderMode: (hyperframesBin && (chromiumPath || process.platform === 'darwin')) ? 'hyperframes' : 'ffmpeg-fallback',
  };
  cachedAt = Date.now();
  return cached;
}
