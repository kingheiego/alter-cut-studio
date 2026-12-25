// 語音工作室（2026-12-13）：ElevenLabs 就緒介面＋本機後備（macOS say）。
// API 金鑰只寫入本機資料夾 voice/credentials.json（權限 600），任何 API 回應、日誌同提示詞都唔會帶出金鑰。
// 未填金鑰時，ElevenLabs 功能顯示「未連接」，文字轉語音自動用本機系統聲線，令工作流程今日已經可以試用。
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile as execFileCb } from 'node:child_process';
import { promisify } from 'node:util';
import { isKeychainAvailable, keychainGet, keychainSet, keychainDelete } from './keychain.mjs';
import { randomUUID } from 'node:crypto';

const execFile = promisify(execFileCb);

// ElevenLabs 對應功能。endpoint 只作文件及接駁用途，未連接時唔會發出任何請求。
export const VOICE_FEATURES = [
  { id: 'tts', names: ['文字轉語音', 'Text to Speech', '텍스트 음성 변환', 'テキスト読み上げ'], endpoint: 'POST /v1/text-to-speech/{voice_id}', local: true, desc: '旁白、口播稿、教學講解；可選擇聲線、模型、語速與穩定度。', descs: ['旁白、口播稿、教學講解；可選擇聲線、模型、語速與穩定度。', 'Voice-overs, talking-head scripts and explainers with control over voice, model, speed and stability.', '내레이션, 토크, 튜토리얼; 목소리·모델·속도·안정성 선택.', 'ナレーションや解説向けに、声・モデル・速度・安定性を選べます。'] },
  { id: 'voices', names: ['聲線庫', 'Voice Library', '보이스 라이브러리', 'ボイスライブラリ'], endpoint: 'GET /v2/voices', local: true, desc: '瀏覽並試聽可用聲線，設定預設旁白聲線。', descs: ['瀏覽並試聽可用聲線，設定預設旁白聲線。', 'Browse and audition available voices, and choose your default narrator.', '사용 가능한 음성을 미리 듣고 기본 내레이션 목소리를 정합니다.', '使える声を試聴し、既定のナレーション音声を選べます。'] },
  { id: 'clone', names: ['複製自己的聲音', 'Voice Cloning', '보이스 클로닝', 'ボイスクローン'], endpoint: 'POST /v1/voices/add', local: false, soon: true, desc: '上傳 1–3 分鐘自己的錄音，建立專屬聲線；必須是本人或已授權的聲音。', descs: ['上傳 1–3 分鐘自己的錄音，建立專屬聲線；必須是本人或已授權的聲音。', 'Upload a 1–3 minute clip of your own authorized voice to build a personal voice clone.', '1~3분 분량의 본인 녹음을 올려 전용 음성을 만듭니다.', '1〜3分の録音から自分のクローン音声を作成（本人の許可が必要）。'] },
  { id: 'sts', names: ['語音轉語音', 'Voice Changer', '음성 변환', 'ボイスチェンジャー'], endpoint: 'POST /v1/speech-to-speech/{voice_id}', local: false, desc: '保留原本的語氣與節奏，換成另一種聲音。', descs: ['保留原本的語氣與節奏，換成另一種聲音。', 'Keep the original delivery and pacing while swapping to another voice.', '원래 억양과 리듬을 유지한 채 다른 목소리로 바꿉니다.', '元のトーンやリズムを残したまま別の声に変換します。'] },
  { id: 'dub', names: ['影片配音翻譯', 'Dubbing', '더빙', '吹き替え'], endpoint: 'POST /v1/dubbing', local: false, soon: true, desc: '將時間軸上的對白翻譯並配成英文、日文、韓文等版本。', descs: ['將時間軸上的對白翻譯並配成英文、日文、韓文等版本。', 'Translate timeline dialogue and generate dubbed tracks in English, Japanese, Korean and more.', '타임라인 대사를 영어·일본어·한국어 등으로 번역 더빙합니다.', 'タイムラインのセリフを英語・日本語・韓国語などに吹き替えます。'] },
  { id: 'sfx', names: ['文字生成音效', 'Sound Effects', '효과음 생성', '効果音生成'], endpoint: 'POST /v1/sound-generation', local: false, desc: '用一句描述生成轉場、介面與環境音效（本機已有 Earshot 合成器作為後備）。', descs: ['用一句描述生成轉場、介面與環境音效（本機已有 Earshot 合成器作為後備）。', 'Generate transition, UI and ambient SFX from a sentence (built-in Earshot synth ready offline).', '한 문장으로 전환·UI·환경 효과음을 생성합니다 (내장 합성 지원).', '短い説明から切替・UI・環境音を生成します（内蔵シンセ対応）。'] },
  { id: 'music', names: ['生成配樂', 'Music', '음악 생성', '音楽生成'], endpoint: 'POST /v1/music', local: false, paid: true, desc: '依片長與情緒生成背景音樂（需付費方案）。', descs: ['依片長與情緒生成背景音樂（需付費方案）。', 'Create background tracks matched to mood and duration (paid ElevenLabs plan required).', '길이와 분위기에 맞춘 배경 음악을 생성합니다 (유료 플랜 필요).', '尺と雰囲気に合わせてBGMを生成（有料プランが必要）。'] },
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
export const DGX_LOCAL_VOICE_MODELS = [
  {
    id: 'voxcpm2',
    name: 'VoxCPM2（2B・粵語／中英日全能商用・最推薦）',
    short: ['粵語最好，可商用', 'Best for Cantonese, commercial use', '광둥어에 강함, 상업 이용 가능', '広東語向き・商用可'],
    tagNames: [null, ['Warm Cantonese female', 'Lively Cantonese host', 'News anchor', 'Late-night whisper'], ['부드러운 광둥어 여성', '활기찬 광둥어 진행', '뉴스 앵커', '심야 독백'], ['やわらかい広東語の女性', '元気な広東語の司会', 'ニュース読み', '深夜のひとりごと']],
    vramGb: '6–8 GB（閒置 0 GB）',
    commercial: true,
    licenseNote: 'Apache-2.0 可商用・官方原生支援粵語及 9 種中文方言・48kHz 輸出',
    cantonese: '原生支援粵語（9.0 / 10）',
    emotionScore: '8.8 / 10（自然語言風格指令）',
    timing: {
      coldLoadSec: 24,
      secPerChar: 0.16,
      rtf: 0.70,
      speedTag: '最快本機模型（RTF 0.70・快過實時）',
      shortEst: '約 30 秒（30–40 字 / 7 秒旁白）',
      mediumEst: '約 40 秒（100 字 / 22 秒旁白）',
      longEst: '約 64 秒（250 字 / 1 分鐘旁白）',
      measuredNote: '本機 GPU 實測：喚醒載入 24.3 秒 ＋ 合成 7.52 秒 48kHz 粵語音訊僅需 5.3 秒',
    },
    pros: ['Apache-2.0 完全可商用，聲音自然度與相似度口碑頂級', '一次支援廣東話、普通話、英文、日文，48kHz 清晰度高，本機三個模型入面最快'],
    cons: ['極端戲劇爆發力略遜於專門做情緒解耦的 IndexTTS-2.5', '克隆用參考音需乾淨無底噪，否則容易把背景雜訊一併複製'],
    bestFor: '日常商業片、廣東話／中英混講口播、品牌故事旁白（最穩陣首選）',
    demoUrl: 'https://huggingface.co/openbmb/VoxCPM2',
    controls: ['refAudio', 'stylePrompt', 'language'],
    tags: ['溫柔香港女旁白', '活潑粵語口播', '新聞專業播報', '深夜低語獨白'],
  },
  {
    id: 'indextts-2.5',
    name: 'IndexTTS-2.5（情緒解耦最強・可商用）',
    short: ['情緒最豐富，可商用', 'Most expressive, commercial use', '감정 표현이 풍부, 상업 이용 가능', '感情表現が豊か・商用可'],
    tagNames: [null, ['Cheerful', 'Professional', 'Gentle', 'Surprised'], ['밝고 경쾌하게', '전문적으로', '다정하게', '놀라며'], ['明るく元気に', 'プロらしく', 'やさしく', '驚いて']],
    vramGb: '5–8 GB（閒置 0 GB）',
    commercial: true,
    licenseNote: '可商用（bilibili 授權）・內含粵語/中日詞表，8 維情緒向量控制・22kHz 輸出',
    cantonese: '內建 yue 詞表（需實聽微調）',
    emotionScore: '9.6 / 10（8 維獨立情緒控制）',
    timing: {
      coldLoadSec: 42,
      secPerChar: 0.28,
      rtf: 1.25,
      speedTag: '中速穩陣（50 秒出短句）',
      shortEst: '約 50 秒（30–40 字 / 7 秒旁白）',
      mediumEst: '約 70 秒（100 字 / 22 秒旁白）',
      longEst: '約 115 秒（250 字 / 1 分鐘旁白）',
      measuredNote: '本機 GPU 實測：含喚醒載入＋合成 7.19 秒 22kHz 情感音訊共 50.0 秒',
    },
    pros: ['最強「聲線與情緒解耦」：同一把聲線可自由調開心、激動、平靜、悲傷等情緒', '精準控制語速與發音，非常適合對齊短片剪點配音'],
    cons: ['需要一段 3–10 秒參考音檔（未上傳會自動套用預設乾淨人聲）', '首次冷啟動載入組件較多（約 42 秒）'],
    bestFor: '高情緒張力廣告片、產品痛點爆發開場、需要精確控語速的短片配音',
    demoUrl: 'https://huggingface.co/IndexTeam/IndexTTS-2.5',
    controls: ['refAudio', 'emotionRefAudio', 'emotionPrompt', 'speed'],
    tags: ['開心活潑', '專業播報', '溫柔感性', '驚訝震撼'],
  },
  {
    id: 'fish-s2-pro',
    name: 'Fish Audio S2-Pro（4.4B・旗艦表現力・限個人測試）',
    short: ['語氣最自然，限個人測試', 'Most natural, personal testing only', '가장 자연스러움, 개인 테스트용', '最も自然・個人テスト用'],
    vramGb: '12–16 GB（閒置 0 GB）',
    commercial: false,
    licenseNote: '非商用研究授權（限 Owner 個人測試；商業出片請改用 VoxCPM2／IndexTTS-2.5 或 Fish Audio 官方 API）',
    cantonese: '多語支援（依賴粵語參考音）',
    emotionScore: '9.5 / 10（自然語言＋方括號標籤）',
    timing: {
      coldLoadSec: 55,
      secPerChar: 2.2,
      rtf: 2.4,
      speedTag: '旗艦重型（4.4B 雙自回歸・需耐心等）',
      shortEst: '約 90–150 秒（30–40 字 / 6 秒旁白）',
      mediumEst: '約 3–4 分鐘（100 字 / 22 秒旁白）',
      longEst: '長文建議改用 Fish Audio 官方雲端 API（僅 4–10 秒）',
      measuredNote: '本機 GPU 實測：4.4B 載入 50.6 秒 ＋ 合成 6.27 秒 44.1kHz 音訊＋解碼共 152 秒（佔顯存 15.2 GB，用完歸 0 GB）',
    },
    pros: ['語氣與呼吸感極自然，支援 [whisper] / [excited] / [laughing] 句中細控', '中／英／日跨語言切換流暢，支援多角色戲劇對白'],
    cons: ['體積最大（11 GB / 4.4B），本機冷啟動連解碼需 2–3 分鐘；趕時間建議用上方 Fish Audio 雲端 API', '開源權重屬非商用授權，不可直接做付費商業外包'],
    bestFor: '個人靈感測試、戲劇感強烈短句、測試 [whisper]/[excited] 局部氣口',
    demoUrl: 'https://fish.audio/text-to-speech/',
    controls: ['refAudio', 'refText', 'emotionTags', 'temperature'],
    tags: ['[whisper]', '[excited]', '[angry]', '[laughing]', '[sigh]', '[short pause]'],
  },
];

const ARBITER_URL = process.env.ALTER_MEDIA_ARBITER_URL || 'http://127.0.0.1:19755';
export async function fetchDgxArbiterStatus() {
  try {
    const r = await fetch(`${ARBITER_URL}/api/arbiter/status`, { signal: AbortSignal.timeout(2500) });
    if (!r.ok) return null;
    return await r.json();
  } catch { return null; }
}
export const VOICE_LANGS = ['zh', 'en', 'ja', 'ko'];
// 本機聲線語言標示（介面顯示用）。
const LOCAL_LANG_LABEL = { 'zh-TW': '國語', 'zh-CN': '普通話', 'zh-HK': '粵語', 'en-US': '美式英語', 'en-GB': '英式英語', 'en-AU': '澳洲英語', 'en-IN': '印度英語', 'en-IE': '愛爾蘭英語', 'en-ZA': '南非英語', 'ja-JP': '日語', 'ko-KR': '韓語' };
const LOCAL_LANG_LABELS = {
  'zh-TW': ['國語', 'Mandarin (TW)', '중국어(대만)', '中国語（台湾）'],
  'zh-CN': ['普通話', 'Mandarin', '중국어', '中国語'],
  'zh-HK': ['粵語', 'Cantonese', '광둥어', '広東語'],
  'en-US': ['美式英語', 'US English', '미국 영어', 'アメリカ英語'],
  'en-GB': ['英式英語', 'UK English', '영국 영어', 'イギリス英語'],
  'en-AU': ['澳洲英語', 'Australian English', '호주 영어', 'オーストラリア英語'],
  'en-IN': ['印度英語', 'Indian English', '인도 영어', 'インド英語'],
  'en-IE': ['愛爾蘭英語', 'Irish English', '아일랜드 영어', 'アイルランド英語'],
  'en-ZA': ['南非英語', 'South African English', '남아공 영어', '南アフリカ英語'],
  'ja-JP': ['日語', 'Japanese', '일본어', '日本語'],
  'ko-KR': ['韓語', 'Korean', '한국어', '韓国語'],
};
// macOS 內建的趣味音效聲線，不適合旁白，不列出。
const LOCAL_NOVELTY = /^(Bad News|Good News|Bahh|Bells|Boing|Bubbles|Cellos|Wobble|Jester|Organ|Superstar|Trinoids|Whisper|Zarvox|Albert|Fred|Junior|Kathy|Ralph)$/;

// 本機後備聲線（macOS 內建）。只列出常見而支援中英日韓嘅聲線；實際可用清單由 `say -v ?` 決定。
const LOCAL_PREFERRED = ['Meijia', 'Tingting', 'Sinji', 'Samantha', 'Daniel', 'Karen', 'Kyoko', 'Yuna'];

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
const EL_HINT = { OFFLINE: '無法連線到 ElevenLabs。', AUTH: '金鑰無效或已被刪除，請重新貼上。', QUOTA: '本月字元額度已用完，請等待額度重設或改用本機聲線。', PAID: '此功能需要 ElevenLabs 付費方案。', PERMISSION: '金鑰權限不足，請在 ElevenLabs 建立金鑰時開啟 Text to Speech、Voices 與 User 讀取權限。', RATE: '請求太密集，請稍候再試。', FAILED: 'ElevenLabs 暫時無法完成請求。' };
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
  const prov = ['elevenlabs', 'fishaudio', 'dgx-local'].includes(s.provider) ? s.provider : 'local';
  return {
    provider: prov,
    model: ELEVEN_MODELS.some((m) => m.id === s.model) ? s.model : 'eleven_multilingual_v2',
    fishModel: FISH_CLOUD_MODELS.some((m) => m.id === s.fishModel) ? s.fishModel : 's2-pro',
    fishRefId: String(s.fishRefId || '').slice(0, 120),
    fishTemp: clamp(s.fishTemp, 0.2, 1.0, 0.7),
    dgxModel: DGX_LOCAL_VOICE_MODELS.some((m) => m.id === s.dgxModel) ? s.dgxModel : 'voxcpm2',
    defaultVoice: String(s.defaultVoice || ''),
    stability: clamp(s.stability, 0, 1, 0.5),
    similarity: clamp(s.similarity, 0, 1, 0.75),
    style: clamp(s.style, 0, 1, 0.2),
    speed: clamp(s.speed, 0.7, 1.2, 1),
    lang: VOICE_LANGS.includes(s.lang) ? s.lang : '',
    localVoice: String(s.localVoice || '').slice(0, 80),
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
  const local = await localVoices();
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
  const liveArbiter = isOwner ? await fetchDgxArbiterStatus() : null;
  const dgxLocal = isOwner ? {
    available: true,
    online: Boolean(liveArbiter?.ok),
    installed: Boolean(liveArbiter?.ok && Object.values(liveArbiter.installedModels || {}).some(Boolean)),
    arbiter: liveArbiter || {
      ok: false,
      activeSlot: 'idle',
      activeModel: '',
      memAvailableGb: 28,
      idleUnloadSec: 300,
      idleCountdownSec: 0,
      runningJob: null,
      queue: [],
      installedModels: {},
      samples: {},
    },
    sharedPool: {
      ramBudgetGb: liveArbiter?.memAvailableGb || 28,
      activeSlot: liveArbiter?.activeSlot || 'idle',
      activeModel: liveArbiter?.activeModel || '',
      queueLength: (liveArbiter?.queue || []).length,
      idleUnloadMin: 5,
      note: '語音與音樂（ACE Music）共享 DGX 閒置記憶體池，輪流排隊永不搶顯存，閒置 5 分鐘自動釋放回 0 GB。',
    },
    models: DGX_LOCAL_VOICE_MODELS.map((m) => ({
      ...m,
      ready: Boolean(liveArbiter?.installedModels?.[m.id]),
      sampleUrl: liveArbiter?.samples?.[m.id] ? `/api/voice/dgx/sample/${encodeURIComponent(m.id)}.wav` : '',
    })),
  } : null;
  const free = eleven.usage?.tier === 'free';
  return {
    isOwner: !!isOwner,
    elevenlabs: eleven,
    fishaudio,
    dgxLocal,
    local: { available: local.length > 0, voices: local },
    features: VOICE_FEATURES.map((f) => ({ ...f, paid: !!f.paid || (f.id === 'clone'), ready: eleven.connected || fishaudio.connected || (f.local && local.length > 0), via: eleven.connected ? 'elevenlabs' : fishaudio.connected ? 'fishaudio' : (f.local ? 'local' : ''), locked: eleven.connected && free && (f.paid || f.id === 'clone') })),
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

let localCache = null;
export async function localVoices() {
  if (localCache) return localCache;
  if (process.platform !== 'darwin') return (localCache = []);
  try {
    const { stdout } = await execFile('say', ['-v', '?'], { timeout: 8000 });
    const all = stdout.split('\n').map((l) => /^(.+?)\s{2,}([a-z]{2}[_-][A-Z]{2})\s+#\s*(.*)$/.exec(l)).filter(Boolean).map((m) => ({ id: m[1].trim(), lang: m[2].replace('_', '-'), sample: m[3].trim() }));
    const want = all.filter((v) => /^(zh|en|ja|ko)-/.test(v.lang) && !LOCAL_NOVELTY.test(v.id));
    want.sort((a, b) => (LOCAL_PREFERRED.indexOf(a.id) + 1 || 99) - (LOCAL_PREFERRED.indexOf(b.id) + 1 || 99));
    // 例如「Eddy (中文（台灣）)」只顯示「Eddy · 國語」。
    localCache = want.slice(0, 40).map((v) => ({ ...v, short: v.id.replace(/\s*\(.*\)\s*$/, ''), langLabel: LOCAL_LANG_LABEL[v.lang] || v.lang, langLabels: LOCAL_LANG_LABELS[v.lang] || [v.lang, v.lang, v.lang, v.lang], name: `${v.id.replace(/\s*\(.*\)\s*$/, '')} · ${LOCAL_LANG_LABEL[v.lang] || v.lang}` }));
  } catch { localCache = []; }
  return localCache;
}

// 文字轉語音：provider=elevenlabs 用雲端聲線（需金鑰），否則用本機 macOS 聲線（免設定）。輸出 WAV 放入音源資料夾。
export async function synthesize(dir, audioDir, { text = '', voice = '', speed = 1, provider = 'local', lang = '', model = '', fishRefId = '', fishModel = '', fishTemp = 0.7, dgxModel = '', dgxStyle = '', refAudioB64 = '', refText = '' } = {}) {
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
  if (provider === 'dgx-local') {
    const st = await voiceSettings(dir);
    const chosen = DGX_LOCAL_VOICE_MODELS.some((m) => m.id === dgxModel) ? dgxModel : st.dgxModel;
    const submitRes = await fetch(`${ARBITER_URL}/api/arbiter/voice/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: chosen, text: t, stylePrompt: dgxStyle || '', speed: clamp(speed, 0.7, 1.4, 1), temperature: clamp(fishTemp, 0.2, 1.0, 0.7), refAudioB64: refAudioB64 || '', refText: refText || '' }),
      signal: AbortSignal.timeout(15000),
    }).catch(() => null);
    if (!submitRes || !submitRes.ok) {
      const detail = submitRes ? await submitRes.text().catch(() => '') : '無法連線至 DGX 共享顯存排隊服務（:19755）';
      const e = Error(detail.slice(0, 220)); e.code = 'DGX_OFFLINE'; throw e;
    }
    const sub = await submitRes.json();
    const jobId = sub.jobId;
    // Poll arbiter until done (up to 4 min to allow cold model switch from ACE Music -> Voice!)
    const deadline = Date.now() + 240_000;
    let finalJob = null;
    while (Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 900));
      const jr = await fetch(`${ARBITER_URL}/api/arbiter/job/${encodeURIComponent(jobId)}`, { signal: AbortSignal.timeout(8000) }).catch(() => null);
      if (!jr || !jr.ok) continue;
      const jd = await jr.json();
      if (jd.status === 'done') { finalJob = jd; break; }
      if (jd.status === 'failed') { const e = Error(jd.error || 'DGX 本機語音生成失敗'); e.code = 'DGX_FAILED'; throw e; }
    }
    if (!finalJob) { const e = Error('DGX 本機語音生成逾時，請於佇列查看狀態。'); e.code = 'TIMEOUT'; throw e; }
    const wavRes = await fetch(`${ARBITER_URL}${finalJob.audioUrl}`, { signal: AbortSignal.timeout(30000) });
    if (!wavRes.ok) throw Error('無法讀取 DGX 生成音檔');
    return saveAudio(audioDir, Buffer.from(await wavRes.arrayBuffer()), 'wav', {
      name: `DGX(${chosen})：${t.slice(0, 14)}${t.length > 14 ? '…' : ''}`,
      kind: 'voice',
      category: '旁白配音',
      tags: ['voice', 'tts', 'dgx-local', chosen],
      provider: 'dgx-local',
      model: chosen,
      text: t,
    });
  }
  if (provider === 'elevenlabs') {
    const st = await voiceSettings(dir);
    const mid = ELEVEN_MODELS.some((m) => m.id === model) ? model : st.model;
    const left = elStatusCache?.usage?.limit ? elStatusCache.usage.limit - elStatusCache.usage.used : Infinity;
    if (t.length > left) { const e = Error(`本月字元額度不足：這段稿需要 ${t.length} 字元，只剩 ${Math.max(0, left)} 字元。可縮短文字或改用本機聲線。`); e.code = 'QUOTA'; throw e; }
    const vid = voice || st.defaultVoice || 'JBFqnCBsd6RMkjVDRZzb'; // George（premade，免費方案可用）
    const useLang = lc && ELEVEN_MODELS.find((m) => m.id === mid)?.langCode;
    const res = await el(dir, `/v1/text-to-speech/${encodeURIComponent(vid)}?output_format=mp3_44100_128`, { method: 'POST', accept: 'audio/mpeg', json: { text: t, model_id: mid, ...(useLang ? { language_code: lc } : {}), voice_settings: { stability: st.stability, similarity_boost: st.similarity, style: st.style, speed: clamp(speed, 0.7, 1.2, 1) } } });
    const chars = Number(res.headers.get('x-character-count')) || t.length;
    if (elStatusCache?.usage) elStatusCache.usage.used += chars;
    return saveAudio(audioDir, Buffer.from(await res.arrayBuffer()), 'mp3', { name: `旁白：${t.slice(0, 18)}${t.length > 18 ? '…' : ''}`, kind: 'voice', category: '旁白配音', tags: ['voice', 'tts', 'elevenlabs'], provider: 'elevenlabs', voice: vid, model: mid, lang: lc, chars, text: t });
  }
  const voices = await localVoices();
  if (!voices.length) { const e = Error('這台電腦沒有本機聲線（只支援 macOS）。'); e.code = 'NO_LOCAL'; throw e; }
  const pool = lc ? voices.filter((x) => x.lang.startsWith(lc + '-')) : voices;
  const v = voices.find((x) => x.id === voice) || pool[0] || voices[0];
  await fs.mkdir(audioDir, { recursive: true });
  const id = `voice-${Date.now().toString(36)}-${randomUUID().slice(0, 6)}`;
  const aiff = path.join(audioDir, id + '.aiff'), wav = path.join(audioDir, id + '.wav');
  const rate = Math.round(175 * clamp(speed, 0.7, 1.4, 1));
  await execFile('say', ['-v', v.id, '-r', String(rate), '-o', aiff, '--', t], { timeout: 60000 });
  await execFile('ffmpeg', ['-y', '-loglevel', 'error', '-i', aiff, '-ar', '48000', '-ac', '2', wav], { timeout: 60000 });
  await fs.rm(aiff, { force: true });
  const { stdout } = await execFile('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', wav]);
  const duration = Math.round(Number(stdout) * 100) / 100 || 1;
  const item = { id, name: `旁白：${t.slice(0, 18)}${t.length > 18 ? '…' : ''}`, url: `/audio-custom/${id}.wav`, duration, kind: 'voice', category: '旁白配音', tags: ['voice', 'tts', v.lang], provider: 'local', voice: v.id, text: t };
  await fs.writeFile(wav + '.json', JSON.stringify(item, null, 2));
  return item;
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

// 其他 ElevenLabs 功能：音效、配樂、人聲分離、變聲、語音轉文字。
export async function elevenSfx(dir, audioDir, { text = '', duration } = {}) {
  const t = String(text).trim().slice(0, 450); if (!t) throw Error('請描述想要的音效');
  const res = await el(dir, '/v1/sound-generation?output_format=mp3_44100_128', { method: 'POST', accept: 'audio/mpeg', json: { text: t, ...(duration ? { duration_seconds: clamp(duration, 0.5, 22, 2) } : {}), prompt_influence: 0.4 } });
  return saveAudio(audioDir, Buffer.from(await res.arrayBuffer()), 'mp3', { name: `音效：${t.slice(0, 20)}`, kind: 'sfx', category: 'AI 音效', tags: ['sfx', 'elevenlabs'], provider: 'elevenlabs', text: t });
}
export async function elevenMusic(dir, audioDir, { text = '', seconds = 30 } = {}) {
  const t = String(text).trim().slice(0, 1000); if (!t) throw Error('請描述想要的配樂');
  const res = await el(dir, '/v1/music?output_format=mp3_44100_128', { method: 'POST', accept: 'audio/mpeg', json: { prompt: t, music_length_ms: Math.round(clamp(seconds, 10, 180, 30) * 1000) } });
  return saveAudio(audioDir, Buffer.from(await res.arrayBuffer()), 'mp3', { name: `配樂：${t.slice(0, 20)}`, kind: 'music', category: 'music', tags: ['music', 'elevenlabs'], provider: 'elevenlabs', text: t });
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

// 本機聲線試聽：每把聲音只生成一次短樣本，存放在 voice/previews（不進入音源庫）。回傳檔案路徑，由伺服器路由提供播放。
const PREVIEW_TEXT = { zh: '你好，這是我的聲音，歡迎使用 Alter Cut。', en: 'Hi, this is my voice. Welcome to Alter Cut.', ja: 'こんにちは、これが私の声です。', ko: '안녕하세요, 제 목소리입니다.' };
export async function previewLocalVoice(dir, voiceId) {
  const voices = await localVoices();
  const v = voices.find((x) => x.id === String(voiceId || ''));
  if (!v) { const e = Error('找不到這個本機聲線'); e.code = 'NO_VOICE'; throw e; }
  const out = path.join(dir, 'previews'); await fs.mkdir(out, { recursive: true });
  const f = path.join(out, v.id.replace(/[^A-Za-z0-9]+/g, '-') + '.m4a');
  try { await fs.access(f); return f; } catch {}
  const aiff = f.replace(/\.m4a$/, '.aiff');
  await execFile('say', ['-v', v.id, '-o', aiff, '--', PREVIEW_TEXT[v.lang.slice(0, 2)] || PREVIEW_TEXT.en], { timeout: 30000 });
  await execFile('ffmpeg', ['-y', '-loglevel', 'error', '-i', aiff, '-c:a', 'aac', '-b:a', '96k', f], { timeout: 30000 });
  await fs.rm(aiff, { force: true });
  return f;
}

export const voiceDirOf = (state) => path.join(state, 'voice');
export const keyNeverLeaves = (obj) => /"elevenlabsKey"|"fishAudioKey"/.test(JSON.stringify(obj)) ? (() => { throw Error('key leak'); })() : obj;
