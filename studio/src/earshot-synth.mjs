import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile as execFileCb } from 'node:child_process';
import { promisify } from 'node:util';

const execFile = promisify(execFileCb);
const SR = 44100;

export const earshotRecipes = [
  { id: 'whoosh', name: '轉場氣流 Whoosh', nameEn: 'Transition Whoosh', defaultDur: 0.45, defaultPitch: 480, use_for: ['轉場', '滑動', '卡片飛入', 'Whip pan', 'Slide'], tags: ['whoosh', 'transition', 'swipe', 'air'] },
  { id: 'reverse-whoosh', name: '反吸轉場 Reverse Suck', nameEn: 'Reverse Whoosh', defaultDur: 0.55, defaultPitch: 620, use_for: ['轉場切換', '高潮前倒吸', 'Cut arrival'], tags: ['reverse', 'whoosh', 'suck', 'transition'] },
  { id: 'pop', name: '彈出氣泡 Pop', nameEn: 'UI Pop / Sticker', defaultDur: 0.16, defaultPitch: 360, use_for: ['字幕彈出', '標籤出現', '貼紙', 'Popup', 'Sticker'], tags: ['pop', 'bubble', 'sticker', 'appear'] },
  { id: 'click', name: '機械清脆點擊 Click', nameEn: 'Mechanical Click', defaultDur: 0.09, defaultPitch: 1850, use_for: ['按鈕點擊', '切換', '選單觸發', 'Button click', 'Toggle'], tags: ['click', 'tap', 'ui', 'switch'] },
  { id: 'typing', name: '連續鍵盤打字聲 Typing', nameEn: 'Mechanical Typing Burst', defaultDur: 1.4, defaultPitch: 1400, use_for: ['打字動畫', 'Prompt 輸入', 'Typewriter', 'CLI'], tags: ['typing', 'keyboard', 'mechanical', 'prompt'] },
  { id: 'impact', name: '重低音卡點撞擊 Impact', nameEn: 'Sub Impact Hit', defaultDur: 0.55, defaultPitch: 68, use_for: ['標題砸落', 'Zoom Punch', '卡點重擊', 'Hook drop'], tags: ['impact', 'boom', 'sub', 'hit', 'drop'] },
  { id: 'riser', name: '蓄力上升推高 Riser', nameEn: 'Cinematic Riser', defaultDur: 1.5, defaultPitch: 180, use_for: ['揭示前鋪陳', '高潮預熱', 'Riser', 'Build'], tags: ['riser', 'build', 'swell', 'tension'] },
  { id: 'shimmer', name: '星光閃耀掃光 Shimmer', nameEn: 'Light Sweep Shimmer', defaultDur: 0.75, defaultPitch: 920, use_for: ['極光掃光', '步驟完成', 'Highlight', 'Reveal'], tags: ['shimmer', 'sparkle', 'light', 'glow'] },
  { id: 'glitch', name: '數碼故障電訊 Glitch', nameEn: 'Digital Glitch Burst', defaultDur: 0.34, defaultPitch: 760, use_for: ['RGB 故障', '色差轉場', 'Glitch', 'Cyber'], tags: ['glitch', 'rgb', 'digital', 'static'] },
  { id: 'shutter', name: '相機快門定格 Shutter', nameEn: 'Camera Shutter Snap', defaultDur: 0.24, defaultPitch: 1650, use_for: ['定格截圖', 'Freeze frame', '拍照貼紙'], tags: ['shutter', 'camera', 'freeze', 'snap'] },
  { id: 'chime', name: '提示成功雙音 Chime', nameEn: 'Success Notification Chime', defaultDur: 0.52, defaultPitch: 784, use_for: ['完成提示', '步驟打勾', 'Notification', 'Done'], tags: ['chime', 'ding', 'success', 'notification'] },
  { id: 'coin', name: '清亮連擊高光 Sparkle', nameEn: 'Crisp Double Ping', defaultDur: 0.38, defaultPitch: 1046.5, use_for: ['數字增長', '重點標記', 'KPI', 'Coin'], tags: ['coin', 'ping', 'counter', 'bright'] },
];

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function encodeWavStereo(left, right, sampleRate = SR) {
  const n = left.length;
  const buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + n * 4, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(n * 4, 40);
  let peak = 0;
  for (let i = 0; i < n; i++) {
    peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
  }
  const norm = peak > 0.001 ? Math.min(1.0, 0.86 / peak) : 1.0;
  let off = 44;
  for (let i = 0; i < n; i++) {
    const l = Math.max(-1, Math.min(1, left[i] * norm));
    const r = Math.max(-1, Math.min(1, right[i] * norm));
    buf.writeInt16LE(Math.round(l * 32767), off);
    buf.writeInt16LE(Math.round(r * 32767), off + 2);
    off += 4;
  }
  return buf;
}

function biquadSweep(noise, centerHzFn, q = 1.8) {
  const out = new Float64Array(noise.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < noise.length; i++) {
    const fc = Math.max(40, Math.min(SR * 0.44, centerHzFn(i / noise.length)));
    const w0 = (2 * Math.PI * fc) / SR;
    const alpha = Math.sin(w0) / (2 * q);
    const cosW = Math.cos(w0);
    const b0 = alpha;
    const b1 = 0;
    const b2 = -alpha;
    const a0 = 1 + alpha;
    const a1 = -2 * cosW;
    const a2 = 1 - alpha;
    const x0 = noise[i];
    const y0 = (b0 * x0 + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x0; y2 = y1; y1 = y0;
    out[i] = y0;
  }
  return out;
}

export function inferEarshotRecipeFromPrompt(prompt = '', overrideRecipe = '') {
  if (overrideRecipe && earshotRecipes.some((r) => r.id === overrideRecipe)) {
    return earshotRecipes.find((r) => r.id === overrideRecipe);
  }
  const s = String(prompt || '').toLowerCase();
  const rules = [
    ['reverse-whoosh', /(reverse|suck|倒吸|倒放|轉入)/],
    ['whoosh', /(whoosh|swoosh|swipe|氣流|風聲|轉場|滑動|飛入|掃過)/],
    ['typing', /(typ|keyboard|打字|鍵盤|敲字|輸入)/],
    ['shutter', /(shutter|camera|photo|snap|快門|定格|拍照|截圖)/],
    ['glitch', /(glitch|static|cyber|rgb|故障|電流|花屏|雜訊)/],
    ['impact', /(impact|boom|slam|drop|hit|sub|heavy|重擊|卡點|低音|撞擊|砸)/],
    ['riser', /(riser|build|swell|tension|蓄力|推高|升調|緊張)/],
    ['shimmer', /(shimmer|sparkle|glow|sweep|magic|星光|閃耀|極光|高光)/],
    ['chime', /(chime|notify|notification|bell|success|done|叮|通知|完成|成功)/],
    ['coin', /(coin|ping|point|counter|金幣|計數|加分|清脆)/],
    ['click', /(click|tap|switch|toggle|button|點擊|開關|按鈕|輕點)/],
    ['pop', /(pop|bubble|sticker|彈出|氣泡|貼紙|跳出)/],
  ];
  for (const [id, re] of rules) {
    if (re.test(s)) return earshotRecipes.find((r) => r.id === id);
  }
  return earshotRecipes[0];
}

function slugify(s = '') {
  return String(s || 'sfx')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32) || 'custom';
}

export function synthesizeEarshotBuffer({
  prompt = '',
  recipe = '',
  duration,
  pitchHz,
  brightness = 0.55,
  punch = 0.6,
  seed = Date.now() & 0xffff,
} = {}) {
  const chosen = inferEarshotRecipeFromPrompt(prompt, recipe);
  const sLower = String(prompt || '').toLowerCase();
  const durMatch = sLower.match(/(\d+(?:\.\d+)?)\s*(s|sec|秒)/);
  const parsedDur = durMatch ? Number(durMatch[1]) : null;
  const dur = Math.max(0.08, Math.min(4.0, Number(duration) || parsedDur || chosen.defaultDur));
  const darkMod = /(dark|deep|low|低沉|深沉|厚重)/.test(sLower) ? 0.62 : /(bright|high|crisp|light|清脆|高音|尖)/.test(sLower) ? 1.45 : 1.0;
  const f0 = Math.max(40, Math.min(3500, (Number(pitchHz) || chosen.defaultPitch) * darkMod));
  const bright = Math.max(0.1, Math.min(1, Number(brightness) || 0.55));
  const p = Math.max(0.1, Math.min(1, Number(punch) || 0.6));

  const n = Math.floor(dur * SR);
  const left = new Float64Array(n);
  const right = new Float64Array(n);
  const rand = mulberry32(seed);
  const noiseL = new Float64Array(n);
  const noiseR = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    noiseL[i] = rand() * 2 - 1;
    noiseR[i] = rand() * 2 - 1;
  }

  let syncAt = 0;

  if (chosen.id === 'whoosh' || chosen.id === 'reverse-whoosh') {
    const rev = chosen.id === 'reverse-whoosh';
    syncAt = rev ? dur * 0.92 : dur * 0.45;
    const bpL = biquadSweep(noiseL, (u) => (rev ? f0 * (0.25 + 2.4 * Math.pow(u, 2.2)) : f0 * (0.35 + 1.9 * Math.sin(u * Math.PI)) * (0.7 + bright * 0.6)), 1.6);
    const bpR = biquadSweep(noiseR, (u) => (rev ? f0 * (0.28 + 2.4 * Math.pow(u, 2.2)) : f0 * (0.38 + 1.9 * Math.sin(u * Math.PI)) * (0.7 + bright * 0.6)), 1.6);
    for (let i = 0; i < n; i++) {
      const u = i / n;
      const env = rev ? Math.pow(u, 2.6) * (u > 0.94 ? (1 - u) / 0.06 : 1) : Math.pow(Math.sin(u * Math.PI), 1.4);
      const sub = Math.sin(2 * Math.PI * (rev ? 55 + u * 80 : 120 - u * 55) * (i / SR)) * 0.28 * p;
      left[i] = (bpL[i] * 0.9 + sub) * env;
      right[i] = (bpR[i] * 0.9 + sub) * env;
    }
  } else if (chosen.id === 'pop') {
    syncAt = dur * 0.12;
    let phase = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const u = i / n;
      const freq = f0 * (0.7 + 1.6 * Math.exp(-t * 28));
      phase += (2 * Math.PI * freq) / SR;
      const env = Math.min(1, t / 0.008) * Math.exp(-t * (16 / Math.max(0.12, dur)));
      const s = (Math.sin(phase) * 0.85 + Math.sin(phase * 2.02) * 0.2 * bright) * env * (1 - Math.pow(u, 4));
      left[i] = s;
      right[i] = s;
    }
  } else if (chosen.id === 'click') {
    syncAt = 0.008;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const env = Math.exp(-t * 95);
      const modal = Math.sin(2 * Math.PI * f0 * t) * 0.5 + Math.sin(2 * Math.PI * f0 * 2.38 * t) * 0.32 * bright + noiseL[i] * 0.45 * Math.exp(-t * 160);
      left[i] = modal * env;
      right[i] = (modal * 0.96 + noiseR[i] * 0.08 * Math.exp(-t * 160)) * env;
    }
  } else if (chosen.id === 'typing') {
    syncAt = 0.03;
    const hitCount = Math.max(3, Math.round(dur * 7.5));
    for (let k = 0; k < hitCount; k++) {
      const jitter = (rand() - 0.5) * 0.04;
      const startSec = Math.max(0.01, (k / hitCount) * (dur - 0.08) + jitter);
      const startSample = Math.floor(startSec * SR);
      const keyPitch = f0 * (0.88 + rand() * 0.24);
      const keyLen = Math.min(n - startSample, Math.floor(0.055 * SR));
      for (let j = 0; j < keyLen; j++) {
        const t = j / SR;
        const env = Math.exp(-t * 115);
        const body = (Math.sin(2 * Math.PI * keyPitch * t) * 0.45 + Math.sin(2 * Math.PI * keyPitch * 0.35 * t) * 0.4 + noiseL[startSample + j] * 0.55) * env;
        left[startSample + j] += body * 0.85;
        right[startSample + j] += body * 0.85;
      }
    }
  } else if (chosen.id === 'impact') {
    syncAt = 0.025;
    let phase = 0;
    const bp = biquadSweep(noiseL, (u) => Math.max(60, 1200 * Math.exp(-u * 6)), 1.2);
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const freq = Math.max(32, f0 * (1 + 2.5 * Math.exp(-t * 22)));
      phase += (2 * Math.PI * freq) / SR;
      const env = Math.min(1, t / 0.012) * Math.exp(-t * (4.2 / Math.max(0.3, dur)));
      const snap = bp[i] * Math.exp(-t * 18) * 0.7 * bright;
      const s = (Math.sin(phase) * (0.8 + 0.3 * p) + Math.tanh(Math.sin(phase) * 1.6) * 0.3 + snap) * env;
      left[i] = s;
      right[i] = s * 0.98 + bp[i] * 0.04 * env;
    }
  } else if (chosen.id === 'riser') {
    syncAt = dur * 0.95;
    let phase = 0;
    const bpL = biquadSweep(noiseL, (u) => f0 * Math.pow(8, u), 2.2);
    const bpR = biquadSweep(noiseR, (u) => f0 * Math.pow(8.2, u), 2.2);
    for (let i = 0; i < n; i++) {
      const u = i / n;
      const freq = f0 * Math.pow(4.5, u);
      phase += (2 * Math.PI * freq) / SR;
      const env = Math.pow(u, 2.0) * (u > 0.95 ? (1 - u) / 0.05 : 1);
      left[i] = (bpL[i] * 0.6 + Math.sin(phase) * 0.45 + Math.sin(phase * 1.5) * 0.25) * env;
      right[i] = (bpR[i] * 0.6 + Math.sin(phase) * 0.45 + Math.sin(phase * 1.503) * 0.25) * env;
    }
  } else if (chosen.id === 'shimmer' || chosen.id === 'chime' || chosen.id === 'coin') {
    syncAt = 0.02;
    const intervals = chosen.id === 'coin' ? [1, 1.498] : chosen.id === 'chime' ? [1, 1.259, 1.498] : [1, 1.498, 2, 2.52, 3];
    for (let k = 0; k < intervals.length; k++) {
      const delay = chosen.id === 'shimmer' ? k * 0.045 : chosen.id === 'coin' ? k * 0.075 : k * 0.085;
      const f = f0 * intervals[k];
      const start = Math.floor(delay * SR);
      for (let i = start; i < n; i++) {
        const t = (i - start) / SR;
        const env = Math.min(1, t / 0.008) * Math.exp(-t * (chosen.id === 'coin' ? 8.5 : 4.2));
        const val = (Math.sin(2 * Math.PI * f * t) + Math.sin(2 * Math.PI * f * 2 * t) * 0.22 * bright) * env / intervals.length;
        left[i] += val * (k % 2 === 0 ? 1.0 : 0.86);
        right[i] += val * (k % 2 === 0 ? 0.86 : 1.0);
      }
    }
  } else if (chosen.id === 'glitch') {
    syncAt = 0.02;
    const sliceLen = Math.floor(0.025 * SR);
    for (let s = 0; s < n; s += sliceLen) {
      const f = f0 * (0.4 + rand() * 3.2);
      const on = rand() > 0.28;
      const mode = rand();
      for (let j = 0; j < sliceLen && s + j < n; j++) {
        if (!on) continue;
        const t = (s + j) / SR;
        const env = 1 - Math.pow((s + j) / n, 3);
        const sq = mode < 0.5 ? Math.sign(Math.sin(2 * Math.PI * f * t)) : noiseL[s + j];
        left[s + j] = sq * 0.7 * env;
        right[s + j] = (mode < 0.5 ? -sq : noiseR[s + j]) * 0.7 * env;
      }
    }
  } else if (chosen.id === 'shutter') {
    syncAt = 0.015;
    for (const [offset, gain, pitchMul] of [[0, 1.0, 1.0], [0.068, 0.75, 0.82]]) {
      const st = Math.floor(offset * SR);
      for (let i = st; i < n && i - st < SR * 0.09; i++) {
        const t = (i - st) / SR;
        const env = Math.exp(-t * 85);
        const v = (noiseL[i] * 0.7 + Math.sin(2 * Math.PI * f0 * pitchMul * t) * 0.55) * env * gain;
        left[i] += v;
        right[i] += v;
      }
    }
  }

  return {
    recipe: chosen.id,
    name: chosen.name,
    nameEn: chosen.nameEn,
    duration: Number(dur.toFixed(3)),
    syncAt: Number(syncAt.toFixed(3)),
    use_for: chosen.use_for,
    tags: chosen.tags,
    buffer: encodeWavStereo(left, right, SR),
  };
}

export async function generateEarshotFile(audioDir, opts = {}) {
  await fs.mkdir(audioDir, { recursive: true });
  const synth = synthesizeEarshotBuffer(opts);
  const descSlug = slugify(opts.name || opts.prompt || synth.recipe);
  const ms = Math.round(synth.duration * 1000);
  const shortId = Math.random().toString(36).slice(2, 6);
  const filename = `earshot-${synth.recipe}-${descSlug}-${ms}ms-${shortId}.wav`;
  const filePath = path.join(audioDir, filename);
  await fs.writeFile(filePath, synth.buffer);

  // Optional check for native python `earshot` CLI installation (never required; recorded honestly if used)
  const item = {
    id: `earshot-${synth.recipe}-${ms}ms-${shortId}`,
    filename,
    name: opts.prompt ? `${synth.name}: ${String(opts.prompt).slice(0, 40)}` : `${synth.name} (${ms}ms)`,
    category: `earshot-${synth.recipe}`,
    source: 'earshot',
    license: 'MIT (Local CPU Synthesis)',
    description: opts.prompt
      ? `Earshot CPU procedural ${synth.recipe} generated for "${opts.prompt}".`
      : `Earshot procedural ${synth.recipe} (${synth.duration}s).`,
    use_for: synth.use_for,
    avoid_for: [],
    tags: [...new Set([...synth.tags, ...descSlug.split('-').filter(Boolean)])],
    duration: synth.duration,
    sync: { at: synth.syncAt, meets: synth.recipe === 'reverse-whoosh' || synth.recipe === 'riser' ? 'arrival' : 'instant' },
    url: `/audio-custom/${filename}`,
    createdAt: new Date().toISOString(),
  };
  await fs.writeFile(path.join(audioDir, `${filename}.json`), JSON.stringify(item, null, 2));
  return item;
}

export async function checkPythonEarshotAvailable() {
  try {
    await execFile('python3', ['-c', 'import earshot'], { timeout: 3000 });
    return true;
  } catch {
    return false;
  }
}
