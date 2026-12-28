import React, { useMemo, useRef, useState } from 'react';
import { T } from './tr.mjs';
import { buildBezierSvgPath, clampNum, computeSmoothHandles } from '../bezier-curve.mjs';

const SVG_W = 260;
const SVG_H = 112;
const PAD_L = 28;
const PAD_R = 12;
const PAD_T = 14;
const PAD_B = 14;
const PLOT_W = SVG_W - PAD_L - PAD_R;
const PLOT_H = SVG_H - PAD_T - PAD_B;

const PROP_DEFS = [
  { id: 'opacity', label: '不透明度', min: 0, max: 1, unit: '%', scale: 100 },
  { id: 'scale', label: '縮放', min: 0.1, max: 3, unit: '×', scale: 1 },
  { id: 'x', label: '水平 X', min: -100, max: 100, unit: '%', scale: 1 },
  { id: 'y', label: '垂直 Y', min: -100, max: 100, unit: '%', scale: 1 },
  { id: 'rotate', label: '旋轉', min: -180, max: 180, unit: '°', scale: 1 },
  { id: 'borderRadius', label: '圓角', min: 0, max: 80, unit: 'px', scale: 1 },
];

export function KeyframeCurveGraph({
  points = [],
  duration = 3,
  localT = 0,
  onSeekSec,
  clipAt = 0,
  onUpdatePoint,
  onDeletePoint,
}) {
  const [propId, setPropId] = useState('opacity');
  const [selIdx, setSelIdx] = useState(null);
  const [hoverIdx, setHoverIdx] = useState(null);
  const [activeHandle, setActiveHandle] = useState(null);
  const svgRef = useRef(null);

  const def = PROP_DEFS.find((d) => d.id === propId) || PROP_DEFS[0];
  const dur = Math.max(0.2, Number(duration) || 3);

  const uToX = (u) => PAD_L + Math.min(1, Math.max(0, u)) * PLOT_W;
  const xToU = (x) => Math.min(1, Math.max(0, (x - PAD_L) / PLOT_W));
  const valToYNorm = (val) => Math.min(1, Math.max(0, (Number(val ?? def.min) - def.min) / Math.max(0.0001, def.max - def.min)));
  const yNormToVal = (yn) => {
    const raw = def.min + Math.min(1, Math.max(0, yn)) * (def.max - def.min);
    return def.id === 'borderRadius' || def.id === 'rotate' ? Math.round(raw) : Math.round(raw * 100) / 100;
  };
  const yNormToY = (yn) => PAD_T + PLOT_H * (1 - Math.min(1.15, Math.max(-0.15, yn)));
  const yToYNorm = (y) => 1 - (y - PAD_T) / PLOT_H;

  const normPts = useMemo(
    () => points.map((p) => ({ ...p, u: clampNum((p.t || 0) / dur, 0, 1, 0) })),
    [points, dur]
  );

  const pathD = useMemo(
    () => buildBezierSvgPath(normPts, (p) => p.u, (p) => valToYNorm(p[def.id]), uToX, yNormToY),
    [normPts, def.id]
  );

  const areaD = useMemo(() => {
    if (!normPts.length) return '';
    const baseY = PAD_T + PLOT_H;
    return `${pathD} L ${uToX(normPts[normPts.length - 1].u).toFixed(1)} ${baseY} L ${uToX(normPts[0].u).toFixed(1)} ${baseY} Z`;
  }, [pathD, normPts]);

  const svgCoordsFromEvent = (ev) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || !rect.width || !rect.height) return null;
    return {
      x: ((ev.clientX - rect.left) / rect.width) * SVG_W,
      y: ((ev.clientY - rect.top) / rect.height) * SVG_H,
    };
  };

  const enableSmoothAt = (idx) => {
    const pt = normPts[idx];
    if (!pt) return;
    if (pt.smooth) {
      setSelIdx(idx);
      setActiveHandle({ idx, side: idx < normPts.length - 1 ? 'out' : 'in' });
      return;
    }
    const handles = computeSmoothHandles(normPts, idx, (p) => p.u, (p) => valToYNorm(p[def.id]));
    setSelIdx(idx);
    setActiveHandle({ idx, side: idx < normPts.length - 1 ? 'out' : 'in' });
    onUpdatePoint?.(pt.id, { smooth: true, ...handles });
    svgRef.current?.focus?.();
  };

  const clearSmoothAt = (idx) => {
    const pt = normPts[idx];
    if (!pt?.smooth) return;
    setActiveHandle(null);
    onUpdatePoint?.(pt.id, { smooth: false, inDu: undefined, inDy: undefined, outDu: undefined, outDy: undefined });
  };

  const handlePointPointerDown = (ev, idx) => {
    ev.preventDefault();
    ev.stopPropagation();
    const pt = normPts[idx];
    if (!pt) return;
    setSelIdx(idx);
    setActiveHandle(null);
    onSeekSec?.(clipAt + pt.t);
    svgRef.current?.focus?.();
    const minT = idx > 0 ? normPts[idx - 1].t + 0.03 : 0;
    const maxT = idx < normPts.length - 1 ? normPts[idx + 1].t - 0.03 : dur;

    const onMove = (m) => {
      const c = svgCoordsFromEvent(m);
      if (!c) return;
      const nextT = Math.round(clampNum(xToU(c.x) * dur, minT, maxT, pt.t) * 100) / 100;
      const nextVal = yNormToVal(yToYNorm(c.y));
      const valPatch = def.id === 'scale'
        ? { scale: nextVal, scaleX: nextVal, scaleY: nextVal }
        : { [def.id]: nextVal };
      onUpdatePoint?.(pt.id, { t: nextT, ...valPatch });
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleTangentPointerDown = (ev, idx, side) => {
    ev.preventDefault();
    ev.stopPropagation();
    const pt = normPts[idx];
    if (!pt) return;
    setSelIdx(idx);
    setActiveHandle({ idx, side });
    svgRef.current?.focus?.();
    const prevU = normPts[idx - 1]?.u ?? 0;
    const nextU = normPts[idx + 1]?.u ?? 1;
    const yn = valToYNorm(pt[def.id]);

    const onMove = (m) => {
      const c = svgCoordsFromEvent(m);
      if (!c) return;
      const mu = xToU(c.x);
      const my = yToYNorm(c.y);
      const patch = { smooth: true };
      if (side === 'in') {
        const du = clampNum(mu - pt.u, -(pt.u - prevU), -0.01, -0.08);
        const dy = clampNum(my - yn, -0.85, 0.85, 0);
        patch.inDu = Math.round(du * 1000) / 1000;
        patch.inDy = Math.round(dy * 1000) / 1000;
        if (!m.altKey && idx < normPts.length - 1) {
          const oppSpan = Math.max(0.02, nextU - pt.u);
          const curOut = clampNum(pt.outDu ?? oppSpan * 0.35, 0.02, oppSpan, oppSpan * 0.35);
          const ratio = curOut / Math.max(0.015, Math.abs(du));
          patch.outDu = Math.round(curOut * 1000) / 1000;
          patch.outDy = Math.round(clampNum(-dy * ratio, -0.85, 0.85, 0) * 1000) / 1000;
        }
      } else {
        const du = clampNum(mu - pt.u, 0.01, nextU - pt.u, 0.08);
        const dy = clampNum(my - yn, -0.85, 0.85, 0);
        patch.outDu = Math.round(du * 1000) / 1000;
        patch.outDy = Math.round(dy * 1000) / 1000;
        if (!m.altKey && idx > 0) {
          const oppSpan = Math.max(0.02, pt.u - prevU);
          const curIn = Math.abs(clampNum(pt.inDu ?? -oppSpan * 0.35, -oppSpan, -0.02, -oppSpan * 0.35));
          const ratio = curIn / Math.max(0.015, du);
          patch.inDu = -Math.round(curIn * 1000) / 1000;
          patch.inDy = Math.round(clampNum(-dy * ratio, -0.85, 0.85, 0) * 1000) / 1000;
        }
      }
      onUpdatePoint?.(pt.id, patch);
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleKeyDown = (ev) => {
    if (ev.key !== 'Delete' && ev.key !== 'Backspace') return;
    if (selIdx === null || !normPts[selIdx]) return;
    ev.preventDefault();
    ev.stopPropagation();
    const pt = normPts[selIdx];
    if (activeHandle || pt.smooth) {
      clearSmoothAt(selIdx);
    } else if (normPts.length > 1) {
      setSelIdx(null);
      onDeletePoint?.(pt.id);
    }
  };

  return (
    <div className="ac-kf-curve-box">
      <div className="ac-kf-preset-row">
        {PROP_DEFS.map((d) => (
          <button
            key={d.id}
            type="button"
            className={`ac-filter-pill ${propId === d.id ? 'active' : ''}`}
            onClick={() => setPropId(d.id)}
          >
            {T(d.label)}
          </button>
        ))}
      </div>

      <svg
        ref={svgRef}
        tabIndex={0}
        className="ac-speed-svg"
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        onKeyDown={handleKeyDown}
        role="img"
        aria-label={T('關鍵幀數值曲線')}
      >
        {[0, 0.5, 1].map((yn) => {
          const y = yNormToY(yn);
          const lblVal = def.min + yn * (def.max - def.min);
          return (
            <g key={yn}>
              <line x1={PAD_L} x2={SVG_W - PAD_R} y1={y} y2={y} className={yn === 0.5 ? 'ac-speed-ref-1x' : 'ac-speed-ref'} />
              <text x={PAD_L - 4} y={y + 3} textAnchor="end" className="ac-speed-axis-lbl">
                {Math.round(lblVal * def.scale)}{def.unit}
              </text>
            </g>
          );
        })}

        {areaD && <path d={areaD} className="ac-speed-area" />}
        {pathD && <path d={pathD} className="ac-speed-line" />}

        <line
          x1={uToX(clampNum(localT / dur, 0, 1, 0))}
          x2={uToX(clampNum(localT / dur, 0, 1, 0))}
          y1={PAD_T - 2}
          y2={PAD_T + PLOT_H + 2}
          className="ac-speed-playhead"
        />

        {normPts.map((pt, i) => {
          const cx = uToX(pt.u);
          const yn = valToYNorm(pt[def.id]);
          const cy = yNormToY(yn);
          const active = selIdx === i;
          const hovered = hoverIdx === i;
          const showHandles = pt.smooth && (active || hovered || activeHandle?.idx === i);
          const prevU = normPts[i - 1]?.u ?? 0;
          const nextU = normPts[i + 1]?.u ?? 1;
          const inX = i > 0 ? uToX(clampNum(pt.u + (pt.inDu ?? -(pt.u - prevU) * 0.35), prevU, pt.u)) : null;
          const inY = i > 0 ? yNormToY(yn + (pt.inDy ?? 0)) : null;
          const outX = i < normPts.length - 1 ? uToX(clampNum(pt.u + (pt.outDu ?? (nextU - pt.u) * 0.35), pt.u, nextU)) : null;
          const outY = i < normPts.length - 1 ? yNormToY(yn + (pt.outDy ?? 0)) : null;
          const bubbleY = cy < 28 ? cy + 16 : cy - 16;

          return (
            <g
              key={pt.id || i}
              className="ac-speed-node"
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx((cur) => (cur === i ? null : cur))}
            >
              <rect x={cx - 12} y={Math.min(cy, bubbleY) - 8} width={24} height={Math.abs(cy - bubbleY) + 18} fill="transparent" />

              {showHandles && inX !== null && (
                <>
                  <line x1={cx} y1={cy} x2={inX} y2={inY} className="ac-bezier-line" />
                  <circle
                    cx={inX}
                    cy={inY}
                    r={activeHandle?.idx === i && activeHandle?.side === 'in' ? 4.4 : 3.6}
                    className={`ac-bezier-handle ${activeHandle?.idx === i && activeHandle?.side === 'in' ? 'is-active' : ''}`}
                    onPointerDown={(e) => handleTangentPointerDown(e, i, 'in')}
                    onDoubleClick={(e) => { e.stopPropagation(); clearSmoothAt(i); }}
                  />
                </>
              )}
              {showHandles && outX !== null && (
                <>
                  <line x1={cx} y1={cy} x2={outX} y2={outY} className="ac-bezier-line" />
                  <circle
                    cx={outX}
                    cy={outY}
                    r={activeHandle?.idx === i && activeHandle?.side === 'out' ? 4.4 : 3.6}
                    className={`ac-bezier-handle ${activeHandle?.idx === i && activeHandle?.side === 'out' ? 'is-active' : ''}`}
                    onPointerDown={(e) => handleTangentPointerDown(e, i, 'out')}
                    onDoubleClick={(e) => { e.stopPropagation(); clearSmoothAt(i); }}
                  />
                </>
              )}

              <circle
                cx={cx}
                cy={cy}
                r={10}
                fill="transparent"
                style={{ cursor: 'grab' }}
                onPointerDown={(e) => handlePointPointerDown(e, i)}
                onDoubleClick={(e) => { e.stopPropagation(); if (pt.smooth) clearSmoothAt(i); }}
              />
              <circle
                cx={cx}
                cy={cy}
                r={active ? 5 : 4}
                className={`ac-speed-pt ${active ? 'is-active selected' : ''}`}
                style={{ cursor: 'grab' }}
                onPointerDown={(e) => handlePointPointerDown(e, i)}
                onDoubleClick={(e) => { e.stopPropagation(); if (pt.smooth) clearSmoothAt(i); }}
              />

              {(hovered || active) && (
                <g
                  className={`ac-curve-s-bubble ${pt.smooth ? 'is-on' : ''}`}
                  role="button"
                  aria-label={pt.smooth ? T('取消曲線延伸線') : T('加入 S 型曲線手柄')}
                  onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (pt.smooth) clearSmoothAt(i);
                    else enableSmoothAt(i);
                  }}
                >
                  <circle cx={cx} cy={bubbleY} r={7.5} className="ac-curve-s-bg" />
                  <text x={cx} y={bubbleY} className="ac-curve-s-text">S</text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
