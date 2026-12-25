// 裁剪模式：開、拉、完成、取消。改動先留喺模式入面，完成先寫入工程，所以一次裁剪等於一步復原。
import { useEffect, useRef, useState } from 'react';
import { findTarget, timing, isKeyed } from './pin-kit.mjs';
import { applyCrop, cx, fitRatio, liveCrop, RATIOS, toCrop, toRect } from './crop-kit.mjs';

export function useCropMode({ p, sec, commit, seek, selectedLayerId, selectedCueId, curIndex, pid, blocked, notify, ratios }) {
  const [session, setSession] = useState(null), live = useRef(null);
  const put = (s) => { live.current = s; setSession(s); };
  const item = session ? findTarget(p, session.target) : null;
  const load = (proj, t, it, at) => { const rect = toRect(liveCrop(proj, t, it, at), it); return { rect, loaded: JSON.stringify(rect), steps: [] }; };
  const write = (s, proj) => (JSON.stringify(s.rect) === s.loaded ? proj : applyCrop(proj, s.target, s.sec, toCrop(s.rect, findTarget(proj, s.target))));

  const open = (idx) => {
    const c = p.clips?.[idx]; if (blocked || live.current || !c || c.hidden || p.trackStates?.[`V${c.track || 1}`]?.locked) return false;
    if (c.mockup) { notify(cx('device')); return false; }
    if (!(ratios[c.id] > 0)) return false;
    const target = { kind: 'clip', idx, uid: c.uid }, it = findTarget(p, target), { at, dur } = timing(p, target, it), inside = sec >= at && sec < at + dur - 0.02, now = inside ? sec : at + Math.min(dur / 2, 1);
    if (!inside) seek(now);
    put({ target, pid, was: { crop: c.crop, keyframes: c.keyframes }, sec: now, ratio: 'free', aspect: ratios[c.id], ...load(p, target, it, now) });
    return true;
  };
  const close = () => put(null);
  // 已經轉咗去另一個專案：淨係關模式，唔可以寫入新專案
  const stale = () => live.current && live.current.pid !== pid;
  // 有關鍵影格嗰陣，郁播放頭會先記低上一格；取消要連嗰啲都還原
  const cancel = () => {
    const s = live.current, it = s?.saved && !stale() && findTarget(p, s.target);
    if (it) commit({ ...p, clips: p.clips.map((c, i) => { if (i !== it._idx) return c; const { crop, keyframes, ...rest } = c; return { ...rest, ...(s.was.crop ? { crop: s.was.crop } : {}), ...(s.was.keyframes ? { keyframes: s.was.keyframes } : {}) }; }) });
    close();
  };
  const done = () => { const s = live.current; if (!s) return; if (!stale() && findTarget(p, s.target)) { const next = write(s, p); if (next !== p) commit(next); } close(); };
  const setRect = (rect, record = true) => { const s = live.current; if (s) put({ ...s, rect, steps: record ? [...s.steps, s.rect] : s.steps }); };
  const unit = (id, s = live.current) => { const r = RATIOS.find((q) => q[0] === id)?.[1] || 0; return r && s ? r / s.aspect : 0; };

  // 播放頭郁咗：開住關鍵影格就先記低上一格，再讀新時間嗰格
  useEffect(() => {
    const s = live.current; if (!s || Math.abs(sec - s.sec) < 0.001) return;
    if (stale()) { close(); return; }
    const it = findTarget(p, s.target); if (!it) { close(); return; }
    const { at, dur } = timing(p, s.target, it); if (sec < at - 0.02 || sec > at + dur) { done(); return; }
    if (!isKeyed(s.target, it)) { put({ ...s, sec }); return; }
    const next = write(s, p); if (next !== p) commit(next);
    put({ ...s, sec, saved: s.saved || next !== p, ...load(next, s.target, findTarget(next, s.target), sec) });
  }, [sec]);
  useEffect(() => { const s = live.current; if (s && !findTarget(p, s.target)) close(); }, [p]);
  // 揀咗第二樣嘢就當完成
  useEffect(() => { const s = live.current; if (s && (selectedLayerId || selectedCueId || findTarget(p, s.target)?._idx !== curIndex)) done(); }, [selectedLayerId, selectedCueId, curIndex]);
  useEffect(() => { close(); }, [pid]);

  return {
    session, clip: item, index: item?._idx ?? -1, open, done, cancel, setRect, unit,
    keyed: Boolean(item && isKeyed(session.target, item)),
    setRatio: (id) => { const s = live.current; if (s) put({ ...s, ratio: id, rect: fitRatio(s.rect, unit(id, s)), steps: [...s.steps, s.rect] }); },
    reset: () => { const s = live.current; if (s) put({ ...s, ratio: 'free', rect: { x0: 0, y0: 0, x1: 1, y1: 1 }, steps: [...s.steps, s.rect] }); },
    back: () => { const s = live.current; if (s?.steps.length) put({ ...s, ratio: 'free', rect: s.steps.at(-1), steps: s.steps.slice(0, -1) }); },
  };
}
