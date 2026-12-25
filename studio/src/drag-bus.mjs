import { defaultLayerOffset } from './presets-taxonomy.mjs';
// Shared drag payload bus across HTML5 Drag-and-Drop events.
let activePayload = null;

export function startAlterDrag(e, payload) {
  activePayload = payload || null;
  try {
    if (e?.dataTransfer) {
      e.dataTransfer.effectAllowed = 'copy';
      const serialized = JSON.stringify(payload || {});
      e.dataTransfer.setData('application/x-altercut', serialized);
      e.dataTransfer.setData('text/plain', serialized);
    }
  } catch {}
}

export function getActiveDragPayload() {
  return activePayload;
}

export function clearAlterDrag() {
  activePayload = null;
}

export function readDropPayload(e) {
  try {
    const dt = e?.dataTransfer;
    if (dt) {
      const raw = dt.getData('application/x-altercut') || dt.getData('text/plain');
      if (raw && raw.startsWith('{')) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.kind) return parsed;
      }
    }
  } catch {}
  return activePayload;
}

export function trackForKind(kind) {
  if (kind === 'sfx') return 'A1';
  if (kind === 'caption') return 'T';
  if (kind === 'media') return 'V1';
  return 'FX';
}

export function createLayerFromDrag(payload, startSec = 0, extra = {}) {
  const kind = payload?.kind || 'mofast';
  const id = `ly-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const start = Math.max(0, Math.round((Number(startSec) || 0) * 100) / 100);
  // 帶音檔的聲音圖層（例如配音旁白）最長 60 秒，與 model.mjs 的圖層上限一致；其他圖層維持 30 秒。
  const rawDur = Number(payload?.baseDuration ?? payload?.duration);
  const duration = Math.max(0.2, Math.min(kind === 'sfx' && payload?.audioUrl ? 60 : 30, Number(payload?.duration) || (kind === 'sfx' ? 0.65 : 3.2)));
  return {
    id,
    track: trackForKind(kind),
    kind,
    presetId: String(payload?.presetId || ''),
    label: String(payload?.label || payload?.presetId || kind),
    audioUrl: payload?.audioUrl ? String(payload.audioUrl) : undefined,
    filename: payload?.filename ? String(payload.filename) : undefined,
    ...(kind === 'sfx' ? {
      sourceIn: Number.isFinite(Number(payload?.sourceIn)) ? Math.max(0, Number(payload.sourceIn)) : 0,
      sourceRate: Number.isFinite(Number(payload?.sourceRate)) ? Number(payload.sourceRate) : 1,
      baseDuration: Number.isFinite(rawDur) && rawDur > 0 ? Math.min(600, rawDur) : duration,
    } : {}),
    gainDb: Number.isFinite(Number(payload?.gainDb)) ? Number(payload.gainDb) : 0,
    fadeIn: Number.isFinite(Number(payload?.fadeIn)) ? Number(payload.fadeIn) : 0.01,
    fadeOut: Number.isFinite(Number(payload?.fadeOut)) ? Number(payload.fadeOut) : 0.04,
    syncLeadMs: Number.isFinite(Number(payload?.syncLeadMs)) ? Number(payload.syncLeadMs) : 0,
    start,
    duration,
    x: Number(extra.x) || 0,
    y: extra.y !== undefined ? Number(extra.y) || 0 : (['mofast', 'fx'].includes(kind) ? defaultLayerOffset(payload?.presetId, { behind: Boolean(extra.behindPerson ?? payload?.behindPerson), wide: Boolean(extra.wide) }).y : 0),
    scale: Number(extra.scale) || 1,
    rotate: Number(extra.rotate) || 0,
    opacity: 1,
    locked: false,
    hidden: false,
    behindPerson: Boolean(extra.behindPerson ?? payload?.behindPerson ?? false),
    props: {
      ...(payload?.props || {}),
      ...(extra.props || {}),
    },
  };
}
