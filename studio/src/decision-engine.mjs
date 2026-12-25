// 高速決策與評分引擎（v6.5.2）：支援 Google Gemini Decision 2（原生支援影像抽幀＋$0 輸出）、
// TypeSafe Jev（Vercel AI Gateway）、自訂／本地端點與免金鑰本機後備。
// 所有 API 金鑰只寫入本機 decision/credentials.json（權限 600），永不寫入專案檔、Git 或回傳前端。
import fs from 'node:fs/promises';
import path from 'node:path';
import { isKeychainAvailable, keychainGet, keychainSet, keychainDelete } from './keychain.mjs';

export const GEMINI_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/decisions';
export const GEMINI_MODEL = 'gemini-decision-2';
export const JEV_ENDPOINT = 'https://ai-gateway.vercel.sh/v4/ai/evaluation-model';
export const JEV_MODEL = 'typesafe-ai/jev';

export const DECISION_DOCS = {
  geminiApiKeyUrl: 'https://aistudio.google.com/apikey',
  geminiSpendCapUrl: 'https://aistudio.google.com/spend',
  geminiDocsUrl: 'https://ai.google.dev/gemini-api/docs/decisions',
  jevGatewayUrl: 'https://vercel.com/ai-gateway',
};

const VALID_PROVIDERS = new Set(['auto', 'gemini-decision-2', 'jev', 'custom', 'local']);
const CLOUD_PROVIDERS = ['gemini-decision-2', 'jev', 'custom'];

export const decisionDirOf = (stateDir) => path.join(stateDir, 'decision');
const credFileOf = (dir) => path.join(dir, 'credentials.json');

const maskTail = (k) => (typeof k === 'string' && k.length >= 6 ? `••••${k.slice(-4)}` : '');

export function decisionKeyNeverLeaves(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(decisionKeyNeverLeaves);
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (/^(geminiKey|jevKey|customKey|apiKey|token|secret)$/i.test(k)) continue;
    out[k] = typeof v === 'object' ? decisionKeyNeverLeaves(v) : v;
  }
  return out;
}

async function readJson(file, fallback) {
  try {
    return JSON.parse(await fs.readFile(file, 'utf8'));
  } catch {
    return fallback;
  }
}

async function writeCredFile(dir, data) {
  await fs.mkdir(dir, { recursive: true });
  const f = credFileOf(dir);
  await fs.writeFile(f, JSON.stringify(data, null, 2), { mode: 0o600 });
  await fs.chmod(f, 0o600);
}

export async function loadDecisionCreds(dir) {
  const saved = await readJson(credFileOf(dir), {});
  const kcOk = await isKeychainAvailable();
  let migrated = false;
  const nextSaved = { ...saved };

  const resolveField = async (plainField, kcFlagField, kcAccount, envVal, cleared) => {
    if (cleared) return { key: '', source: '' };
    const plain = typeof saved[plainField] === 'string' ? saved[plainField].trim() : '';
    if (plain && kcOk) {
      try {
        if (await keychainSet(kcAccount, plain)) {
          delete nextSaved[plainField];
          nextSaved[kcFlagField] = true;
          migrated = true;
          return { key: plain, source: 'keychain' };
        }
      } catch {}
    }
    if (saved[kcFlagField] && kcOk) {
      const fromKc = await keychainGet(kcAccount);
      if (fromKc) return { key: fromKc, source: 'keychain' };
    }
    if (plain) return { key: plain, source: 'local' };
    if (envVal) return { key: envVal, source: 'env' };
    return { key: '', source: '' };
  };

  const envGemini = (!saved.clearedGemini && (process.env.ALTER_GEMINI_API_KEY || process.env.GEMINI_API_KEY || '').trim()) || '';
  const envJev = (!saved.clearedJev && (process.env.JEV_API_KEY || process.env.VERCEL_AI_GATEWAY_API_KEY || '').trim()) || '';
  const envCustomUrl = (process.env.ALTER_DECISION_CUSTOM_URL || '').trim();
  const envCustomKey = (process.env.ALTER_DECISION_CUSTOM_KEY || '').trim();
  const envCustomModel = (process.env.ALTER_DECISION_CUSTOM_MODEL || '').trim();

  const g = await resolveField('geminiKey', 'geminiKeyInKeychain', 'decision.geminiKey', envGemini, saved.clearedGemini);
  const j = await resolveField('jevKey', 'jevKeyInKeychain', 'decision.jevKey', envJev, saved.clearedJev);
  const ck = await resolveField('customKey', 'customKeyInKeychain', 'decision.customKey', envCustomKey, false);

  if (migrated) {
    try { await writeCredFile(dir, nextSaved); } catch {}
  }

  const customUrl = (typeof saved.customUrl === 'string' && saved.customUrl.trim()) || envCustomUrl;
  const customModel = (typeof saved.customModel === 'string' && saved.customModel.trim()) || envCustomModel || 'default';
  const customSource = typeof saved.customUrl === 'string' && saved.customUrl.trim() ? (ck.source || 'local') : envCustomUrl ? 'env' : '';
  const pref = VALID_PROVIDERS.has(saved.preferredProvider) ? saved.preferredProvider : 'auto';
  const storageBackend = (g.source === 'keychain' || j.source === 'keychain' || ck.source === 'keychain' || kcOk) ? 'macos-keychain' : 'local-600';

  return {
    preferredProvider: pref,
    autoFailover: saved.autoFailover !== false,
    geminiKey: g.key,
    geminiSource: g.source,
    jevKey: j.key,
    jevSource: j.source,
    customUrl,
    customKey: ck.key,
    customModel,
    customSource,
    storageBackend,
  };
}

// 5 分鐘驗證快取（只留狀態／延遲，不含任何金鑰），確保 /api/status 秒回不卡頓。
const verifyCache = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000;

export function classifyDecisionHttpError(provider, status, bodyText = '') {
  const t = String(bodyText || '').toLowerCase();
  const spendCapHit = /spending cap|spend cap|aistudio\.google\.com\/spend/.test(t);
  if (status === 429 || spendCapHit || /quota|rate.?limit|resource_exhausted|too_many/.test(t)) {
    return {
      code: 'QUOTA',
      status: 'quota',
      spendCapHit,
      message: spendCapHit
        ? '此 Google AI Studio 專案已達本月消費上限（Spend Cap）；請到 AI Studio Spend 調整上限，或改用另一個專案的新金鑰。'
        : `${provider} 目前額度或請求頻率已達上限，請稍候或切換其他引擎。`,
    };
  }
  if (status === 401 || /api key not valid|invalid_argument|unauthorized|invalid api key|incorrect api key/.test(t)) {
    return {
      code: 'AUTH',
      status: 'invalid',
      spendCapHit: false,
      message: `${provider} API 金鑰無效，請檢查並重新貼上。`,
    };
  }
  if (status === 403 || /permission_denied|forbidden/.test(t)) {
    return {
      code: 'PERMISSION',
      status: 'invalid',
      spendCapHit: false,
      message: `${provider} 金鑰權限不足，請確認已啟用對應模型存取權限。`,
    };
  }
  return {
    code: 'FAILED',
    status: 'invalid',
    spendCapHit: false,
    message: `${provider} 回傳錯誤（HTTP ${status}）`,
  };
}

function makeErr(code, message, extra = {}) {
  return Object.assign(new Error(message), { code, ...extra });
}

function toGeminiQuestions(questions) {
  const out = {};
  for (const [qid, q] of Object.entries(questions || {})) {
    const qType = q.type === 'boolean' || q.type === 'noul' ? 'noul' : q.type;
    if (qType === 'noul') {
      out[qid] = { type: 'noul', instructions: String(q.instructions || '') };
    } else if (qType === 'choice') {
      out[qid] = {
        type: 'choice',
        instructions: String(q.instructions || ''),
        criteria: q.criteria || {},
      };
    } else if (qType === 'score') {
      const levels = Array.isArray(q.criteria) ? q.criteria.map((x) => String(x)) : ['低', '中', '高'];
      out[qid] = {
        type: 'score',
        instructions: String(q.instructions || ''),
        criteria: levels,
      };
    }
  }
  return out;
}

function toJevQuestions(questions) {
  const out = {};
  for (const [qid, q] of Object.entries(questions || {})) {
    const qType = q.type === 'noul' ? 'boolean' : q.type;
    if (qType === 'boolean') {
      out[qid] = {
        type: 'boolean',
        instructions: String(q.instructions || ''),
        ...(q.criteria ? { criteria: q.criteria } : {}),
      };
    } else if (qType === 'choice') {
      out[qid] = {
        type: 'choice',
        instructions: String(q.instructions || ''),
        criteria: q.criteria || {},
      };
    } else if (qType === 'score') {
      const levels = Array.isArray(q.criteria) ? q.criteria.map((x) => String(x)) : ['低', '中', '高'];
      out[qid] = {
        type: 'score',
        instructions: String(q.instructions || ''),
        criteria: levels,
      };
    }
  }
  return out;
}

function normalizeAnswers(rawAnswers, questions, isGemini = false) {
  const out = {};
  for (const [qid, q] of Object.entries(questions || {})) {
    const ans = rawAnswers?.[qid] || {};
    const qType = q.type === 'noul' || q.type === 'boolean' ? 'boolean' : q.type;
    if (qType === 'boolean') {
      const prob = Number(isGemini ? (ans.noul ?? ans.probability) : (ans.probability ?? ans.noul));
      out[qid] = {
        type: 'boolean',
        probability: Number.isFinite(prob) ? Math.max(0, Math.min(1, prob)) : 0.5,
        ...(Number.isFinite(Number(ans.confidence)) ? { confidence: Number(ans.confidence) } : {}),
      };
    } else if (qType === 'choice') {
      const probs = ans.probabilities && typeof ans.probabilities === 'object' ? ans.probabilities : {};
      let choice = ans.choice;
      if (!choice && Object.keys(probs).length) {
        choice = Object.entries(probs).sort((a, b) => Number(b[1]) - Number(a[1]))[0][0];
      }
      out[qid] = {
        type: 'choice',
        choice: String(choice || Object.keys(q.criteria || {})[0] || ''),
        probabilities: probs,
        ...(Number.isFinite(Number(ans.confidence)) ? { confidence: Number(ans.confidence) } : {}),
      };
    } else if (qType === 'score') {
      const levels = Array.isArray(q.criteria) ? q.criteria : [];
      const maxScore = Math.max(1, levels.length - 1);
      const rawScore = Number(ans.score);
      const score = Number.isFinite(rawScore) ? Math.max(0, Math.min(maxScore, rawScore)) : maxScore / 2;
      out[qid] = {
        type: 'score',
        score: Math.round(score * 100) / 100,
        maxScore,
        normalized: Math.round((score / maxScore) * 1000) / 1000,
        probabilities: ans.probabilities && typeof ans.probabilities === 'object' ? ans.probabilities : {},
        ...(Number.isFinite(Number(ans.confidence)) ? { confidence: Number(ans.confidence) } : {}),
      };
    }
  }
  return out;
}

function evaluateLocalHeuristic({ questions, meta = {} }) {
  const answers = {};
  const clips = Array.isArray(meta.clips) ? meta.clips : [];
  const totalDur = Number(meta.totalDuration) || clips.reduce((s, c) => s + (Number(c.dur) || 0), 0);
  const cues = Array.isArray(meta.cues) ? meta.cues : [];
  const clip = meta.clip || clips[0] || {};
  const hasAudio = Boolean(meta.hasAudio ?? clip.audio);
  const width = Number(clip.width) || 720;
  const height = Number(clip.height) || 1280;
  const isHd = Math.max(width, height) >= 720;
  const dur = Number(clip.duration ?? clip.dur) || 0;

  for (const [qid, q] of Object.entries(questions || {})) {
    const qType = q.type === 'noul' || q.type === 'boolean' ? 'boolean' : q.type;
    if (qType === 'boolean') {
      let prob = 0.28;
      if (qid.includes('occlusion')) {
        const yPct = Number(meta.captionYPct ?? 86);
        prob = cues.some((c) => String(c.text || '').length > 22) || yPct > 90 || yPct < 15 ? 0.68 : 0.18;
      } else if (qid.includes('clear') || qid.includes('hook')) {
        prob = isHd ? 0.82 : 0.58;
      }
      answers[qid] = { type: 'boolean', probability: prob, confidence: 0.72 };
    } else if (qType === 'choice') {
      const keys = Object.keys(q.criteria || {});
      let chosen = keys[0] || '';
      if (qid === 'best_filter' && keys.includes('kodak-gold')) {
        chosen = meta.currentLook && meta.currentLook !== 'none' && keys.includes(meta.currentLook) ? meta.currentLook : 'kodak-gold';
      } else if (qid === 'best_transition' && keys.includes('whip-push')) {
        chosen = clips.length > 2 ? 'whip-push' : keys.includes('cross-fade') ? 'cross-fade' : keys[0];
      }
      const probs = {};
      keys.forEach((k, i) => { probs[k] = k === chosen ? 0.64 : Math.round((0.36 / Math.max(1, keys.length - 1)) * 100) / 100; });
      answers[qid] = { type: 'choice', choice: chosen, probabilities: probs, confidence: 0.68 };
    } else if (qType === 'score') {
      const levels = Array.isArray(q.criteria) ? q.criteria : ['0', '1', '2', '3'];
      const maxScore = Math.max(1, levels.length - 1);
      let ratio = 0.58;
      if (qid === 'hook_energy' || qid === 'hook_3s') {
        ratio = (dur > 0 && dur <= 4.5 ? 0.78 : 0.55) + (meta.hasTitleLayer ? 0.15 : 0);
      } else if (qid === 'visual_clarity' || qid === 'visual_style') {
        ratio = isHd ? 0.8 : 0.5;
      } else if (qid === 'pacing_fit' || qid === 'pacing_rhythm') {
        ratio = clips.length >= 3 || (dur >= 2 && dur <= 15) ? 0.76 : totalDur > 0 ? 0.52 : 0.25;
      } else if (qid === 'audio_usability' || qid === 'audio_balance') {
        ratio = hasAudio || meta.hasBgm ? 0.82 : 0.42;
      } else if (qid === 'caption_safety') {
        ratio = cues.length > 0 ? 0.76 : 0.45;
      }
      ratio = Math.max(0.1, Math.min(0.95, ratio));
      const score = Math.round(ratio * maxScore * 100) / 100;
      answers[qid] = {
        type: 'score',
        score,
        maxScore,
        normalized: Math.round((score / maxScore) * 1000) / 1000,
        probabilities: {},
        confidence: 0.7,
      };
    }
  }
  return answers;
}

export async function evaluateWithProvider(provider, { inputText, images = [], questions, meta = {} }, creds) {
  const started = Date.now();
  if (provider === 'local') {
    const answers = evaluateLocalHeuristic({ questions, meta });
    return { provider: 'local', latencyMs: Math.max(1, Date.now() - started), answers };
  }

  if (provider === 'gemini-decision-2') {
    const key = creds.geminiKey;
    if (!key) throw makeErr('NOT_CONNECTED', '尚未填寫 Google Gemini API 金鑰', { status: 'none' });
    const input = images.length > 0
      ? [
          { type: 'text', text: String(inputText || '') },
          ...images.map((img) => ({
            type: 'image',
            data: img.base64,
            mime_type: img.mimeType || 'image/jpeg',
            resolution: 'low',
          })),
        ]
      : String(inputText || '');

    let res;
    try {
      res = await fetch(GEMINI_ENDPOINT, {
        method: 'POST',
        headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: GEMINI_MODEL,
          input,
          questions: toGeminiQuestions(questions),
        }),
        signal: AbortSignal.timeout(15000),
      });
    } catch (err) {
      throw makeErr('OFFLINE', `無法連線至 Google Gemini Decisions API：${err?.message || 'network'}`, { status: 'offline' });
    }
    const rawText = await res.text();
    let json = {};
    try { json = JSON.parse(rawText); } catch {}
    if (!res.ok) {
      const cls = classifyDecisionHttpError('Gemini Decision 2', res.status, json?.error?.message || rawText);
      throw makeErr(cls.code, cls.message, { status: cls.status, spendCapHit: cls.spendCapHit, httpStatus: res.status });
    }
    return {
      provider: 'gemini-decision-2',
      latencyMs: Date.now() - started,
      answers: normalizeAnswers(json.answers, questions, true),
      usage: json.usage || null,
    };
  }

  if (provider === 'jev') {
    const key = creds.jevKey;
    if (!key) throw makeErr('NOT_CONNECTED', '尚未填寫 Jev / Vercel AI Gateway 金鑰', { status: 'none' });
    let res;
    try {
      res = await fetch(JEV_ENDPOINT, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
          'ai-gateway-protocol-version': '0.0.1',
          'ai-model-id': JEV_MODEL,
        },
        body: JSON.stringify({
          state: String(inputText || ''),
          questions: toJevQuestions(questions),
        }),
        signal: AbortSignal.timeout(15000),
      });
    } catch (err) {
      throw makeErr('OFFLINE', `無法連線至 Jev 服務：${err?.message || 'network'}`, { status: 'offline' });
    }
    const rawText = await res.text();
    let json = {};
    try { json = JSON.parse(rawText); } catch {}
    if (!res.ok) {
      const cls = classifyDecisionHttpError('Jev', res.status, json?.error?.message || rawText);
      throw makeErr(cls.code, cls.message, { status: cls.status, spendCapHit: false, httpStatus: res.status });
    }
    return {
      provider: 'jev',
      latencyMs: Date.now() - started,
      answers: normalizeAnswers(json.answers, questions, false),
      usage: json.usage || null,
    };
  }

  if (provider === 'custom') {
    const url = creds.customUrl;
    if (!url) throw makeErr('NOT_CONNECTED', '尚未填寫自訂決策端點網址', { status: 'none' });
    let res;
    try {
      const headers = { 'Content-Type': 'application/json' };
      if (creds.customKey) headers.Authorization = `Bearer ${creds.customKey}`;
      res = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model: creds.customModel || 'default',
          state: String(inputText || ''),
          questions: toJevQuestions(questions),
        }),
        signal: AbortSignal.timeout(15000),
      });
    } catch (err) {
      throw makeErr('OFFLINE', `無法連線至自訂決策端點：${err?.message || 'network'}`, { status: 'offline' });
    }
    const rawText = await res.text();
    let json = {};
    try { json = JSON.parse(rawText); } catch {}
    if (!res.ok) {
      const cls = classifyDecisionHttpError('自訂端點', res.status, json?.error?.message || rawText);
      throw makeErr(cls.code, cls.message, { status: cls.status, spendCapHit: false, httpStatus: res.status });
    }
    return {
      provider: 'custom',
      latencyMs: Date.now() - started,
      answers: normalizeAnswers(json.answers, questions, false),
      usage: json.usage || null,
    };
  }

  throw makeErr('INVALID_PROVIDER', `不支援的決策引擎：${provider}`);
}

function isConfigured(provider, creds) {
  if (provider === 'gemini-decision-2') return Boolean(creds.geminiKey);
  if (provider === 'jev') return Boolean(creds.jevKey);
  if (provider === 'custom') return Boolean(creds.customUrl);
  return provider === 'local';
}

export function resolveProviderOrder(creds, requestedProvider = '') {
  if (requestedProvider && requestedProvider !== 'auto') {
    if (requestedProvider === 'local') return ['local'];
    return creds.autoFailover ? [requestedProvider, ...CLOUD_PROVIDERS.filter((p) => p !== requestedProvider && isConfigured(p, creds)), 'local'] : [requestedProvider];
  }
  const order = [];
  if (creds.preferredProvider && creds.preferredProvider !== 'auto' && creds.preferredProvider !== 'local') {
    if (isConfigured(creds.preferredProvider, creds)) order.push(creds.preferredProvider);
  }
  for (const p of CLOUD_PROVIDERS) {
    if (!order.includes(p) && isConfigured(p, creds)) order.push(p);
  }
  order.push('local');
  return order;
}

async function runWithFailover(dir, payload, requestedProvider = '') {
  const creds = await loadDecisionCreds(dir);
  const order = resolveProviderOrder(creds, requestedProvider);
  let fallbackFrom = '';
  let fallbackReason = '';
  for (const prov of order) {
    try {
      const out = await evaluateWithProvider(prov, payload, creds);
      verifyCache.set(prov, {
        at: Date.now(),
        ok: true,
        status: 'connected',
        code: 'OK',
        latencyMs: out.latencyMs,
        spendCapHit: false,
        message: `${prov} 連線正常`,
      });
      return {
        ...out,
        providerUsed: prov,
        fallbackFrom,
        fallbackReason,
      };
    } catch (err) {
      if (prov !== 'local') {
        verifyCache.set(prov, {
          at: Date.now(),
          ok: false,
          status: err.status || 'invalid',
          code: err.code || 'FAILED',
          latencyMs: null,
          spendCapHit: Boolean(err.spendCapHit),
          message: err.message,
        });
      }
      if (!fallbackFrom) {
        fallbackFrom = prov;
        fallbackReason = err.message;
      }
      if (!creds.autoFailover && requestedProvider && requestedProvider !== 'auto') throw err;
    }
  }
  throw makeErr('FAILED', fallbackReason || '決策引擎執行失敗');
}

export async function testDecisionConnection(dir, overrides = {}) {
  const creds = await loadDecisionCreds(dir);
  const prov = overrides.provider && overrides.provider !== 'auto' ? overrides.provider : (creds.preferredProvider !== 'auto' ? creds.preferredProvider : 'gemini-decision-2');
  const merged = {
    ...creds,
    ...(overrides.apiKey && prov === 'gemini-decision-2' ? { geminiKey: String(overrides.apiKey).trim() } : {}),
    ...(overrides.apiKey && prov === 'jev' ? { jevKey: String(overrides.apiKey).trim() } : {}),
    ...(overrides.apiKey && prov === 'custom' ? { customKey: String(overrides.apiKey).trim() } : {}),
    ...(overrides.customUrl !== undefined ? { customUrl: String(overrides.customUrl).trim() } : {}),
    ...(overrides.customModel !== undefined ? { customModel: String(overrides.customModel).trim() || 'default' } : {}),
  };

  if (!isConfigured(prov, merged)) {
    const info = { ok: false, provider: prov, status: 'none', code: 'NOT_CONNECTED', latencyMs: null, spendCapHit: false, message: '尚未填寫 API 金鑰或端點' };
    verifyCache.set(prov, { ...info, at: Date.now() });
    return info;
  }

  try {
    const out = await evaluateWithProvider(
      prov,
      {
        inputText: 'Vertical 9:16 short-form video clip: crisp studio lighting, clean voice audio, 2.8s fast opener.',
        questions: {
          clear_hook: { type: 'boolean', instructions: 'Does this clip description indicate clear lighting and clean audio?' },
          pace: {
            type: 'choice',
            instructions: 'Which editing pace fits a crisp 2.8s opener?',
            criteria: { fast: 'Tight cuts for immediate retention.', slow: 'Slow ambient pacing.' },
          },
        },
      },
      merged
    );
    const info = {
      ok: true,
      provider: prov,
      status: 'connected',
      code: 'OK',
      latencyMs: out.latencyMs,
      spendCapHit: false,
      message: `連線正常（${out.latencyMs} ms）`,
      sample: out.answers,
    };
    verifyCache.set(prov, { ...info, at: Date.now() });
    return info;
  } catch (err) {
    const info = {
      ok: false,
      provider: prov,
      status: err.status || 'invalid',
      code: err.code || 'FAILED',
      latencyMs: null,
      spendCapHit: Boolean(err.spendCapHit),
      message: err.message,
    };
    verifyCache.set(prov, { ...info, at: Date.now() });
    return info;
  }
}

export async function saveDecisionSettings(dir, patch = {}) {
  const existing = await readJson(credFileOf(dir), {});
  const next = { ...existing };

  if (typeof patch.preferredProvider === 'string' && VALID_PROVIDERS.has(patch.preferredProvider)) {
    next.preferredProvider = patch.preferredProvider;
  }
  if (typeof patch.autoFailover === 'boolean') {
    next.autoFailover = patch.autoFailover;
  }
  const kcOk = await isKeychainAvailable();
  if (patch.clearGemini) {
    delete next.geminiKey;
    delete next.geminiKeyInKeychain;
    if (kcOk) await keychainDelete('decision.geminiKey');
    next.clearedGemini = true;
    verifyCache.delete('gemini-decision-2');
  } else if (typeof patch.geminiKey === 'string' && patch.geminiKey.trim()) {
    const k = patch.geminiKey.trim();
    if (kcOk && await keychainSet('decision.geminiKey', k)) {
      delete next.geminiKey;
      next.geminiKeyInKeychain = true;
    } else {
      next.geminiKey = k;
    }
    delete next.clearedGemini;
    verifyCache.delete('gemini-decision-2');
  }
  if (patch.clearJev) {
    delete next.jevKey;
    delete next.jevKeyInKeychain;
    if (kcOk) await keychainDelete('decision.jevKey');
    next.clearedJev = true;
    verifyCache.delete('jev');
  } else if (typeof patch.jevKey === 'string' && patch.jevKey.trim()) {
    const k = patch.jevKey.trim();
    if (kcOk && await keychainSet('decision.jevKey', k)) {
      delete next.jevKey;
      next.jevKeyInKeychain = true;
    } else {
      next.jevKey = k;
    }
    delete next.clearedJev;
    verifyCache.delete('jev');
  }
  if (patch.clearCustom) {
    delete next.customUrl;
    delete next.customKey;
    delete next.customKeyInKeychain;
    if (kcOk) await keychainDelete('decision.customKey');
    delete next.customModel;
    verifyCache.delete('custom');
  } else {
    if (typeof patch.customUrl === 'string') {
      next.customUrl = patch.customUrl.trim();
      verifyCache.delete('custom');
    }
    if (typeof patch.customKey === 'string' && patch.customKey.trim()) {
      const k = patch.customKey.trim();
      if (kcOk && await keychainSet('decision.customKey', k)) {
        delete next.customKey;
        next.customKeyInKeychain = true;
      } else {
        next.customKey = k;
      }
      verifyCache.delete('custom');
    }
    if (typeof patch.customModel === 'string' && patch.customModel.trim()) {
      next.customModel = patch.customModel.trim();
    }
  }

  await writeCredFile(dir, next);

  let testResult = null;
  if (patch.geminiKey && String(patch.geminiKey).trim()) {
    testResult = await testDecisionConnection(dir, { provider: 'gemini-decision-2' });
  } else if (patch.jevKey && String(patch.jevKey).trim()) {
    testResult = await testDecisionConnection(dir, { provider: 'jev' });
  } else if (patch.customUrl && String(patch.customUrl).trim()) {
    testResult = await testDecisionConnection(dir, { provider: 'custom' });
  }

  const st = await decisionStatus(dir, { verify: false });
  return decisionKeyNeverLeaves({ ...st, ...(testResult ? { testResult } : {}) });
}

export async function decisionStatus(dir, { verify = false } = {}) {
  const creds = await loadDecisionCreds(dir);
  const now = Date.now();
  const providers = {};

  for (const prov of ['gemini-decision-2', 'jev', 'custom', 'local']) {
    const configured = isConfigured(prov, creds);
    let cached = verifyCache.get(prov);
    if (prov === 'local') {
      providers[prov] = {
        id: 'local',
        configured: true,
        status: 'connected',
        code: 'OK',
        source: 'builtin',
        keyHint: '',
        latencyMs: 1,
        spendCapHit: false,
        multimodal: false,
        message: '本機啟發式規則後備（免金鑰・離線可用）',
      };
      continue;
    }

    if (verify && configured) {
      cached = { ...(await testDecisionConnection(dir, { provider: prov })), at: now };
    } else if (cached && now - cached.at > CACHE_TTL_MS) {
      cached = null;
    }

    const keyHint = prov === 'gemini-decision-2'
      ? maskTail(creds.geminiKey)
      : prov === 'jev'
        ? maskTail(creds.jevKey)
        : maskTail(creds.customKey);

    providers[prov] = {
      id: prov,
      configured,
      status: !configured ? 'none' : (cached?.status || 'configured'),
      code: !configured ? 'NOT_CONNECTED' : (cached?.code || 'CONFIGURED'),
      source: prov === 'gemini-decision-2' ? creds.geminiSource : prov === 'jev' ? creds.jevSource : creds.customSource,
      keyHint,
      ...(prov === 'custom' ? { customUrl: creds.customUrl, customModel: creds.customModel } : {}),
      latencyMs: cached?.latencyMs ?? null,
      spendCapHit: Boolean(cached?.spendCapHit),
      multimodal: prov === 'gemini-decision-2',
      message: !configured
        ? '尚未設定金鑰'
        : cached?.message || '已儲存本機金鑰（權限 600），可按測試驗證即時連線',
    };
  }

  const order = resolveProviderOrder(creds, '');
  let activeProvider = 'local';
  for (const p of order) {
    if (p === 'local') { activeProvider = 'local'; break; }
    const st = providers[p];
    if (st?.configured && st.status !== 'quota' && st.status !== 'invalid' && st.status !== 'offline') {
      activeProvider = p;
      break;
    }
  }

  return decisionKeyNeverLeaves({
    preferredProvider: creds.preferredProvider,
    autoFailover: creds.autoFailover,
    activeProvider,
    storageBackend: creds.storageBackend || 'local-600',
    providers,
    docs: DECISION_DOCS,
    forAgents: {
      summary: '高速決策評分引擎已整合（支援多維度打分、選鏡排序、前 3 秒留人與字幕防遮擋體檢）。請傳入多條具體評估指標由後端加權合成，勿問單一籠統問題。',
      tools: ['altercut_decision_status', 'altercut_score_clips', 'altercut_audit_timeline', 'altercut_decide'],
    },
  });
}

// 1) 素材／鏡頭多維度評分揀鏡（LLM/指標定義維度 → 決策模型逐維打分 → 加權排序）
const CLIP_WEIGHTS = {
  hook_energy: { weight: 0.30, label: '開頭吸睛度' },
  visual_clarity: { weight: 0.25, label: '畫面清晰構圖' },
  pacing_fit: { weight: 0.25, label: '短片節奏適配' },
  audio_usability: { weight: 0.20, label: '收音／配樂可用度' },
};

const CLIP_RUBRIC = ['0 分：嚴重模糊／靜止無變化／難以使用', '1 分：勉強可用，需要大力裁切或補字', '2 分：表現良好，適合穿插成 B-roll 或主線片段', '3 分：非常出色，極具動態或主體焦點，適合當開頭鏡頭'];

export async function scoreClips(dir, { clips = [], extractFrameFn = null, provider = '' } = {}) {
  const list = Array.isArray(clips) ? clips.slice(0, 12) : [];
  if (!list.length) {
    return { ok: true, providerUsed: 'local', fallbackFrom: '', latencyMs: 1, rankings: [] };
  }

  const creds = await loadDecisionCreds(dir);
  const order = resolveProviderOrder(creds, provider);
  const willTryGemini = order[0] === 'gemini-decision-2' && !verifyCache.get('gemini-decision-2')?.spendCapHit;

  const rankings = [];
  let lastProviderUsed = 'local';
  let lastFallbackFrom = '';
  let lastFallbackReason = '';
  let totalLatency = 0;

  for (const c of list) {
    const dur = Math.round((Number(c.duration) || 0) * 100) / 100;
    const summary = [
      `Clip ID: ${c.id}`,
      `Name: ${c.name || c.id}`,
      `Duration: ${dur}s`,
      `Resolution: ${c.width || '?'}x${c.height || '?'} (${(c.height || 0) > (c.width || 0) ? '9:16 vertical' : 'horizontal'})`,
      `FPS: ${c.fps || 30}`,
      `Audio track: ${c.audio ? 'yes (has dialogue/sound)' : 'no (silent / B-roll)'}`,
      c.role ? `Role: ${c.role}` : '',
    ].filter(Boolean).join('\n');

    let images = [];
    if (willTryGemini && typeof extractFrameFn === 'function') {
      const b64 = await extractFrameFn(c.id, Math.min(0.6, dur * 0.25)).catch(() => null);
      if (b64) images = [{ base64: b64, mimeType: 'image/jpeg' }];
    }

    const questions = {
      hook_energy: {
        type: 'score',
        instructions: 'Evaluate opening visual hook and immediate viewer retention potential for a short-form Reel.',
        criteria: CLIP_RUBRIC,
      },
      visual_clarity: {
        type: 'score',
        instructions: 'Evaluate framing balance, visual clarity, and aspect fit for vertical short video.',
        criteria: CLIP_RUBRIC,
      },
      pacing_fit: {
        type: 'score',
        instructions: 'Evaluate duration tightness and pacing suitability (2s-10s crisp clips score higher than sluggish clips).',
        criteria: CLIP_RUBRIC,
      },
      audio_usability: {
        type: 'score',
        instructions: 'Evaluate whether this clip works cleanly as spoken audio lead or clean silent B-roll under BGM.',
        criteria: CLIP_RUBRIC,
      },
    };

    const res = await runWithFailover(dir, {
      inputText: summary,
      images,
      questions,
      meta: { clip: c, hasAudio: Boolean(c.audio) },
    }, provider);

    lastProviderUsed = res.providerUsed;
    if (res.fallbackFrom && !lastFallbackFrom) {
      lastFallbackFrom = res.fallbackFrom;
      lastFallbackReason = res.fallbackReason;
    }
    totalLatency += res.latencyMs || 0;

    let weighted = 0;
    const dimensions = {};
    for (const [key, cfg] of Object.entries(CLIP_WEIGHTS)) {
      const norm = Number(res.answers?.[key]?.normalized ?? 0.5);
      weighted += norm * cfg.weight;
      dimensions[key] = {
        label: cfg.label,
        score100: Math.round(norm * 100),
        weight: cfg.weight,
      };
    }
    const totalScore = Math.round(weighted * 100);
    rankings.push({
      id: c.id,
      name: c.name || c.id,
      duration: dur,
      hasAudio: Boolean(c.audio),
      totalScore,
      dimensions,
      providerUsed: res.providerUsed,
      audioAnalyzed: false,
      multimodalUsed: images.length > 0 && res.providerUsed === 'gemini-decision-2',
    });
  }

  rankings.sort((a, b) => b.totalScore - a.totalScore);
  rankings.forEach((item, idx) => { item.rank = idx + 1; item.recommended = idx < 2; });

  return {
    ok: true,
    providerUsed: lastProviderUsed,
    multimodalUsed: rankings.some(item=>item.multimodalUsed),
    audioAnalyzed: false,
    fallbackFrom: lastFallbackFrom,
    fallbackReason: lastFallbackReason,
    latencyMs: totalLatency,
    rankings,
  };
}

// 2) 時間軸與黃金前 3 秒多維度體檢＋濾鏡／轉場智能推薦
const AUDIT_WEIGHTS = {
  hook_3s: { weight: 0.30, label: '前 3 秒留人強度' },
  pacing_rhythm: { weight: 0.20, label: '剪接節奏密度' },
  caption_safety: { weight: 0.20, label: '字幕可讀與防遮擋' },
  visual_style: { weight: 0.15, label: '畫面質感與連貫' },
  audio_balance: { weight: 0.15, label: '聲音層次與配樂' },
};

const AUDIT_RUBRIC = [
  '0 分：尚未就緒／明顯空白或嚴重影響觀看',
  '1 分：基礎雛形，需要補齊開頭節奏、標題或聲音',
  '2 分：合格可用，結構完整但仍有優化空間',
  '3 分：水準之上，留人節奏與視覺重心清晰',
  '4 分：極佳短片質感，具備強吸引開頭與乾淨排版',
];

export async function auditTimeline(dir, { project = {}, mediaMap = new Map(), filters = [], transitions = [], extractFrameFn = null, provider = '' } = {}) {
  const p = project?.p || project || {};
  const clips = Array.isArray(p.clips) ? p.clips : [];
  const cues = Array.isArray(p.captionCues) ? p.captionCues : [];
  const layers = Array.isArray(p.layers) ? p.layers : [];
  const totalDuration = clips.reduce((s, c) => s + Math.max(0, Number(c.dur) || Number(mediaMap.get(c.id)?.duration) || 3), 0);
  const hasTitleLayer = layers.some((l) => /title|text|hook|card/i.test(String(l.kind || l.type || l.id || '')));
  const hasBgm = clips.some((c) => /^a\d+$/i.test(String(c.track || '')) || /audio|bgm|music/i.test(String(c.kind || c.id || '')))
    || layers.some((l) => (l.kind === 'audio' || (l.kind === 'sfx' && (Number(l.duration) || 0) >= 2)) && !l.muted && !l.hidden);
  const firstClip = clips[0] ? (mediaMap.get(clips[0].id) || clips[0]) : null;

  const filterChoices = {};
  const candidateFilters = ['none', 'kodak-gold', 'cine-teal', 'alpine', 'vivid', 'milk-tea', 'hk-neon', 'pastel'].filter((f) => !filters.length || filters.includes(f));
  candidateFilters.forEach((f) => {
    filterChoices[f] = f === 'none' ? 'Clean natural color without heavy grading.' : `Apply the ${f} look grade.`;
  });

  const transitionChoices = {};
  const candidateTransitions = ['cut', 'whip-push', 'zoom-through', 'cross-fade', 'flash-cut', 'slide-up', 'light-leak'].filter((t) => !transitions.length || transitions.includes(t));
  candidateTransitions.forEach((t) => {
    transitionChoices[t] = t === 'cut' ? 'Crisp hard cut for fast talking-head rhythm.' : `Use ${t} transition between clips.`;
  });

  const stateText = [
    `Project name: ${p.name || 'Untitled'}`,
    `Aspect ratio: ${p.size || 'tall'} (${p.fps || 30} fps)`,
    `Video clips count: ${clips.length}, Total duration: ${totalDuration.toFixed(1)}s`,
    `Clips breakdown: ${clips.slice(0, 8).map((c, i) => `#${i + 1} ${c.id} (${Number(c.dur || 0).toFixed(1)}s, look=${c.look || p.look || 'clean'}, trans=${c.transition || 'cut'})`).join('; ') || 'EMPTY TIMELINE (0 clips)'}`,
    `Caption cues: ${cues.length} lines, yPct=${p.captionStyle?.yPct ?? 86}%, style=${p.captionStyle?.style || 'pill'}`,
    `Overlay/FX layers: ${layers.length} (hasTitleLayer=${hasTitleLayer})`,
    `Background audio/BGM present: ${hasBgm}, Current look=${p.look || 'clean'}, Current transition=${p.transition || 'cut'}`,
  ].join('\n');

  let images = [];
  const creds = await loadDecisionCreds(dir);
  const order = resolveProviderOrder(creds, provider);
  if (order[0] === 'gemini-decision-2' && !verifyCache.get('gemini-decision-2')?.spendCapHit && firstClip?.id && typeof extractFrameFn === 'function') {
    const b64 = await extractFrameFn(firstClip.id, 0.3).catch(() => null);
    if (b64) images = [{ base64: b64, mimeType: 'image/jpeg' }];
  }

  const questions = {
    hook_3s: {
      type: 'score',
      instructions: 'Rate first-3-second viewer retention hook strength based on opening clip count, title presence, and pace.',
      criteria: AUDIT_RUBRIC,
    },
    pacing_rhythm: {
      type: 'score',
      instructions: 'Rate cut pacing and shot variety across the total timeline duration.',
      criteria: AUDIT_RUBRIC,
    },
    caption_safety: {
      type: 'score',
      instructions: 'Rate subtitle readability and vertical safe-zone placement (penalize missing captions or extreme top/bottom overlap).',
      criteria: AUDIT_RUBRIC,
    },
    visual_style: {
      type: 'score',
      instructions: 'Rate color look, transition cohesion, and visual polish.',
      criteria: AUDIT_RUBRIC,
    },
    audio_balance: {
      type: 'score',
      instructions: 'Rate audio track presence and music/voice readiness.',
      criteria: AUDIT_RUBRIC,
    },
    best_filter: {
      type: 'choice',
      instructions: 'Select the most suitable color filter preset from the Studio catalog for this timeline.',
      criteria: filterChoices,
    },
    best_transition: {
      type: 'choice',
      instructions: 'Select the best clip transition style for this timeline pace.',
      criteria: transitionChoices,
    },
    occlusion_risk: {
      type: 'boolean',
      instructions: 'Is there a high risk of captions or overlays colliding with the subject or safe-zone edges?',
    },
  };

  const res = await runWithFailover(dir, {
    inputText: stateText,
    images,
    questions,
    meta: { clips, totalDuration, cues, hasTitleLayer, hasBgm, captionYPct: p.captionStyle?.yPct ?? 86, currentLook: p.look },
  }, provider);

  let weighted = 0;
  const dimensions = {};
  for (const [key, cfg] of Object.entries(AUDIT_WEIGHTS)) {
    const norm = Number(res.answers?.[key]?.normalized ?? 0.5);
    weighted += norm * cfg.weight;
    dimensions[key] = {
      label: cfg.label,
      score100: Math.round(norm * 100),
      weight: cfg.weight,
    };
  }
  const overallScore = Math.round(weighted * 100);
  const filterRec = res.answers?.best_filter?.choice || candidateFilters[0];
  const transRec = res.answers?.best_transition?.choice || candidateTransitions[0];
  const occProb = Number(res.answers?.occlusion_risk?.probability ?? 0.25);

  const actionableFixes = [];
  if (!clips.length) actionableFixes.push('時間軸尚未有影片片段，請先從左側「素材」拖入 1–3 段影片至 V1，體檢會更準確。');
  if (dimensions.hook_3s.score100 < 65) actionableFixes.push('頭 3 秒留人分偏低：建議加一個大字標題卡，或者將開頭片段修短至 2–3 秒內切入重點。');
  if (dimensions.caption_safety.score100 < 65 || occProb >= 0.55) actionableFixes.push('字幕或遮擋風險較高：建議執行「一鍵出字幕」並維持直幅底部安全邊距（約 82%–86%）。');
  if (dimensions.audio_balance.score100 < 65) {
    actionableFixes.push(
      hasBgm
        ? '已配置背景音軌（未做原聲聽感分析）：可試聽人聲與配樂比例，按需要開啟自動壓低配樂（Auto-Ducking）。'
        : '聲音層次可再豐富：建議配一首背景音樂並開啟自動壓低配樂（Auto-Ducking）。',
    );
  }
  if (!actionableFixes.length) actionableFixes.push('整體結構已非常穩陣，可直接套用下方推薦濾鏡／轉場並輸出預覽驗片。');

  return {
    ok: true,
    providerUsed: res.providerUsed,
    fallbackFrom: res.fallbackFrom,
    fallbackReason: res.fallbackReason,
    latencyMs: res.latencyMs,
    multimodalUsed: images.length > 0 && res.providerUsed === 'gemini-decision-2',
    audioAnalyzed: false,
    audioAnalysisNote: hasBgm ? '已偵測音軌（未分析原聲波形內容）' : '尚未偵測到背景音樂軌',
    hasBgm,
    overallScore,
    dimensions,
    recommendations: {
      filter: filterRec,
      filterProb: Math.round((res.answers?.best_filter?.probabilities?.[filterRec] ?? 0.6) * 100),
      transition: transRec,
      transitionProb: Math.round((res.answers?.best_transition?.probabilities?.[transRec] ?? 0.6) * 100),
      occlusionRiskProb: Math.round(occProb * 100),
    },
    actionableFixes,
  };
}

// 3) 通用多題評估（供 MCP 代理自訂維度＋權重呼叫）
export async function evaluateCustomDecision(dir, { state, questions, weights = {}, provider = '' } = {}) {
  if (!state || !questions || typeof questions !== 'object') {
    throw makeErr('BAD_REQUEST', '必須提供 state 與 questions');
  }
  const res = await runWithFailover(dir, {
    inputText: typeof state === 'string' ? state : JSON.stringify(state),
    questions,
  }, provider);

  let weightedScore = null;
  if (weights && typeof weights === 'object' && Object.keys(weights).length) {
    let wSum = 0;
    let total = 0;
    for (const [k, w] of Object.entries(weights)) {
      const weight = Number(w) || 0;
      const ans = res.answers?.[k];
      if (!ans || weight <= 0) continue;
      const val = ans.type === 'score' ? ans.normalized : ans.type === 'boolean' ? ans.probability : null;
      if (val !== null && Number.isFinite(val)) {
        total += val * weight;
        wSum += weight;
      }
    }
    if (wSum > 0) weightedScore = Math.round((total / wSum) * 1000) / 10;
  }

  return {
    ok: true,
    providerUsed: res.providerUsed,
    fallbackFrom: res.fallbackFrom,
    fallbackReason: res.fallbackReason,
    latencyMs: res.latencyMs,
    answers: res.answers,
    ...(weightedScore !== null ? { weightedScore } : {}),
  };
}
