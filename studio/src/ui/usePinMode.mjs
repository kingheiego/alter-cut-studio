// 四角變形模式：開、拉、完成、取消。一下拖動等於一步復原；冇改過就唔留任何痕跡。
import { useEffect, useRef, useState } from 'react';
import { canvasSize } from '../model.mjs';
import { normalizePin, rectQuad } from '../corner-pin.mjs';
import { findTarget, timing, kfOf, isKeyed, liveQuad, isFlat, measureSrc, paintPin, canPinLayer, copyPlane, readPlane, quadOnPlane, withFields, applyQuad, refit, tx } from './pin-kit.mjs';

const stageFrame = () => document.querySelector('.ac-stage-iframe');
const strip = (kf) => (kf?.points ? { ...kf, points: kf.points.map(({ pin, ...pt }) => pt) } : kf);

const others = (proj, t) => {
  const item = findTarget(proj, t);
  return item ? JSON.stringify(withFields(proj, t, item, undefined, kfOf(t, item) ? null : undefined)) : '';
};

const pose = (o) => JSON.stringify([o.x, o.y, o.scale, o.scaleX, o.scaleY, o.rotate, o.panX, o.panY, o.zoom, o.presetId, o.props?.items]);

export function usePinMode({ p, sec, commit, history, setHistory, future, setFuture, seek, selectedLayerId, selectedCueId, curIndex, pid, blocked, notify }) {
  const [session, setSession] = useState(null), [pair, setPair] = useState(false);
  const live = useRef(session);
  live.current = session;
  const item = session ? findTarget(p, session.target) : null;
  const pin = normalizePin(item?.pin);

  // 冇改過或者已經重設嘅平面唔應該留低
  const clean = (proj) => {
    const s = live.current, it = s && s.pid === pid && findTarget(proj, s.target);
    if (!it?.pin) return proj;
    const kf = kfOf(s.target, it), untouched = JSON.stringify(normalizePin(it.pin)) === s.inserted && JSON.stringify(kf) === s.insertedKf;
    if (untouched) return withFields(proj, s.target, it, s.was.pin, s.was.kf);
    return isFlat(normalizePin(it.pin), kf) ? withFields(proj, s.target, it, undefined, strip(kf)) : proj;
  };

  const flatPin = (proj, t, it) => {
    const old = normalizePin(it.pin);
    const f = stageFrame(), src = measureSrc(f?.contentDocument, proj, t, it, f?.clientWidth || 1, f?.clientHeight || 1);
    if (old) return { ...refit(old, src, kfOf(t, it)), on: true };
    return src ? normalizePin({ on: true, src, q: rectQuad(src) }) : null;
  };

  const open = (target, drag = null) => {
    if (blocked || live.current) return false;
    const t = target.kind === 'clip' ? { kind: 'clip', idx: target.idx, uid: p.clips?.[target.idx]?.uid } : { kind: 'layer', id: target.id };
    const it = findTarget(p, t);
    if (!it || it.hidden || it.locked || (t.kind === 'layer' && (!canPinLayer(it) || p.trackStates?.[it.track || 'FX']?.locked || p.trackStates?.[it.track || 'FX']?.hidden))) return false;
    if (t.kind === 'clip' && p.trackStates?.[`V${it.track || 1}`]?.locked) return false;
    // 元素仲未出場或者正在進出場，先跳去擺定嗰刻
    const { at, dur } = timing(p, t, it), local = sec - at, inDur = Number(it.props?.inDur ?? 0.45);
    if (!drag && (local < Math.min(inDur + 0.1, dur / 2) || local > dur - 0.05)) seek(at + Math.min(dur * 0.6, Math.max(1.2, inDur + 0.4)));
    const next = flatPin(p, t, it);
    if (!next) { notify(tx('noBox')); return false; }
    const was = { pin: it.pin, kf: kfOf(t, it) };
    const old = normalizePin(it.pin), had = old?.on && JSON.stringify(old) === JSON.stringify(next);
    live.current = { target: t, pid, was, had, drag, openP: p, openHistory: history, openFuture: future, inserted: had ? '' : JSON.stringify(next), insertedKf: had ? '' : JSON.stringify(was.kf) };
    setSession(live.current);
    if (!had) commit(withFields(p, t, it, next), false);
    return true;
  };

  const close = () => { live.current = null; setSession(null); setPair(false); };
  // 已經轉咗去另一個專案：淨係關模式，唔可以寫入新專案
  const stale = () => live.current && live.current.pid !== pid;
  const done = () => {
    if (!live.current) return;
    if (stale()) { close(); return; }
    const next = clean(p);
    if (next !== p) commit(next, false);
    close();
  };
  const cancel = () => {
    const s = live.current;
    if (!s) return;
    const it = !stale() && findTarget(p, s.target);
    if (it) {
      const restored = withFields(p, s.target, it, s.was.pin, s.was.kf);
      // 期間冇改其他嘢，就連復原紀錄一齊返去開啟前
      const only = others(p, s.target) === others(s.openP, s.target);
      if (only) { setHistory(s.openHistory); setFuture(s.openFuture); }
      if (JSON.stringify(restored) !== JSON.stringify(p)) commit(restored, !only && !future.length);   // 期間復原過就唔好清走「重做」
    }
    close();
  };

  // 一次改動＝一步復原（紀錄入面嘅空白平面由 commit 經 clean 清走）
  const change = (next) => { if (JSON.stringify(next) !== JSON.stringify(p)) commit(next); };
  const setQuad = (q, extra) => { const s = live.current; if (s) change(applyQuad(p, s.target, sec, q, extra)); };
  // 模式以外移除變形（面板「重設」）
  const remove = (target) => {
    const it = findTarget(p, target);
    if (!it?.pin) return;
    const kf = kfOf(target, it);
    commit(withFields(p, target, it, undefined, kf?.points ? { ...kf, points: kf.points.map(({ pin, ...pt }) => pt) } : kf));
  };

  const paint = (q, shadow) => {
    const s = live.current, it = s && findTarget(p, s.target), cur = normalizePin(it?.pin);
    if (!cur) return;
    const f = stageFrame(), [cw, ch] = canvasSize(p);
    paintPin(f?.contentDocument, s.target, it, { ...cur, ...(shadow ? { shadow } : {}), q: q || liveQuad(p, s.target, it, sec) }, cw, ch);
  };

  // 復原走咗之後模式仲開住：補返一個未變形嘅平面，唔加紀錄
  useEffect(() => {
    const s = live.current;
    if (!s) return;
    const it = !stale() && findTarget(p, s.target);
    if (!it) { close(); return; }
    const has = normalizePin(it.pin);
    if (has?.on) { s.known = { src: has.src, pose: pose(it) }; return; }
    // 元素冇郁過就沿用同一個外框：預覽啱啱換緊，即刻再量會唔準
    const next = s.known?.pose === pose(it) ? normalizePin({ on: true, src: s.known.src, q: rectQuad(s.known.src) }) : flatPin(p, s.target, it);
    if (!next) { close(); return; }
    s.was = { pin: it.pin, kf: kfOf(s.target, it) };
    s.inserted = JSON.stringify(next); s.insertedKf = JSON.stringify(s.was.kf);
    commit(withFields(p, s.target, it, next), false);
  }, [p, session]);

  // 揀咗第二樣嘢就當完成
  useEffect(() => {
    const s = live.current;
    if (!s) return;
    const t = s.target;
    const gone = t.kind === 'layer' ? selectedLayerId !== t.id : selectedLayerId || selectedCueId || (curIndex >= 0 && findTarget(p, t)?._idx !== curIndex);
    if (gone) done();
  }, [selectedLayerId, selectedCueId, curIndex]);
  useEffect(() => { close(); }, [pid]);

  return {
    session, target: session?.target || null, item, pin,
    quad: session && item ? liveQuad(p, session.target, item, sec) : null,
    keyed: Boolean(session && item && isKeyed(session.target, item)),
    open, done, cancel, setQuad, paint, clean, remove, sec,
    pair, togglePair: () => setPair((v) => !v),
    setShadow: (shadow) => setQuad(null, { shadow }),
    reset: () => { if (pin) setQuad(rectQuad(pin.src)); },
    copy: () => { const s = live.current; if (s && pin) { copyPlane(pin, liveQuad(p, s.target, item, sec)); notify(tx('copied')); } },
    canPaste: () => Boolean(readPlane()),
    paste: () => {
      const plane = readPlane();
      if (!plane || !pin) return;
      setQuad(quadOnPlane(plane, pin.src), plane.shadow ? { shadow: plane.shadow } : {});
    },
  };
}
