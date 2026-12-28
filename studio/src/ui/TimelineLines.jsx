// 時間軸：口播效果入面每句字一格。揀中效果之後，拖中間改幾時出，拖右邊改留幾耐
import React, { useRef, useState } from 'react';
import { cleanLines } from '../v7/lines.mjs';
import { lineMoment } from '../v7/follow.mjs';
export function TimelineLines({ layer, pxPerSec, selected, onSave, onSeek }) {
  const lines = cleanLines(layer.props?.v7?.lines), g = useRef(null), [move, setMove] = useState(null); if (!lines.length) return null;
  const len = Number(layer.duration) || 0, on = selected && !layer.locked;
  const down = (e, i, edge) => { if (!on || e.button !== 0) return; e.stopPropagation(); e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); g.current = { i, edge, x: e.clientX, moved: false }; };
  const drag = (e) => { const s = g.current; if (!s) return; e.stopPropagation(); if (!s.moved && Math.abs(e.clientX - s.x) < 3) return; s.moved = true; const q = lines[s.i], lo = s.i ? lines[s.i - 1].b : 0, hi = Math.max(q.b, lines[s.i + 1] ? lines[s.i + 1].a : len), d = (e.clientX - s.x) / pxPerSec, k = s.edge ? 0 : Math.max(Math.min(0, lo - q.a), Math.min(hi - q.b, d)); setMove({ i: s.i, a: q.a + k, b: s.edge ? Math.max(q.a + 0.3, Math.min(hi, q.b + d)) : q.b + k }); };
  const up = (e) => { const s = g.current; if (!s) return; e.stopPropagation(); g.current = null; if (s.moved && move && e.type !== 'pointercancel') onSave(cleanLines(lines.map((q, i) => (i === move.i ? { ...q, a: move.a, b: move.b } : q)))); else if (!s.moved) onSeek(Number(layer.start) + lineMoment(layer, lines.slice(0, s.i + 1).filter((o) => o.t.trim()).length - 1)); setMove(null); };
  return <span className={`ac-tl-lines ${on ? 'is-on' : ''}`}>{lines.map((q, i) => { const at = move?.i === i ? move : q; return <span key={i} data-tl-line={i} className="ac-tl-line" title={`${q.t} · ${at.a.toFixed(1)}–${at.b.toFixed(1)}s`} style={{ left: at.a * pxPerSec, width: Math.max(6, (at.b - at.a) * pxPerSec - 2) }} onPointerDown={(e) => down(e, i, false)} onPointerMove={drag} onPointerUp={up} onPointerCancel={up}><b>{q.t}</b><i onPointerDown={(e) => { e.stopPropagation(); if (!on || e.button !== 0) return; e.preventDefault(); e.currentTarget.parentNode.setPointerCapture(e.pointerId); g.current = { i, edge: true, x: e.clientX, moved: false }; }} /></span>; })}</span>;
}
