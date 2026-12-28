// SRT／WebVTT 字幕匯入匯出（支援 UTF-8 BOM、時間偏移及標準／緊湊換行）。
const ts = (sec) => {
  const ms = Math.max(0, Math.round(sec * 1000));
  const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60, r = ms % 1000;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(r).padStart(3, '0')}`;
};
const parseTs = (t) => {
  const m = /(\d+):(\d{2}):(\d{2})[,.](\d{1,3})|(\d{1,2}):(\d{2})[,.](\d{1,3})/.exec(String(t || '').trim());
  if (!m) return NaN;
  if (m[1] !== undefined) return +m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4].padEnd(3, '0') / 1000;
  return +m[5] * 60 + +m[6] + +m[7].padEnd(3, '0') / 1000;
};
export function cuesToSrt(cues = []) {
  return [...cues]
    .sort((a, b) => a.start - b.start)
    .map((c, i) => `${i + 1}\n${ts(c.start)} --> ${ts(c.end)}\n${String(c.text || '').replace(/\*/g, '').trim()}\n`)
    .join('\n');
}
export function srtToCues(text = '', style = 'pill', offsetSec = 0) {
  const off = Math.max(0, Number(offsetSec) || 0);
  const clean = String(text || '')
    .replace(/^\uFEFF/, '')
    .replace(/\r/g, '')
    .replace(/^WEBVTT[^\n]*\n?/i, '');
  const rawBlocks = clean.split(/\n{2,}/);
  const out = [];
  const pushBlock = (lines) => {
    const k = lines.findIndex((l) => l.includes('-->'));
    if (k < 0) return;
    const [a, z] = lines[k].split('-->');
    const start = parseTs(a);
    const end = parseTs((z || '').trim().split(/\s+/)[0] || '');
    const body = lines.slice(k + 1).join(' ').replace(/<[^>]+>/g, '').trim().slice(0, 300);
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start || !body) return;
    out.push({
      id: `cue-${Date.now().toString(36)}-${out.length}`,
      start: Math.round((start + off) * 100) / 100,
      end: Math.round((end + off) * 100) / 100,
      text: body,
      style,
    });
  };
  for (const b of rawBlocks) {
    const lines = b.split('\n').map((l) => l.trimEnd()).filter((l) => l.trim() !== '');
    if (!lines.length) continue;
    // Handle compact SRT where blocks aren't separated by blank lines
    const arrowCount = lines.filter((l) => l.includes('-->')).length;
    if (arrowCount <= 1) {
      pushBlock(lines);
    } else {
      let cur = [];
      for (let i = 0; i < lines.length; i++) {
        const isNextHeader = /^\d+$/.test(lines[i].trim()) && lines[i + 1]?.includes('-->');
        const isArrowStart = lines[i].includes('-->') && cur.some((x) => x.includes('-->'));
        if ((isNextHeader || isArrowStart) && cur.some((x) => x.includes('-->'))) {
          pushBlock(cur);
          cur = [];
        }
        cur.push(lines[i]);
      }
      if (cur.length) pushBlock(cur);
    }
    if (out.length >= 2000) break;
  }
  return out;
}
