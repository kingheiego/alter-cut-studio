// 旁白：用你自己嘅 ElevenLabs 或 Fish Audio 密鑰。
// 密鑰只寫入本機資料夾（權限 600），任何回應、日誌同提示詞都唔會帶出密鑰。
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile as execFileCb } from 'node:child_process';
import { promisify } from 'node:util';
import { isKeychainAvailable, keychainGet, keychainSet, keychainDelete } from './keychain.mjs';
import { randomUUID } from 'node:crypto';

const execFile = promisify(execFileCb);

// ElevenLabs 對應功能。endpoint 只作文件及接駁用途，未連接時唔會發出任何請求。
export const VOICE_FEATURES = [
  { id: 'tts', names: ['文字轉語音', 'Text to Speech', '텍스트 음성 변환', 'テキスト読み上げ'], endpoint: 'POST /v1/text-to-speech/{voice_id}', local: false, desc: '旁白、口播稿、教學講解；可選擇聲線、模型、語速與穩定度。', descs: ['旁白、口播稿、教學講解；可選擇聲線、模型、語速與穩定度。', 'Voice-overs, talking-head scripts and explainers with control over voice, model, speed and stability.', '내레이션, 토크, 튜토리얼; 목소리·모델·속도·안정성 선택.', 'ナレーションや解説向けに、声・モデル・速度・安定性を選べます。'] },
  { id: 'voices', names: ['聲線庫', 'Voice Library', '보이스 라이브러리', 'ボイスライブラリ'], endpoint: 'GET /v2/voices', local: false, desc: '瀏覽並試聽可用聲線，設定預設旁白聲線。', descs: ['瀏覽並試聽可用聲線，設定預設旁白聲線。', 'Browse and audition available voices, and choose your default narrator.', '사용 가능한 음성을 미리 듣고 기본 내레이션 목소리를 정합니다.', '使える声を試聴し、既定のナレーション音声を選べます。'] },
  { id: 'clone', names: ['複製自己的聲音', 'Voice Cloning', '보이스 클로닝', 'ボイスクローン'], endpoint: 'POST /v1/voices/add', local: false, soon: true, desc: '上傳 1–3 分鐘自己的錄音，建立專屬聲線；必須是本人或已授權的聲音。', descs: ['上傳 1–3 分鐘自己的錄音，建立專屬聲線；必須是本人或已授權的聲音。', 'Upload a 1–3 minute clip of your own authorized voice to build a personal voice clone.', '1~3분 분량의 본인 녹음을 올려 전용 음성을 만듭니다.', '1〜3分の録音から自分のクローン音声を作成（本人の許可が必要）。'] },
  { id: 'sts', names: ['語音轉語音', 'Voice Changer', '음성 변환', 'ボイスチェンジャー'], endpoint: 'POST /v1/speech-to-speech/{voice_id}', local: false, desc: '保留原本的語氣與節奏，換成另一種聲音。', descs: ['保留原本的語氣與節奏，換成另一種聲音。', 'Keep the original delivery and pacing while swapping to another voice.', '원래 억양과 리듬을 유지한 채 다른 목소리로 바꿉니다.', '元のトーンやリズムを残したまま別の声に変換します。'] },
  { id: 'dub', names: ['影片配音翻譯', 'Dubbing', '더빙', '吹き替え'], endpoint: 'POST /v1/dubbing', local: false, soon: true, desc: '將時間軸上的對白翻譯並配成英文、日文、韓文等版本。', descs: ['將時間軸上的對白翻譯並配成英文、日文、韓文等版本。', 'Translate timeline dialogue and generate dubbed tracks in English, Japanese, Korean and more.', '타임라인 대사를 영어·일본어·한국어 등으로 번역 더빙합니다.', 'タイムラインのセリフを英語・日本語・韓国語などに吹き替えます。'] },
  { id: 'sfx', names: ['文字生成音效', 'Sound Effects', '효과음 생성', '効果音生成'], endpoint: 'POST /v1/sound-generation', local: false, desc: '用一句描述生成轉場、介面與環境音效（本機已有 Earshot 合成器作為後備）。', descs: ['用一句描述生成轉場、介面與環境音效（本機已有 Earshot 合成器作為後備）。', 'Generate transition, UI and ambient SFX from a sentence (built-in Earshot synth ready offline).', '한 문장으로 전환·UI·환경 효과음을 생성합니다 (내장 합성 지원).', '短い説明から切替・UI・環境音を生成します（内蔵シンセ対応）。'] },
  { id: 'isolate', names: ['人聲分離去噪', 'Voice Isolator', '음성 분리', '音声分離'], endpoint: 'POST /v1/audio-isolation', local: false, desc: '清除背景噪音，只保留人聲。', descs: ['清除背景噪音，只保留人聲。', 'Strip out background noise and keep clean spoken dialogue.', '배경 소음을 제거하고 사람 목소리만 남깁니다.', '背景ノイズを除去し、話し声だけを残します。'] },
  { id: 'stt', names: ['語音轉文字字幕', 'Speech to Text', '음성 텍스트 변환', '文字起こし'], endpoint: 'POST /v1/speech-to-text', local: true, desc: '自動產生字幕（本機已有 Whisper 逐字辨識作為後備）。', descs: ['自動產生字幕（本機已有 Whisper 逐字辨識作為後備）。', 'Transcribe spoken dialogue into timed captions (on-device Whisper supported locally).', '자동으로 자막을 생성합니다 (로컬 Whisper 지원).', 'セリフから字幕を自動生成します（ローカルWhisper対応）。'] },
];

// langCode：該模型接受 language_code 參數（指定語言）；其餘模型自動偵測語言。
export const ELEVEN_MODELS = [
  { id: 'eleven_multilingual_v2', name: 'Multilingual v2（最穩定，多語）', names: ['Multilingual v2（最穩定，多語）', 'Multilingual v2 (most stable)', 'Multilingual v2 (가장 안정적)', 'Multilingual v2（最も安定）'], langCode: false },
  { id: 'eleven_v3', name: 'Eleven v3（情緒表現最豐富）', names: ['Eleven v3（情緒表現最豐富）', 'Eleven v3 (most expressive)', 'Eleven v3 (가장 표현력 있음)', 'Eleven v3（最も表現豊か）'], langCode: false },
  { id: 'eleven_flash_v2_5', name: 'Flash v2.5（最快，低延遲）', names: ['Flash v2.5（最快，可指定語言）', 'Flash v2.5 (fastest, language lock)', 'Flash v2.5 (가장 빠름)', 'Flash v2.5（最速）'], langCode: true },
  { id: 'eleven_turbo_v2_5', name: 'Turbo v2.5（速度與品質平衡）', names: ['Turbo v2.5（速度與品質平衡）', 'Turbo v2.5 (balanced)', 'Turbo v2.5 (균형)', 'Turbo v2.5（バランス）'], langCode: true },
];
export const FISH_CLOUD_MODELS = [
  { id: 's2-pro', name: 'Fish Audio S2-Pro（最新高表現力・多語粵普英日）', names: ['Fish Audio S2-Pro（最新高表現力）', 'Fish Audio S2-Pro (Flagship)'] },
  { id: 'speech-1.6', name: 'Fish Speech 1.6（穩定商業旁白）', names: ['Fish Speech 1.6（穩定商業旁白）', 'Fish Speech 1.6 (Stable)'] },
  { id: 'speech-1.5', name: 'Fish Speech 1.5（快速低成本）', names: ['Fish Speech 1.5（快速低成本）', 'Fish Speech 1.5 (Fast)'] },
];
export const FISH_EMOTION_TAGS = ['(excited)', '(warm)', '(whispering)', '(serious)', '(laughing)', '(sad)', '(surprised)', '(calm)'];
export const VOICE_LANGS = ['zh', 'en', 'ja', 'ko'];
const credFile = (dir) => path.join(dir, 'credentials.json');
let fishKeyCache = { v: '', at: 0, src: '' };
async function resolveFishKey(dir) {
  if (fishKeyCache.v && Date.now() - fishKeyCache.at < 10 * 60 * 1000) return fishKeyCache;
  if (process.env.FISH_AUDIO_API_KEY) return (fishKeyCache = { v: process.env.FISH_AUDIO_API_KEY, at: Date.now(), src: 'env', storageBackend: 'env' });
  const c0 = await readJson(credFile(dir), {});
  const kcOk = await isKeychainAvailable();
  if (typeof c0.fishAudioKey === 'string' && c0.fishAudioKey.length > 10) {
    if (kcOk && await keychainSet('voice.fishAudioKey', c0.fishAudioKey)) {
      const { fishAudioKey: _drop, ...rest } = c0;
      await fs.writeFile(credFile(dir), JSON.stringify({ ...rest, fishAudioInKeychain: true }), { mode: 0o600 }).catch(() => {});
      return (fishKeyCache = { v: c0.fishAudioKey, at: Date.now(), src: 'keychain', storageBackend: 'macos-keychain' });
    }
    return (fishKeyCache = { v: c0.fishAudioKey, at: Date.now(), src: 'local', storageBackend: 'local-600' });
  }
  if (c0.fishAudioInKeychain && kcOk) {
    const k = await keychainGet('voice.fishAudioKey');
    if (k && k.length > 10) return (fishKeyCache = { v: k, at: Date.now(), src: 'keychain', storageBackend: 'macos-keychain' });
  }
  return { v: '', at: 0, src: '', storageBackend: kcOk ? 'macos-keychain' : 'local-600' };
}

async function verifyFishKeyApi(key) {
  const res = await fetch('https://api.fish.audio/model?page_size=6&sort_by=task_count', {
    headers: { Authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(12000),
  });
  if (res.status === 401 || res.status === 403) {
    const e = Error('Fish Audio API 金鑰無效或無權限，請檢查後重新貼上。'); e.code = 'AUTH'; throw e;
  }
  if (!res.ok) {
    const e = Error(`Fish Audio 驗證失敗（HTTP ${res.status}）`); e.code = 'FAILED'; throw e;
  }
  const j = await res.json().catch(() => ({}));
  const items = Array.isArray(j.items) ? j.items : [];
  return items.map((m) => ({ id: m._id || m.id || '', name: m.title || m.name || m._id || '', lang: (m.languages || []).join('/') })).filter((x) => x.id);
}

// 金鑰來源次序：環境變數 → 1Password 參照（op read，唔落地）→ 本機 credentials.json。全部只喺記憶體用，唔會回傳或寫 log。
const OP_REF = process.env.ALTER_ELEVENLABS_OP_REF || '';
let keyCache = { v: '', at: 0, src: '' };
let opMissAt = 0; // 1Password 讀取失敗後 60 秒內不再重試，避免每次查詢狀態都等待 op 逾時。
async function resolveKey(dir) {
  if (keyCache.v && Date.now() - keyCache.at < 10 * 60 * 1000) return keyCache;
  if (process.env.ELEVENLABS_API_KEY) return (keyCache = { v: process.env.ELEVENLABS_API_KEY, at: Date.now(), src: 'env' });
  const c0 = await readJson(credFile(dir), {});
  const kcOk = await isKeychainAvailable();
  if (c0.cleared) return { v: '', at: 0, src: '', storageBackend: kcOk ? 'macos-keychain' : 'local-600' };
  if (typeof c0.elevenlabsKey === 'string' && c0.elevenlabsKey.length > 10) {
    if (kcOk && await keychainSet('voice.elevenlabsKey', c0.elevenlabsKey)) {
      const migrated = { elevenlabsInKeychain: true, ...(c0.from ? { from: c0.from } : {}) };
      await fs.writeFile(credFile(dir), JSON.stringify(migrated), { mode: 0o600 }).catch(() => {});
      await fs.chmod(credFile(dir), 0o600).catch(() => {});
      return (keyCache = { v: c0.elevenlabsKey, at: Date.now(), src: 'keychain', storageBackend: 'macos-keychain' });
    }
    return (keyCache = { v: c0.elevenlabsKey, at: Date.now(), src: c0.from === '1password' ? '1password' : 'local', storageBackend: 'local-600' });
  }
  if (c0.elevenlabsInKeychain && kcOk) {
    const k = await keychainGet('voice.elevenlabsKey');
    if (k && k.length > 10) return (keyCache = { v: k, at: Date.now(), src: 'keychain', storageBackend: 'macos-keychain' });
  }
  if (Date.now() - opMissAt < 60 * 1000) return { v: '', at: 0, src: '', storageBackend: kcOk ? 'macos-keychain' : 'local-600' };
  try {
    const { stdout } = await execFile('op', ['read', '--no-newline', OP_REF], { timeout: 15000 });
    if (/^sk_[A-Za-z0-9]{20,}$/.test(stdout.trim())) {
      const val = stdout.trim();
      const f = credFile(dir); await fs.mkdir(dir, { recursive: true });
      if (kcOk && await keychainSet('voice.elevenlabsKey', val)) {
        await fs.writeFile(f, JSON.stringify({ elevenlabsInKeychain: true, from: '1password' }), { mode: 0o600 }); await fs.chmod(f, 0o600);
        return (keyCache = { v: val, at: Date.now(), src: 'keychain', storageBackend: 'macos-keychain' });
      }
      await fs.writeFile(f, JSON.stringify({ elevenlabsKey: val, from: '1password' }), { mode: 0o600 }); await fs.chmod(f, 0o600);
      return (keyCache = { v: val, at: Date.now(), src: '1password', storageBackend: 'local-600' });
    }
  } catch {}
  opMissAt = Date.now();
  return { v: '', at: 0, src: '', storageBackend: kcOk ? 'macos-keychain' : 'local-600' };
}
const EL = 'https://api.elevenlabs.io';
// ElevenLabs 錯誤分類：AUTH 金鑰無效／QUOTA 額度用完／PAID 需付費方案／PERMISSION 金鑰權限不足／RATE 請求太密／FAILED 其他。
export function classifyElevenError(status, detailStatus = '', msg = '') {
  const t = `${detailStatus} ${msg}`.toLowerCase();
  if (/quota_exceeded|character.?limit|insufficient.?(credits|quota)/.test(t)) return 'QUOTA';
  if (status === 402 || /payment_required|paid_plan|subscription|upgrade|free_users_not_allowed|not available on.*free|requires a paid|library voices/.test(t)) return 'PAID';
  if (/missing_permissions|permission/.test(t)) return 'PERMISSION';
  if (status === 401 || /invalid_api_key|unauthorized|invalid api key/.test(t)) return 'AUTH';
  if (status === 429 || /too_many|concurrent|rate.?limit/.test(t)) return 'RATE';
  return 'FAILED';
}
const EL_HINT = { OFFLINE: '無法連線到 ElevenLabs。', AUTH: '金鑰無效或已被刪除，請重新貼上。', QUOTA: '本月字元額度已用完，請等待額度重設。', PAID: '此功能需要 ElevenLabs 付費方案。', PERMISSION: '金鑰權限不足，請在 ElevenLabs 建立金鑰時開啟 Text to Speech、Voices 與 User 讀取權限。', RATE: '請求太密集，請稍候再試。', FAILED: 'ElevenLabs 暫時無法完成請求。' };
async function el(dir, route, { method = 'GET', json, form, accept, key } = {}) {
  const v = key || (await resolveKey(dir)).v;
  if (!v) { const e = Error('尚未連接 ElevenLabs'); e.code = 'NOT_CONNECTED'; throw e; }
  const headers = { 'xi-api-key': v, ...(json ? { 'Content-Type': 'application/json' } : {}), ...(accept ? { Accept: accept } : {}) };
  let res;
  try {
    res = await fetch(EL + route, { method, headers, body: json ? JSON.stringify(json) : form, signal: AbortSignal.timeout(method === 'GET' ? 15000 : 180000) });
  } catch (err) {
    const e = Error(`無法連線到 ElevenLabs，請檢查網路後按「重新檢查」。（${err.name === 'TimeoutError' ? '連線逾時' : '網路錯誤'}）`); e.code = 'OFFLINE'; throw e;
  }
  if (!res.ok) {
    const t = await res.text().catch(() => '');
    let msg = t.slice(0, 300), ds = ''; try { const j = JSON.parse(t); ds = String(j.detail?.status || ''); msg = j.detail?.message || j.detail?.status || j.detail || msg; } catch {}
    const code = classifyElevenError(res.status, ds, typeof msg === 'string' ? msg : JSON.stringify(msg));
    // 錯誤訊息只帶狀態碼與 ElevenLabs 回傳的說明，絕不包含金鑰。
    const detail = String(typeof msg === 'string' ? msg : JSON.stringify(msg)).replace(/sk_[A-Za-z0-9]+/g, 'sk_••••').slice(0, 200);
    const e = Error(`${EL_HINT[code]}（ElevenLabs ${res.status}${detail ? '：' + detail : ''}）`); e.code = code; e.status = res.status; throw e;
  }
  return res;
}
let elStatusCache = null;
const settingsFile = (dir) => path.join(dir, 'settings.json');

async function readJson(f, fallback) { try { return JSON.parse(await fs.readFile(f, 'utf8')); } catch { return fallback; } }

export async function voiceSettings(dir) {
  const s = await readJson(settingsFile(dir), {});
  const prov = ['elevenlabs', 'fishaudio'].includes(s.provider) ? s.provider : 'elevenlabs';
  return {
    provider: prov,
    model: ELEVEN_MODELS.some((m) => m.id === s.model) ? s.model : 'eleven_multilingual_v2',
    fishModel: FISH_CLOUD_MODELS.some((m) => m.id === s.fishModel) ? s.fishModel : 's2-pro',
    fishRefId: String(s.fishRefId || '').slice(0, 120),
    fishTemp: clamp(s.fishTemp, 0.2, 1.0, 0.7),
    defaultVoice: String(s.defaultVoice || ''),
    stability: clamp(s.stability, 0, 1, 0.5),
    similarity: clamp(s.similarity, 0, 1, 0.75),
    style: clamp(s.style, 0, 1, 0.2),
    speed: clamp(s.speed, 0.7, 1.2, 1),
    lang: VOICE_LANGS.includes(s.lang) ? s.lang : '',
    autoPlace: s.autoPlace !== false,
  };
}
const clamp = (v, a, b, d) => { const n = Number(v); return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : d; };

// 用指定金鑰（或已儲存金鑰）向 ElevenLabs 查詢方案、額度與聲線。只回傳非機密資料。
async function fetchEleven(dir, key) {
  const [u, v] = await Promise.allSettled([
    el(dir, '/v1/user/subscription', { key }).then((r) => r.json()),
    el(dir, '/v1/voices', { key }).then((r) => r.json()),
  ]);
  const bad = [u, v].find((x) => x.status === 'rejected' && ['AUTH'].includes(x.reason?.code));
  if (bad) throw bad.reason;
  if (u.status === 'rejected' && v.status === 'rejected') throw u.reason;
  const sub = u.status === 'fulfilled' ? u.value : null;
  const tier = sub?.tier || '';
  const free = tier === 'free';
  const usage = sub ? { tier, used: Number(sub.character_count) || 0, limit: Number(sub.character_limit) || 0, reset: sub.next_character_count_reset_unix || 0 } : null;
  const raw = v.status === 'fulfilled' ? (v.value.voices || []) : [];
  const voices = raw.map((x) => {
    const paidOnly = free && !['premade', 'cloned', 'generated'].includes(x.category);
    const lb = x.labels || {};
    return { id: x.voice_id, name: String(x.name || '').split(' - ')[0], fullName: x.name, category: x.category, gender: lb.gender || '', accent: lb.accent || '', age: lb.age || '', use: lb.use_case || lb['use case'] || '', lang: lb.language || '', preview: x.preview_url || '', paidOnly };
  }).sort((a, b) => Number(a.paidOnly) - Number(b.paidOnly));
  const warn = u.status === 'rejected' ? (u.reason?.code === 'PERMISSION' ? 'PERMISSION_USER' : 'USAGE_UNKNOWN') : v.status === 'rejected' ? (v.reason?.code === 'PERMISSION' ? 'PERMISSION_VOICES' : 'VOICES_UNKNOWN') : '';
  return { at: Date.now(), usage, voices, warn };
}

function elevenState(cache) {
  const u = cache.usage;
  if (u && u.limit > 0 && u.used >= u.limit) return 'quota';
  return 'connected';
}

export async function voiceStatus(dir, { force = false, isOwner = false } = {}) {
  await fs.mkdir(dir, { recursive: true });
  const key = await resolveKey(dir);
  const fishKey = await resolveFishKey(dir);
  const settings = await voiceSettings(dir);
  // state：none 未連接／connected 已連接／quota 額度用完／invalid 金鑰無效／offline 暫時無法連線
  let eleven = { state: 'none', connected: false, keySaved: !!key.v, keySource: key.src, storageBackend: key.storageBackend || 'local-600', keyHint: key.v ? '••••' + key.v.slice(-4) : '', note: '尚未連接：貼上 ElevenLabs API 金鑰即可使用。', voices: [], usage: null, voicesCount: 0, warn: '', errorCode: '' };
  if (key.v) {
    try {
      if (force || !elStatusCache || Date.now() - elStatusCache.at > 5 * 60 * 1000) elStatusCache = await fetchEleven(dir, key.v);
      const state = elevenState(elStatusCache);
      const src = key.src === 'keychain' ? 'macOS 鑰匙圈' : key.src === '1password' ? '1Password' : key.src === 'env' ? '環境變數' : '本機設定';
      eleven = { ...eleven, state, connected: true, note: state === 'quota' ? '本月字元額度已用完。' : `已連接（金鑰來源：${src}）`, voices: elStatusCache.voices, voicesCount: elStatusCache.voices.length, usage: elStatusCache.usage ? { ...elStatusCache.usage, left: Math.max(0, elStatusCache.usage.limit - elStatusCache.usage.used) } : null, warn: elStatusCache.warn, checkedAt: elStatusCache.at };
    } catch (e) {
      eleven.state = e.code === 'AUTH' ? 'invalid' : 'offline';
      eleven.errorCode = e.code || 'FAILED';
      eleven.note = e.message;
    }
  }
  const fishaudio = {
    state: fishKey.v ? 'connected' : 'none',
    connected: !!fishKey.v,
    keySaved: !!fishKey.v,
    keyHint: fishKey.v ? '••••' + fishKey.v.slice(-4) : '',
    storageBackend: fishKey.storageBackend || 'local-600',
    models: FISH_CLOUD_MODELS,
    emotionTags: FISH_EMOTION_TAGS,
    note: fishKey.v ? '已連接 Fish Audio 官方商用雲端 API' : '貼上 Fish Audio 官方 API 金鑰即可使用（支援情緒標籤與 Reference ID）',
  };
  const free = eleven.usage?.tier === 'free';
  return {
    elevenlabs: eleven,
    fishaudio,
    features: VOICE_FEATURES.map((f) => ({ ...f, paid: !!f.paid || (f.id === 'clone'), ready: eleven.connected || fishaudio.connected, via: eleven.connected ? 'elevenlabs' : fishaudio.connected ? 'fishaudio' : '', locked: eleven.connected && free && (f.paid || f.id === 'clone') })),
    models: ELEVEN_MODELS,
    langs: VOICE_LANGS,
    settings,
  };
}

export async function saveVoiceSettings(dir, patch = {}, { isOwner = false } = {}) {
  await fs.mkdir(dir, { recursive: true });
  const cur = await voiceSettings(dir);
  const next = { ...cur, ...Object.fromEntries(Object.entries(patch).filter(([k]) => k in cur)) };
  await fs.writeFile(settingsFile(dir), JSON.stringify(next, null, 2));
  let verify = null;
  if (typeof patch.fishAudioKey === 'string') {
    const fk = patch.fishAudioKey.trim();
    const f = credFile(dir);
    const prev = await readJson(f, {});
    if (fk) {
      try {
        await verifyFishKeyApi(fk);
        const kcOk = await isKeychainAvailable();
        if (kcOk && await keychainSet('voice.fishAudioKey', fk)) {
          const { fishAudioKey: _d, ...rest } = prev;
          await fs.writeFile(f, JSON.stringify({ ...rest, fishAudioInKeychain: true }), { mode: 0o600 }); await fs.chmod(f, 0o600);
          fishKeyCache = { v: fk, at: Date.now(), src: 'keychain', storageBackend: 'macos-keychain' };
        } else {
          await fs.writeFile(f, JSON.stringify({ ...prev, fishAudioKey: fk }), { mode: 0o600 }); await fs.chmod(f, 0o600);
          fishKeyCache = { v: fk, at: Date.now(), src: 'local', storageBackend: 'local-600' };
        }
        verify = { ok: true, code: 'FISH_OK', message: 'Fish Audio 官方 API 金鑰已驗證並連接。' };
      } catch (e) {
        verify = { ok: false, code: e.code || 'FAILED', message: e.message };
      }
    } else {
      if (await isKeychainAvailable()) await keychainDelete('voice.fishAudioKey');
      const { fishAudioKey: _d, fishAudioInKeychain: _k, ...rest } = prev;
      await fs.writeFile(f, JSON.stringify(rest), { mode: 0o600 });
      fishKeyCache = { v: '', at: 0, src: '' };
      verify = { ok: true, code: 'FISH_CLEARED' };
    }
  }
  if (typeof patch.elevenlabsKey === 'string') {
    const key = patch.elevenlabsKey.trim();
    const f = credFile(dir);
    const prev = await readJson(f, {});
    if (key && !/^[A-Za-z0-9_\-]{16,200}$/.test(key)) {
      verify = { ok: false, code: 'FORMAT', message: '金鑰格式不正確：請貼上以 sk_ 開頭的完整金鑰。' };
    } else if (key) {
      // 先驗證，驗證通過才寫入本機；無效金鑰不會被儲存。
      try {
        const info = await fetchEleven(dir, key);
        const kcOk = await isKeychainAvailable();
        if (kcOk && await keychainSet('voice.elevenlabsKey', key)) {
          const { elevenlabsKey: _d, cleared: _c, ...rest } = prev;
          await fs.writeFile(f, JSON.stringify({ ...rest, elevenlabsInKeychain: true }), { mode: 0o600 }); await fs.chmod(f, 0o600);
          keyCache = { v: key, at: Date.now(), src: 'keychain', storageBackend: 'macos-keychain' };
        } else {
          const { cleared: _c, ...rest } = prev;
          await fs.writeFile(f, JSON.stringify({ ...rest, elevenlabsKey: key }), { mode: 0o600 }); await fs.chmod(f, 0o600);
          keyCache = { v: key, at: Date.now(), src: 'local', storageBackend: 'local-600' };
        }
        elStatusCache = info;
        verify = { ok: true, code: 'OK' };
      } catch (e) {
        verify = { ok: false, code: e.code || 'FAILED', message: e.message };
      }
    } else {
      // 刪除金鑰：留下 cleared 標記，避免下次又自動從 1Password 讀回。
      if (await isKeychainAvailable()) await keychainDelete('voice.elevenlabsKey');
      const { elevenlabsKey: _d, elevenlabsInKeychain: _k, ...rest } = prev;
      await fs.writeFile(f, JSON.stringify({ ...rest, cleared: true }), { mode: 0o600 });
      keyCache = { v: '', at: 0, src: '' }; elStatusCache = null;
      verify = { ok: true, code: 'CLEARED' };
    }
  }
  const status = await voiceStatus(dir, { force: !!patch.recheck, isOwner });
  return verify ? { ...status, verify } : status;
}

// 文字轉語音：用已連接嗰個服務；輸出 WAV 放入音源資料夾。
export async function synthesize(dir, audioDir, { text = '', voice = '', speed = 1, provider: asked = '', lang = '', model = '', fishRefId = '', fishModel = '', fishTemp = 0.7 } = {}) {
  const provider = ['elevenlabs', 'fishaudio'].includes(asked) ? asked : !(await resolveKey(dir)).v && (await resolveFishKey(dir)).v ? 'fishaudio' : 'elevenlabs';
  const t = String(text).replace(/\s+/g, ' ').trim().slice(0, 1200);
  if (!t) throw Error('請先輸入要朗讀的文字');
  const lc = VOICE_LANGS.includes(String(lang)) ? String(lang) : '';
  if (provider === 'fishaudio') {
    const fk = (await resolveFishKey(dir)).v;
    if (!fk) { const e = Error('尚未連接 Fish Audio 官方 API，請先貼上金鑰。'); e.code = 'NOT_CONNECTED'; throw e; }
    const st = await voiceSettings(dir);
    const fm = FISH_CLOUD_MODELS.some((m) => m.id === fishModel) ? fishModel : st.fishModel;
    const refId = String(fishRefId || st.fishRefId || '').trim();
    const res = await fetch('https://api.fish.audio/v1/tts', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${fk}`,
        'Content-Type': 'application/json',
        model: fm,
      },
      body: JSON.stringify({
        text: t,
        format: 'mp3',
        temperature: clamp(fishTemp, 0.2, 1.0, st.fishTemp || 0.7),
        ...(refId ? { reference_id: refId } : {}),
        prosody: { speed: clamp(speed, 0.7, 1.4, 1), volume: 0 },
      }),
      signal: AbortSignal.timeout(120000),
    });
    if (!res.ok) {
      const errTxt = (await res.text().catch(() => '')).slice(0, 200);
      const e = Error(`Fish Audio 生成失敗（HTTP ${res.status}${errTxt ? '：' + errTxt : ''}）`);
      e.code = res.status === 401 ? 'AUTH' : res.status === 402 ? 'QUOTA' : 'FAILED';
      throw e;
    }
    return saveAudio(audioDir, Buffer.from(await res.arrayBuffer()), 'mp3', {
      name: `Fish旁白：${t.slice(0, 16)}${t.length > 16 ? '…' : ''}`,
      kind: 'voice',
      category: '旁白配音',
      tags: ['voice', 'tts', 'fishaudio'],
      provider: 'fishaudio',
      voice: refId || fm,
      model: fm,
      text: t,
    });
  }
  if (provider === 'elevenlabs') {
    const st = await voiceSettings(dir);
    const mid = ELEVEN_MODELS.some((m) => m.id === model) ? model : st.model;
    const left = elStatusCache?.usage?.limit ? elStatusCache.usage.limit - elStatusCache.usage.used : Infinity;
    if (t.length > left) { const e = Error(`本月字元額度不足：這段稿需要 ${t.length} 字元，只剩 ${Math.max(0, left)} 字元。可縮短文字。`); e.code = 'QUOTA'; throw e; }
    const vid = voice || st.defaultVoice || 'JBFqnCBsd6RMkjVDRZzb'; // George（premade，免費方案可用）
    const useLang = lc && ELEVEN_MODELS.find((m) => m.id === mid)?.langCode;
    const res = await el(dir, `/v1/text-to-speech/${encodeURIComponent(vid)}?output_format=mp3_44100_128`, { method: 'POST', accept: 'audio/mpeg', json: { text: t, model_id: mid, ...(useLang ? { language_code: lc } : {}), voice_settings: { stability: st.stability, similarity_boost: st.similarity, style: st.style, speed: clamp(speed, 0.7, 1.2, 1) } } });
    const chars = Number(res.headers.get('x-character-count')) || t.length;
    if (elStatusCache?.usage) elStatusCache.usage.used += chars;
    return saveAudio(audioDir, Buffer.from(await res.arrayBuffer()), 'mp3', { name: `旁白：${t.slice(0, 18)}${t.length > 18 ? '…' : ''}`, kind: 'voice', category: '旁白配音', tags: ['voice', 'tts', 'elevenlabs'], provider: 'elevenlabs', voice: vid, model: mid, lang: lc, chars, text: t });
  }
}

async function saveAudio(audioDir, buf, ext, meta) {
  await fs.mkdir(audioDir, { recursive: true });
  const id = `${meta.kind || 'audio'}-${Date.now().toString(36)}-${randomUUID().slice(0, 6)}`;
  const raw = path.join(audioDir, `${id}.${ext}`), wav = path.join(audioDir, id + '.wav');
  await fs.writeFile(raw, buf);
  await execFile('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-ar', '48000', '-ac', '2', wav], { timeout: 120000 });
  if (raw !== wav) await fs.rm(raw, { force: true });
  const { stdout } = await execFile('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', wav]);
  const item = { id, url: `/audio-custom/${id}.wav`, duration: Math.round(Number(stdout) * 100) / 100 || 1, ...meta };
  await fs.writeFile(wav + '.json', JSON.stringify(item, null, 2));
  return item;
}

// 其他 ElevenLabs 功能：音效、人聲分離、變聲、語音轉文字。
export async function elevenSfx(dir, audioDir, { text = '', duration } = {}) {
  const t = String(text).trim().slice(0, 450); if (!t) throw Error('請描述想要的音效');
  const res = await el(dir, '/v1/sound-generation?output_format=mp3_44100_128', { method: 'POST', accept: 'audio/mpeg', json: { text: t, ...(duration ? { duration_seconds: clamp(duration, 0.5, 22, 2) } : {}), prompt_influence: 0.4 } });
  return saveAudio(audioDir, Buffer.from(await res.arrayBuffer()), 'mp3', { name: `音效：${t.slice(0, 20)}`, kind: 'sfx', category: 'AI 音效', tags: ['sfx', 'elevenlabs'], provider: 'elevenlabs', text: t });
}
async function fileForm(file, field = 'audio', extra = {}) {
  const buf = await fs.readFile(file); const fd = new FormData();
  fd.append(field, new Blob([buf]), path.basename(file));
  for (const [k, v] of Object.entries(extra)) fd.append(k, String(v));
  return fd;
}
export async function elevenIsolate(dir, audioDir, file) {
  const res = await el(dir, '/v1/audio-isolation', { method: 'POST', form: await fileForm(file) });
  return saveAudio(audioDir, Buffer.from(await res.arrayBuffer()), 'mp3', { name: `淨人聲：${path.basename(file)}`, kind: 'voice', category: '人聲分離', tags: ['isolate', 'elevenlabs'], provider: 'elevenlabs' });
}
export async function elevenChangeVoice(dir, audioDir, file, voiceId) {
  const res = await el(dir, `/v1/speech-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`, { method: 'POST', form: await fileForm(file, 'audio', { model_id: 'eleven_multilingual_sts_v2' }) });
  return saveAudio(audioDir, Buffer.from(await res.arrayBuffer()), 'mp3', { name: `變聲：${path.basename(file)}`, kind: 'voice', category: '變聲', tags: ['sts', 'elevenlabs'], provider: 'elevenlabs', voice: voiceId });
}
export async function elevenTranscribe(dir, file, { lang = '' } = {}) {
  const res = await el(dir, '/v1/speech-to-text', { method: 'POST', form: await fileForm(file, 'file', { model_id: 'scribe_v1', ...(lang ? { language_code: lang } : {}) }) });
  const j = await res.json();
  // 轉成 Alter Cut 字幕：按標點同停頓切句
  const cues = []; let cur = null;
  for (const w of j.words || []) {
    if (w.type === 'spacing') continue;
    if (!cur) cur = { start: w.start, end: w.end, text: '' };
    cur.text += w.text; cur.end = w.end;
    if (/[。！？!?.,，]$/.test(w.text) || cur.end - cur.start > 3.2) { cues.push(cur); cur = null; }
  }
  if (cur) cues.push(cur);
  return { text: j.text, language: j.language_code, cues: cues.map((c, i) => ({ id: `cue-el-${Date.now().toString(36)}-${i}`, start: Math.round(c.start * 100) / 100, end: Math.round(Math.max(c.end, c.start + 0.4) * 100) / 100, text: c.text.trim(), style: 'pill' })) };
}

export const voiceDirOf = (state) => path.join(state, 'voice');
export const keyNeverLeaves = (obj) => /"elevenlabsKey"|"fishAudioKey"/.test(JSON.stringify(obj)) ? (() => { throw Error('key leak'); })() : obj;
