import fs from 'node:fs/promises';
import fssync from 'node:fs';
import path from 'node:path';
import { execFile as execFileCb } from 'node:child_process';
import { promisify } from 'node:util';
import { earshotRecipes, generateEarshotFile } from './earshot-synth.mjs';

const execFile = promisify(execFileCb);

const ZH_AUDIO_SYNONYMS = [
  [/氣流|風聲|轉場|飛入|滑動|掃過|whoosh|swoosh|swipe/i, ['whoosh', 'swish', 'swipe', 'transition', 'air', 'zip']],
  [/倒吸|回吸|吸氣|reverse/i, ['reverse', 'whoosh', 'arrival']],
  [/打字|鍵盤|敲字|輸入|typing|keyboard/i, ['typing', 'keyboard', 'key', 'mechanical', 'letter']],
  [/點擊|按鈕|開關|輕點|click|tap|toggle/i, ['click', 'tap', 'button', 'toggle', 'hover', 'mouse']],
  [/彈出|氣泡|貼紙|跳出|出現|pop|appear/i, ['pop', 'appear', 'bubble', 'sticker']],
  [/重擊|撞擊|重低音|卡點|砸|impact|boom|hit|drop|slam/i, ['impact', 'boom', 'drum', 'hit', 'deep', 'cinematic']],
  [/蓄力|推高|緊張|高潮|riser|build|swell/i, ['riser', 'swell', 'build', 'faller']],
  [/星光|掃光|發光|閃亮|高光|shimmer|sparkle|glow|shine/i, ['shimmer', 'bright', 'sting', 'tone']],
  [/故障|電流|花屏|雜訊|glitch|static|rgb/i, ['digital', 'glitch', 'static', 'breach', 'hacker']],
  [/快門|拍照|定格|相機|shutter|camera/i, ['shutter', 'camera', 'snap']],
  [/通知|叮|成功|完成|打勾|提示|notify|chime|success/i, ['notification', 'success', 'chime', 'tone', 'ding']],
  [/錯誤|失敗|警告|error|fail|warn/i, ['error', 'failure', 'denied']],
  [/錢|金幣|計數|數字|增長|money|coin|kpi|count/i, ['money', 'coin', 'data', 'countup', 'register']],
  [/文字|字幕|標記|螢光筆|writing|marker|highlight/i, ['writing', 'pen', 'marker', 'highlighter']],
  [/配樂|背景|氣氛|音樂|bgm|music|ambient|pad|lo-fi|lofi/i, ['sting', 'music', 'ambient', 'pad', 'warm', 'lofi']],
];

function expandAudioTerms(query = '') {
  const base = String(query || '').toLowerCase();
  const tokens = base.split(/[\s,，、/._-]+/).filter((t) => t.length >= 2);
  const expanded = new Set(tokens);
  for (const [re, syns] of ZH_AUDIO_SYNONYMS) {
    if (re.test(base)) {
      for (const s of syns) expanded.add(s);
    }
  }
  return [...expanded];
}

import {musicItems,decorateAudio,audioMatches,groups} from './audio-names.mjs';
import { prepare, scoreItem } from './search.mjs';
import {readPersonal} from './personal-media.mjs';
export async function loadAudioCatalog(rootDir, audioDir, personalIndex=readPersonal()) {
  const items = [];
  const seenIds = new Set();

  // 1. Starter quick SFX in public/assets
  const builtIns = [
    { id: 'sfx-whoosh', filename: 'whoosh.wav', name: 'Fast Air Whoosh', category: 'whooshes', url: '/assets/whoosh.wav', duration: 0.45, use_for: ['轉場', '卡片滑動'], tags: ['whoosh', 'transition'] },
    { id: 'sfx-pop', filename: 'pop.wav', name: 'Crisp Bubble Pop', category: 'pops', url: '/assets/pop.wav', duration: 0.16, use_for: ['文字與貼紙彈出'], tags: ['pop', 'sticker'] },
    { id: 'sfx-riser', filename: 'riser.wav', name: 'Cinematic Build Riser', category: 'risers-and-fallers', url: '/assets/riser.wav', duration: 1.4, use_for: ['高潮揭示前鋪陳'], tags: ['riser', 'build'] },
    { id: 'sfx-chime', filename: 'chime.wav', name: 'Soft Success Chime', category: 'notifications', url: '/assets/chime.wav', duration: 0.55, use_for: ['步驟完成打勾'], tags: ['chime', 'success'] },
    { id: 'sfx-press', filename: 'press.mp3', name: 'Click & UI Press', category: 'interface', url: '/assets/press.mp3', duration: 0.12, use_for: ['按鈕點擊、切換鏡頭'], tags: ['click', 'press', 'ui'] },
    { id: 'sfx-soft', filename: 'soft.wav', name: 'Soft Subtle Cue', category: 'appear-and-vanish', url: '/assets/soft.wav', duration: 0.28, use_for: ['柔順登場'], tags: ['soft', 'appear'] },
  ];
  for (const b of builtIns) {
    if (fssync.existsSync(path.join(rootDir, 'public', 'assets', b.filename))) {
      seenIds.add(b.id);
      items.push({ ...b, source: 'builtin', license: 'CC0-1.0', installed: true, sync: { at: 0.04, meets: 'instant' } });
    }
  }

  // 2. wyzowl/sfx-kit (CC0-1.0)
  const sfxKitPath = path.join(rootDir, 'public', 'sfx-kit', 'sounds.json');
  if (fssync.existsSync(sfxKitPath)) {
    try {
      const raw = JSON.parse(await fs.readFile(sfxKitPath, 'utf8'));
      for (const s of raw.sounds || []) {
        const rel = s.file || `sounds/${s.category}/${s.id}.wav`;
        const diskPath = path.join(rootDir, 'public', 'sfx-kit', rel);
        const installed = fssync.existsSync(diskPath);
        // Only advertise playable sounds directly unless user asks for catalog index
        if (!installed) continue;
        seenIds.add(s.id);
        items.push({
          id: s.id,
          filename: path.basename(rel),
          name: s.name || s.id,
          category: s.category || 'misc',
          source: 'sfx-kit',
          license: 'CC0-1.0',
          description: s.description || '',
          use_for: Array.isArray(s.use_for) ? s.use_for : [],
          avoid_for: Array.isArray(s.avoid_for) ? s.avoid_for : [],
          tags: Array.isArray(s.tags) ? s.tags : [],
          duration: Number(s.duration) || 0.4,
          sync: s.sync || { at: 0.05, meets: 'instant' },
          installed: true,
          url: `/sfx-kit/${rel}`,
        });
      }
    } catch {}
  }

  // 3. Local custom synthesized (Earshot) or Openverse-downloaded or imported audio in local-data/audio
  await fs.mkdir(audioDir, { recursive: true });
  const files = await fs.readdir(audioDir);
  for (const f of files) {
    if (!/\.(wav|mp3|ogg|m4a)$/i.test(f)) continue;
    // 側檔可以係「歌名.m4a.json」或「歌名.json」（匯入、Edits、合成音效都用後者）。
    const metaPath = [path.join(audioDir, `${f}.json`), path.join(audioDir, f.replace(/\.[^.]+$/, '.json'))].find((x) => fssync.existsSync(x));
    let meta = null;
    if (metaPath) {
      meta = JSON.parse(await fs.readFile(metaPath, 'utf8').catch(() => 'null'));
    }
    const id = meta?.id || `custom-${f.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`;
    if (seenIds.has(id)) continue;
    seenIds.add(id);
    items.push({
      id,
      filename: f,
      name: meta?.name || f.replace(/\.(wav|mp3|ogg|m4a)$/i, '').replace(/[-_]+/g, ' '),
      ...(Array.isArray(meta?.names) ? { names: meta.names } : {}),
      ...(meta?.artist ? { artist: meta.artist } : {}),
      category: meta?.category || 'custom',
      source: meta?.source || 'custom',
      ...(meta?.vault ? { vault: true } : {}),
      ...(meta?.creatorCategory ? { creatorCategory: meta.creatorCategory } : {}),
      ...(meta?.generator ? { generator: meta.generator } : {}),
      ...(meta?.prompt ? { prompt: meta.prompt } : {}),
      license: meta?.license || 'Local / User',
      description: meta?.description || `Local audio file ${f}`,
      use_for: Array.isArray(meta?.use_for) ? meta.use_for : ['自訂配音與音效'],
      avoid_for: Array.isArray(meta?.avoid_for) ? meta.avoid_for : [],
      tags: Array.isArray(meta?.tags) ? meta.tags : expandAudioTerms(f),
      duration: Number(meta?.duration) || 0.8,
      sync: meta?.sync || { at: 0.04, meets: 'instant' },
      installed: true,
      url: `/audio-custom/${encodeURIComponent(f)}`,
    });
  }

  const privateSounds=personalIndex.filter(a=>a.kind==='sound').map(a=>({...a,names:/keyboard/i.test(a.name)?['鍵盤連打','Keyboard taps','키보드 연타','キーボード連打']:['轉場掃聲','Transition sweep','전환 스윕','切り替えスイープ'],category:/keyboard/i.test(a.name)?'keyboard':'swipes',filename:a.name+'.wav',source:'personal',url:'/personal/'+a.id}));
  return decorateAudio([...musicItems,...items,...privateSounds]);
}

export function searchAudioCatalog(query = '', catalog = [], { category = 'all', source = 'all', limit = 40 } = {}) {
  const q = String(query || '').trim().toLowerCase();
  const terms = expandAudioTerms(q);
  const filtered = catalog.filter((item) => {
    if (category !== 'all' && item.category !== category) return false;
    if (source !== 'all' && item.source !== source) return false;
    return true;
  });
  if (!q) return filtered.slice(0, limit);

  const pq = prepare(q);
  const scored = filtered
    .map((item) => {
      const fn = String(item.filename || '').toLowerCase();
      const id = String(item.id || '').toLowerCase();
      const name = String(item.name || '').toLowerCase();
      const cat = String(item.category || '').toLowerCase();
      const desc = String(item.description || '').toLowerCase();
      const uses = (item.use_for || []).join(' ').toLowerCase();
      const tags = (item.tags || []).join(' ').toLowerCase();
      const avoid = (item.avoid_for || []).join(' ').toLowerCase();

      let score = 0;
      if(item.indexText&&audioMatches(item,q))score+=12;
      if(pq)score+=Math.round(scoreItem(pq,{title:item.names?.[0]||item.name,text:[...(item.names||[]),...(groups[item.category]||[]),...(item.tags||[]),item.category].join(' ')})/6);
      if (fn.includes(q) || id.includes(q)) score += 16;
      if (name.includes(q)) score += 12;
      for (const term of terms) {
        if (fn.includes(term) || id.includes(term)) score += 8;
        if (tags.includes(term)) score += 5;
        if (uses.includes(term) || cat.includes(term)) score += 4;
        if (desc.includes(term)) score += 2;
        if (avoid.includes(term)) score -= 3;
      }
      // Prefer user's growing Custom SFX Vault (OpenAI Sound / Codex bespoke SFX) first, then CC0 SFX Kit
      if (score > 0 && (item.source === 'openai-sound' || item.vault)) score += 4;
      else if (score > 0 && item.source === 'sfx-kit') score += 1;
      return { item, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map((x) => ({ ...x.item, matchScore: x.score }));
}

export async function searchOpenverseAudio(query = 'whoosh', { license = 'cc0', pageSize = 12 } = {}) {
  const translated=Object.values(groups).find(tokens=>tokens.some((s,i)=>i!==1&&String(query).trim()&&String(s).toLowerCase().includes(String(query).trim().toLowerCase())));
  if(translated)query=translated[1];
  const q = String(query || 'whoosh').trim() || 'whoosh';
  const params = new URLSearchParams({
    q,
    page_size: String(Math.min(20, Math.max(4, Number(pageSize) || 12))),
  });
  if (license && license !== 'all') params.set('license', license);
  const url = `https://api.openverse.org/v1/audio/?${params.toString()}`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'AlterCutStudio/5.0 (https://github.com/altercut-studio)' },
    signal: AbortSignal.timeout(9000),
  });
  if (!res.ok) throw Error(`openverse_http_${res.status}`);
  const data = await res.json();
  const results = (data.results || [])
    .filter((r) => r.url)
    .map((r) => ({
      id: r.id,
      title: r.title || 'Untitled Audio',
      creator: r.creator || 'Openverse Creator',
      url: r.url,
      waveform: r.waveform || '',
      duration: Number((Number(r.duration || 1200) / 1000).toFixed(2)),
      license: (r.license || 'cc0').toUpperCase(),
      licenseUrl: r.license_url || '',
      tags: (r.tags || []).map((t) => (typeof t === 'string' ? t : t.name)).filter(Boolean).slice(0, 8),
      category: r.category || 'sound_effect',
      source: 'openverse',
      foreignUrl: r.foreign_landing_url || '',
    }));
  return { total: data.result_count || results.length, results };
}

export async function downloadOpenverseAudio(item, audioDir) {
  if (!item?.url) throw Error('openverse_missing_url');
  await fs.mkdir(audioDir, { recursive: true });
  const res = await fetch(item.url, {
    headers: { 'User-Agent': 'AlterCutStudio/5.0' },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw Error(`openverse_download_${res.status}`);
  const arrBuf = await res.arrayBuffer();
  const tmpIn = path.join(audioDir, `.tmp-ov-${Date.now()}`);
  await fs.writeFile(tmpIn, Buffer.from(arrBuf));

  const slug = String(item.title || 'openverse-sound')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32) || 'audio';
  const shortId = String(item.id || Date.now()).replace(/[^a-z0-9]/gi, '').slice(0, 8);
  const outName = `openverse-${slug}-${shortId}.wav`;
  const outPath = path.join(audioDir, outName);

  try {
    await execFile('ffmpeg', ['-y', '-i', tmpIn, '-ac', '2', '-ar', '44100', '-t', '18', outPath], { timeout: 20000 });
  } finally {
    await fs.unlink(tmpIn).catch(() => {});
  }

  let dur = item.duration || 1.5;
  try {
    const { stdout } = await execFile('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'json', outPath], { timeout: 5000 });
    const d = JSON.parse(stdout);
    if (Number.isFinite(+d?.format?.duration)) dur = Number((+d.format.duration).toFixed(3));
  } catch {}

  const saved = {
    id: `ov-${shortId}`,
    filename: outName,
    name: item.title || outName,
    category: 'openverse',
    source: 'openverse',
    license: item.license || 'CC0',
    description: `Downloaded from Openverse (${item.creator || 'Creator'})`,
    use_for: ['Openverse 下載音效／配樂', ...(item.tags || []).slice(0, 4)],
    avoid_for: [],
    tags: item.tags || [],
    duration: dur,
    sync: { at: 0.04, meets: 'instant' },
    url: `/audio-custom/${encodeURIComponent(outName)}`,
  };
  await fs.writeFile(path.join(audioDir, `${outName}.json`), JSON.stringify(saved, null, 2));
  return saved;
}

/**
 * Sound-event-driven auto-matching :
 * - Reads local audio filenames + sounds.json metadata (use_for / tags / sync.at)
 * - Places 50ms-lead clicks on scene cuts, continuous typing on typewriter layers,
 *   whooshes on orbit/carousel transitions, pops on steps/stickers, and synthesizes via
 *   Earshot if the user explicitly asks for a novel sound not in catalog.
 */
export async function autoMatchTimelineAudio({ prompt = '', project, catalog = [], audioDir }) {
  const createdLayers = [];
  const matchedLogs = [];
  const textPrompt = String(prompt || '').trim();

  const pickBest = (q, fallbackRecipe) => {
    const hits = searchAudioCatalog(q, catalog, { limit: 5 });
    if (hits.length) return { item: hits[0], synthesized: false };
    return { item: null, fallbackRecipe };
  };

  // If user asked for a specific sound by name or description
  if (textPrompt) {
    const hits = searchAudioCatalog(textPrompt, catalog, { limit: 6 });
    let chosen = hits[0];
    if (!chosen || hits[0].matchScore < 4) {
      chosen = await generateEarshotFile(audioDir, { prompt: textPrompt });
      matchedLogs.push({ reason: 'synthesized-via-earshot', filename: chosen.filename, id: chosen.id });
    } else {
      matchedLogs.push({ reason: 'matched-filename-and-metadata', filename: chosen.filename, id: chosen.id, score: hits[0].matchScore });
    }
    const startSec = Math.max(0, Number((0.4 - (chosen.sync?.at || 0.04)).toFixed(3)));
    createdLayers.push({
      id: `sfx-${Math.random().toString(36).slice(2, 8)}`,
      kind: 'sfx',
      presetId: chosen.id,
      audioUrl: chosen.url,
      filename: chosen.filename,
      label: chosen.name,
      start: startSec,
      duration: Math.max(0.25, Math.min(3.5, chosen.duration || 0.6)),
      gainDb: -2,
      fadeIn: 0.01,
      fadeOut: 0.04,
      syncLeadMs: Math.round((chosen.sync?.at || 0.04) * 1000),
      source: chosen.source,
    });
  }

  // Also scan timeline visual events if prompt asks to score the whole edit or no prompt given
  if (!textPrompt || /(整段|全部|自動配音|幫段片|score|auto|all|timeline)/i.test(textPrompt)) {
    const visualLayers = (project?.layers || []).filter((l) => l.kind !== 'sfx' && !l.hidden);
    let clipOffset = 0;
    const clips = project?.clips || [];
    for (let i = 1; i < clips.length; i++) {
      clipOffset += Math.max(0.5, (clips[i - 1].end - clips[i - 1].start));
      const { item } = pickBest('whoosh fast transition', 'whoosh');
      if (item) {
        const at = Math.max(0, Number((clipOffset - (item.sync?.at || 0.08)).toFixed(3)));
        createdLayers.push({
          id: `sfx-${Math.random().toString(36).slice(2, 8)}`,
          kind: 'sfx',
          presetId: item.id,
          audioUrl: item.url,
          filename: item.filename,
          label: `Cut Whoosh · ${item.filename}`,
          start: at,
          duration: Math.min(1.2, item.duration || 0.4),
          gainDb: -3,
          fadeIn: 0.01,
          fadeOut: 0.05,
          syncLeadMs: 50,
          source: item.source,
        });
        matchedLogs.push({ event: `clip-cut-${i}`, filename: item.filename, at });
      }
    }

    for (const l of visualLayers) {
      const pid = String(l.presetId || '').toLowerCase();
      let query = 'pop appear subtle';
      let lead = 0.05;
      if (/typewriter|typing|prompt|chat/.test(pid)) {
        query = 'keyboard typing steady';
        lead = 0;
      } else if (/orbit|carousel|corridor|gallery|whip|A053|A002|A027/.test(pid)) {
        query = 'whoosh swish swipe movement';
        lead = 0.08;
      } else if (/impact|glitch|A050|A059|A063|A021/.test(pid)) {
        query = 'impact sub boom hit';
        lead = 0.03;
      } else if (/steps|checklist|notification|comment|poll|A060|A061|reels-steps/.test(pid)) {
        query = 'pop notification success chime';
        lead = 0.02;
      }
      const { item } = pickBest(query, 'pop');
      if (item) {
        const at = Math.max(0, Number((Number(l.start || 0) - lead).toFixed(3)));
        createdLayers.push({
          id: `sfx-${Math.random().toString(36).slice(2, 8)}`,
          kind: 'sfx',
          presetId: item.id,
          audioUrl: item.url,
          filename: item.filename,
          label: `${item.name} (${item.filename})`,
          start: at,
          duration: Math.max(0.25, Math.min(Number(l.duration || 2.5), item.duration || 0.6)),
          gainDb: /typing/.test(query) ? -6 : -3,
          fadeIn: 0.01,
          fadeOut: 0.04,
          syncLeadMs: Math.round(lead * 1000),
          source: item.source,
        });
        matchedLogs.push({ event: l.presetId, filename: item.filename, at });
      }
    }
  }

  return { createdLayers, matchedLogs, earshotRecipesCount: earshotRecipes.length };
}

export const CREATOR_SFX_CATEGORIES = {
  'commercial-luxury': {
    id: 'commercial-luxury',
    labels: ['商業廣告高級感音效', 'Commercial Luxury SFX', '상업 광고 고급 효과음', '商業広告・高級感SFX'],
    short: '商業高級感',
    defaultGainDb: -2.5,
  },
  'transition-sfx': {
    id: 'transition-sfx',
    labels: ['短片轉場音效', 'Short-Form Transition SFX', '숏폼 전환 효과음', 'ショート動画トランジションSFX'],
    short: '短片轉場',
    defaultGainDb: -3,
  },
  'tech-ui': {
    id: 'tech-ui',
    labels: ['科技感 UI 互動音效', 'Tech & UI Interaction SFX', '테크 UI 인터랙션 효과음', 'テックUIインタラクションSFX'],
    short: '科技 UI 互動',
    defaultGainDb: -4,
  },
  'cinema-ambience': {
    id: 'cinema-ambience',
    labels: ['影視環境氛圍音效', 'Cinematic Ambience SFX', '시네마틱 환경 앰비언스', 'シネマティック環境音SFX'],
    short: '影視環境氛圍',
    defaultGainDb: -9,
  },
  'asmr-foley': {
    id: 'asmr-foley',
    labels: ['解壓與 ASMR 擬音音效', 'ASMR & Tactile Foley SFX', 'ASMR·폴리 효과음', 'ASMR・フォーリー擬音SFX'],
    short: '解壓與 ASMR 擬音',
    defaultGainDb: -3.5,
  },
  music: {
    id: 'music',
    labels: ['純音樂氛圍襯底', 'Instrumental Backing Bed', '인스트루멘탈 배경 음악', 'インスト背景音楽'],
    short: '純音樂襯底',
    defaultGainDb: -11,
  },
};

export function normalizeCreatorSfxCategory(rawCat = '', hintText = '') {
  const c = String(rawCat || '').trim().toLowerCase();
  if (CREATOR_SFX_CATEGORIES[c]) return c;
  const combined = `${c} ${String(hintText || '')}`.toLowerCase();
  if (/music|bgm|backing|instrumental|配樂|純音樂|襯底/.test(combined)) return 'music';
  if (/transition|whoosh|swoosh|swipe|whip|轉場|转场|切鏡|掃過|氣流/.test(combined)) return 'transition-sfx';
  if (/ui|tech|click|button|hud|tap|digital|notify|notification|typing|科技|互動|交互|介面|按鈕|打字|彈窗/.test(combined)) return 'tech-ui';
  if (/ambien|atmosphere|rain|wind|room|city|nature|pad|drone|環境|氛围|氛圍|空間|雨|風|街景/.test(combined)) return 'cinema-ambience';
  if (/asmr|foley|tactile|crisp|paper|unbox|pour|glass-tap|mechanical|shutter|解壓|解压|擬音|拟音|開箱|觸感|快門/.test(combined)) return 'asmr-foley';
  if (/commercial|luxury|brand|reveal|shimmer|impact|boom|hit|cinematic|高級|高级|商業|商业|廣告|品牌|重擊/.test(combined)) return 'commercial-luxury';
  return 'commercial-luxury';
}

export async function measureAudioTransient(filePath) {
  let duration = 0.8;
  try {
    const { stdout } = await execFile(
      'ffprobe',
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'json', filePath],
      { timeout: 6000 },
    );
    const parsed = JSON.parse(stdout || '{}');
    if (Number.isFinite(+parsed?.format?.duration) && +parsed.format.duration > 0.03) {
      duration = Number((+parsed.format.duration).toFixed(3));
    }
  } catch {}

  let peakAtSec = Math.min(0.04, duration * 0.25);
  let peakDb = -3;
  try {
    const sampleRate = 8000;
    const scanDur = Math.min(4.0, Math.max(0.2, duration));
    const { stdout: pcmBuf } = await execFile(
      'ffmpeg',
      ['-nostdin', '-v', 'error', '-t', String(scanDur), '-i', filePath, '-ac', '1', '-ar', String(sampleRate), '-f', 's16le', 'pipe:1'],
      { encoding: 'buffer', maxBuffer: 8 * 1024 * 1024, timeout: 8000 },
    );
    if (pcmBuf && pcmBuf.length >= 4) {
      const winSamples = 160; // 20ms RMS/peak envelope window
      let bestPeak = 0;
      let bestIdx = 0;
      const totalSamples = Math.floor(pcmBuf.length / 2);
      for (let i = 0; i < totalSamples; i += winSamples) {
        const end = Math.min(totalSamples, i + winSamples);
        let winMax = 0;
        for (let j = i; j < end; j++) {
          const v = Math.abs(pcmBuf.readInt16LE(j * 2));
          if (v > winMax) winMax = v;
        }
        if (winMax > bestPeak) {
          bestPeak = winMax;
          bestIdx = i;
        }
      }
      if (bestPeak > 64) {
        // First strong transient reaching >= 72% of global peak gives crisp frame-hit alignment
        const threshold = bestPeak * 0.72;
        let hitIdx = bestIdx;
        for (let i = 0; i <= bestIdx; i += 40) {
          const v = Math.abs(pcmBuf.readInt16LE(i * 2));
          if (v >= threshold) {
            hitIdx = i;
            break;
          }
        }
        const rawSec = hitIdx / sampleRate;
        peakAtSec = Number(Math.max(0, Math.min(Math.min(1.5, duration * 0.7), rawSec)).toFixed(3));
        peakDb = Number((20 * Math.log10(Math.max(1, bestPeak) / 32768)).toFixed(1));
      }
    }
  } catch {}
  return { duration, peakAtSec, peakDb };
}

export async function catalogCustomSound(audioDir, payload = {}) {
  const {
    filePath = '',
    audioBase64 = '',
    ext = '.wav',
    name = '',
    names = null,
    category = '',
    prompt = '',
    tags = [],
    use_for = [],
    generator = 'openai-sound',
    license = 'OpenAI Sound / User Bespoke',
  } = payload;

  if (!filePath && !audioBase64) {
    throw Object.assign(new Error('請提供音效檔案路徑 filePath 或 audioBase64'), { status: 400 });
  }
  await fs.mkdir(audioDir, { recursive: true });
  const uid = Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 5);
  const tmpIn = path.join(audioDir, `.tmp-vault-${uid}`);

  try {
    if (filePath) {
      const resolved = path.resolve(String(filePath));
      const st = await fs.stat(resolved).catch(() => null);
      if (!st || !st.isFile()) throw Object.assign(new Error(`找不到音效檔案：${filePath}`), { status: 400 });
      if (st.size > 60 * 1024 * 1024) throw Object.assign(new Error('單一音效檔案上限為 60 MB'), { status: 400 });
      const inExt = path.extname(resolved).toLowerCase();
      if (!['.wav', '.mp3', '.ogg', '.m4a', '.aac', '.flac', '.opus', '.webm'].includes(inExt)) {
        throw Object.assign(new Error(`不支援的音訊副檔名：${inExt || '未知'}`), { status: 400 });
      }
      await fs.copyFile(resolved, tmpIn);
    } else {
      const cleanB64 = String(audioBase64).replace(/^data:audio\/[^;]+;base64,/i, '');
      const buf = Buffer.from(cleanB64, 'base64');
      if (buf.length < 44 || buf.length > 60 * 1024 * 1024) {
        throw Object.assign(new Error('無效或過大的 audioBase64 音訊資料'), { status: 400 });
      }
      await fs.writeFile(tmpIn, buf);
    }

    const normCat = normalizeCreatorSfxCategory(category, `${name} ${prompt} ${(tags || []).join(' ')}`);
    const catMeta = CREATOR_SFX_CATEGORIES[normCat] || CREATOR_SFX_CATEGORIES['commercial-luxury'];
    const displayName = String(name || prompt || catMeta.short)
      .replace(/\.(wav|mp3|ogg|m4a|flac|aac)$/i, '')
      .trim()
      .slice(0, 56) || catMeta.short;
    const asciiSlug = displayName
      .normalize('NFKD')
      .toLowerCase()
      .replace(/[^a-z0-9\u4e00-\u9fff]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 32) || normCat;
    const outExt = String(ext || '.wav').toLowerCase() === '.mp3' ? '.mp3' : '.wav';
    const outName = `vault-${normCat}-${asciiSlug}-${uid}${outExt}`;
    const outPath = path.join(audioDir, outName);

    const ffArgs = outExt === '.mp3'
      ? ['-nostdin', '-v', 'error', '-y', '-i', tmpIn, '-ac', '2', '-ar', '48000', '-c:a', 'libmp3lame', '-b:a', '192k', outPath]
      : ['-nostdin', '-v', 'error', '-y', '-i', tmpIn, '-ac', '2', '-ar', '48000', '-c:a', 'pcm_s16le', outPath];
    await execFile('ffmpeg', ffArgs, { timeout: 25000 });

    const { duration, peakAtSec, peakDb } = await measureAudioTransient(outPath);
    const id = `vault-${normCat}-${uid}`;
    const resolvedNames = Array.isArray(names) && names.length >= 2
      ? [
          names[0] || displayName,
          names[1] || displayName,
          names[2] || names[1] || displayName,
          names[3] || names[0] || displayName,
        ]
      : [displayName, displayName, displayName, displayName];

    const autoTags = [...new Set([
      normCat,
      catMeta.short,
      ...(Array.isArray(tags) ? tags : String(tags || '').split(/[,，\s]+/).filter(Boolean)),
      ...expandAudioTerms(`${displayName} ${prompt}`),
    ])].slice(0, 16);

    const autoUses = [...new Set([
      catMeta.labels[0],
      ...(Array.isArray(use_for) && use_for.length ? use_for : []),
      ...(prompt ? [String(prompt).slice(0, 72)] : []),
    ])];

    const saved = {
      id,
      filename: outName,
      name: displayName,
      names: resolvedNames,
      category: normCat,
      creatorCategory: normCat,
      creatorCategoryLabel: catMeta.labels[0],
      source: 'openai-sound',
      vault: true,
      generator: String(generator || 'openai-sound'),
      license,
      prompt: String(prompt || ''),
      description: prompt ? `${catMeta.labels[0]} · ${prompt}` : catMeta.labels[0],
      use_for: autoUses,
      avoid_for: [],
      tags: autoTags,
      duration,
      peakDb,
      defaultGainDb: catMeta.defaultGainDb,
      sync: {
        at: normCat === 'cinema-ambience' || normCat === 'music' ? 0 : peakAtSec,
        meets: normCat === 'cinema-ambience' || normCat === 'music' ? 'bed' : 'transient-peak',
      },
      installed: true,
      createdAt: new Date().toISOString(),
      url: `/audio-custom/${encodeURIComponent(outName)}`,
    };
    await fs.writeFile(path.join(audioDir, `${outName}.json`), JSON.stringify(saved, null, 2), 'utf8');
    return {
      item: saved,
      transientPeakSec: saved.sync.at,
      syncLeadMs: Math.round((saved.sync.at || 0) * 1000),
      categoryLabel: catMeta.labels[0],
    };
  } finally {
    await fs.unlink(tmpIn).catch(() => {});
  }
}

export function planTimelineSoundCues({ project, catalog = [] } = {}) {
  const clips = Array.isArray(project?.clips) ? project.clips : [];
  const layers = Array.isArray(project?.layers) ? project.layers : [];
  const existingSfx = layers.filter((l) => l.kind === 'sfx' && !l.hidden);
  const vaultItems = catalog.filter((x) => x.source === 'openai-sound' || x.vault);
  const cues = [];

  const hasSfxNear = (sec, tol = 0.22) =>
    existingSfx.some((s) => Math.abs((Number(s.start) || 0) + ((Number(s.syncLeadMs) || 0) / 1000) - sec) <= tol);

  // 1. Opening hook luxury / brand accent if clip 0 starts cleanly
  if (clips.length > 0 && !hasSfxNear(0.15, 0.35)) {
    const vaultHit = searchAudioCatalog('commercial-luxury shimmer reveal 高級 品牌 開場', vaultItems, { limit: 1 })[0] || null;
    cues.push({
      cueId: 'cue-opening-hook',
      atSec: 0.12,
      eventKind: 'opening-hook',
      category: 'commercial-luxury',
      categoryLabel: CREATOR_SFX_CATEGORIES['commercial-luxury'].labels[0],
      suggestedName: '開場質感微光低頻點綴',
      suggestedNames: ['開場質感微光低頻點綴', 'Luxury Opening Shimmer & Sub Pulse', '오프닝 럭셔리 쉬머 임팩트', 'オープニング高級シマー＆サブ'],
      recommendedDurationSec: 1.2,
      recommendedGainDb: -3,
      openAiSoundPrompt: 'High-fidelity stereo commercial luxury opening sound effect: a silky crystalline glass shimmer paired with a warm, restrained sub-bass pulse peaking cleanly at 0.12 seconds, modern flagship ad aesthetic, 1.2 seconds total, clean decay.',
      vaultMatch: vaultHit ? { id: vaultHit.id, name: vaultHit.name, filename: vaultHit.filename, syncAt: vaultHit.sync?.at || 0.04 } : null,
      needsGeneration: !vaultHit,
    });
  }

  // 2. Clip transitions & hard cuts
  let cursor = 0;
  const speedGlobal = Number(project?.speed) || 1;
  for (let i = 0; i < clips.length - 1; i++) {
    const c = clips[i];
    const spd = Number(c.clipSpeed) || speedGlobal || 1;
    const dur = Math.max(0.2, ((Number(c.end) || 0) - (Number(c.start) || 0)) / spd);
    cursor = Number((cursor + dur).toFixed(3));
    if (hasSfxNear(cursor)) continue;
    const tr = String(clips[i + 1]?.transition || c?.transition || 'cut').toLowerCase();
    const isFlashOrGlitch = /flash|glitch|rgb|strobe/.test(tr);
    const cat = isFlashOrGlitch ? 'commercial-luxury' : 'transition-sfx';
    const vaultHit = searchAudioCatalog(`${cat} ${tr} whoosh transition 轉場`, vaultItems, { limit: 1 })[0] || null;
    cues.push({
      cueId: `cue-cut-${i + 1}`,
      atSec: cursor,
      eventKind: tr && tr !== 'none' && tr !== 'cut' ? `transition:${tr}` : 'scene-cut',
      category: cat,
      categoryLabel: CREATOR_SFX_CATEGORIES[cat].labels[0],
      suggestedName: isFlashOrGlitch ? '底片閃光快門重擊轉場' : '俐落空氣感立體聲呼嘯轉場',
      suggestedNames: isFlashOrGlitch
        ? ['底片閃光快門重擊轉場', ' Crisp Flash Shutter Hit Transition', '플래시 셔터 임팩트 전환', 'フラッシュシャッター切替音']
        : ['俐落空氣感立體聲呼嘯轉場', 'Silky Stereo Air Whoosh Transition', '입체 에어 스우시 전환음', '立体エアースウッシュ切替音'],
      recommendedDurationSec: 0.65,
      recommendedGainDb: -3,
      openAiSoundPrompt: isFlashOrGlitch
        ? 'High-fidelity stereo optical flash and crisp camera shutter impact transition sound, tight transient hit at 0.15 seconds with subtle analog film tail, 0.7 seconds.'
        : 'Clean modern short-form video transition whoosh in wide stereo: smooth left-to-right aerodynamic air sweep with a soft tactile transient peak at 0.16 seconds, zero harshness, 0.65 seconds.',
      vaultMatch: vaultHit ? { id: vaultHit.id, name: vaultHit.name, filename: vaultHit.filename, syncAt: vaultHit.sync?.at || 0.06 } : null,
      needsGeneration: !vaultHit,
    });
  }

  // 3. Visual FX, v7 scenes, UI cards, 3D device mockups & tactile props
  const visualLayers = layers.filter((l) => l.kind !== 'sfx' && !l.hidden);
  for (const l of visualLayers.slice(0, 12)) {
    const startSec = Number((Number(l.start) || 0).toFixed(3));
    if (hasSfxNear(startSec)) continue;
    const pid = String(l.presetId || l.kind || '').toLowerCase();
    let cat = 'tech-ui';
    let zhName = '微觸感玻璃介面彈出音';
    let enName = 'Tactile Glass UI Pop';
    let oaPrompt = 'Refined Apple-style tactile glass UI pop and subtle soft click in stereo, crisp transient at 0.04 seconds, clean modern product video aesthetic, 0.35 seconds.';
    if (/paper|tape|stamp|receipt|note|book|polaroid|tear|write|draw|menu|price/.test(pid)) {
      cat = 'asmr-foley';
      zhName = '清脆紙張貼合與微擬音觸感';
      enName = 'Crisp Paper & Tactile Stamp Foley';
      oaPrompt = 'Close-mic ASMR tactile foley of thick textured cardstock snapping gently into place with a soft mechanical stamp click at 0.06 seconds, studio dry stereo, 0.5 seconds.';
    } else if (/neon|luxury|gold|award|milestone|hero|cinema|title|v7-/.test(pid) && !/ui|chat|search| cursor|btn/.test(pid)) {
      cat = 'commercial-luxury';
      zhName = '高級品牌標題登場微光音';
      enName = 'Editorial Title Reveal Accent';
      oaPrompt = 'Subtle luxury editorial title reveal sound: warm velvet low-mid chime with airy stereo sparkle peaking at 0.08 seconds, understated and premium, 0.85 seconds.';
    } else if (/atmo-|rain|snow|ember|bokeh|ambient/.test(pid)) {
      cat = 'cinema-ambience';
      zhName = '細膩空間環境氛圍底噪';
      enName = 'Warm Cinematic Room & Particle Ambience';
      oaPrompt = 'Gentle continuous cinematic room tone with warm airy texture and delicate distant shimmer, immersive stereo ambience bed that sits cleanly underneath voiceover, 4.0 seconds.';
    }
    const vaultHit = searchAudioCatalog(`${cat} ${zhName} ${enName}`, vaultItems, { limit: 1 })[0] || null;
    cues.push({
      cueId: `cue-layer-${l.id}`,
      atSec: startSec,
      eventKind: `visual-layer:${l.presetId || l.kind}`,
      category: cat,
      categoryLabel: CREATOR_SFX_CATEGORIES[cat].labels[0],
      suggestedName: zhName,
      suggestedNames: [zhName, enName, enName, zhName],
      recommendedDurationSec: cat === 'cinema-ambience' ? Math.min(6, Number(l.duration) || 3.5) : 0.6,
      recommendedGainDb: CREATOR_SFX_CATEGORIES[cat].defaultGainDb,
      openAiSoundPrompt: oaPrompt,
      vaultMatch: vaultHit ? { id: vaultHit.id, name: vaultHit.name, filename: vaultHit.filename, syncAt: vaultHit.sync?.at || 0.04 } : null,
      needsGeneration: !vaultHit,
    });
  }

  cues.sort((a, b) => a.atSec - b.atSec);
  const byCategory = {};
  for (const k of Object.keys(CREATOR_SFX_CATEGORIES)) {
    byCategory[k] = vaultItems.filter((x) => x.category === k || x.creatorCategory === k).length;
  }

  return {
    totalCues: cues.length,
    reusableFromVault: cues.filter((c) => !c.needsGeneration).length,
    needsNewGeneration: cues.filter((c) => c.needsGeneration).length,
    vaultStats: {
      totalVaultSounds: vaultItems.length,
      byCategory,
    },
    categories: Object.values(CREATOR_SFX_CATEGORIES).map((c) => ({ id: c.id, label: c.labels[0], labelEn: c.labels[1] })),
    cues: cues.slice(0, 14),
  };
}
