// Shared semantic diff calculator for real digital-employee cursor targets.
// Never defaults focusTimeSec blindly to 0 — always derives the exact edited clip, layer, cue, or track.

export function diffProjectOps(prevP, nextP) {
  const ops = [];
  if (!nextP || typeof nextP !== 'object') return ops;
  const p0 = prevP && typeof prevP === 'object' ? prevP : {};

  // 1. Clips: inserted / removed / muted / gain / filter / trim
  const c0 = Array.isArray(p0.clips) ? p0.clips : [];
  const c1 = Array.isArray(nextP.clips) ? nextP.clips : [];
  if (c1.length !== c0.length) {
    const idx = Math.max(0, Math.min(c1.length - 1, c0.findIndex((c, i) => !c1[i] || c1[i].id !== c.id || c1[i].uid !== c.uid)));
    const added = c1.length > c0.length;
    const clip = c1[idx] || c1[c1.length - 1];
    ops.push({
      track: `V${clip?.track || 1}`,
      focusClipIndex: idx >= 0 ? idx : 0,
      focusTimeSec: Number.isFinite(Number(clip?.at)) ? Number(clip.at) : null,
      label: added ? `插入片段 #${idx + 1}` : `刪除片段`,
      detail: added ? `${c0.length} → ${c1.length} 段` : `${c0.length} → ${c1.length} 段`,
    });
  } else {
    for (let i = 0; i < c1.length; i++) {
      const a = c0[i] || {};
      const b = c1[i] || {};
      if (Boolean(a.muted) !== Boolean(b.muted)) {
        ops.push({
          track: `V${b.track || 1}`,
          focusClipIndex: i,
          focusTimeSec: Number.isFinite(Number(b.at)) ? Number(b.at) : null,
          label: b.muted ? `靜音原聲 · 片段 #${i + 1}` : `開啟原聲 · 片段 #${i + 1}`,
          detail: b.muted ? '已靜音' : '已取消靜音',
        });
        break;
      }
      if (Number(a.gainDb || 0) !== Number(b.gainDb || 0)) {
        ops.push({
          track: `A${b.audioTrack || b.track || 1}`,
          focusClipIndex: i,
          focusTimeSec: Number.isFinite(Number(b.at)) ? Number(b.at) : null,
          label: `調整音量 · 片段 #${i + 1}`,
          detail: `${Number(a.gainDb || 0)} → ${Number(b.gainDb || 0)} dB`,
        });
        break;
      }
      if (a.filter !== b.filter || JSON.stringify(a.adjust || {}) !== JSON.stringify(b.adjust || {})) {
        ops.push({
          track: `V${b.track || 1}`,
          focusClipIndex: i,
          focusTimeSec: Number.isFinite(Number(b.at)) ? Number(b.at) : null,
          label: `調整濾鏡 · 片段 #${i + 1}`,
          detail: b.filter && b.filter !== 'none' ? String(b.filter) : '調色更新',
        });
        break;
      }
      if (a.id !== b.id || Math.abs(Number(a.start || 0) - Number(b.start || 0)) > 0.005 || Math.abs(Number(a.end || 0) - Number(b.end || 0)) > 0.005) {
        ops.push({
          track: `V${b.track || 1}`,
          focusClipIndex: i,
          focusTimeSec: Number.isFinite(Number(b.at)) ? Number(b.at) : null,
          label: a.id !== b.id ? `替換片段 #${i + 1}` : `修剪片段 #${i + 1}`,
          detail: `${Number(b.end - b.start).toFixed(2)}s`,
        });
        break;
      }
    }
  }

  // 2. Layers: FX / FL / A1-A24 audio
  const l0Map = new Map((Array.isArray(p0.layers) ? p0.layers : []).map((l) => [l.id, l]));
  const l1 = Array.isArray(nextP.layers) ? nextP.layers : [];
  for (const nl of l1) {
    const ol = l0Map.get(nl.id);
    if (!ol) {
      const tr = nl.track || (nl.kind === 'sfx' ? 'A1' : nl.kind === 'filter' ? 'FL' : 'FX');
      const kindWord = nl.kind === 'sfx' ? '新增音軌' : nl.kind === 'filter' ? '新增濾鏡' : '新增圖層';
      ops.push({
        track: tr,
        focusLayerId: nl.id,
        focusTimeSec: Number(nl.start || 0),
        label: `${kindWord} · ${nl.label || nl.presetId || tr}`,
        detail: `${Number(nl.duration || 0).toFixed(1)}s`,
      });
      break;
    }
    if (JSON.stringify(ol) !== JSON.stringify(nl)) {
      const tr = nl.track || (nl.kind === 'sfx' ? 'A1' : nl.kind === 'filter' ? 'FL' : 'FX');
      let label = `更新圖層 · ${nl.label || nl.presetId || tr}`;
      let detail = '';
      if (Boolean(ol.muted) !== Boolean(nl.muted)) {
        label = nl.muted ? `靜音 ${tr} · ${nl.label || ''}` : `開啟 ${tr} · ${nl.label || ''}`;
        detail = nl.muted ? '已靜音' : '已開啟';
      } else if (Number(ol.gainDb || 0) !== Number(nl.gainDb || 0)) {
        label = `調整 ${tr} 音量`;
        detail = `${Number(ol.gainDb || 0)} → ${Number(nl.gainDb || 0)} dB`;
      } else if (Number(ol.start || 0) !== Number(nl.start || 0) || Number(ol.duration || 0) !== Number(nl.duration || 0)) {
        detail = `${Number(nl.start || 0).toFixed(1)}s (${Number(nl.duration || 0).toFixed(1)}s)`;
      } else if (JSON.stringify(ol.props?.ac?.fields || {}) !== JSON.stringify(nl.props?.ac?.fields || {})) {
        label = `修改文字 · ${nl.label || tr}`;
      }
      ops.push({
        track: tr,
        focusLayerId: nl.id,
        focusTimeSec: Number(nl.start || 0),
        label: label.trim(),
        detail,
      });
      break;
    }
  }

  // 3. Caption cues & track-level styles
  const q0Map = new Map((Array.isArray(p0.captionCues) ? p0.captionCues : []).map((c) => [c.id, c]));
  const q1 = Array.isArray(nextP.captionCues) ? nextP.captionCues : [];
  for (const nc of q1) {
    const oc = q0Map.get(nc.id);
    if (!oc || oc.text !== nc.text || Number(oc.start) !== Number(nc.start) || Number(oc.end) !== Number(nc.end) || oc.track !== nc.track) {
      const tr = nc.track || 'T';
      ops.push({
        track: tr,
        focusCueId: nc.id,
        focusTimeSec: Number(nc.start || 0),
        label: !oc ? `新增字幕 · ${tr}` : `修改字幕 · ${tr}`,
        detail: String(nc.text || '').slice(0, 22),
      });
      break;
    }
  }

  if (!ops.length && JSON.stringify(p0.captionStyle || {}) !== JSON.stringify(nextP.captionStyle || {})) {
    const cs0 = p0.captionStyle || {};
    const cs1 = nextP.captionStyle || {};
    const diffs = [];
    if (cs0.sizePct !== cs1.sizePct) diffs.push(`字級 ${cs0.sizePct ?? 100}→${cs1.sizePct}%`);
    if (cs0.shadowOpacity !== cs1.shadowOpacity || cs0.shadowBlur !== cs1.shadowBlur) diffs.push(`陰影 ${cs1.shadowOpacity ?? 75}%`);
    if (cs0.yPct !== cs1.yPct) diffs.push(`位置 ${cs1.yPct}%`);
    ops.push({
      track: 'T',
      focusCueId: q1[0]?.id || '',
      focusTimeSec: q1[0] ? Number(q1[0].start || 0) : null,
      label: '調整字幕軌樣式 · T1',
      detail: diffs.join(' · ') || '已更新效果',
    });
  }

  if (!ops.length && JSON.stringify(p0.rhythmMarkers || []) !== JSON.stringify(nextP.rhythmMarkers || [])) {
    const r1 = Array.isArray(nextP.rhythmMarkers) ? nextP.rhythmMarkers : [];
    const last = r1[r1.length - 1];
    ops.push({
      track: 'V1',
      focusTimeSec: last ? Number(last.at || 0) : null,
      label: '更新節奏標記',
      detail: last?.label || `${r1.length} 個節奏點`,
    });
  }

  return ops;
}

// Teaching steps: every real change in one patch (max 4), with the inspector field that changed
// and its before/after value, so the UI can replay "where a person would click" step by step.
const AC_FIELD_HINT = {
  message: ['訊息', '氣泡訊息內容'], sender: ['發訊者', '發訊者／客戶名稱'], title: ['主標題'], subtitle: ['副標題'],
  price: ['金額', '現價／金額'], originalPrice: ['原價'], badge: ['徽章'], badgeText: ['徽章字'], accentColor: ['強調色'],
  theme: ['外觀'], variant: ['樣式'], mode: ['模式'], cta: ['行動標籤'], tag: ['角落小標'], highlight: ['標題高亮詞'],
};
const ADJ_HINT = { exposure: '曝光', contrast: '對比度', saturation: '飽和度', temp: '色溫', tint: '色調', highlights: '高光', shadows: '陰影', vignette: '暗角' };
const short = (v) => {
  const s = typeof v === 'string' ? v : JSON.stringify(v);
  return s && s.length > 26 ? `${s.slice(0, 25)}…` : (s ?? '');
};

export function diffTeachSteps(prevP, nextP, max = 4) {
  const out = [];
  if (!nextP || typeof nextP !== 'object') return out;
  const p0 = prevP && typeof prevP === 'object' ? prevP : {};
  const push = (o) => { if (out.length < max) out.push(o); };

  const l0 = new Map((p0.layers || []).map((l) => [l.id, l]));
  for (const nl of nextP.layers || []) {
    if (out.length >= max) break;
    const ol = l0.get(nl.id);
    const tr = nl.track || (nl.kind === 'sfx' ? 'A1' : nl.kind === 'filter' ? 'FL' : 'FX');
    const base = { kind: 'layer', tlKey: `layer:${nl.id}`, layerId: nl.id, track: tr, timeSec: Number(nl.start || 0), name: nl.label || nl.presetId || tr };
    if (!ol) {
      const shown = nl.props?.ac?.fields?.message || nl.props?.ac?.fields?.title || nl.props?.ac?.fields?.price || nl.props?.design?.title || nl.label || '';
      push({ ...base, op: 'add', label: nl.kind === 'filter' ? '新增調色層' : nl.kind === 'sfx' ? '新增聲音' : '新增圖層', field: { hints: nl.props?.ac?.fields?.message ? ['訊息'] : nl.props?.ac?.fields?.title ? ['主標題'] : ['圖層名稱'], from: '', to: short(shown) }, dur: Number(nl.duration || 0) });
      continue;
    }
    if (JSON.stringify(ol) === JSON.stringify(nl)) continue;
    let field = null;
    const f0 = ol.props?.ac?.fields || {}, f1 = nl.props?.ac?.fields || {};
    const fk = Object.keys({ ...f0, ...f1 }).find((k) => JSON.stringify(f0[k]) !== JSON.stringify(f1[k]));
    const a0 = ol.props?.adjust || {}, a1 = nl.props?.adjust || {};
    const ak = Object.keys({ ...a0, ...a1 }).find((k) => Number(a0[k] || 0) !== Number(a1[k] || 0));
    if (fk) field = { hints: AC_FIELD_HINT[fk] || [fk], from: short(f0[fk]), to: short(f1[fk]) };
    else if (ak) field = { hints: [ADJ_HINT[ak] || ak], from: String(a0[ak] ?? 0), to: String(a1[ak] ?? 0) };
    else if (Number(ol.gainDb || 0) !== Number(nl.gainDb || 0)) field = { hints: ['音量', '電平'], from: `${ol.gainDb || 0} dB`, to: `${nl.gainDb || 0} dB` };
    else if (Number(ol.start) !== Number(nl.start)) field = { hints: ['起點'], from: `${Number(ol.start).toFixed(2)}s`, to: `${Number(nl.start).toFixed(2)}s` };
    else if (Number(ol.duration) !== Number(nl.duration)) field = { hints: ['持續時間', '時長'], from: `${Number(ol.duration).toFixed(2)}s`, to: `${Number(nl.duration).toFixed(2)}s` };
    else if (Boolean(ol.hidden) !== Boolean(nl.hidden)) field = { hints: [], from: ol.hidden ? '隱藏' : '顯示', to: nl.hidden ? '隱藏' : '顯示' };
    else if (ol.props?.look !== nl.props?.look) field = { hints: ['調色風格'], from: short(ol.props?.look), to: short(nl.props?.look) };
    else if (['x', 'y', 'scale', 'rotate', 'opacity'].some((k) => ol[k] !== nl[k])) field = { hints: ['位置', '縮放', '不透明度'], from: '', to: '位置／大小已改' };
    push({ ...base, op: 'edit', label: '修改', field });
  }
  const l1ids = new Set((nextP.layers || []).map((l) => l.id));
  for (const ol of p0.layers || []) {
    if (out.length >= max) break;
    if (l1ids.has(ol.id)) continue;
    const tr = ol.track || (ol.kind === 'sfx' ? 'A1' : ol.kind === 'filter' ? 'FL' : 'FX');
    push({ kind: 'layer', op: 'remove', tlKey: '', lane: tr, layerId: ol.id, track: tr, timeSec: Number(ol.start || 0), dur: Number(ol.duration || 0), name: ol.label || ol.presetId || tr, label: ol.kind === 'filter' ? '刪除調色層' : ol.kind === 'sfx' ? '刪除聲音' : '刪除圖層', field: null });
  }

  const q0 = new Map((p0.captionCues || []).map((c) => [c.id, c]));
  for (const nc of nextP.captionCues || []) {
    if (out.length >= max) break;
    const oc = q0.get(nc.id);
    if (oc && oc.text === nc.text && Number(oc.start) === Number(nc.start) && Number(oc.end) === Number(nc.end)) continue;
    const base = { kind: 'cue', tlKey: `cue:${nc.id}`, cueId: nc.id, track: nc.track || 'T', timeSec: Number(nc.start || 0), name: String(nc.text || '').slice(0, 18) };
    if (!oc) push({ ...base, op: 'add', label: '新增字幕', dur: Number(nc.end) - Number(nc.start), field: { hints: ['字幕文字'], from: '', to: short(nc.text) } });
    else if (oc.text !== nc.text) push({ ...base, op: 'edit', label: '修改字幕', field: { hints: ['字幕文字'], from: short(oc.text), to: short(nc.text) } });
    else push({ ...base, op: 'edit', label: '調整字幕時間', field: { hints: ['起點', '終點'], from: `${Number(oc.start).toFixed(2)}–${Number(oc.end).toFixed(2)}s`, to: `${Number(nc.start).toFixed(2)}–${Number(nc.end).toFixed(2)}s` } });
  }
  const q1ids = new Set((nextP.captionCues || []).map((c) => c.id));
  for (const oc of p0.captionCues || []) {
    if (out.length >= max) break;
    if (q1ids.has(oc.id)) continue;
    push({ kind: 'cue', op: 'remove', tlKey: '', lane: oc.track || 'T', cueId: oc.id, track: oc.track || 'T', timeSec: Number(oc.start || 0), dur: Number(oc.end) - Number(oc.start), name: String(oc.text || '').slice(0, 18), label: '刪除字幕', field: { hints: [], from: short(oc.text), to: '' } });
  }

  const c0 = p0.clips || [];
  (nextP.clips || []).forEach((b, i) => {
    if (out.length >= max) return;
    const a = c0[i];
    if (!a || JSON.stringify(a) === JSON.stringify(b)) return;
    const base = { kind: 'clip', tlKey: `clip:${i}`, clipIndex: i, track: `V${b.track || 1}`, timeSec: Number(b.at || 0), name: `片段 #${i + 1}` };
    let field = null;
    if (Number(a.gainDb || 0) !== Number(b.gainDb || 0)) field = { hints: ['音量'], from: `${a.gainDb || 0} dB`, to: `${b.gainDb || 0} dB` };
    else if (a.filter !== b.filter) field = { hints: ['濾鏡'], from: short(a.filter || 'none'), to: short(b.filter || 'none') };
    else if (Number(a.start) !== Number(b.start) || Number(a.end) !== Number(b.end)) field = { hints: [], from: `${(a.end - a.start).toFixed(2)}s`, to: `${(b.end - b.start).toFixed(2)}s` };
    push({ ...base, op: 'edit', label: '修改', field });
  });
  return out;
}
