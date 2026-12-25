import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Icons, Select } from './icons.jsx';
import { ModalDialog } from './Modals.jsx';
import { T } from './tr.mjs';

// 16 種音樂風格封面卡（純幾何向量封面，零外部相依，瞬間載入）
const STYLE_PRESETS = [
  { id: 'cinema',     mood: 'cinematic',  bpm: 84,  label: '電影鋼琴弦樂', cover: '/ace-covers/cinema.svg',     prompt: 'Cinematic emotional piano and warm string ensemble, gentle dynamic build, film score, 48kHz studio mix' },
  { id: 'jpop',       mood: 'vocal',      bpm: 138, label: '日系動漫流行', cover: '/ace-covers/jpop.svg',       prompt: 'Upbeat Japanese anime pop rock, sparkling electric guitar, bright piano arpeggios, clear energetic vibe, 48kHz studio master' },
  { id: 'cantopop',   mood: 'vocal',      bpm: 76,  label: '粵語流行抒情', cover: '/ace-covers/cantopop.svg',   prompt: 'Modern Cantonese pop ballad, expressive piano chords, soft synth pad, intimate vocal production, 48kHz mix' },
  { id: 'cyber',      mood: 'electronic', bpm: 124, label: '暗黑賽博電子', cover: '/ace-covers/cyber.svg',      prompt: 'Dark futuristic cyberpunk synthwave electronic music, punchy analog bassline, shimmering arpeggio synths, crisp four-on-the-floor beat, 124 BPM' },
  { id: 'lofi',       mood: 'commercial', bpm: 92,  label: 'Lo-Fi 咖啡節奏', cover: '/ace-covers/lofi.svg',     prompt: 'Warm cozy lo-fi hip hop beat, dusty Rhodes electric piano, mellow vinyl crackle, relaxed tempo, 92 BPM' },
  { id: 'epic',       mood: 'cinematic',  bpm: 112, label: '史詩預告鼓點', cover: '/ace-covers/epic.svg',       prompt: 'Epic trailer percussion, bold brass swells, tight rhythmic pulses, rising tension, commercial soundtrack' },
  { id: 'kpop',       mood: 'vocal',      bpm: 118, label: '韓系潮流舞曲', cover: '/ace-covers/kpop.svg',       prompt: 'Glossy modern K-pop dance pop, bouncy synth bass, crisp claps, catchy hook melody, polished studio mix, 118 BPM' },
  { id: 'citypop',    mood: 'vocal',      bpm: 110, label: '80s 復古 City Pop', cover: '/ace-covers/citypop.svg', prompt: 'Nostalgic 1980s Japanese City Pop, funky slap bass, lush electric piano, warm brass stabs, neon night drive mood' },
  { id: 'jazz',       mood: 'commercial', bpm: 96,  label: '深夜爵士酒廊', cover: '/ace-covers/jazz.svg',       prompt: 'Smooth late-night jazz trio, upright bass walking line, brushed snare, warm grand piano improvisation, lounge ambience' },
  { id: 'guofeng',    mood: 'cinematic',  bpm: 88,  label: '國風古箏煙雨', cover: '/ace-covers/guofeng.svg',    prompt: 'Modern cinematic Chinese instrumental, expressive guzheng and bamboo flute, subtle ambient strings, misty atmospheric reverb' },
  { id: 'rock',       mood: 'electronic', bpm: 132, label: '熱血搖滾電結他', cover: '/ace-covers/rock.svg',     prompt: 'High-energy alternative rock band, crunchy electric guitar riffs, driving bass, punchy live drums, anthemic chorus feel' },
  { id: 'tech',       mood: 'electronic', bpm: 120, label: '科技產品發布', cover: '/ace-covers/tech.svg',       prompt: 'Minimal sleek technology keynote background music, clean plucky arpeggios, crisp subtle beat, innovative optimistic mood' },
  { id: 'commercial', mood: 'commercial', bpm: 116, label: '陽光商業輕快', cover: '/ace-covers/commercial.svg', prompt: 'Bright upbeat commercial brand music, acoustic guitar strum, light hand claps, glockenspiel, positive friendly energy' },
  { id: 'ambient',    mood: 'cinematic',  bpm: 64,  label: '深空環境療癒', cover: '/ace-covers/ambient.svg',    prompt: 'Ethereal ambient space soundscape, drifting warm synth pads, delicate glass textures, calm meditative atmosphere' },
  { id: 'trap',       mood: 'electronic', bpm: 140, label: '重低音 Trap 節拍', cover: '/ace-covers/trap.svg',     prompt: 'Hard-hitting modern trap beat, deep 808 sub bass, crisp rolling hi-hats, dark melodic bell lead, 140 BPM' },
  { id: 'piano',      mood: 'commercial', bpm: 72,  label: '極簡獨奏鋼琴', cover: '/ace-covers/piano.svg',      prompt: 'Intimate solo felt piano piece, gentle minimal phrasing, soft room resonance, warm storytelling background music' },
];

const MOOD_TABS = [
  { id: 'all',        label: '全部' },
  { id: 'vocal',      label: '流行人聲' },
  { id: 'cinematic',  label: '電影氛圍' },
  { id: 'electronic', label: '電子節拍' },
  { id: 'commercial', label: '商業輕快' },
];

const LYRIC_TAGS = ['[Intro]', '[Verse]', '[Chorus]', '[Bridge]', '[Outro]'];
const DURATION_PRESETS = [
  { label: '15s', val: 15,  eta: '約 15–30 秒' },
  { label: '30s', val: 30,  eta: '約 20–45 秒' },
  { label: '45s', val: 45,  eta: '約 30–55 秒' },
  { label: '60s', val: 60,  eta: '約 40–70 秒' },
  { label: '120s', val: 120, eta: '約 1–2 分鐘' },
  { label: '自動', val: 0,   eta: '依結構決定' },
];

const LANGUAGES = [
  { value: 'auto', label: '自動偵測' },
  { value: 'yue',  label: '廣東話 (yue)' },
  { value: 'zh',   label: '國語／中文 (zh)' },
  { value: 'en',   label: '英文 (en)' },
  { value: 'ja',   label: '日文 (ja)' },
  { value: 'ko',   label: '韓文 (ko)' },
  { value: 'fr',   label: '法文 (fr)' },
  { value: 'es',   label: '西班牙文 (es)' },
  { value: 'de',   label: '德文 (de)' },
  { value: 'it',   label: '意大利文 (it)' },
];

const TIME_SIGS = [
  { value: '',  label: '自動拍號' },
  { value: '4', label: '4/4 拍' },
  { value: '3', label: '3/4 華爾滋' },
  { value: '6', label: '6/8 抒情搖擺' },
  { value: '5', label: '5/4 實驗節拍' },
];

const EXPORT_FORMATS = ['mp3', 'flac', 'wav', 'ogg', 'opus'];

const STEM_LABELS = {
  vocals: '人聲主唱',
  'vocals-sung': '純演唱人聲',
  drums: '鼓組節拍',
  bass: '低音貝斯',
  other: '樂器伴奏',
  instrumental: '純伴奏',
};

const STAGE_LABELS = {
  plan: '編曲規劃',
  abc: '撰寫 ABC 樂譜',
  music: '生成旋律 Token',
  first_window: '首段音訊串流預熱',
  dit: '高音質 DiT 合成',
  decoder: '48kHz 立體聲解碼',
};

const fmtSec = (s) => {
  const n = Math.max(0, Math.round(Number(s) || 0));
  const m = Math.floor(n / 60);
  const r = n % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
};

function guessCoverForCaption(text = '') {
  const low = String(text).toLowerCase();
  if (/anime|japanese|j-?pop|東京|日系/.test(low)) return '/ace-covers/jpop.svg';
  if (/canton|粵語|廣東/.test(low)) return '/ace-covers/cantopop.svg';
  if (/cyber|synth|electronic|club|edm|電子/.test(low)) return '/ace-covers/cyber.svg';
  if (/lo-?fi|coffee|cozy|vinyl|咖啡/.test(low)) return '/ace-covers/lofi.svg';
  if (/epic|trailer|brass|史詩|預告/.test(low)) return '/ace-covers/epic.svg';
  if (/k-?pop|韓/.test(low)) return '/ace-covers/kpop.svg';
  if (/city\s*pop|80s|retro/.test(low)) return '/ace-covers/citypop.svg';
  if (/jazz|lounge|爵士/.test(low)) return '/ace-covers/jazz.svg';
  if (/guzheng|chinese|oriental|古箏|國風/.test(low)) return '/ace-covers/guofeng.svg';
  if (/rock|guitar|搖滾/.test(low)) return '/ace-covers/rock.svg';
  if (/tech|keynote|product|科技/.test(low)) return '/ace-covers/tech.svg';
  if (/brand|commercial|upbeat|商業/.test(low)) return '/ace-covers/commercial.svg';
  if (/ambient|space|meditat|療癒|環境/.test(low)) return '/ace-covers/ambient.svg';
  if (/trap|808|hi-?hat/.test(low)) return '/ace-covers/trap.svg';
  if (/solo.*piano|felt piano|獨奏鋼琴/.test(low)) return '/ace-covers/piano.svg';
  return '/ace-covers/cinema.svg';
}

export function AceMusicStudio({
  curTime = 0,
  projectDuration = 0,
  onAddAudioToTimeline,
  onRefreshAudio,
  onNotice,
  onStatusChange,
}) {
  const [status, setStatus] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [expandedOpen, setExpandedOpen] = useState(false);
  const [waking, setWaking] = useState(false);
  const [autoFitTimeline, setAutoFitTimeline] = useState(true);
  const [renamingId, setRenamingId] = useState('');
  const [renameText, setRenameText] = useState('');

  // 4 modes in 0.4.0: instrumental | vocal | cover (ABC score + transpose) | plan (preview plan first)
  const [mode, setMode] = useState('instrumental');
  const [moodTab, setMoodTab] = useState('all');
  const [activePresetId, setActivePresetId] = useState('lofi');
  const [caption, setCaption] = useState(STYLE_PRESETS.find((x) => x.id === 'lofi').prompt);
  const [lyrics, setLyrics] = useState('');
  const [language, setLanguage] = useState('yue');
  const [duration, setDuration] = useState(30);

  // 0.4.0 ABC Score / Cover & Transpose state
  const [abcScore, setAbcScore] = useState('');
  const [scoreOctaves, setScoreOctaves] = useState(0);
  const [scoreSemitones, setScoreSemitones] = useState(0);
  const [extractingScoreId, setExtractingScoreId] = useState('');

  // 0.4.0 Plan preview & override state
  const [planDraft, setPlanDraft] = useState(null);
  const [planCaption, setPlanCaption] = useState('');
  const [planCaptionPrompt, setPlanCaptionPrompt] = useState(false);

  // Advanced 0.4.0 settings
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [bpm, setBpm] = useState('');
  const [keyscale, setKeyscale] = useState('');
  const [timesignature, setTimesignature] = useState('');
  const [seed, setSeed] = useState('');
  const [batchCount, setBatchCount] = useState(1);
  const [useAbc, setUseAbc] = useState(false);
  const [hissyfilter, setHissyfilter] = useState(0);
  const [dlFormat, setDlFormat] = useState('mp3');

  // Stems drawer per track
  const [stemsByTrack, setStemsByTrack] = useState({});
  const [openStemsId, setOpenStemsId] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [activeJob, setActiveJob] = useState(null);
  const [importingId, setImportingId] = useState('');
  const [playingKey, setPlayingKey] = useState('');
  const [playProgress, setPlayProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [brokenCovers, setBrokenCovers] = useState({});
  const [libSearch, setLibSearch] = useState('');

  const audioRef = useRef(null);
  const pollRef = useRef(null);
  const stemPollRef = useRef(null);
  const activeIdRef = useRef('');
  const jsonInputRef = useRef(null);

  const visiblePresets = useMemo(
    () => (moodTab === 'all' ? STYLE_PRESETS : STYLE_PRESETS.filter((p) => p.mood === moodTab)),
    [moodTab],
  );
  const etaHint = useMemo(() => {
    const hit = DURATION_PRESETS.find((d) => d.val === duration);
    if (hit) return hit.eta;
    if (duration <= 25) return '約 15–30 秒';
    if (duration <= 50) return '約 30–55 秒';
    if (duration <= 90) return '約 45–80 秒';
    return '約 1.5–3 分鐘';
  }, [duration]);

  const filteredSessions = useMemo(() => {
    const q = libSearch.trim().toLowerCase();
    if (!q) return sessions;
    return sessions.filter((s) => `${s.title} ${s.caption} ${s.lyrics || ''} ${s.keyscale || ''}`.toLowerCase().includes(q));
  }, [sessions, libSearch]);

  const fetchStatusAndList = async () => {
    try {
      const [stRes, listRes] = await Promise.all([
        fetch('/api/ace-music/status').then((r) => r.json()).catch(() => ({ ok: false, offline: true })),
        fetch('/api/ace-music/sessions?limit=36').then((r) => r.json()).catch(() => ({ sessions: [] })),
      ]);
      setStatus(stRes);
      onStatusChange?.(stRes);
      if (Array.isArray(listRes?.sessions)) setSessions(listRes.sessions);
    } catch {
      const off = { ok: false, offline: true, readiness: 'offline' };
      setStatus(off);
      onStatusChange?.(off);
    }
  };

  useEffect(() => {
    void fetchStatusAndList();
    const timer = setInterval(fetchStatusAndList, 10000);
    const onFocus = () => { void fetchStatusAndList(); };
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      if (pollRef.current) clearInterval(pollRef.current);
      if (stemPollRef.current) clearInterval(stemPollRef.current);
      if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
    };
  }, []);

  // 預熱中自動高頻輕量輪詢，一旦 GPU 模型載入完成即自動轉為綠燈「已就緒 v0.4.0」
  useEffect(() => {
    if (!waking && status?.readiness !== 'warming') return undefined;
    const fast = setInterval(() => {
      if (!document.hidden) void fetchStatusAndList();
    }, 3200);
    return () => clearInterval(fast);
  }, [waking, status?.readiness]);

  const stopPolling = () => {
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
    activeIdRef.current = '';
  };

  const handleWakeEngine = async () => {
    setWaking(true);
    setErrorMsg('');
    try {
      const r = await fetch('/api/ace-music/wake', { method: 'POST' }).then((x) => x.json());
      await fetchStatusAndList();
      if (r?.ok) onNotice?.('ACE Music V1 Flash 0.4 引擎已喚醒就緒');
      else setErrorMsg(r?.error || '喚醒音樂引擎失敗');
      return r;
    } catch (e) {
      setErrorMsg(e?.message || '無法連線喚醒音樂引擎');
      return null;
    } finally {
      setWaking(false);
    }
  };

  // 彈出原生 ACE Music V1 Flash 0.4 獨立視窗（含 Spin 連續電台、鋼琴捲簾樂譜、39 款封面與 41 款 MV 視覺）
  const handlePopoutNativeWindow = async () => {
    const popup = window.open('about:blank', 'altercut_ace_flash_040', 'popup,width=1380,height=880,resizable=yes,scrollbars=yes');
    if (!popup) {
      onNotice?.('瀏覽器阻擋了彈出視窗，請允許本頁開啟彈出視窗');
      return;
    }
    const targetUrl = status?.webUiUrl || 'http://127.0.0.1:23765';
    if (status?.sleeping || status?.readiness === 'offline' || status?.readiness === 'sleeping') {
      popup.document.write('<!doctype html><meta charset="utf-8"><title>ACE Music V1 Flash 0.4</title><style>body{margin:0;height:100vh;display:grid;place-items:center;background:#0f1117;color:#f4f4f5;font:500 15px/1.6 -apple-system,BlinkMacSystemFont,"Noto Sans TC",sans-serif;text-align:center}p{opacity:.7;font-size:13px}</style><div><strong>正在喚醒 ACE Music V1 Flash 0.4 GPU 引擎…</strong><p>就緒後將自動載入完整工作台（Spin 連續新歌 · 樂譜 · 分軌 · MV 視覺）</p></div>');
      const woken = await handleWakeEngine();
      popup.location.href = woken?.webUiUrl || targetUrl;
    } else {
      popup.location.href = targetUrl;
    }
    popup.focus();
  };

  const watchSession = (sid, { isPlanPreview = false } = {}) => {
    stopPolling();
    activeIdRef.current = sid;
    const tick = async () => {
      if (activeIdRef.current !== sid) return;
      try {
        const [s, ev] = await Promise.all([
          fetch(`/api/ace-music/sessions/${encodeURIComponent(sid)}`).then((r) => r.json()),
          fetch(`/api/ace-music/sessions/${encodeURIComponent(sid)}/events?since=0`).then((r) => r.json()).catch(() => null),
        ]);
        const st = s?.status || s?.session?.status || '';
        const evList = Array.isArray(ev?.events) ? ev.events : [];
        const lastProgEv = [...evList].reverse().find((x) => typeof x?.progress === 'number' || x?.stage);
        const metaEv = [...evList].reverse().find((x) => x?.type === 'metadata' || x?.metadata || x?.plan);
        const prog = typeof s?.progress === 'number' ? s.progress : (lastProgEv?.progress ?? (s?.session?.progress || 0));
        const stage = s?.stage || lastProgEv?.stage || s?.session?.stage || '';
        setActiveJob({ id: sid, status: st, progress: prog, stage, elapsed: s?.elapsed_seconds || 0, error: s?.error || '' });

        if (['complete', 'completed', 'done'].includes(st)) {
          stopPolling();
          setSubmitting(false);
          if (isPlanPreview) {
            const cond = metaEv?.metadata?.condition || metaEv?.plan || s?.options || {};
            const resolvedDesc = cond.caption || cond.description || s?.options?.plan_caption || caption;
            setPlanDraft({
              id: sid,
              seed: s?.options?.seed ?? cond.seed ?? '',
              bpm: cond.bpm ?? s?.options?.bpm ?? '',
              keyscale: cond.keyscale ?? s?.options?.keyscale ?? '',
              timesignature: cond.timesignature ?? s?.options?.timesignature ?? '',
              duration: cond.duration ?? s?.options?.duration ?? duration,
            });
            setPlanCaption(resolvedDesc);
            if (cond.bpm) setBpm(String(cond.bpm));
            if (cond.keyscale) setKeyscale(String(cond.keyscale));
            if (cond.timesignature) setTimesignature(String(cond.timesignature));
            if (s?.options?.seed !== undefined) setSeed(String(s.options.seed));
            onNotice?.('編曲規劃已生成，可直接微調描述／調性／BPM 後正式合成音訊');
          } else {
            onNotice?.('AI 音樂已生成完成，可直接試聽、分軌或加入時間軸');
          }
          await fetchStatusAndList();
        } else if (['failed', 'error', 'stopped'].includes(st)) {
          stopPolling();
          setSubmitting(false);
          setErrorMsg(s?.error || (st === 'stopped' ? '已停止生成（已保留目前進度）' : '生成失敗，請重試'));
          await fetchStatusAndList();
        }
      } catch {}
    };
    void tick();
    pollRef.current = setInterval(tick, 1800);
  };

  const handleGenerate = async ({ forcePlanOnly = false, renderFromPlan = false } = {}) => {
    if (!caption.trim() && !(mode === 'cover' && abcScore.trim())) {
      setErrorMsg('請先輸入風格描述或貼上 ABC 樂譜');
      return;
    }
    setErrorMsg('');
    setSubmitting(true);
    const isPlanOnly = forcePlanOnly || (mode === 'plan' && !renderFromPlan);
    try {
      const payload = {
        caption: caption.trim(),
        instrumental: mode === 'instrumental',
        lyrics: (mode === 'vocal' || mode === 'cover' || mode === 'plan') ? lyrics : '',
        language: mode === 'instrumental' ? 'auto' : language,
        duration: Number(duration) || 0,
        planOnly: isPlanOnly,
        ...(mode === 'cover' && abcScore.trim() ? {
          score: abcScore.trim(),
          scoreOctaves: Number(scoreOctaves) || 0,
          scoreSemitones: Number(scoreSemitones) || 0,
        } : {}),
        ...(renderFromPlan && planCaption.trim() ? {
          planCaption: planCaption.trim(),
          planCaptionPrompt,
        } : {}),
        ...(bpm ? { bpm: Number(bpm) } : {}),
        ...(keyscale.trim() ? { keyscale: keyscale.trim() } : {}),
        ...(timesignature ? { timesignature: Number(timesignature) } : {}),
        ...(seed !== '' ? { seed: Number(seed) } : {}),
        ...(!isPlanOnly && batchCount > 1 ? { batch: batchCount } : {}),
        ...(!isPlanOnly && hissyfilter > 0 ? { hissyfilter: hissyfilter / 100 } : {}),
        abc: mode === 'cover' ? false : useAbc,
      };
      const res = await fetch('/api/ace-music/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).then((r) => r.json());
      const sid = res?.id || res?.session?.id;
      if (!sid) {
        setSubmitting(false);
        setErrorMsg(res?.error || '無法建立音樂生成任務');
        return;
      }
      setActiveJob({ id: sid, status: 'running', stage: 'plan', progress: 0.06 });
      watchSession(sid, { isPlanPreview: isPlanOnly });
    } catch (e) {
      setSubmitting(false);
      setErrorMsg(e?.message || '音樂服務暫時無法連線');
    }
  };

  const handleJobAction = async (action) => {
    const sid = activeJob?.id;
    if (!sid) return;
    await fetch(`/api/ace-music/sessions/${encodeURIComponent(sid)}/${action}`, { method: 'POST' }).catch(() => {});
    if (action === 'stop') {
      stopPolling();
      setSubmitting(false);
      setActiveJob(null);
    } else if (action === 'pause') {
      setActiveJob((prev) => (prev ? { ...prev, status: 'paused' } : prev));
    } else if (action === 'resume') {
      setActiveJob((prev) => (prev ? { ...prev, status: 'running' } : prev));
    }
    await fetchStatusAndList();
  };

  const handleTogglePlayUrl = (key, url) => {
    if (playingKey === key && audioRef.current) {
      audioRef.current.pause();
      setPlayingKey('');
      return;
    }
    if (audioRef.current) audioRef.current.pause();
    const el = new Audio(url);
    audioRef.current = el;
    setPlayingKey(key);
    setPlayProgress(0);
    el.ontimeupdate = () => { if (el.duration > 0) setPlayProgress((el.currentTime / el.duration) * 100); };
    el.onended = () => { if (audioRef.current === el) { setPlayingKey(''); setPlayProgress(0); } };
    el.onerror = () => { if (audioRef.current === el) { setPlayingKey(''); onNotice?.('未能播放音訊，請稍後再試'); } };
    el.play().catch(() => { if (audioRef.current === el) setPlayingKey(''); });
  };

  const handleSaveRename = async (s) => {
    const clean = renameText.trim();
    if (!clean) { setRenamingId(''); return; }
    try {
      const r = await fetch(`/api/ace-music/sessions/${encodeURIComponent(s.id)}/rename`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: clean }),
      }).then((x) => x.json());
      if (r?.ok) {
        setSessions((prev) => prev.map((it) => (it.id === s.id ? { ...it, title: r.title, customTitle: true } : it)));
        onNotice?.(`已更新作品名稱：${r.title}`);
      }
    } catch {}
    setRenamingId('');
  };

  const handleImportToTimeline = async (s, stemName = '') => {
    const busyKey = stemName ? `${s.id}:${stemName}` : s.id;
    setImportingId(busyKey);
    try {
      const res = await fetch(`/api/ace-music/sessions/${encodeURIComponent(s.id)}/import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: s.title || s.caption?.slice(0, 28) || 'AI 生成音樂',
          ...(stemName ? { stemName } : {}),
        }),
      }).then((r) => r.json());
      if (res?.ok && res.item) {
        await onRefreshAudio?.();
        const rawDur = Number(res.item.duration || s.duration || 15);
        const remaining = Number(projectDuration || 0) - Number(curTime || 0);
        const shouldTrim = autoFitTimeline && remaining >= 2 && rawDur > remaining + 0.3;
        const targetDur = shouldTrim ? Number(remaining.toFixed(2)) : rawDur;
        const targetFadeOut = shouldTrim ? Number(Math.min(1.5, Math.max(0.4, remaining * 0.25)).toFixed(2)) : 0.08;
        onAddAudioToTimeline?.({
          kind: 'sfx',
          presetId: res.item.id,
          label: res.item.name,
          audioUrl: res.item.url,
          filename: res.item.filename,
          duration: targetDur,
          ...(shouldTrim ? { fadeOut: targetFadeOut } : {}),
        }, curTime);
        onNotice?.(shouldTrim
          ? `已加入時間軸並自動裁齊片尾（${targetDur}s · 結尾 ${targetFadeOut}s 淡出）：${res.item.name}`
          : `已加入時間軸：${res.item.name}`);
      } else {
        onNotice?.(res?.error || '匯入素材庫失敗');
      }
    } finally {
      setImportingId('');
    }
  };

  const handleExtractScore = async (s) => {
    setExtractingScoreId(s.id);
    try {
      const res = await fetch(`/api/ace-music/sessions/${encodeURIComponent(s.id)}/score`, { method: 'POST' }).then((r) => r.json());
      if (res?.ok && res.abc) {
        setAbcScore(res.abc);
        setMode('cover');
        if (s.caption) setCaption(s.caption);
        if (s.lyrics) setLyrics(s.lyrics);
        onNotice?.('已提取 ABC 樂譜並載入「樂譜翻唱」，可直接升降八度或轉調重唱');
      } else {
        onNotice?.(res?.error || '此作品暫無可提取的 ABC 樂譜');
      }
    } catch {
      onNotice?.('提取樂譜失敗');
    } finally {
      setExtractingScoreId('');
    }
  };

  const handleToggleStems = async (s) => {
    if (openStemsId === s.id) {
      setOpenStemsId('');
      return;
    }
    setOpenStemsId(s.id);
    const loadStems = async () => {
      const r = await fetch(`/api/ace-music/sessions/${encodeURIComponent(s.id)}/stems`).then((x) => x.json()).catch(() => null);
      if (r) setStemsByTrack((prev) => ({ ...prev, [s.id]: r }));
      return r;
    };
    const cur = await loadStems();
    if (!cur?.stems?.length && cur?.status !== 'running') {
      await fetch(`/api/ace-music/sessions/${encodeURIComponent(s.id)}/stems`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      }).catch(() => {});
      await loadStems();
    }
    if (stemPollRef.current) clearInterval(stemPollRef.current);
    stemPollRef.current = setInterval(async () => {
      const latest = await loadStems();
      if (!latest || (latest.status !== 'running' && !latest.job?.progress)) {
        clearInterval(stemPollRef.current);
        stemPollRef.current = null;
      }
    }, 2200);
  };

  const handleRetake = async (s) => {
    setSubmitting(true);
    try {
      const res = await fetch(`/api/ace-music/sessions/${encodeURIComponent(s.id)}/retake`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      }).then((r) => r.json());
      const nid = res?.id || res?.session?.id;
      if (nid) watchSession(nid);
      else setSubmitting(false);
    } catch { setSubmitting(false); }
  };

  const handleDelete = async (s) => {
    if (playingKey.startsWith(s.id) && audioRef.current) { audioRef.current.pause(); setPlayingKey(''); }
    await fetch(`/api/ace-music/sessions/${encodeURIComponent(s.id)}/delete`, { method: 'POST' }).catch(() => {});
    await fetchStatusAndList();
  };

  // Export / Import 0.4.0 compatible `acemusic-generation-inputs` JSON recipe
  const handleExportRecipeJson = () => {
    const resolvedSeed = seed !== '' ? Number(seed) : Math.floor(Math.random() * 2147483647);
    if (seed === '') setSeed(String(resolvedSeed));
    const doc = {
      format: 'acemusic-generation-inputs',
      version: 1,
      options: {
        caption: caption.trim(),
        ...(lyrics.trim() ? { lyrics: lyrics.trim() } : {}),
        ...(language && language !== 'auto' ? { language } : {}),
        ...(duration > 0 ? { duration: Number(duration) } : {}),
        ...(bpm ? { bpm: Number(bpm) } : {}),
        ...(keyscale.trim() ? { keyscale: keyscale.trim() } : {}),
        ...(timesignature ? { timesignature: Number(timesignature) } : {}),
        ...(planCaption.trim() ? { plan_caption: planCaption.trim(), plan_caption_prompt: planCaptionPrompt } : {}),
        abc: Boolean(useAbc),
        seed: resolvedSeed,
      },
      runtime: { model: 'flash', precision: status?.flashPrecision || '4-bit' },
    };
    const blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ace-music-recipe-${resolvedSeed}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  const handleImportRecipeJson = async (ev) => {
    const file = ev.target.files?.[0];
    ev.target.value = '';
    if (!file) return;
    try {
      if (file.size > 65536) throw new Error('配方 JSON 不可超過 64 KB');
      const doc = JSON.parse(await file.text());
      const opt = doc?.options || doc;
      if (typeof opt?.caption === 'string') setCaption(opt.caption);
      if (typeof opt?.lyrics === 'string') {
        setLyrics(opt.lyrics);
        if (opt.lyrics.trim() && mode === 'instrumental') setMode('vocal');
      }
      if (opt?.language) setLanguage(String(opt.language));
      if (opt?.duration !== undefined) setDuration(Number(opt.duration) || 0);
      if (opt?.bpm !== undefined) setBpm(String(opt.bpm || ''));
      if (opt?.keyscale !== undefined) setKeyscale(String(opt.keyscale || ''));
      if (opt?.timesignature !== undefined) setTimesignature(String(opt.timesignature || ''));
      if (opt?.seed !== undefined) setSeed(String(opt.seed));
      if (opt?.abc !== undefined) setUseAbc(Boolean(opt.abc));
      if (opt?.plan_caption) {
        setPlanCaption(String(opt.plan_caption));
        setPlanCaptionPrompt(Boolean(opt.plan_caption_prompt));
      }
      onNotice?.('已載入 ACE Music 創作配方');
    } catch (e) {
      setErrorMsg(e?.message || '配方 JSON 格式不符');
    }
  };

  const isSleeping = Boolean(status?.sleeping || status?.readiness === 'sleeping');
  const readiness = status?.offline && !isSleeping ? 'offline' : (isSleeping ? 'sleeping' : (status?.readiness || 'warming'));
  const badgeClass = readiness === 'ready'
    ? (status?.busy ? 'is-busy' : 'is-ready')
    : (readiness === 'warming' || readiness === 'sleeping') ? 'is-warming' : 'is-offline';
  const badgeText = readiness === 'ready'
    ? (status?.busy ? '生成中' : `已就緒 v${status?.version || '0.4.0'}`)
    : readiness === 'sleeping'
      ? '按需待命 (0 GB)'
      : readiness === 'warming'
        ? '預熱中'
        : '未連線';

  const renderCreationControls = (inModal = false) => (
    <div className="ac-ace-card">
      <div className="ac-ace-seg is-four" role="tablist" aria-label="創作模式">
        <button type="button" className={`ac-ace-seg-btn ${mode === 'instrumental' ? 'active' : ''}`} onClick={() => setMode('instrumental')}>純音樂</button>
        <button type="button" className={`ac-ace-seg-btn ${mode === 'vocal' ? 'active' : ''}`} onClick={() => setMode('vocal')}>人聲歌曲</button>
        <button type="button" className={`ac-ace-seg-btn ${mode === 'cover' ? 'active' : ''}`} onClick={() => setMode('cover')}>樂譜翻唱</button>
        <button type="button" className={`ac-ace-seg-btn ${mode === 'plan' ? 'active' : ''}`} onClick={() => setMode('plan')}>編曲預覽</button>
      </div>

      <div className="ac-ace-field">
        <div className="ac-ace-row-between">
          <span className="ac-ace-label">選擇風格封面</span>
          <span className="ac-ace-val">{visiblePresets.length} / {STYLE_PRESETS.length} 款</span>
        </div>
        <div className="ac-ace-chips" role="tablist" aria-label="風格分類">
          {MOOD_TABS.map((mt) => {
            const cnt = mt.id === 'all' ? STYLE_PRESETS.length : STYLE_PRESETS.filter((p) => p.mood === mt.id).length;
            return (
              <button
                key={mt.id}
                type="button"
                className={`ac-ace-chip ${moodTab === mt.id ? 'active' : ''}`}
                onClick={() => setMoodTab(mt.id)}
              >
                {mt.label} <span className="ac-cnt-num">{cnt}</span>
              </button>
            );
          })}
        </div>
        <div className={`ac-ace-cover-grid ${inModal ? 'is-modal-grid' : ''}`}>
          {visiblePresets.map((pr) => (
            <button
              key={pr.id}
              type="button"
              className={`ac-ace-cover-card ${activePresetId === pr.id ? 'active' : ''}`}
              aria-pressed={activePresetId === pr.id}
              onClick={() => { setActivePresetId(pr.id); setCaption(pr.prompt); setBpm(String(pr.bpm)); }}
            >
              <img src={pr.cover} alt={pr.label} loading="lazy" />
              <span className="ac-ace-cover-meta">
                <strong>{pr.label}</strong>
                <small>{pr.bpm} BPM</small>
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="ac-ace-field">
        <div className="ac-ace-row-between">
          <label className="ac-ace-label" htmlFor={inModal ? 'ace-caption-modal' : 'ace-caption-input'}>風格與配器描述</label>
          <div className="ac-ace-mini-tools">
            <button type="button" className="ac-ace-tag-btn" onClick={handleExportRecipeJson} title="匯出 0.4.0 JSON 配方">匯出 JSON</button>
            <button type="button" className="ac-ace-tag-btn" onClick={() => jsonInputRef.current?.click()} title="匯入 0.4.0 JSON 配方">匯入 JSON</button>
            <input ref={jsonInputRef} type="file" accept=".json,application/json" hidden onChange={handleImportRecipeJson} />
          </div>
        </div>
        <textarea
          id={inModal ? 'ace-caption-modal' : 'ace-caption-input'}
          className="ac-ace-caption"
          rows={inModal ? 3 : 2}
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="例如：溫暖電影感鋼琴與弦樂，節奏緩慢遞進，48kHz 錄音室混音"
        />
      </div>

      {mode === 'cover' && (
        <div className="ac-ace-vocal-box">
          <div className="ac-ace-row-between">
            <span className="ac-ace-label">ABC 樂譜與移調翻唱（可從下方作品一鍵提取）</span>
            <span className="ac-ace-val">
              {scoreOctaves ? `${scoreOctaves > 0 ? '+' : ''}${scoreOctaves} 八度 ` : ''}
              {scoreSemitones ? `${scoreSemitones > 0 ? '+' : ''}${scoreSemitones} 半音` : (!scoreOctaves ? '原調' : '')}
            </span>
          </div>
          <textarea
            className="ac-ace-lyrics is-mono"
            rows={inModal ? 5 : 4}
            value={abcScore}
            onChange={(e) => setAbcScore(e.target.value)}
            placeholder={'X:1\nT:Theme\nM:4/4\nL:1/8\nQ:1/4=96\nK:C\n"C"C2 E2 G4 | "Am"A2 G2 E4 |'}
          />
          <div className="ac-ace-adv-grid is-two">
            <label className="ac-ace-field">
              <span className="ac-ace-label">人聲八度 (-2 至 +2，男女聲互換)</span>
              <input type="number" min="-2" max="2" step="1" value={scoreOctaves} onChange={(e) => setScoreOctaves(Number(e.target.value) || 0)} />
            </label>
            <label className="ac-ace-field">
              <span className="ac-ace-label">全曲半音轉調 (-12 至 +12)</span>
              <input type="number" min="-12" max="12" step="1" value={scoreSemitones} onChange={(e) => setScoreSemitones(Number(e.target.value) || 0)} />
            </label>
          </div>
        </div>
      )}

      {mode === 'plan' && (
        <div className="ac-ace-vocal-box">
          <div className="ac-ace-row-between">
            <span className="ac-ace-label">Flash 編曲規劃預覽（先寫編曲藍圖，確認後再合成音訊）</span>
            {planDraft && <span className="ac-ace-pill">已就緒 · Seed {planDraft.seed}</span>}
          </div>
          <textarea
            className="ac-ace-caption"
            rows={3}
            value={planCaption}
            onChange={(e) => setPlanCaption(e.target.value)}
            placeholder="按下方「預覽編曲規劃」後，AI 的完整配器與段落規劃會顯示於此供你微調…"
          />
          <label className="ac-ace-check">
            <input type="checkbox" checked={planCaptionPrompt} onChange={(e) => setPlanCaptionPrompt(e.target.checked)} />
            <span>強制旋律與樂譜階段一併採用上方微調後的規劃描述</span>
          </label>
        </div>
      )}

      {(mode === 'vocal' || mode === 'cover' || mode === 'plan') && (
        <div className="ac-ace-vocal-box">
          <div className="ac-ace-row-between">
            <span className="ac-ace-label">歌詞與演唱語言（留空即純器樂）</span>
            <div className="ac-ace-lang-wrap">
              <Select ariaLabel="演唱語言" value={language} onChange={(e) => setLanguage(e.target.value)}>
                {LANGUAGES.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
              </Select>
            </div>
          </div>
          <div className="ac-ace-chips">
            {LYRIC_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                className="ac-ace-tag-btn"
                onClick={() => setLyrics((prev) => `${prev}${prev && !prev.endsWith('\n') ? '\n' : ''}${tag}\n`)}
              >
                {tag}
              </button>
            ))}
          </div>
          <textarea
            className="ac-ace-lyrics"
            rows={inModal ? 5 : 3}
            value={lyrics}
            onChange={(e) => setLyrics(e.target.value)}
            placeholder={'[Verse]\n霓虹映照街角夜色…\n[Chorus]\n讓節奏帶走所有疲憊…'}
          />
        </div>
      )}

      <div className="ac-ace-dur-box">
        <div className="ac-ace-row-between">
          <span className="ac-ace-label">歌曲長度</span>
          <span className="ac-ace-val">{duration > 0 ? `${duration} 秒 (${fmtSec(duration)}) · ${etaHint}` : `自動長度 · ${etaHint}`}</span>
        </div>
        <div className="ac-ace-chips">
          {DURATION_PRESETS.map((dp) => (
            <button
              key={dp.label}
              type="button"
              className={`ac-ace-chip ${Number(duration) === dp.val ? 'active' : ''}`}
              onClick={() => setDuration(dp.val)}
            >
              {dp.label}
            </button>
          ))}
        </div>
        <input
          type="range"
          className="ac-ace-slider"
          min="10"
          max="300"
          step="5"
          aria-label="歌曲長度滑桿"
          value={duration || 30}
          onChange={(e) => setDuration(Number(e.target.value))}
        />
      </div>

      <button type="button" className="ac-ace-adv-toggle" onClick={() => setShowAdvanced((v) => !v)}>
        <span>進階控制（BPM、調性、拍號、批量、樂譜規劃）</span>
        {showAdvanced || inModal ? <Icons.ChevronUp size={14} /> : <Icons.ChevronDown size={14} />}
      </button>

      {(showAdvanced || inModal) && (
        <div className="ac-ace-field">
          <div className="ac-ace-adv-grid">
            <label className="ac-ace-field">
              <span className="ac-ace-label">BPM</span>
              <input type="number" min="40" max="240" placeholder="自動" value={bpm} onChange={(e) => setBpm(e.target.value)} />
            </label>
            <label className="ac-ace-field">
              <span className="ac-ace-label">調性</span>
              <input type="text" placeholder="C major" value={keyscale} onChange={(e) => setKeyscale(e.target.value)} />
            </label>
            <label className="ac-ace-field">
              <span className="ac-ace-label">拍號</span>
              <Select ariaLabel="拍號" value={timesignature} onChange={(e) => setTimesignature(e.target.value)}>
                {TIME_SIGS.map((ts) => <option key={ts.value || 'auto'} value={ts.value}>{ts.label}</option>)}
              </Select>
            </label>
            <label className="ac-ace-field">
              <span className="ac-ace-label">種子</span>
              <input type="number" placeholder="隨機" value={seed} onChange={(e) => setSeed(e.target.value)} />
            </label>
            <label className="ac-ace-field">
              <span className="ac-ace-label">批量首數</span>
              <Select ariaLabel="批量首數" value={String(batchCount)} onChange={(e) => setBatchCount(Number(e.target.value) || 1)}>
                {[1, 2, 3, 4].map((n) => <option key={n} value={String(n)}>{n} 首</option>)}
              </Select>
            </label>
            <label className="ac-ace-field">
              <span className="ac-ace-label">下載格式</span>
              <Select ariaLabel="下載格式" value={dlFormat} onChange={(e) => setDlFormat(e.target.value)}>
                {EXPORT_FORMATS.map((f) => <option key={f} value={f}>{f.toUpperCase()}</option>)}
              </Select>
            </label>
          </div>
          {status?.hissyfilterSupported && (
            <div className="ac-ace-field">
              <div className="ac-ace-row-between">
                <span className="ac-ace-label">高頻尾音淨化 (Hissyfilter)</span>
                <span className="ac-ace-val">{hissyfilter}%</span>
              </div>
              <input type="range" className="ac-ace-slider" min="0" max="100" step="5" value={hissyfilter} onChange={(e) => setHissyfilter(Number(e.target.value))} />
            </div>
          )}
          {mode !== 'cover' && (
            <label className="ac-ace-check">
              <input type="checkbox" checked={useAbc} onChange={(e) => setUseAbc(e.target.checked)} />
              <span>先撰寫 ABC 樂譜再合成音訊（段落結構與和弦更穩定）</span>
            </label>
          )}
        </div>
      )}

      {errorMsg && <div className="ac-ace-error" role="alert">{errorMsg}</div>}

      <div className="ac-ace-submit-row">
        {mode === 'plan' ? (
          <>
            <button
              type="button"
              className="ac-secondary-btn ac-ace-go"
              disabled={submitting || readiness === 'offline'}
              onClick={() => handleGenerate({ forcePlanOnly: true })}
            >
              <Icons.FileCode size={14} />
              <span>{submitting ? '規劃中…' : '1. 預覽編曲規劃'}</span>
            </button>
            <button
              type="button"
              className="ac-primary-btn ac-ace-go"
              disabled={submitting || readiness === 'offline'}
              onClick={() => handleGenerate({ renderFromPlan: true })}
            >
              <Icons.MusicPlus size={15} />
              <span>2. 按規劃合成音樂</span>
            </button>
          </>
        ) : (
          <button
            type="button"
            className="ac-primary-btn ac-ace-go"
            disabled={submitting || readiness === 'offline'}
            onClick={() => handleGenerate()}
          >
            <Icons.MusicPlus size={15} />
            <span>{submitting ? '正在創作中…' : (mode === 'cover' ? '按樂譜合成翻唱／改編' : '開始創作音樂')}</span>
          </button>
        )}
        {submitting && activeJob?.id && (
          <>
            {activeJob.status === 'paused' ? (
              <button type="button" className="ac-secondary-btn sm" onClick={() => handleJobAction('resume')}>繼續</button>
            ) : (
              <button type="button" className="ac-secondary-btn sm" onClick={() => handleJobAction('pause')}>暫停</button>
            )}
            <button type="button" className="ac-secondary-btn sm" onClick={() => handleJobAction('stop')}>停止</button>
          </>
        )}
      </div>
    </div>
  );

  const renderLibraryColumn = () => (
    <div className="ac-ace-lib-col">
      {activeJob && (
        <div className="ac-ace-progress" role="status">
          <div className="ac-ace-row-between">
            <strong>{activeJob.status === 'paused' ? '已暫停生成' : (STAGE_LABELS[activeJob.stage] || '正在生成 48kHz 音訊')}</strong>
            <span>{Math.round((activeJob.progress || 0) * 100)}%</span>
          </div>
          <div className="ac-ace-bar">
            <div className="ac-ace-bar-fill" style={{ width: `${Math.max(6, Math.round((activeJob.progress || 0) * 100))}%` }} />
          </div>
        </div>
      )}

      <div className="ac-ace-lib-head">
        <span>作品庫 <span className="ac-cnt-num">{filteredSessions.length}</span></span>
        <div className="ac-ace-lib-tools">
          <label
            className="ac-ace-fit-chip"
            data-ace-autofit="1"
            title={`加入時間軸時自動對齊片尾並加 1.5 秒淡出${projectDuration > 0 ? `（目前片長 ${fmtSec(projectDuration)}）` : ''}`}
          >
            <input type="checkbox" checked={autoFitTimeline} onChange={(e) => setAutoFitTimeline(e.target.checked)} />
            <span>裁齊片尾</span>
          </label>
          <input
            type="search"
            className="ac-ace-search-in"
            placeholder="搜尋…"
            aria-label="搜尋已生成音樂"
            value={libSearch}
            onChange={(e) => setLibSearch(e.target.value)}
          />
          <button type="button" className="ac-icon-btn sm" aria-label="重新整理音樂庫" title="重新整理音樂庫" onClick={fetchStatusAndList}>
            <Icons.RotateCcw size={13} />
          </button>
        </div>
      </div>

      <div className="ac-ace-list">
        {!filteredSessions.length && (
          <div className="ac-ace-empty">
            {isSleeping
              ? '0 GB 省電待命 · 按「開始創作」或「喚醒引擎」即啟動'
              : '尚未有作品'}
          </div>
        )}
        {filteredSessions.map((s) => {
          const isDone = ['complete', 'completed', 'done'].includes(s.status) && !s.musicOnlyPlan;
          const fallbackCover = guessCoverForCaption(s.caption || s.title);
          const coverSrc = (!brokenCovers[s.id] && s.coverUrl) ? s.coverUrl : fallbackCover;
          const isPlaying = playingKey === s.id;
          const stemInfo = stemsByTrack[s.id];
          const dlHref = s.formats?.[dlFormat] || `${s.audioUrl}?download=1`;
          return (
            <div key={s.id} className="ac-ace-track">
              <div className="ac-ace-track-top">
                <div className="ac-ace-album-btn-wrap">
                  <img
                    className="ac-ace-album-art"
                    src={coverSrc}
                    alt=""
                    loading="lazy"
                    onError={() => setBrokenCovers((prev) => ({ ...prev, [s.id]: true }))}
                  />
                  <button
                    type="button"
                    className="ac-ace-play-overlay"
                    disabled={!isDone}
                    aria-label={isPlaying ? '暫停試聽' : '播放試聽'}
                    onClick={() => handleTogglePlayUrl(s.id, s.audioUrl)}
                  >
                    {isPlaying ? <Icons.Pause size={14} /> : <Icons.Play size={14} />}
                  </button>
                </div>
                <div className="ac-ace-track-meta">
                  {renamingId === s.id ? (
                    <div className="ac-ace-rename-row">
                      <input
                        type="text"
                        className="ac-ace-rename-in"
                        aria-label="修改作品名稱"
                        value={renameText}
                        autoFocus
                        onChange={(e) => setRenameText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') void handleSaveRename(s);
                          if (e.key === 'Escape') setRenamingId('');
                        }}
                      />
                      <button type="button" className="ac-icon-btn sm" aria-label="儲存名稱" onClick={() => void handleSaveRename(s)}>
                        <Icons.Check size={13} />
                      </button>
                      <button type="button" className="ac-icon-btn sm" aria-label="取消改名" onClick={() => setRenamingId('')}>
                        <Icons.Close size={13} />
                      </button>
                    </div>
                  ) : (
                    <div className="ac-ace-row-between" style={{ gap: 6 }}>
                      <strong title={s.title || s.caption} style={{ flex: 1, minWidth: 0 }}>{s.title || s.caption?.slice(0, 32) || '未命名作品'}</strong>
                      <button
                        type="button"
                        className="ac-icon-btn xs"
                        data-ace-rename={s.id}
                        aria-label="重新命名作品"
                        title="重新命名作品"
                        onClick={() => { setRenamingId(s.id); setRenameText(s.title || s.caption?.slice(0, 32) || ''); }}
                      >
                        <Icons.Captions size={12} />
                      </button>
                    </div>
                  )}
                  <span className="ac-ace-track-tags">
                    <em className="ac-ace-pill">{s.musicOnlyPlan ? '編曲規劃' : (s.lyrics ? '人聲' : '純音樂')}</em>
                    {!s.musicOnlyPlan && <span>{fmtSec(s.duration)}</span>}
                    {s.bpm ? <span>{s.bpm} BPM</span> : null}
                    {s.keyscale ? <span>{s.keyscale}</span> : null}
                  </span>
                  {isPlaying && (
                    <div className="ac-ace-bar is-thin">
                      <div className="ac-ace-bar-fill" style={{ width: `${playProgress}%` }} />
                    </div>
                  )}
                </div>
              </div>
              <div className="ac-ace-track-actions">
                <button
                  type="button"
                  className="ac-primary-btn sm"
                  disabled={!isDone || importingId === s.id}
                  onClick={() => handleImportToTimeline(s)}
                >
                  <Icons.Plus size={13} />
                  <span>{importingId === s.id ? '匯入中…' : '加入時間軸'}</span>
                </button>
                <button
                  type="button"
                  className={`ac-icon-btn sm ${openStemsId === s.id ? 'active' : ''}`}
                  disabled={!isDone}
                  aria-label="分軌提取"
                  title="AI 分軌（提取人聲／鼓／貝斯／伴奏）"
                  onClick={() => handleToggleStems(s)}
                >
                  <Icons.Layers size={13} />
                </button>
                <button
                  type="button"
                  className="ac-icon-btn sm"
                  disabled={!isDone || extractingScoreId === s.id}
                  aria-label="提取 ABC 樂譜改編"
                  title="提取 ABC 樂譜並載入轉調／翻唱"
                  onClick={() => handleExtractScore(s)}
                >
                  <Icons.FileCode size={13} />
                </button>
                <a
                  className="ac-icon-btn sm"
                  href={dlHref}
                  aria-label={`下載 ${dlFormat.toUpperCase()}`}
                  title={`下載 ${dlFormat.toUpperCase()}`}
                  style={{ textDecoration: 'none' }}
                >
                  <Icons.Download size={13} />
                </a>
                <button
                  type="button"
                  className="ac-icon-btn sm"
                  disabled={!isDone}
                  aria-label={T('續寫')}
                  title="保留前段重新續寫"
                  onClick={() => handleRetake(s)}
                >
                  <Icons.RotateCcw size={13} />
                </button>
                <button
                  type="button"
                  className="ac-icon-btn sm"
                  aria-label={T('刪除')}
                  title="刪除歌曲"
                  onClick={() => handleDelete(s)}
                >
                  <Icons.Trash size={13} />
                </button>
              </div>

              {openStemsId === s.id && (
                <div className="ac-ace-stems-box">
                  <div className="ac-ace-row-between">
                    <span className="ac-ace-label">分軌音訊（可單獨試聽或拉入時間軸）</span>
                    {stemInfo?.status === 'running' && <span className="ac-ace-val">分離中…</span>}
                  </div>
                  {(!stemInfo?.stems || !stemInfo.stems.length) && stemInfo?.status !== 'running' && (
                    <span className="ac-ace-sub">正在啟動分軌模型或尚未安裝 audio.cpp 分軌權重（可於獨立視窗下載模型）。</span>
                  )}
                  {(stemInfo?.stems || []).map((st) => {
                    const sk = `${s.id}:stem:${st.name}`;
                    const stemPlaying = playingKey === sk;
                    const impKey = `${s.id}:${st.name}`;
                    return (
                      <div key={st.name} className="ac-ace-stem-row">
                        <button
                          type="button"
                          className="ac-icon-btn sm"
                          aria-label={stemPlaying ? '暫停分軌' : '試聽分軌'}
                          onClick={() => handleTogglePlayUrl(sk, st.proxyUrl)}
                        >
                          {stemPlaying ? <Icons.Pause size={12} /> : <Icons.Play size={12} />}
                        </button>
                        <span className="ac-ace-stem-name">{STEM_LABELS[st.name] || st.name}</span>
                        <button
                          type="button"
                          className="ac-secondary-btn xs"
                          disabled={importingId === impKey}
                          onClick={() => handleImportToTimeline(s, st.name)}
                        >
                          <Icons.Plus size={12} />
                          <span>{importingId === impKey ? '匯入中…' : '加入時間軸'}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="ac-ace-studio" data-ace-studio="0.4.0">
      <div className="ac-ace-head">
        <div className="ac-ace-head-title">
          <strong>ACE Music 0.4</strong>
          <span className="ac-ace-sub">48kHz 立體聲 · 樂譜 · 分軌</span>
        </div>
        <span className={`ac-ace-badge ${badgeClass}`} role="status">{badgeText}</span>
      </div>

      <div className="ac-ace-win-bar" role="group" aria-label="音樂視窗模式">
        <button
          type="button"
          className="ac-secondary-btn sm ac-ace-win-btn"
          data-ace-expand="1"
          onClick={() => setExpandedOpen(true)}
        >
          <Icons.Maximize2 size={13} />
          <span>大視窗</span>
        </button>
        <button
          type="button"
          className="ac-secondary-btn sm ac-ace-win-btn"
          data-ace-popout="1"
          disabled={waking}
          onClick={handlePopoutNativeWindow}
          title="開啟 ACE Music 0.4.0 原生獨立視窗（Spin 連續電台、鋼琴捲簾樂譜、封面與 MV 視覺）"
        >
          <Icons.Globe size={13} />
          <span>{waking ? '喚醒中…' : '原生視窗'}</span>
        </button>
        {isSleeping && (
          <button
            type="button"
            className="ac-icon-btn sm"
            data-ace-wake="1"
            disabled={waking}
            aria-label="喚醒音樂引擎"
            title="立即喚醒 GPU 音樂引擎"
            onClick={handleWakeEngine}
          >
            <Icons.Sparkles size={13} />
          </button>
        )}
      </div>

      {readiness === 'offline' && (
        <div className="ac-ace-offline" role="alert">
          <span>本地 AI 音樂服務未連線。</span>
        </div>
      )}

      {renderCreationControls(false)}
      {renderLibraryColumn()}

      {expandedOpen && (
        <ModalDialog
          title="ACE Music 0.4"
          close={() => setExpandedOpen(false)}
          wide
        >
          <div className="ac-ace-modal-shell" data-ace-modal="1">
            <div className="ac-ace-modal-top">
              <div className="ac-ace-modal-badges">
                <span className={`ac-ace-badge ${badgeClass}`}>{badgeText}</span>
              </div>
              <div className="ac-ace-modal-actions">
                {isSleeping && (
                  <button type="button" className="ac-secondary-btn sm" disabled={waking} onClick={handleWakeEngine}>
                    <Icons.Sparkles size={13} />
                    <span>{waking ? '喚醒中…' : '喚醒引擎'}</span>
                  </button>
                )}
                <button
                  type="button"
                  className="ac-primary-btn sm"
                  disabled={waking}
                  onClick={handlePopoutNativeWindow}
                  title="開啟 ACE Music 0.4.0 原生視窗（Spin 連續新歌、鋼琴捲簾樂譜與 MV 視覺）"
                >
                  <Icons.Globe size={13} />
                  <span>原生獨立視窗</span>
                </button>
              </div>
            </div>
            <div className="ac-ace-modal-cols">
              <div className="ac-ace-modal-left">{renderCreationControls(true)}</div>
              <div className="ac-ace-modal-right">{renderLibraryColumn()}</div>
            </div>
          </div>
        </ModalDialog>
      )}
    </div>
  );
}
