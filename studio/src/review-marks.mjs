// 審片模式（Review mode）：使用者對素材或剪輯版本逐段標記「要／不要／加註」，再一次過交給 AI。
// 純資料函式，瀏覽器與伺服器共用。

export const REVIEW_VERDICTS = ['keep', 'drop', 'note'];
export const PROJECT_KEY = 'project';

const r2 = (n) => Math.round(Number(n) * 100) / 100;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export const reviewKeyOf = (scope) => (scope?.kind === 'media' ? `media:${scope.id}` : PROJECT_KEY);

export function normalizeMark(m, duration = 36000) {
  if (!m || typeof m !== 'object') return null;
  const max = Number.isFinite(duration) && duration > 0 ? duration : 36000;
  let start = clamp(Number(m.start) || 0, 0, max);
  let end = clamp(Number(m.end), 0, max);
  if (!Number.isFinite(end)) end = start;
  if (end < start) [start, end] = [end, start];
  if (end - start < 0.1) end = Math.min(max, start + 0.1);
  if (end - start < 0.1) start = Math.max(0, end - 0.1);
  const verdict = REVIEW_VERDICTS.includes(m.verdict) ? m.verdict : 'note';
  const note = typeof m.note === 'string' ? m.note.trim().slice(0, 400) : '';
  const id = typeof m.id === 'string' && /^[\w-]{3,40}$/.test(m.id) ? m.id : `rm-${Math.random().toString(36).slice(2, 10)}`;
  return { id, start: r2(start), end: r2(end), verdict, ...(note ? { note } : {}) };
}

export function normalizeReviewItem(item, key) {
  const src = item && typeof item === 'object' ? item : {};
  const kind = key === PROJECT_KEY ? 'project' : 'media';
  const duration = Number.isFinite(Number(src.duration)) && Number(src.duration) > 0 ? r2(src.duration) : 0;
  const marks = (Array.isArray(src.marks) ? src.marks : [])
    .slice(0, 200)
    .map((m) => normalizeMark(m, duration || 36000))
    .filter(Boolean)
    .sort((a, b) => a.start - b.start || a.end - b.end);
  const summary = typeof src.summary === 'string' ? src.summary.trim().slice(0, 1200) : '';
  return {
    key,
    kind,
    ...(kind === 'media' ? { mediaId: key.slice(6) } : {}),
    name: typeof src.name === 'string' ? src.name.slice(0, 160) : '',
    duration,
    marks,
    summary,
    reviewed: src.reviewed === true,
    updatedAt: Number.isFinite(Number(src.updatedAt)) ? Number(src.updatedAt) : Date.now(),
  };
}

export function normalizeReviewDoc(doc, projectId = '') {
  const src = doc && typeof doc === 'object' ? doc : {};
  const items = {};
  for (const [key, item] of Object.entries(src.items && typeof src.items === 'object' ? src.items : {}).slice(0, 400)) {
    if (key !== PROJECT_KEY && !/^media:[\w.-]{1,120}$/.test(key)) continue;
    items[key] = normalizeReviewItem(item, key);
  }
  return {
    projectId: String(src.projectId || projectId || ''),
    items,
    order: (Array.isArray(src.order) ? src.order : []).filter((k) => items[k]).slice(0, 400),
    globalNote: typeof src.globalNote === 'string' ? src.globalNote.trim().slice(0, 1500) : '',
    updatedAt: Number.isFinite(Number(src.updatedAt)) ? Number(src.updatedAt) : Date.now(),
  };
}

// 合併「不要」時段，回傳保留時段（原素材秒數）。有標「要」時只保留「要」的時段（同時扣除「不要」）。
export function mergeRanges(list) {
  const sorted = list.filter((r) => r.end > r.start).map((r) => ({ start: r.start, end: r.end })).sort((a, b) => a.start - b.start);
  const out = [];
  for (const r of sorted) {
    const last = out[out.length - 1];
    if (last && r.start <= last.end + 1e-6) last.end = Math.max(last.end, r.end);
    else out.push({ ...r });
  }
  return out;
}

export function keepRangesOf(item, minLen = 0.2) {
  const dur = Number(item?.duration) || 0;
  if (!dur) return [];
  const marks = item.marks || [];
  const drops = mergeRanges(marks.filter((m) => m.verdict === 'drop'));
  const keeps = mergeRanges(marks.filter((m) => m.verdict === 'keep'));
  const base = keeps.length ? keeps : [{ start: 0, end: dur }];
  const out = [];
  for (const b of base) {
    let segs = [{ ...b }];
    for (const d of drops) {
      segs = segs.flatMap((s) => {
        if (d.end <= s.start || d.start >= s.end) return [s];
        const parts = [];
        if (d.start > s.start) parts.push({ start: s.start, end: d.start });
        if (d.end < s.end) parts.push({ start: d.end, end: s.end });
        return parts;
      });
    }
    out.push(...segs);
  }
  return out.filter((s) => s.end - s.start >= minLen).map((s) => ({ start: r2(s.start), end: r2(s.end) }));
}

export const fmtSec = (s) => {
  const n = Math.max(0, Number(s) || 0);
  const m = Math.floor(n / 60);
  const sec = (n - m * 60).toFixed(1).padStart(4, '0');
  return `${m}:${sec}`;
};

const VERDICT_ZH = { keep: '要', drop: '不要', note: '註' };

export function reviewStats(item) {
  const marks = item?.marks || [];
  return {
    keep: marks.filter((m) => m.verdict === 'keep').length,
    drop: marks.filter((m) => m.verdict === 'drop').length,
    note: marks.filter((m) => m.verdict === 'note').length,
    total: marks.length,
  };
}

export const hasReviewContent = (item) => !!(item && (item.marks?.length || item.summary));

// 交給 AI 的提示詞：精簡、逐條列出時段，另提示用 altercut_get_review 讀完整資料（含已計好的保留時段）。
export function buildReviewPrompt({ projectId, projectName, doc }) {
  const keys = [...(doc?.order || []), ...Object.keys(doc?.items || {})].filter((k, i, a) => a.indexOf(k) === i);
  const items = keys.map((k) => doc.items[k]).filter(hasReviewContent);
  const lines = [
    `請經 alter-cut MCP 處理 Alter Cut Studio 專案「${projectName || '未命名'}」（projectId: "${projectId}"）的審片標記，共 ${items.length} 項素材／版本。`,
    '先呼叫 `altercut_get_review` 讀取完整標記（已附每項的 keepRanges 保留時段）。「不要」的時段剪走，「要」的優先保留，「註」按文字處理；未標記的部分按總結決定。',
    '動手前如對效果、字卡或節奏沒有把握，先用 `altercut_compare_versions` 出 2–3 個版本讓我在版本列投票，不要直接做完。',
  ];
  if (doc?.globalNote) lines.push(`整體總結：${doc.globalNote}`);
  items.forEach((it, i) => {
    const label = it.kind === 'project' ? '目前剪輯版本' : it.name || it.mediaId;
    lines.push(`${i + 1}. ${label}（${fmtSec(it.duration)}）${it.summary ? `：${it.summary}` : ''}`);
    for (const m of it.marks.slice(0, 12)) {
      lines.push(`   - ${fmtSec(m.start)}–${fmtSec(m.end)} ${VERDICT_ZH[m.verdict]}${m.note ? `：${m.note}` : ''}`);
    }
    if (it.marks.length > 12) lines.push(`   - 另有 ${it.marks.length - 12} 段，請以 altercut_get_review 為準`);
  });
  return lines.join('\n');
}

// 供 MCP：附上計好的保留／刪除時段，AI 不必自行推算。
export function reviewForAgent(doc, { project = null, lengthSec = 0 } = {}) {
  const keys = [...(doc?.order || []), ...Object.keys(doc?.items || {})].filter((k, i, a) => a.indexOf(k) === i);
  const items = keys.map((k) => doc.items[k]).filter(hasReviewContent).map((it) => {
    const dur = it.kind === 'project' && lengthSec ? lengthSec : it.duration;
    const full = { ...it, duration: dur };
    const out = {
      ...full,
      stats: reviewStats(full),
      keepRanges: keepRangesOf(full),
      dropRanges: mergeRanges(full.marks.filter((m) => m.verdict === 'drop')),
      timeBase: it.kind === 'project' ? 'timeline-seconds' : 'source-media-seconds',
    };
    if (it.kind === 'project' && project) {
      out.overlaps = full.marks.map((m) => ({
        markId: m.id,
        clips: (project.clips || []).map((c, idx) => ({ idx, c })).filter(({ c }) => {
          const at = Number(c.at) || 0;
          const d = (Number(c.end) - Number(c.start)) / (Number(c.clipSpeed) || project.speed || 1);
          return at < m.end && at + d > m.start;
        }).map(({ idx }) => idx),
        layers: (project.layers || []).filter((l) => (Number(l.start) || 0) < m.end && (Number(l.start) || 0) + (Number(l.duration) || 0) > m.start).map((l) => l.id),
      }));
    }
    return out;
  });
  return {
    projectId: doc?.projectId || '',
    globalNote: doc?.globalNote || '',
    items,
    rules: '「不要」= 剪走；「要」= 必須保留（有標「要」時只保留「要」時段）；「註」= 按文字修改。媒體項目的秒數是原素材秒數，可直接作 clip start/end；剪輯版本項目的秒數是時間軸秒數。對效果、字卡、節奏沒有把握時先用 altercut_compare_versions 出版本讓使用者投票。',
  };
}

// 新標記覆蓋舊標記重疊的部分（後標為準），令「先揀錯再改」只需重新揀一次。
export function applyMark(marks, mark) {
  const out = [];
  for (const m of marks || []) {
    if (m.end <= mark.start || m.start >= mark.end) { out.push(m); continue; }
    if (m.start < mark.start - 0.05) out.push({ ...m, end: r2(mark.start) });
    if (m.end > mark.end + 0.05) out.push({ ...m, id: `${m.id.slice(0, 30)}-b${Math.random().toString(36).slice(2, 5)}`, start: r2(mark.end) });
  }
  out.push(mark);
  return out.filter((m) => m.end - m.start >= 0.1).sort((a, b) => a.start - b.start || a.end - b.end);
}
