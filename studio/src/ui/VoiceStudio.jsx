import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Icons, Select } from './icons.jsx';
import { say } from './CardTools.jsx';
import { startAlterDrag, clearAlterDrag } from '../drag-bus.mjs';
import voiceCss from '../../public/voice.css' with { type: 'text' };

// 配音工作室（v5.9.2）：一個面板完成「貼上金鑰 → 即時驗證 → 選聲線試聽 → 寫稿 → 一鍵生成並放到播放頭」。
// 金鑰只經 /api/voice/settings 寫入本機（權限 600），伺服器永不回傳；介面只顯示最後 4 碼。
// 樣式放在 public/voice.css，經 esbuild 以文字匯入後注入一次，不改動共用的 studio.css。
function useVoiceCss() {
  useEffect(() => {
    if (typeof document === 'undefined' || document.getElementById('ac-voice-css')) return;
    const el = document.createElement('style');
    el.id = 'ac-voice-css';
    el.textContent = voiceCss;
    document.head.appendChild(el);
  }, []);
}

const TXT = {
  connTitle: ['ElevenLabs 連接', 'ElevenLabs connection', 'ElevenLabs 연결', 'ElevenLabs 接続'],
  stNone: ['尚未連接', 'Not connected', '연결 안 됨', '未接続'],
  stChecking: ['正在驗證…', 'Checking…', '확인 중…', '確認中…'],
  stConnected: ['已連接', 'Connected', '연결됨', '接続済み'],
  stInvalid: ['金鑰無效', 'Invalid key', '잘못된 키', '無効なキー'],
  stQuota: ['額度已用完', 'Quota used up', '할당량 소진', '上限に達しました'],
  stOffline: ['暫時無法連線', 'Cannot reach ElevenLabs', '연결할 수 없음', '接続できません'],
  stPaid: ['需付費方案', 'Paid plan only', '유료 플랜 전용', '有料プランのみ'],
  key: ['API 金鑰', 'API key', 'API 키', 'API キー'],
  keyNote: ['只儲存在這台電腦（權限 600），不會上傳、也不會寫入專案或提示詞。', 'Stored on this computer only (mode 600); never uploaded or written into projects or prompts.', '이 컴퓨터에만 저장되며 업로드되지 않습니다.', 'この端末にのみ保存され、送信されません。'],
  verify: ['驗證並連接', 'Verify and connect', '확인 후 연결', '確認して接続'],
  recheck: ['重新檢查', 'Re-check', '다시 확인', '再確認'],
  change: ['更換金鑰', 'Change key', '키 변경', 'キー変更'],
  clear: ['刪除金鑰', 'Remove key', '키 삭제', 'キー削除'],
  openKeys: ['開啟 ElevenLabs 金鑰頁面', 'Open ElevenLabs API key page', 'ElevenLabs 키 페이지 열기', 'ElevenLabs キーページを開く'],
  step1: ['登入 ElevenLabs，按下方連結開啟「API Keys」頁面。', 'Sign in to ElevenLabs and open the API Keys page (link below).', 'ElevenLabs에 로그인하고 API Keys 페이지를 엽니다.', 'ElevenLabs にログインし API Keys ページを開きます。'],
  step2: ['按「Create API Key」，開啟 Text to Speech、Voices、User 讀取權限，然後複製金鑰。', 'Click "Create API Key", allow Text to Speech, Voices and User (read), then copy it.', 'Create API Key 후 Text to Speech, Voices, User 권한을 켜고 복사합니다.', 'Create API Key で Text to Speech・Voices・User を許可してコピーします。'],
  step3: ['貼到下方欄位，系統會立即驗證並顯示方案與剩餘額度。', 'Paste it below. It is verified right away and shows your plan and quota.', '아래에 붙여 넣으면 바로 확인됩니다.', '下に貼り付けるとすぐに確認されます。'],
  engine: ['語音引擎', 'Voice engine', '음성 엔진', '音声エンジン'],
  elevenSub: ['自然真人質感', 'Natural, studio quality', '자연스러운 음성', '自然な音声'],
  voice: ['聲線', 'Voice', '목소리', '声'],
  preview: ['試聽', 'Preview', '미리 듣기', '試聴'],
  stop: ['停止', 'Stop', '정지', '停止'],
  script: ['旁白稿', 'Script', '대본', '台本'],
  placeholder: ['例如：大家好，今天用三個步驟教你剪出系列感。', 'e.g. Three steps to a consistent series look.', '예: 시리즈 느낌을 내는 3단계', '例：シリーズ感を出す3ステップ'],
  model: ['模型', 'Model', '모델', 'モデル'],
  language: ['語言', 'Language', '언어', '言語'],
  langAuto: ['自動判斷', 'Auto detect', '자동', '自動'],
  speed: ['語速', 'Speed', '속도', '速さ'],
  advanced: ['進階聲音設定', 'Advanced voice settings', '고급 설정', '詳細設定'],
  stability: ['穩定度', 'Stability', '안정성', '安定性'],
  similarity: ['相似度', 'Similarity', '유사도', '類似度'],
  style: ['情緒強度', 'Style', '스타일', 'スタイル'],
  modeSingle: ['自己寫稿', 'Write a script', '직접 쓰기', '台本を書く'],
  modeBatch: ['跟著字幕', 'From captions', '자막 따라', '字幕から'],
  autoPlace: ['生成後自動放到時間軸', 'Place on timeline after generating', '생성 후 타임라인에 배치', '生成後タイムラインに配置'],
  gening: ['生成中…', 'Generating…', '생성 중…', '生成中…'],
  history: ['本次生成', 'This session', '이번 생성', '今回の生成'],
  add: ['放到播放頭', 'Add at playhead', '재생 위치에 추가', '再生位置に追加'],
  tone: ['語氣', 'Tone', '말투', '話し方'],
  askAi: ['複製給 AI 的提示詞', 'Copy a prompt for your AI', 'AI용 프롬프트 복사', 'AI 用の指示をコピー'],
  copied: ['已複製', 'Copied', '복사됨', 'コピーしました'],
  more: ['更多 ElevenLabs 功能', 'More ElevenLabs tools', 'ElevenLabs 기능 더 보기', 'ElevenLabs のその他機能'],
  noCues: ['目前專案沒有字幕。請先在「字幕」分頁新增或匯入字幕，或用「出字幕」自動產生。', 'This project has no captions yet. Add or import captions first.', '자막이 없습니다. 먼저 자막을 추가하세요.', '字幕がありません。先に字幕を追加してください。'],
};

const fmtTime = (s) => {
  const v = Math.max(0, Number(s) || 0);
  const m = Math.floor(v / 60);
  return `${String(m).padStart(2, '0')}:${(v - m * 60).toFixed(1).padStart(4, '0')}`;
};
const num = (n) => Number(n || 0).toLocaleString();
const nextFrame = () => new Promise((r) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(() => r()) : setTimeout(r, 16)));

// 讀取目前專案字幕：優先用父層傳入的 cues；否則讀編輯器每次修改都會寫入的本機草稿（alter.v5.draft）。
const FISH_TONES = {
  '(excited)': ['興奮', 'Excited', '신나게', '興奮'], '(warm)': ['溫暖', 'Warm', '따뜻하게', 'あたたかく'], '(whispering)': ['輕聲', 'Whisper', '속삭임', 'ささやき'], '(serious)': ['認真', 'Serious', '진지하게', '真剣'],
  '(laughing)': ['帶笑', 'Laughing', '웃으며', '笑いながら'], '(sad)': ['傷感', 'Sad', '슬프게', '悲しげ'], '(surprised)': ['驚訝', 'Surprised', '놀라며', '驚き'], '(calm)': ['平靜', 'Calm', '차분하게', '落ち着いて'],
};
function readDraftCues() {
  try {
    const d = JSON.parse(localStorage.getItem('alter.v5.draft') || 'null');
    return Array.isArray(d?.p?.captionCues) ? d.p.captionCues : [];
  } catch { return []; }
}

export function VoiceStudio({ lang = 0, curTime = 0, curClipId = '', cues: cuesProp, onAddAudioToTimeline, onRefreshAudio, onNotice, onReplaceCues }) {
  useVoiceCss();
  const T = (k) => say(lang, ...TXT[k]);
  const L = (...a) => say(lang, ...a);
  const [st, setSt] = useState(null);
  const [loadErr, setLoadErr] = useState(false);
  const [checking, setChecking] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState(null);
  const [key, setKey] = useState('');
  const [editKey, setEditKey] = useState(false);
  const [fishKey, setFishKey] = useState('');
  const [fishEditKey, setFishEditKey] = useState(false);
  const [fishRefId, setFishRefId] = useState('');
  const [fishTemp, setFishTemp] = useState(0.7);
  const [copiedAiPrompt, setCopiedAiPrompt] = useState('');
  const [connOpen, setConnOpen] = useState(false);
  const [pickOpen, setPickOpen] = useState(null); // null＝自動：未有可用聲線先展開
  const [provider, setProvider] = useState('');
  const [text, setText] = useState('');
  const [elVoice, setElVoice] = useState('');
  const [vlang, setVlang] = useState('');
  const [speed, setSpeed] = useState(1);
  const [mode, setMode] = useState('single');
  const [autoPlace, setAutoPlace] = useState(true);
  const [job, setJob] = useState(null); // { phase, done, total, startedAt, label }
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState(null);
  const [made, setMade] = useState([]);
  const [playing, setPlaying] = useState('');
  const [draftCues, setDraftCues] = useState([]);
  const [tool, setTool] = useState('sfx');
  const [toolText, setToolText] = useState('');
  const [toolBusy, setToolBusy] = useState(false);
  const audioRef = useRef(null);
  const addRef = useRef(onAddAudioToTimeline);
  const curTimeRef = useRef(curTime);
  addRef.current = onAddAudioToTimeline;
  curTimeRef.current = curTime;

  const cues = useMemo(() => {
    const src = Array.isArray(cuesProp) ? cuesProp : draftCues;
    return src.filter((c) => String(c?.text || '').trim()).map((c) => ({ ...c, start: Number(c.start) || 0, end: Number(c.end) || 0 })).sort((a, b) => a.start - b.start);
  }, [cuesProp, draftCues]);

  const applyStatus = (d) => {
    setSt(d);
    setElVoice((v) => v || d.settings.defaultVoice || d.elevenlabs.voices?.find((x) => !x.paidOnly)?.id || '');
    setVlang((l) => l || d.settings.lang || '');
    setFishRefId((r) => r || d.settings.fishRefId || '');
    setFishTemp((t) => d.settings.fishTemp ?? t);
    setAutoPlace(d.settings.autoPlace !== false);
    setProvider((p) => p || (d.elevenlabs.connected && d.elevenlabs.state !== 'quota' ? 'elevenlabs' : d.fishaudio?.connected ? 'fishaudio' : 'elevenlabs'));
  };
  const load = async () => {
    const d = await fetch('/api/voice/status').then((r) => (r.ok ? r.json() : null)).catch(() => null);
    if (!d) { setLoadErr(true); return; }
    setLoadErr(false);
    applyStatus(d);
  };
  useEffect(() => { load(); return () => { audioRef.current?.pause(); }; }, []);
  useEffect(() => {
    if (Array.isArray(cuesProp) || mode !== 'batch') return undefined;
    setDraftCues(readDraftCues());
    const id = setInterval(() => setDraftCues(readDraftCues()), 1500);
    return () => clearInterval(id);
  }, [mode, cuesProp]);
  useEffect(() => {
    if (!job) return undefined;
    const id = setInterval(() => setElapsed((Date.now() - job.startedAt) / 1000), 200);
    return () => clearInterval(id);
  }, [job]);
  const copySafeAiPrompt = (provName) => {
    const label = provName === 'fishaudio' ? 'Fish Audio 官方 API' : 'ElevenLabs 官方 API';
    const prompt = `我已經在 Alter Cut Studio 本機安全連接了 ${label}（金鑰保存在我的電腦安全區，不會傳入對話）。請你直接透過 altercut_voice_tts（provider="${provName}"）按目前專案的台詞、情緒與節奏要求幫我生成旁白並放到時間軸，不需要再向我索取 API 金鑰。`;
    navigator.clipboard?.writeText(prompt).catch(() => {});
    setCopiedAiPrompt(provName);
    onNotice?.(L('已複製提示詞（不含金鑰），貼給 AI 即可。', 'Prompt copied (no key inside). Paste it into your AI chat.', '프롬프트를 복사했습니다(키 미포함). AI 대화에 붙여 넣으세요.', '指示をコピーしました（キーは含みません）。AI のチャットに貼り付けてください。'));
    setTimeout(() => setCopiedAiPrompt(''), 2000);
  };

  const postSettings = async (patch) => {
    const res = await fetch('/api/voice/settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch) });
    const d = await res.json().catch(() => ({}));
    if (!res.ok || !d.elevenlabs) throw Error(d.error || L('儲存失敗', 'Save failed', '저장 실패', '保存に失敗'));
    return d;
  };
  const saveSettings = async (patch) => {
    try { const d = await postSettings(patch); setSt(d); } catch (e) { onNotice?.(e.message); }
  };

  const verifyKey = async (raw) => {
    const k = String(raw ?? key).trim();
    if (!k) return;
    setChecking(true); setVerifyMsg(null);
    try {
      const d = await postSettings({ elevenlabsKey: k });
      setSt(d);
      if (d.verify?.ok) {
        setKey(''); setEditKey(false);
        setVerifyMsg({ ok: true, text: L('金鑰有效，已連接。', 'Key verified and connected.', '키가 확인되었습니다.', 'キーを確認しました。') });
        setProvider('elevenlabs');
        setElVoice((v) => v || d.elevenlabs.voices?.find((x) => !x.paidOnly)?.id || '');
      } else {
        setVerifyMsg({ ok: false, code: d.verify?.code, text: d.verify?.message || L('驗證失敗', 'Verification failed', '확인 실패', '確認に失敗') });
      }
    } catch (e) {
      setVerifyMsg({ ok: false, text: e.message });
    } finally { setChecking(false); }
  };
  const recheck = async () => {
    setChecking(true); setVerifyMsg(null);
    try { const d = await postSettings({ recheck: true }); setSt(d); } catch (e) { onNotice?.(e.message); } finally { setChecking(false); }
  };
  const removeKey = async () => {
    setChecking(true);
    try { const d = await postSettings({ elevenlabsKey: '' }); setSt(d); setProvider('elevenlabs'); setVerifyMsg(null); setEditKey(false); } catch (e) { onNotice?.(e.message); } finally { setChecking(false); }
  };

  const verifyFishKey = async (raw) => {
    const k = String(raw ?? fishKey).trim();
    if (!k) return;
    setChecking(true); setVerifyMsg(null);
    try {
      const d = await postSettings({ fishAudioKey: k });
      setSt(d);
      if (d.verify?.ok) {
        setFishKey(''); setFishEditKey(false);
        setVerifyMsg({ ok: true, text: L('金鑰有效，已連接。', 'Key verified and connected.', '키가 확인되었습니다.', 'キーを確認しました。') });
        setProvider('fishaudio');
      } else {
        setVerifyMsg({ ok: false, text: d.verify?.message || L('驗證失敗', 'Verification failed', '확인 실패', '確認に失敗') });
      }
    } catch (e) { setVerifyMsg({ ok: false, text: e.message }); } finally { setChecking(false); }
  };
  const removeFishKey = async () => {
    setChecking(true);
    try { const d = await postSettings({ fishAudioKey: '' }); setSt(d); setFishEditKey(false); setVerifyMsg(null); } catch (e) { onNotice?.(e.message); } finally { setChecking(false); }
  };

  const stopAudio = () => { audioRef.current?.pause(); audioRef.current = null; setPlaying(''); };
  const play = (url, id = url) => {
    if (playing === id) { stopAudio(); return; }
    stopAudio();
    const a = new Audio(url); audioRef.current = a; setPlaying(id);
    a.onended = () => setPlaying((p) => (p === id ? '' : p));
    a.onerror = () => setPlaying((p) => (p === id ? '' : p));
    a.play().catch(() => setPlaying(''));
  };
  const placeItem = (item, at) => addRef.current?.({ kind: 'sfx', presetId: item.id, label: item.name, audioUrl: item.url, duration: item.duration, syncLeadMs: 0 }, Math.max(0, Math.round(at * 100) / 100), { track: 'A2' });
  // 逐句放置時，每放一句要等編輯器重新渲染，下一句才會基於最新時間軸，避免互相覆蓋。
  // 判斷方式：父層每次重新渲染都會傳入新的 onAddAudioToTimeline，函式一變即代表時間軸已更新。
  const placeAndWait = async (item, at) => {
    const before = addRef.current;
    placeItem(item, at);
    for (let i = 0; i < 90 && addRef.current === before; i++) await nextFrame();
    await nextFrame();
  };

  const tts = async (t, extra = {}) => {
    const res = await fetch('/api/voice/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: t, voice: elVoice, speed, provider, lang: vlang, model: st?.settings?.model, fishModel: st?.settings?.fishModel, fishRefId, fishTemp, ...extra }) });
    const d = await res.json().catch(() => ({}));
    if (!res.ok || !d.ok) { const e = Error(d.error || L('生成失敗', 'Generation failed', '생성 실패', '生成に失敗')); e.code = d.code; throw e; }
    return d.item;
  };

  const errorNotice = async (e) => {
    onNotice?.(e.message);
    setResult({ error: true, message: e.message, code: e.code });
    if (['QUOTA', 'AUTH', 'PAID', 'PERMISSION'].includes(e.code)) await load();
  };

  const generateSingle = async () => {
    const t = text.trim();
    if (!t) { onNotice?.(L('請先輸入旁白稿', 'Write a script first', '대본을 입력하세요', '台本を入力してください')); return; }
    const at = curTimeRef.current;
    setResult(null); setElapsed(0);
    setJob({ phase: 'gen', done: 0, total: 1, startedAt: Date.now() });
    try {
      const item = await tts(t);
      setMade((m) => [item, ...m].slice(0, 20));
      onRefreshAudio?.();
      let placed = null;
      if (autoPlace) { setJob((j) => ({ ...j, phase: 'place' })); await placeAndWait(item, at); placed = at; }
      setResult({ items: [item], placedAt: placed });
      play(item.url, item.id);
      if (provider === 'elevenlabs') load();
    } catch (e) { await errorNotice(e); } finally { setJob(null); }
  };

  const generateBatch = async () => {
    const list = cues;
    if (!list.length) { onNotice?.(T('noCues')); return; }
    if (provider === 'elevenlabs') {
      const need = list.reduce((n, c) => n + String(c.text).trim().length, 0);
      const left = st?.elevenlabs?.usage?.left;
      if (Number.isFinite(left) && need > left) { onNotice?.(L(`字幕共 ${need} 字元，超過剩餘額度 ${left} 字元。`, `Captions need ${need} characters; only ${left} left.`, `자막에 ${need}자가 필요하지만 남은 한도는 ${left}자입니다.`, `字幕に ${need} 文字が必要ですが、残りは ${left} 文字です。`)); return; }
    }
    setResult(null); setElapsed(0);
    const startedAt = Date.now();
    setJob({ phase: 'gen', done: 0, total: list.length, startedAt });
    const items = [], long = [];
    try {
      for (let i = 0; i < list.length; i++) {
        const c = list[i];
        setJob((j) => ({ ...j, phase: 'gen', done: i, label: c.text }));
        const item = await tts(String(c.text).trim());
        items.push({ ...item, cueStart: c.start, cueEnd: c.end });
        setMade((m) => [item, ...m].slice(0, 20));
        const room = (list[i + 1]?.start ?? Infinity) - c.start;
        if (item.duration > room + 0.05) long.push({ i: i + 1, over: item.duration - room });
        if (autoPlace) { setJob((j) => ({ ...j, phase: 'place' })); await placeAndWait(item, c.start); }
      }
      onRefreshAudio?.();
      setResult({ items, batch: true, placed: autoPlace, long, seconds: (Date.now() - startedAt) / 1000 });
      if (provider === 'elevenlabs') load();
    } catch (e) {
      await errorNotice(e);
      if (items.length) setResult({ items, batch: true, placed: autoPlace, long, partial: true, error: true, message: e.message });
    } finally { setJob(null); onRefreshAudio?.(); }
  };

  const runTool = async () => {
    setToolBusy(true);
    try {
      const body = tool === 'sfx' ? { text: toolText } : { assetId: curClipId, voice: elVoice };
      const res = await fetch('/api/voice/' + tool, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d.ok) { onNotice?.(d.error || L('失敗', 'Failed', '실패', '失敗')); return; }
      if (d.item) { setMade((m) => [{ ...d.item, text: d.item.name }, ...m].slice(0, 20)); onRefreshAudio?.(); play(d.item.url, d.item.id); }
      if (d.cues) { onReplaceCues?.(d.cues); onNotice?.(L(`已產生 ${d.cues.length} 句字幕`, `${d.cues.length} captions created`, `자막 ${d.cues.length}개 생성됨`, `字幕を ${d.cues.length} 件作成しました`)); }
    } finally { setToolBusy(false); }
  };

  if (!st) {
    return (
      <div className="ac-voice ac-vs">
        <p className="ac-muted-note">{loadErr ? L('無法載入旁白設定，請確認 Alter Cut 伺服器正在執行。', 'Could not load voice settings.', '음성 설정을 불러올 수 없습니다.', '音声設定を読み込めません。') : L('載入中…', 'Loading…', '로딩 중…', '読み込み中…')}</p>
        {loadErr && <button type="button" className="ac-secondary-btn sm ac-vs-touch" onClick={load}>{T('recheck')}</button>}
      </div>
    );
  }

  const E = st.elevenlabs;
  const state = checking ? 'checking' : E.state || (E.connected ? 'connected' : 'none');
  const usage = E.usage;
  const free = usage?.tier === 'free';
  const quotaPct = usage?.limit ? Math.min(100, Math.round((usage.used / usage.limit) * 100)) : 0;
  const elReady = E.connected && E.state !== 'quota';
  const F = st.fishaudio || { state: 'none', connected: false, models: [], emotionTags: [] };
  const fishReady = Boolean(F.connected);
  const curModel = st.models.find((m) => m.id === st.settings.model) || st.models[0];
  const elVoices = E.voices || [];
  const scriptChars = text.trim().length;
  const batchChars = cues.reduce((n, c) => n + String(c.text).trim().length, 0);
  const needChars = mode === 'batch' ? batchChars : scriptChars;
  const overQuota = provider === 'elevenlabs' && Number.isFinite(usage?.left) && needChars > usage.left;
  const busy = !!job;
  const canGo = !busy && !(provider === 'elevenlabs' && !elReady) && !(provider === 'fishaudio' && !fishReady) && !overQuota && (mode === 'batch' ? cues.length > 0 : scriptChars > 0);
  const pct = (v) => `${Math.round(v * 100)}%`;
  const stLabel = { none: T('stNone'), checking: T('stChecking'), connected: T('stConnected'), invalid: T('stInvalid'), quota: T('stQuota'), offline: T('stOffline') }[state] || T('stNone');
  const tierName = (t) => (t === 'free' ? L('免費方案', 'Free plan', '무료 플랜', '無料プラン') : t ? `${t.charAt(0).toUpperCase()}${t.slice(1)} ${L('方案', 'plan', '플랜', 'プラン')}` : '');
  const resetDate = usage?.reset ? new Date(usage.reset * 1000).toLocaleDateString() : '';
  const showKeyForm = !E.keySaved || editKey || state === 'invalid' || state === 'none';
  const langOpts = [['', T('langAuto')], ['zh', '中文'], ['en', 'English'], ['ja', '日本語'], ['ko', '한국어']];
  const goLabel = busy
    ? (job.total > 1 ? L(`生成中 ${job.done + 1} / ${job.total}…`, `Generating ${job.done + 1} / ${job.total}…`, `생성 중 ${job.done + 1} / ${job.total}…`, `生成中 ${job.done + 1} / ${job.total}…`) : T('gening'))
    : mode === 'batch'
      ? L(`為 ${cues.length} 句字幕生成旁白`, `Voice ${cues.length} caption lines`, `자막 ${cues.length}줄 음성 생성`, `字幕 ${cues.length} 行を音声化`)
      : autoPlace
        ? L(`生成並放到 ${fmtTime(curTime)}`, `Generate and place at ${fmtTime(curTime)}`, `생성 후 ${fmtTime(curTime)}에 배치`, `生成して ${fmtTime(curTime)} に配置`)
        : L('生成旁白', 'Generate voice-over', '내레이션 생성', 'ナレーション生成');

  const curEl = elVoices.find((v) => v.id === elVoice);
  const elMeta = (v) => [v.gender, v.accent, v.age].filter(Boolean).join(' · ') || v.category || '';
  const ENGINES = [
    { id: 'elevenlabs', name: 'ElevenLabs', ready: elReady, dot: state },
    { id: 'fishaudio', name: 'Fish Audio', ready: fishReady },
  ];
  const engine = ENGINES.find((e) => e.id === provider) || ENGINES[0];
  const nowVoice = provider === 'elevenlabs' ? { name: elReady && curEl ? curEl.name : '', meta: curEl ? elMeta(curEl) : '', id: 'el:' + elVoice, play: curEl?.preview && elReady ? () => play(curEl.preview, 'el:' + elVoice) : null }
    : { name: fishReady ? (fishRefId ? L('自選聲線', 'Custom voice', '직접 지정한 목소리', '指定した声') : L('預設聲線', 'Default voice', '기본 목소리', '標準の声')) : '', meta: 'Fish Audio' }
    ;
  const showPicker = pickOpen ?? !engine.ready;
  const hasAlertState = ['quota', 'invalid', 'offline'].includes(state) || Boolean(E.warn) || Boolean(verifyMsg);
  const compactConn = E.connected && !showKeyForm && !hasAlertState;
  return (
    <div className="ac-voice ac-vs" data-el-state={state} data-provider={provider}>
      {/* 1. 旁白內容 */}
      <section className="ac-vs-block">
        <div className="ac-vs-seg" role="tablist" aria-label={L('生成方式', 'Mode', '모드', 'モード')}>
          <button type="button" role="tab" aria-selected={mode === 'single'} className={mode === 'single' ? 'active' : ''} onClick={() => setMode('single')}>{T('modeSingle')}</button>
          <button type="button" role="tab" aria-selected={mode === 'batch'} className={mode === 'batch' ? 'active' : ''} onClick={() => setMode('batch')}>{T('modeBatch')}{cues.length ? ` · ${cues.length}` : ''}</button>
        </div>
        {mode === 'single' ? (
          <div className="ac-vs-script">
            <textarea className="ac-text-input ac-voice-script" rows={5} maxLength={1200} aria-label={T('script')} value={text} placeholder={T('placeholder')} onChange={(e) => setText(e.target.value)} />
            {text.length > 0 && <em className="ac-count">{text.length}/1200</em>}
          </div>
        ) : cues.length ? (
          <div className="ac-vs-cues">
            <p className="ac-voice-note">{L('每句字幕各生成一段旁白，並對準該句字幕的時間。', 'Each caption gets its own voice-over, timed to that caption.', '자막마다 내레이션을 하나씩 만들어 해당 시간에 맞춥니다.', '字幕ごとにナレーションを作り、その時間に合わせて配置します。')}</p>
            <ol>
              {cues.slice(0, 50).map((c, i) => (
                <li key={c.id || i}><code>{fmtTime(c.start)}</code><span>{c.text}</span></li>
              ))}
            </ol>
          </div>
        ) : <p className="ac-vs-msg">{T('noCues')}</p>}
      </section>

      {/* 2. 目前聲線；按「更換」先展開來源同清單 */}
      <section className="ac-vs-block">
        <div className="ac-vs-now">
          <button type="button" className="ac-vs-play ac-vs-touch" disabled={!nowVoice.play} aria-label={`${playing === nowVoice.id ? T('stop') : T('preview')} ${nowVoice.name}`} onClick={() => nowVoice.play?.()}>
            {playing && playing === nowVoice.id ? <Icons.Pause size={13} /> : <Icons.Play size={13} />}
          </button>
          <button type="button" className="ac-vs-change ac-vs-touch" aria-expanded={showPicker} onClick={() => setPickOpen(!showPicker)}>
            <span><b>{engine.ready && nowVoice.name ? nowVoice.name : L('選擇聲線', 'Choose a voice', '목소리 선택', '声を選ぶ')}</b><em>{engine.ready && nowVoice.meta ? nowVoice.meta : L('尚未設定聲線來源', 'No voice source set up yet', '아직 음성 소스가 없습니다', '音声ソースが未設定です')}</em></span>
            <i>{showPicker ? L('收起', 'Close', '닫기', '閉じる') : L('更換', 'Change', '변경', '変更')}</i>
          </button>
        </div>

        {showPicker && (
          <div className="ac-vs-picker">
            <div className="ac-vs-engine" role="radiogroup" aria-label={T('engine')}>
              {ENGINES.map((e) => (
                <button key={e.id} type="button" role="radio" data-engine={e.id} aria-checked={provider === e.id} className={provider === e.id ? 'active' : ''} onClick={() => setProvider(e.id)}>
                  <i className={`ac-vs-dot is-${e.dot && !e.ready ? e.dot : e.ready ? 'connected' : 'none'}`} /><b>{e.name}</b>
                </button>
              ))}
            </div>

            {provider === 'elevenlabs' && (
              <section className={`ac-vs-conn is-${state} ${compactConn && !connOpen ? 'is-compact' : ''}`} aria-live="polite">
                <div className="ac-vs-conn-compact-row">
                  <span className="ac-vs-pill"><i className="ac-vs-dot" />{stLabel}</span>
                  {E.connected && <span className="ac-vs-conn-quota-mini">{usage ? L(`剩餘 ${num(usage.left)} 字`, `${num(usage.left)} characters left`, `${num(usage.left)}자 남음`, `残り ${num(usage.left)} 文字`) : ''}</span>}
                  {compactConn && (
                    <button type="button" className={`ac-vs-info-btn ${connOpen ? 'is-open' : ''}`} aria-expanded={connOpen} aria-label={L('帳戶與金鑰', 'Account and key', '계정 및 키', 'アカウントとキー')} onClick={() => setConnOpen((v) => !v)}><Icons.Sliders size={13} /></button>
                  )}
                </div>
                {E.connected && (!compactConn || connOpen) && (
                  <>
                    <div className="ac-vs-facts">
                      <div><span>{L('方案', 'Plan', '플랜', 'プラン')}</span><b>{tierName(usage?.tier) || '—'}</b></div>
                      <div><span>{L('剩餘字元', 'Characters left', '남은 글자', '残り文字数')}</span><b>{usage ? num(usage.left) : '—'}</b></div>
                      <div><span>{L('可用聲線', 'Voices', '목소리', '音声')}</span><b>{num(E.voicesCount ?? elVoices.length)}</b></div>
                    </div>
                    {usage?.limit > 0 && (
                      <div className="ac-vs-quota" role="meter" aria-valuemin={0} aria-valuemax={usage.limit} aria-valuenow={usage.used} aria-label={L('本月用量', 'Usage this month', '이번 달 사용량', '今月の使用量')}>
                        <i style={{ width: `${quotaPct}%` }} />
                        <span>{L(`本月已用 ${num(usage.used)} / ${num(usage.limit)}`, `Used ${num(usage.used)} / ${num(usage.limit)} this month`, `이번 달 ${num(usage.used)} / ${num(usage.limit)} 사용`, `今月 ${num(usage.used)} / ${num(usage.limit)} 使用`)}{resetDate ? L(` · ${resetDate} 重設`, ` · resets ${resetDate}`, ` · ${resetDate} 초기화`, ` · ${resetDate} にリセット`) : ''}</span>
                      </div>
                    )}
                  </>
                )}
                {state === 'quota' && <p className="ac-vs-msg warn">{L('本月字元額度已用完。可以等額度重設或升級方案。', 'Monthly character quota is used up. Wait for the reset or upgrade.', '이번 달 글자 수 한도를 모두 사용했습니다. 초기화를 기다리거나 요금제를 업그레이드하세요.', '今月の文字数上限に達しました。リセットを待つか、プランをアップグレードしてください。')}</p>}
                {state === 'offline' && <p className="ac-vs-msg warn">{lang > 0 && /[一-鿿]/.test(E.note || '') ? T('stOffline') : E.note}</p>}
                {state === 'invalid' && !verifyMsg && <p className="ac-vs-msg bad">{lang > 0 && /[一-鿿]/.test(E.note || '') ? T('stInvalid') : E.note}</p>}
                {E.warn && E.connected && <p className="ac-vs-msg warn">{E.warn.startsWith('PERMISSION') ? L('這把金鑰缺少部分讀取權限，方案或聲線資料可能不完整。', 'This key is missing some read permissions; plan or voice data may be incomplete.', '이 키에 일부 읽기 권한이 없어 요금제 또는 음성 정보가 불완전할 수 있습니다.', 'このキーには一部の読み取り権限がないため、プランや音声の情報が不完全な場合があります。') : L('部分帳戶資料暫時讀取不到。', 'Some account data could not be read.', '일부 계정 정보를 읽을 수 없습니다.', '一部のアカウント情報を読み込めませんでした。')}</p>}
                {free && E.connected && (!compactConn || connOpen) && <p className="ac-vs-msg">{L('免費方案可使用預設聲線與文字轉語音；聲線庫聲線與複製聲音需付費方案。', 'Free plan: default voices and text to speech. Library voices and voice cloning need a paid plan.', '무료 요금제: 기본 음성과 텍스트 음성 변환. 라이브러리 음성과 음성 복제는 유료 요금제가 필요합니다.', '無料プラン：デフォルト音声とテキスト読み上げ。ライブラリ音声とボイスクローンには有料プランが必要です。')}</p>}
                {verifyMsg && <p className={`ac-vs-msg ${verifyMsg.ok ? 'ok' : 'bad'}`}>{verifyMsg.text}</p>}
                {showKeyForm ? (
                  <div className="ac-vs-keyform">
                    <label className="ac-field">
                      <span>{T('key')}</span>
                      <input
                        type="password" autoComplete="off" spellCheck={false} className="ac-text-input ac-vs-touch" value={key} placeholder="sk_…" disabled={checking}
                        onChange={(e) => { setKey(e.target.value); setVerifyMsg(null); }}
                        onPaste={(e) => { const v = e.clipboardData?.getData('text')?.trim(); if (v && /^sk_[A-Za-z0-9]{16,}$/.test(v)) { e.preventDefault(); setKey(v); verifyKey(v); } }}
                        onKeyDown={(e) => { if (e.key === 'Enter') verifyKey(); }}
                      />
                    </label>
                    <div className="ac-vs-row">
                      <button type="button" className="ac-primary-btn sm ac-vs-touch" disabled={!key.trim() || checking} onClick={() => verifyKey()}>{checking ? T('stChecking') : T('verify')}</button>
                      {E.keySaved && editKey && <button type="button" className="ac-ghost-btn sm ac-vs-touch" onClick={() => { setEditKey(false); setKey(''); setVerifyMsg(null); }}>{L('取消', 'Cancel', '취소', 'キャンセル')}</button>}
                      <a className="ac-vs-link ac-vs-touch" href="https://elevenlabs.io/app/settings/api-keys" target="_blank" rel="noopener noreferrer"><Icons.Link size={13} /><span>{L('取得金鑰', 'Get a key', '키 받기', 'キーを取得')}</span></a>
                    </div>
                    <details className="ac-vs-howto">
                      <summary>{L('如何取得金鑰', 'How to get a key', '키 발급 방법', 'キーの取得方法')}</summary>
                      <ol className="ac-vs-steps"><li>{T('step1')}</li><li>{T('step2')}</li><li>{T('step3')}</li></ol>
                      <p className="ac-voice-note">{T('keyNote')}</p>
                    </details>
                  </div>
                ) : (!compactConn || connOpen) ? (
                  <div className="ac-vs-row">
                    <button type="button" className="ac-secondary-btn sm ac-vs-touch" disabled={checking} onClick={recheck}><Icons.RotateCw size={12} /><span>{T('recheck')}</span></button>
                    <button type="button" className="ac-secondary-btn sm ac-vs-touch" onClick={() => copySafeAiPrompt('elevenlabs')}><Icons.Copy size={12} /><span>{copiedAiPrompt === 'elevenlabs' ? T('copied') : T('askAi')}</span></button>
                    <button type="button" className="ac-ghost-btn sm ac-vs-touch" onClick={() => { setEditKey(true); setVerifyMsg(null); }}>{T('change')}</button>
                    <button type="button" className="ac-ghost-btn sm ac-vs-touch ac-vs-danger" onClick={removeKey}>{T('clear')}</button>
                  </div>
                ) : null}
              </section>
            )}

            {provider === 'fishaudio' && (
              <section className="ac-vs-conn" aria-live="polite">
                {verifyMsg && <p className={`ac-vs-msg ${verifyMsg.ok ? 'ok' : 'bad'}`}>{verifyMsg.text}</p>}
                {(!fishReady || fishEditKey) ? (
                  <div className="ac-vs-keyform">
                    <label className="ac-field">
                      <span>{T('key')}</span>
                      <input type="password" autoComplete="off" spellCheck={false} className="ac-text-input ac-vs-touch" value={fishKey} placeholder="Fish Audio API key" disabled={checking} onChange={(e) => setFishKey(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') verifyFishKey(); }} />
                    </label>
                    <div className="ac-vs-row">
                      <button type="button" className="ac-primary-btn sm ac-vs-touch" disabled={!fishKey.trim() || checking} onClick={() => verifyFishKey()}>{checking ? T('stChecking') : T('verify')}</button>
                      {fishReady && <button type="button" className="ac-ghost-btn sm ac-vs-touch" onClick={() => setFishEditKey(false)}>{L('取消', 'Cancel', '취소', 'キャンセル')}</button>}
                      <a className="ac-vs-link ac-vs-touch" href="https://fish.audio/app/api-keys/" target="_blank" rel="noopener noreferrer"><Icons.Link size={13} /><span>{L('取得金鑰', 'Get a key', '키 받기', 'キーを取得')}</span></a>
                    </div>
                    <p className="ac-voice-note">{T('keyNote')}</p>
                  </div>
                ) : (
                  <>
                    <label className="ac-field">
                      <span>{L('聲線 ID（留空用預設聲線）', 'Voice ID (leave empty for the default)', '목소리 ID (비우면 기본값)', '声の ID（空欄で標準の声）')}</span>
                      <input type="text" className="ac-text-input" value={fishRefId} onChange={(e) => setFishRefId(e.target.value)} onBlur={() => saveSettings({ fishRefId })} />
                    </label>
                    <label className="ac-field">
                      <span>{T('model')}</span>
                      <Select ariaLabel="Fish Audio model" value={st.settings.fishModel || 's2-pro'} onChange={(e) => saveSettings({ fishModel: e.target.value })}>
                        {(F.models || []).map((m) => <option key={m.id} value={m.id}>{m.names?.[lang] || m.names?.[1] || m.name}</option>)}
                      </Select>
                    </label>
                    <div className="ac-vs-row">
                      <button type="button" className="ac-secondary-btn sm ac-vs-touch" onClick={() => copySafeAiPrompt('fishaudio')}><Icons.Copy size={12} /><span>{copiedAiPrompt === 'fishaudio' ? T('copied') : T('askAi')}</span></button>
                      <button type="button" className="ac-ghost-btn sm ac-vs-touch" onClick={() => setFishEditKey(true)}>{T('change')}</button>
                      <button type="button" className="ac-ghost-btn sm ac-vs-touch ac-vs-danger" onClick={removeFishKey}>{T('clear')}</button>
                    </div>
                  </>
                )}
              </section>
            )}

            {(provider === 'elevenlabs' && E.connected) && (
              <>
                {(elVoices.length > 0) && (
                  <Select ariaLabel={T('language')} className="ac-vs-lang" value={vlang} onChange={(e) => { setVlang(e.target.value); saveSettings({ lang: e.target.value }); }}>
                    {langOpts.map(([v, n]) => <option key={v} value={v}>{T('language')}{lang === 1 || lang === 2 ? ': ' : '：'}{n}</option>)}
                  </Select>
                )}
                <div className="ac-vs-voices" role="radiogroup" aria-label={T('voice')}>
                  {elVoices.length ? elVoices.map((v) => (
                      <div key={v.id} className={`ac-vs-voice ${elVoice === v.id ? 'active' : ''} ${v.paidOnly ? 'locked' : ''}`}>
                        <button type="button" className="ac-vs-play ac-vs-touch" aria-label={`${playing === 'el:' + v.id ? T('stop') : T('preview')} ${v.name}`} disabled={!v.preview} onClick={() => play(v.preview, 'el:' + v.id)}>
                          {playing === 'el:' + v.id ? <Icons.Pause size={13} /> : <Icons.Play size={13} />}
                        </button>
                        <button type="button" role="radio" aria-checked={elVoice === v.id} disabled={v.paidOnly} className="ac-vs-pick" onClick={() => { setElVoice(v.id); saveSettings({ defaultVoice: v.id }); setPickOpen(false); }}>
                          <b>{v.name}</b><em>{elMeta(v)}</em>
                        </button>
                        {v.paidOnly ? <span className="ac-vs-tag">{T('stPaid')}</span> : elVoice === v.id ? <Icons.Check size={14} /> : null}
                      </div>
                    )) : <p className="ac-voice-note">{L('這個帳戶目前沒有可用聲線。', 'No voices available on this account.', '이 계정에서 사용할 수 있는 음성이 없습니다.', 'このアカウントで使える音声はありません。')}</p>}
                </div>
              </>
            )}
          </div>
        )}

        {/* 語氣：只喺支援嘅來源出現 */}
        {provider === 'fishaudio' && fishReady && (
          <div className="ac-vs-tone">
            <div className="ac-vs-tags" role="group" aria-label={T('tone')}>
              {(F.emotionTags || []).map((tag) => <button key={tag} type="button" className="ac-filter-pill" onClick={() => setText((q) => `${tag} ${q}`)}>{FISH_TONES[tag]?.[lang] || tag}</button>)}
            </div>
          </div>
        )}
      </section>

      {/* 3. 生成 */}
      <button type="button" className="ac-primary-btn ac-voice-go ac-vs-go" disabled={!canGo} onClick={mode === 'batch' ? generateBatch : generateSingle}>
        <Icons.Mic size={15} /><span>{goLabel}</span>
      </button>
      {!job && (overQuota || (provider === 'elevenlabs' && elReady && needChars > 0)) && (
        <p className={`ac-voice-note ac-vs-under ${overQuota ? 'ac-vs-over' : ''}`}>{overQuota
          ? L(`需要 ${needChars} 字元，超過剩餘的 ${num(usage.left)} 字元。請縮短文字。`, `Needs ${needChars} characters; only ${num(usage.left)} left.`, `${needChars}자가 필요하지만 남은 한도는 ${num(usage.left)}자입니다. 텍스트를 줄여 주세요.`, `${needChars} 文字が必要ですが、残りは ${num(usage.left)} 文字です。テキストを短くしてください。`)
          : L(`使用 ${needChars} 字元，剩餘 ${usage ? num(usage.left) : '—'}`, `Uses ${needChars} characters, ${usage ? num(usage.left) : '—'} left`, `${needChars}자 사용, ${usage ? num(usage.left) : '—'}자 남음`, `${needChars} 文字を使用、残り ${usage ? num(usage.left) : '—'}`)}</p>
      )}

      {/* 4. 進度與結果 */}
      {job && (
        <div className="ac-vs-progress" role="status" aria-live="polite">
          <div className="ac-vs-bar"><i style={job.total > 1 ? { width: `${Math.round((job.done / job.total) * 100)}%` } : undefined} className={job.total > 1 ? '' : 'indeterminate'} /></div>
          <p>
            {job.phase === 'place' ? L('正在放到時間軸…', 'Placing on the timeline…', '타임라인에 배치 중…', 'タイムラインに配置中…') : provider === 'fishaudio' ? L('Fish Audio 正在合成…', 'Fish Audio is synthesizing…', 'Fish Audio 합성 중…', 'Fish Audio で合成中…') : L('ElevenLabs 正在合成聲音…', 'ElevenLabs is synthesizing…', 'ElevenLabs 합성 중…', 'ElevenLabs で合成中…')}
            <code>{elapsed.toFixed(1)}s</code>
          </p>
          {job.label && <p className="ac-vs-progress-line">{job.label}</p>}
        </div>
      )}
      {result && !job && (
        <div className={`ac-vs-result ${result.error ? 'is-error' : ''}`} role="status">
          {result.error && !result.items ? (
            <p><b>{L('沒有完成', 'Not completed', '완료되지 않음', '完了しませんでした')}</b>{result.message}</p>
          ) : result.batch ? (
            <>
              <p><b>{result.partial ? L(`已完成 ${result.items.length} 句（中途停止）`, `${result.items.length} lines done (stopped)`, `${result.items.length}개 완료 (중단됨)`, `${result.items.length} 件完了（途中で停止）`) : L(`已完成 ${result.items.length} 句旁白`, `${result.items.length} lines voiced`, `${result.items.length}개 보이스오버 완료`, `${result.items.length} 件のナレーションが完了しました`)}</b>{result.placed ? L('已依字幕時間放到 A2 聲軌。', 'Placed on A2 at each caption time.', '각 자막 시간에 맞춰 A2 트랙에 배치했습니다.', '各字幕のタイミングで A2 トラックに配置しました。') : L('已加入音源庫，可再放到時間軸。', 'Saved to the audio library.', '오디오 라이브러리에 저장했습니다.', 'オーディオライブラリに保存しました。')}</p>
              {result.long?.length > 0 && <p className="ac-vs-over">{L(`有 ${result.long.length} 句旁白比字幕間隔長（例如第 ${result.long[0].i} 句長了 ${result.long[0].over.toFixed(1)} 秒），可調快語速後重新生成。`, `${result.long.length} lines run past the next caption (line ${result.long[0].i} by ${result.long[0].over.toFixed(1)}s). Try a faster speed.`, `${result.long.length}개 보이스오버가 다음 자막을 넘깁니다 (${result.long[0].i}번째 줄이 ${result.long[0].over.toFixed(1)}초 초과). 속도를 높여 다시 생성해 보세요.`, `${result.long.length} 件のナレーションが次の字幕にかかっています（${result.long[0].i} 行目が ${result.long[0].over.toFixed(1)} 秒超過）。話速を上げて再生成してください。`)}</p>}
              {result.partial && <p className="ac-vs-over">{result.message}</p>}
            </>
          ) : (
            <div className="ac-vs-result-row">
              <button type="button" className="ac-vs-play ac-vs-touch" aria-label={T('preview')} onClick={() => play(result.items[0].url, result.items[0].id)}>{playing === result.items[0].id ? <Icons.Pause size={13} /> : <Icons.Play size={13} />}</button>
              <p><b>{L('完成', 'Done', '완료', '完了')} · {result.items[0].duration.toFixed(1)}s</b>{result.placedAt != null ? L(`已放到 A2 聲軌 ${fmtTime(result.placedAt)}。`, `Placed on A2 at ${fmtTime(result.placedAt)}.`, `A2 트랙 ${fmtTime(result.placedAt)}에 배치했습니다.`, `A2 トラックの ${fmtTime(result.placedAt)} に配置しました。`) : L('已加入音源庫。', 'Saved to the audio library.', '오디오 라이브러리에 저장했습니다.', 'オーディオライブラリに保存しました。')}</p>
            </div>
          )}
        </div>
      )}

      <details className="ac-vs-adv">
        <summary className="ac-vs-touch">{L('語速與設定', 'Speed and settings', '속도 및 설정', '速さと設定')}</summary>
        <label className="ac-field">
          <span>{T('speed')} <em className="ac-count">{speed.toFixed(2)}×</em></span>
          <input type="range" className="ac-range-modern" min={0.7} max={provider === 'elevenlabs' ? 1.2 : 1.4} step={0.05} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} />
        </label>
        {provider === 'elevenlabs' && (
          <>
            <label className="ac-field">
              <span>{T('model')}</span>
              <Select ariaLabel={T('model')} value={st.settings.model} onChange={(e) => saveSettings({ model: e.target.value })}>
                {st.models.map((m) => <option key={m.id} value={m.id}>{m.names?.[lang] || m.name}</option>)}
              </Select>
            </label>
            {curModel && !curModel.langCode && vlang && <p className="ac-voice-note">{L('此模型會依文字自動判斷語言；需要固定語言時請選 Flash 或 Turbo 模型。', 'This model detects language from the text; choose Flash or Turbo to lock a language.', '이 모델은 텍스트로 언어를 감지합니다. 언어를 고정하려면 Flash 또는 Turbo 모델을 선택하세요.', 'このモデルはテキストから言語を自動判別します。言語を固定するには Flash または Turbo モデルを選択してください。')}</p>}
            {['stability', 'similarity', 'style'].map((k) => (
              <label className="ac-field" key={k}>
                <span>{T(k)} <em className="ac-count">{pct(st.settings[k])}</em></span>
                <input type="range" className="ac-range-modern" min={0} max={1} step={0.05} value={st.settings[k]} onChange={(e) => setSt({ ...st, settings: { ...st.settings, [k]: Number(e.target.value) } })} onPointerUp={(e) => saveSettings({ [k]: Number(e.currentTarget.value) })} onKeyUp={(e) => saveSettings({ [k]: Number(e.currentTarget.value) })} />
              </label>
            ))}
          </>
        )}
        <label className="ac-vs-check ac-vs-touch">
          <span>{T('autoPlace')}</span>
          <input type="checkbox" role="switch" checked={autoPlace} onChange={(e) => { setAutoPlace(e.target.checked); saveSettings({ autoPlace: e.target.checked }); }} />
        </label>
      </details>

      {made.length > 0 && (
        <section className="ac-voice-list">
          <h3>{T('history')}</h3>
          {made.map((m) => (
            <div
              className="ac-voice-item ac-vs-item is-draggable"
              key={m.id}
              draggable
              title={L('可直接拖曳懸浮到時間軸聲軌', 'Drag onto any timeline track', '타임라인 트랙으로 드래그하세요', 'タイムラインのトラックへドラッグ')}
              onDragStart={(e) => startAlterDrag(e, { kind: 'sfx', presetId: m.id, label: m.name || m.text?.slice(0, 30) || 'Voice', audioUrl: m.url, duration: Number(m.duration) || 1.5, syncLeadMs: 0 })}
              onDragEnd={clearAlterDrag}
            >
              <button type="button" className="ac-vs-play ac-vs-touch" aria-label={T('preview')} onClick={() => play(m.url, m.id)}>{playing === m.id ? <Icons.Pause size={12} /> : <Icons.Play size={12} />}</button>
              <span className="ac-voice-name">{m.text || m.name}</span>
              <code>{Number(m.duration || 0).toFixed(1)}s</code>
              <button type="button" className="ac-secondary-btn sm ac-vs-touch" onClick={() => placeItem(m, curTimeRef.current)}><Icons.Plus size={12} /><span>{T('add')}</span></button>
            </div>
          ))}
        </section>
      )}

      {/* 5. 其他 ElevenLabs 功能：連接咗先出現 */}
      {E.connected && <details className="ac-vs-more">
        <summary className="ac-vs-touch">{T('more')}</summary>
          <section className="ac-voice-tools">
            <div className="ac-seg-group" role="tablist">
              {[['sfx', '音效', 'SFX', '효과음', '効果音'], ['isolate', '純人聲', 'Isolate', '목소리만', '声だけ'], ['change', '變聲', 'Voice changer', '음성 변조', '声を変換'], ['transcribe', '產生字幕', 'Transcribe', '자막 생성', '文字起こし']].map(([k, ...n]) => (
                <button key={k} type="button" role="tab" aria-selected={tool === k} className={`ac-seg-btn ac-vs-touch ${tool === k ? 'active' : ''}`} onClick={() => setTool(k)}>{L(...n)}</button>
              ))}
            </div>
            {tool === 'sfx' ? (
              <textarea className="ac-text-input ac-voice-script" rows={3} value={toolText} placeholder={L('例如：紙張撕開後輕快的咻一聲', 'e.g. paper tear then a quick whoosh', '예: 종이 찢는 소리 후 빠른 휙 소리', '例：紙を破る音のあとに軽いヒュッという音')} onChange={(e) => setToolText(e.target.value)} />
            ) : (
              <p className="ac-voice-note">{curClipId ? L('會處理目前選取片段的原聲。', 'Uses the selected clip’s audio.', '선택한 클립의 오디오를 사용합니다.', '選択中のクリップの音声を使用します。') : L('請先在時間軸選取一段有聲音的片段。', 'Select a clip with audio on the timeline first.', '먼저 타임라인에서 오디오가 있는 클립을 선택하세요.', '先にタイムラインで音声付きのクリップを選択してください。')}</p>
            )}
            <button type="button" className="ac-secondary-btn ac-voice-go ac-vs-touch" disabled={toolBusy || (tool === 'sfx' ? !toolText.trim() : !curClipId)} onClick={runTool}>
              <span>{toolBusy ? T('gening') : L('開始', 'Run', '실행', '実行')}</span>
            </button>
          </section>
        <ul className="ac-vs-feats">
          {st.features.map((f) => (
            <li key={f.id} className={f.ready && !f.locked ? 'ready' : ''}>
              <b>{f.names[lang] || f.names[0]}</b>
              <em>{f.soon ? L('下一版', 'Next release', '다음 버전', '次のバージョン') : f.locked ? T('stPaid') : f.ready ? 'ElevenLabs' : L('需要連接', 'Needs connection', '연결 필요', '接続が必要')}</em>
              <span>{f.descs?.[lang] || f.desc}</span>
            </li>
          ))}
        </ul>
      </details>}
    </div>
  );
}
