import React, { useMemo, useRef, useState } from 'react';
import { T, uiLang } from './tr.mjs';
import { Icons } from './icons.jsx';
import { VOLUME_PRESETS, normalizeVolumeCurve, sampleVolumeCurve } from '../volume-curve.mjs';
import { buildBezierSvgPath, clampNum, computeSmoothHandles } from '../bezier-curve.mjs';

const SVG_W = 260;
const SVG_H = 126;
const PAD_L = 30;
const PAD_R = 12;
const PAD_T = 14;
const PAD_B = 14;
const PLOT_W = SVG_W - PAD_L - PAD_R;
const PLOT_H = SVG_H - PAD_T - PAD_B;

function volToY(vol) {
  const v = Math.min(2, Math.max(0, Number(vol) ?? 1));
  return PAD_T + PLOT_H * (1 - v / 2);
}

function yToVol(y) {
  const norm = 1 - Math.min(1, Math.max(0, (y - PAD_T) / PLOT_H));
  return Math.round(Math.min(2, Math.max(0, norm * 2)) * 100) / 100;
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

export function VolumeCurveEditor({
  volumeCurve = null,
  duration = 3,
  localTime = 0,
  onChangeCurve,
}) {
  const lang = uiLang();
  const normCurve = useMemo(
    () => normalizeVolumeCurve(volumeCurve) || { enabled: false, preset: 'none', points: VOLUME_PRESETS.none.points },
    [volumeCurve]
  );
  const [selIdx, setSelIdx] = useState(null);
  const [hoverIdx, setHoverIdx] = useState(null);
  const [activeHandle, setActiveHandle] = useState(null); // { idx, side: 'in'|'out' }
  const svgRef = useRef(null);
  const ptsRef = useRef([]);

  const pts = normCurve.points || VOLUME_PRESETS.none.points;
  ptsRef.current = pts;
  const dur = Math.max(0.1, Number(duration) || 0.1);
  const playU = Math.min(1, Math.max(0, Number(localTime || 0) / dur));

  const pathD = useMemo(
    () => buildBezierSvgPath(pts, (p) => p.t, (p) => p.vol / 2, uToX, yNormToY),
    [pts]
  );

  const areaD = useMemo(() => {
    const baseY = PAD_T + PLOT_H;
    return `${pathD} L ${uToX(1).toFixed(1)} ${baseY} L ${uToX(0).toFixed(1)} ${baseY} Z`;
  }, [pathD]);

  const commitCurve = (nextPts, preset = 'custom', enabled = true) => {
    const cleaned = normalizeVolumeCurve({ enabled, preset, points: nextPts });
    onChangeCurve?.(cleaned);
  };

  const applyPreset = (key) => {
    const def = VOLUME_PRESETS[key] || VOLUME_PRESETS['fade-io'];
    setSelIdx(null);
    setActiveHandle(null);
    if (key === 'none') {
      onChangeCurve?.({ enabled: false, preset: 'none', points: def.points.map((pt) => ({ ...pt })) });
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
    const handles = computeSmoothHandles(curPts, idx, (p) => p.t, (p) => p.vol / 2);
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
      const nextVol = yToVol(c.y);
      let nextU = startPts[idx].t;
      if (!isEdge) {
        const minU = (startPts[idx - 1]?.t ?? 0) + 0.03;
        const maxU = (startPts[idx + 1]?.t ?? 1) - 0.03;
        nextU = Math.min(maxU, Math.max(minU, xToU(c.x)));
      }
      const nextPts = startPts.map((p, i) => (i === idx ? { ...p, t: nextU, vol: nextVol } : p));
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
    const yn = pt.vol / 2;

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

  const addKeyframeAt = (targetU, targetVol = null) => {
    const u = Math.min(1, Math.max(0, Math.round(targetU * 1000) / 1000));
    const existingIdx = pts.findIndex((p) => Math.abs(p.t - u) < 0.025);
    if (existingIdx >= 0) {
      setSelIdx(existingIdx);
      if (targetVol !== null) {
        const nextPts = pts.map((p, i) => (i === existingIdx ? { ...p, vol: targetVol } : p));
        commitCurve(nextPts, 'custom', true);
      }
      return;
    }
    const v = targetVol !== null ? targetVol : Math.round(sampleVolumeCurve(pts, u) * 100) / 100;
    const newId = `vk-${Date.now().toString(36).slice(-4)}`;
    const nextPts = [...pts, { id: newId, t: u, vol: v }].sort((a, b) => a.t - b.t);
    const nextIdx = nextPts.findIndex((p) => p.id === newId);
    setSelIdx(nextIdx >= 0 ? nextIdx : null);
    commitCurve(nextPts, 'custom', true);
  };

  const handleSvgClick = (ev) => {
    if (ev.target.closest('.ac-speed-node, .ac-curve-s-bubble, .ac-bezier-handle')) return;
    const c = svgCoordsFromEvent(ev);
    if (!c) return;
    const u = Math.min(0.98, Math.max(0.02, (c.x - PAD_L) / PLOT_W));
    const vol = yToVol(c.y);
    addKeyframeAt(u, vol);
  };

  const removePoint = (idx) => {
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
      removePoint(selIdx);
    }
  };

  const selPt = selIdx !== null && pts[selIdx] ? pts[selIdx] : null;
  const presetLabel = (def) => def[['zh', 'en', 'ko', 'ja'][lang] || 'zh'] || def.zh;

  return (
    <div className="ac-speed-editor ac-vol-editor">
      <div className="ac-speed-presets">
        {Object.entries(VOLUME_PRESETS).map(([key, def]) => {
          const active = key === 'none' ? !normCurve.enabled : (normCurve.enabled && normCurve.preset === key);
          return (
            <button
              key={key}
              type="button"
              className={`ac-speed-preset-btn ${active ? 'is-active' : ''}`}
              onClick={() => applyPreset(key)}
            >
              {presetLabel(def)}
            </button>
          );
        })}
      </div>

      <svg
        ref={svgRef}
        tabIndex={0}
        className="ac-speed-svg ac-vol-svg"
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        onClick={handleSvgClick}
        onKeyDown={handleKeyDown}
        role="img"
        aria-label={T('音量關鍵幀曲線')}
      >
        {[2, 1, 0.5, 0].map((v) => {
          const y = volToY(v);
          return (
            <g key={v}>
              <line
                x1={PAD_L}
                x2={SVG_W - PAD_R}
                y1={y}
                y2={y}
                className={v === 1 ? 'ac-speed-grid-1x' : 'ac-speed-grid'}
              />
              <text x={PAD_L - 4} y={y + 3} textAnchor="end" className="ac-speed-axis-lbl">
                {Math.round(v * 100)}%
              </text>
            </g>
          );
        })}

        <path d={areaD} className="ac-speed-area" />
        <path d={pathD} className="ac-speed-path" fill="none" />

        <line
          x1={uToX(playU)}
          x2={uToX(playU)}
          y1={PAD_T - 2}
          y2={PAD_T + PLOT_H}
          className="ac-speed-playhead"
        />

        {pts.map((pt, i) => {
          const cx = uToX(pt.t);
          const cy = volToY(pt.vol);
          const isEdge = i === 0 || i === pts.length - 1;
          const active = selIdx === i;
          const hovered = hoverIdx === i;
          const yn = pt.vol / 2;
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
              key={pt.id || i}
              className="ac-speed-node"
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx((cur) => (cur === i ? null : cur))}
            >
              {/* Invisible hover bridge so moving mouse from dot up to S bubble keeps hover open */}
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
                onPointerDown={(e) => handlePointPointerDown(e, i)}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  if (pt.smooth) clearSmoothAt(i);
                  else if (!isEdge) removePoint(i);
                }}
              />
              <circle
                cx={cx}
                cy={cy}
                r={active ? 5.2 : 4.2}
                className={`ac-speed-dot ${active ? 'is-selected' : ''} ${isEdge ? 'is-edge' : ''}`}
                style={{ cursor: isEdge ? 'ns-resize' : 'grab' }}
                onPointerDown={(e) => handlePointPointerDown(e, i)}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  if (pt.smooth) clearSmoothAt(i);
                  else if (!isEdge) removePoint(i);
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

      <div className="ac-vol-actions">
        <button
          type="button"
          className="ac-secondary-btn xs"
          onClick={() => addKeyframeAt(playU)}
          title={T('在目前播放頭位置新增音量關鍵幀')}
        >
          <Icons.Plus size={12} />
          <span>{T('在播放頭加關鍵幀')}</span>
        </button>
        {normCurve.enabled && (
          <button type="button" className="ac-secondary-btn xs" onClick={() => applyPreset('none')}>
            {T('重設曲線')}
          </button>
        )}
      </div>

      {selPt ? (
        <div className="ac-curve-pt-bar">
          <div className="ac-curve-pt-top">
            <span>{(selPt.t * dur).toFixed(2)}s · {Math.round(selPt.vol * 100)}%</span>
            <div style={{ display: 'flex', gap: 4 }}>
              <button
                type="button"
                className={`ac-ghost-btn xs ${selPt.smooth ? 'active' : ''}`}
                onClick={() => (selPt.smooth ? clearSmoothAt(selIdx) : enableSmoothAt(selIdx))}
                title={selPt.smooth ? T('移除 S 曲線延伸線（或雙擊點／按 Delete）') : T('拉出 S 曲線延伸線')}
              >
                {selPt.smooth ? T('取消 S 延伸線') : T('S 曲線手柄')}
              </button>
              {selIdx > 0 && selIdx < pts.length - 1 && (
                <button type="button" className="ac-danger-btn xs" onClick={() => removePoint(selIdx)} title={T('刪除此關鍵幀')}>
                  <Icons.Trash size={11} />
                </button>
              )}
            </div>
          </div>
          <input
            type="range"
            aria-label={T('節點音量百分比')}
            min={0}
            max={200}
            step={5}
            value={Math.round(selPt.vol * 100)}
            onChange={(e) => {
              const nextVol = Math.round(Math.min(200, Math.max(0, Number(e.target.value)))) / 100;
              const nextPts = pts.map((p, i) => (i === selIdx ? { ...p, vol: nextVol } : p));
              commitCurve(nextPts, 'custom', true);
            }}
          />
        </div>
      ) : (
        <div className="ac-speed-hint">{T('懸浮點位按 S 可拉出延伸線調 S 型曲線；雙擊或按 Delete 取消')}</div>
      )}
    </div>
  );
}
