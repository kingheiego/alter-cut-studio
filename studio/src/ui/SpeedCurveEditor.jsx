import React, { useMemo, useRef, useState } from 'react';
import { T } from './tr.mjs';
import { Icons } from './icons.jsx';
import { SPEED_PRESETS, normalizeSpeedCurve, curvedDuration, rateToNormLog } from '../speed-curve.mjs';
import { buildBezierSvgPath, clampNum, computeSmoothHandles } from '../bezier-curve.mjs';

const QUICK_SPEEDS = [0.25, 0.5, 0.75, 1, 1.5, 2, 4];
const SVG_W = 260;
const SVG_H = 126;
const PAD_L = 24;
const PAD_R = 12;
const PAD_T = 14;
const PAD_B = 14;
const PLOT_W = SVG_W - PAD_L - PAD_R;
const PLOT_H = SVG_H - PAD_T - PAD_B;

function rateToY(rate) {
  return PAD_T + PLOT_H * (1 - rateToNormLog(rate));
}

function yToRate(y) {
  const norm = 1 - Math.min(1, Math.max(0, (y - PAD_T) / PLOT_H));
  const r = Math.pow(2, Math.log2(0.1) + norm * (Math.log2(8) - Math.log2(0.1)));
  return Math.round(Math.min(8, Math.max(0.1, r)) * 20) / 20;
}

function yNormToY(yn) {
  return PAD_T + PLOT_H * (1 - Math.min(1.15, Math.max(-0.15, yn)));
}

function yToYNorm(y) {
  return 1 - (y - PAD_T) / PLOT_H;
}

function uToX(u) {
  return PAD_L + Math.min(1, Math.max(0, Number(u) || 0)) * PLOT_W;
}

function xToU(x) {
  return Math.round(Math.min(0.98, Math.max(0.02, (x - PAD_L) / PLOT_W)) * 1000) / 1000;
}

export function SpeedCurveEditor({
  speed = 1,
  speedCurve = null,
  baseDuration = 4,
  localTime = 0,
  onChangeSpeed,
  onChangeCurve,
}) {
  const normCurve = useMemo(() => normalizeSpeedCurve(speedCurve) || { enabled: false, preset: 'none', points: SPEED_PRESETS.none.points }, [speedCurve]);
  const [tab, setTab] = useState(() => (normCurve.enabled ? 'curve' : 'normal'));
  const [selIdx, setSelIdx] = useState(null);
  const [hoverIdx, setHoverIdx] = useState(null);
  const [activeHandle, setActiveHandle] = useState(null);
  const svgRef = useRef(null);
  const ptsRef = useRef([]);

  const effSpeed = Math.min(8, Math.max(0.1, Number(speed) || 1));
  const srcDur = Math.max(0.05, Number(baseDuration) || 0.05);
  const outDur = tab === 'curve' && normCurve.enabled
    ? curvedDuration(normCurve, srcDur, effSpeed)
    : srcDur / effSpeed;

  const pts = normCurve.points;
  ptsRef.current = pts;

  const pathD = useMemo(
    () => buildBezierSvgPath(pts, (p) => p.t, (p) => rateToNormLog(p.rate), uToX, yNormToY),
    [pts]
  );

  const areaD = useMemo(() => {
    const baseY = PAD_T + PLOT_H;
    return `${pathD} L ${uToX(1).toFixed(1)} ${baseY} L ${uToX(0).toFixed(1)} ${baseY} Z`;
  }, [pathD]);

  const playheadU = outDur > 0.05 ? Math.min(1, Math.max(0, Number(localTime) / outDur)) : 0;

  const commitCurve = (nextPts, preset = 'custom', enabled = true) => {
    const cleaned = normalizeSpeedCurve({ enabled, preset, points: nextPts });
    onChangeCurve?.(cleaned);
  };

  const applyPreset = (key) => {
    const def = SPEED_PRESETS[key] || SPEED_PRESETS.montage;
    setSelIdx(null);
    setActiveHandle(null);
    if (key === 'none') {
      onChangeCurve?.({ enabled: false, preset: 'none', points: def.points });
      onChangeSpeed?.(1);
    } else {
      commitCurve(def.points.map((pt) => ({ ...pt })), key, true);
    }
  };

  const svgCoordsFromEvent = (ev) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || !rect.width || !rect.height) return null;
    return {
      x: ((ev.clientX - rect.left) / rect.width) * SVG_W,
      y: ((ev.clientY - rect.top) / rect.height) * SVG_H,
    };
  };

  const enableSmoothAt = (idx) => {
    const curPts = ptsRef.current;
    const pt = curPts[idx];
    if (!pt) return;
    if (pt.smooth) {
      setSelIdx(idx);
      setActiveHandle({ idx, side: idx < curPts.length - 1 ? 'out' : 'in' });
      return;
    }
    const handles = computeSmoothHandles(curPts, idx, (p) => p.t, (p) => rateToNormLog(p.rate));
    const nextPts = curPts.map((p, i) => (i === idx ? { ...p, smooth: true, ...handles } : p));
    setSelIdx(idx);
    setActiveHandle({ idx, side: idx < curPts.length - 1 ? 'out' : 'in' });
    commitCurve(nextPts, 'custom', true);
    svgRef.current?.focus?.();
  };

  const clearSmoothAt = (idx) => {
    const curPts = ptsRef.current;
    const pt = curPts[idx];
    if (!pt?.smooth) return;
    const nextPts = curPts.map((p, i) => {
      if (i !== idx) return p;
      const { smooth, inDu, inDy, outDu, outDy, ...rest } = p;
      return rest;
    });
    setActiveHandle(null);
    commitCurve(nextPts, 'custom', true);
  };

  const handlePointPointerDown = (ev, idx) => {
    ev.preventDefault();
    ev.stopPropagation();
    setSelIdx(idx);
    setActiveHandle(null);
    svgRef.current?.focus?.();
    const startPts = pts.map((p) => ({ ...p }));
    const isEdge = idx === 0 || idx === startPts.length - 1;
    const onMove = (m) => {
      const c = svgCoordsFromEvent(m);
      if (!c) return;
      const nextRate = yToRate(c.y);
      let nextU = startPts[idx].t;
      if (!isEdge) {
        const minU = (startPts[idx - 1]?.t ?? 0) + 0.03;
        const maxU = (startPts[idx + 1]?.t ?? 1) - 0.03;
        nextU = Math.min(maxU, Math.max(minU, xToU(c.x)));
      }
      const nextPts = startPts.map((p, i) => (i === idx ? { ...p, t: nextU, rate: nextRate } : p));
      commitCurve(nextPts, 'custom', true);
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
    setSelIdx(idx);
    setActiveHandle({ idx, side });
    svgRef.current?.focus?.();
    const startPts = pts.map((p) => ({ ...p }));
    const pt = startPts[idx];
    if (!pt) return;
    const prevT = startPts[idx - 1]?.t ?? 0;
    const nextT = startPts[idx + 1]?.t ?? 1;
    const yn = rateToNormLog(pt.rate);

    const onMove = (m) => {
      const c = svgCoordsFromEvent(m);
      if (!c) return;
      const mu = (c.x - PAD_L) / PLOT_W;
      const my = yToYNorm(c.y);
      const nextPt = { ...pt, smooth: true };
      if (side === 'in') {
        const du = clampNum(mu - pt.t, -(pt.t - prevT), -0.01, -0.08);
        const dy = clampNum(my - yn, -0.85, 0.85, 0);
        nextPt.inDu = Math.round(du * 1000) / 1000;
        nextPt.inDy = Math.round(dy * 1000) / 1000;
        if (!m.altKey && idx < startPts.length - 1) {
          const oppSpan = Math.max(0.02, nextT - pt.t);
          const curOutLen = clampNum(pt.outDu ?? oppSpan * 0.35, 0.02, oppSpan, oppSpan * 0.35);
          const ratio = curOutLen / Math.max(0.015, Math.abs(du));
          nextPt.outDu = Math.round(clampNum(curOutLen, 0.01, oppSpan) * 1000) / 1000;
          nextPt.outDy = Math.round(clampNum(-dy * ratio, -0.85, 0.85, 0) * 1000) / 1000;
        }
      } else {
        const du = clampNum(mu - pt.t, 0.01, nextT - pt.t, 0.08);
        const dy = clampNum(my - yn, -0.85, 0.85, 0);
        nextPt.outDu = Math.round(du * 1000) / 1000;
        nextPt.outDy = Math.round(dy * 1000) / 1000;
        if (!m.altKey && idx > 0) {
          const oppSpan = Math.max(0.02, pt.t - prevT);
          const curInLen = Math.abs(clampNum(pt.inDu ?? -oppSpan * 0.35, -oppSpan, -0.02, -oppSpan * 0.35));
          const ratio = curInLen / Math.max(0.015, du);
          nextPt.inDu = -Math.round(clampNum(curInLen, 0.01, oppSpan) * 1000) / 1000;
          nextPt.inDy = Math.round(clampNum(-dy * ratio, -0.85, 0.85, 0) * 1000) / 1000;
        }
      }
      commitCurve(startPts.map((p, i) => (i === idx ? nextPt : p)), 'custom', true);
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleSvgClick = (ev) => {
    if (ev.target.closest('.ac-speed-node, .ac-curve-s-bubble, .ac-bezier-handle')) return;
    const c = svgCoordsFromEvent(ev);
    if (!c || pts.length >= 16) return;
    const u = xToU(c.x);
    if (pts.some((p) => Math.abs(p.t - u) < 0.035)) return;
    const rate = yToRate(c.y);
    const nextPts = [...pts, { t: u, rate }].sort((a, b) => a.t - b.t);
    const newIdx = nextPts.findIndex((p) => p.t === u);
    setSelIdx(newIdx >= 0 ? newIdx : null);
    commitCurve(nextPts, 'custom', true);
  };

  const deleteMiddlePoint = (idx) => {
    if (idx <= 0 || idx >= pts.length - 1 || pts.length <= 2) return;
    const nextPts = pts.filter((_, i) => i !== idx);
    setSelIdx(null);
    setActiveHandle(null);
    commitCurve(nextPts, 'custom', true);
  };

  const handleKeyDown = (ev) => {
    if (ev.key !== 'Delete' && ev.key !== 'Backspace') return;
    if (selIdx === null || !pts[selIdx]) return;
    ev.preventDefault();
    ev.stopPropagation();
    if (activeHandle || pts[selIdx].smooth) {
      clearSmoothAt(selIdx);
    } else if (selIdx > 0 && selIdx < pts.length - 1) {
      deleteMiddlePoint(selIdx);
    }
  };

  const activePt = selIdx !== null && pts[selIdx] ? pts[selIdx] : null;

  return (
    <div className="ac-speed-editor">
      <div className="ac-speed-tabs" role="tablist" aria-label={T('速度倍率')}>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'normal'}
          className={`ac-speed-tab ${tab === 'normal' ? 'is-active active' : ''}`}
          onClick={() => {
            setTab('normal');
            if (normCurve.enabled) onChangeCurve?.({ ...normCurve, enabled: false });
          }}
        >
          {T('常規變速')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'curve'}
          className={`ac-speed-tab ${tab === 'curve' ? 'is-active active' : ''}`}
          onClick={() => {
            setTab('curve');
            if (!normCurve.enabled) {
              const initPts = pts.length >= 2 && normCurve.preset !== 'none' ? pts : SPEED_PRESETS.montage.points;
              const initPreset = pts.length >= 2 && normCurve.preset !== 'none' ? normCurve.preset : 'montage';
              commitCurve(initPts, initPreset, true);
            }
          }}
        >
          {T('曲線變速')}
        </button>
      </div>

      {tab === 'normal' ? (
        <div className="ac-speed-normal">
          <div className="ac-speed-slider-row">
            <span>{T('倍速')}</span>
            <input
              type="range"
              className="ac-range"
              aria-label={T('倍速')}
              min="0.1"
              max="8"
              step="0.05"
              value={effSpeed}
              onChange={(e) => {
                if (normCurve.enabled) onChangeCurve?.({ ...normCurve, enabled: false });
                onChangeSpeed?.(Number(e.target.value));
              }}
            />
            <span className="ac-mono-val">{effSpeed.toFixed(2).replace(/\.?0+$/, '')}×</span>
          </div>
          <div className="ac-speed-presets">
            {QUICK_SPEEDS.map((s) => (
              <button
                key={s}
                type="button"
                className={`ac-seg-btn ${Math.abs(effSpeed - s) < 0.03 ? 'active' : ''}`}
                onClick={() => {
                  if (normCurve.enabled) onChangeCurve?.({ ...normCurve, enabled: false });
                  onChangeSpeed?.(s);
                }}
              >
                {s}×
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="ac-speed-curve-pane">
          <div className="ac-speed-presets">
            {Object.entries(SPEED_PRESETS).map(([k, def]) => (
              <button
                key={k}
                type="button"
                className={`ac-seg-btn ${normCurve.enabled && normCurve.preset === k ? 'active' : ''}`}
                onClick={() => applyPreset(k)}
              >
                {T(def.label)}
              </button>
            ))}
          </div>

          <svg
            ref={svgRef}
            tabIndex={0}
            className="ac-speed-svg"
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            role="img"
            aria-label={T('曲線變速')}
            onClick={handleSvgClick}
            onKeyDown={handleKeyDown}
          >
            {[0.25, 1, 2, 4, 8].map((refRate) => {
              const y = rateToY(refRate);
              return (
                <g key={refRate}>
                  <line x1={PAD_L} x2={SVG_W - PAD_R} y1={y} y2={y} className={refRate === 1 ? 'ac-speed-ref-1x' : 'ac-speed-ref'} />
                  <text x={2} y={y + 3} className="ac-speed-axis-lbl">{refRate}×</text>
                </g>
              );
            })}
            <path d={areaD} className="ac-speed-area" />
            <path d={pathD} className="ac-speed-line" />
            <line x1={uToX(playheadU)} x2={uToX(playheadU)} y1={PAD_T - 2} y2={PAD_T + PLOT_H + 2} className="ac-speed-playhead" />

            {pts.map((pt, i) => {
              const cx = uToX(pt.t);
              const cy = rateToY(pt.rate);
              const isEdge = i === 0 || i === pts.length - 1;
              const active = selIdx === i;
              const hovered = hoverIdx === i;
              const yn = rateToNormLog(pt.rate);
              const showHandles = pt.smooth && (active || hovered || activeHandle?.idx === i);
              const prevT = pts[i - 1]?.t ?? 0;
              const nextT = pts[i + 1]?.t ?? 1;
              const inX = i > 0 ? uToX(clampNum(pt.t + (pt.inDu ?? -(pt.t - prevT) * 0.35), prevT, pt.t)) : null;
              const inY = i > 0 ? yNormToY(yn + (pt.inDy ?? 0)) : null;
              const outX = i < pts.length - 1 ? uToX(clampNum(pt.t + (pt.outDu ?? (nextT - pt.t) * 0.35), pt.t, nextT)) : null;
              const outY = i < pts.length - 1 ? yNormToY(yn + (pt.outDy ?? 0)) : null;
              const bubbleY = cy < 28 ? cy + 16 : cy - 16;

              return (
                <g
                  key={`${i}-${pt.t}`}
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
                    style={{ cursor: isEdge ? 'ns-resize' : 'grab' }}
                    onPointerDown={(ev) => handlePointPointerDown(ev, i)}
                    onDoubleClick={(ev) => {
                      ev.stopPropagation();
                      if (pt.smooth) clearSmoothAt(i);
                      else if (!isEdge) deleteMiddlePoint(i);
                    }}
                  />
                  <circle
                    data-speed-pt={i}
                    cx={cx}
                    cy={cy}
                    r={active ? 5.5 : 4.2}
                    className={`ac-speed-pt ${active ? 'is-active selected' : ''}`}
                    style={{ cursor: isEdge ? 'ns-resize' : 'grab' }}
                    onPointerDown={(ev) => handlePointPointerDown(ev, i)}
                    onDoubleClick={(ev) => {
                      ev.stopPropagation();
                      if (pt.smooth) clearSmoothAt(i);
                      else if (!isEdge) deleteMiddlePoint(i);
                    }}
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

          <div className="ac-speed-curve-meta">
            <small>{activePt ? `${Math.round(activePt.t * 100)}% · ${activePt.rate}×` : T('懸浮點位按 S 可拉出延伸線；雙擊或 Delete 取消')}</small>
            <div style={{ display: 'flex', gap: 4 }}>
              {activePt && (
                <button
                  type="button"
                  className={`ac-ghost-btn xs ${activePt.smooth ? 'active' : ''}`}
                  onClick={() => (activePt.smooth ? clearSmoothAt(selIdx) : enableSmoothAt(selIdx))}
                >
                  {activePt.smooth ? T('取消 S 延伸線') : T('S 曲線手柄')}
                </button>
              )}
              {selIdx !== null && selIdx > 0 && selIdx < pts.length - 1 && (
                <button type="button" className="ac-ghost-btn xs" onClick={() => deleteMiddlePoint(selIdx)}>
                  <Icons.Trash size={11} />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="ac-speed-dur-summary">
        <span>{T('原始長度')}: {srcDur.toFixed(1)}s</span>
        <span>→</span>
        <strong>{T('變速後')}: {outDur.toFixed(1)}s</strong>
      </div>
    </div>
  );
}
