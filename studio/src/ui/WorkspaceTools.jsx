import React, { useState, useEffect } from 'react';
import { T } from './tr.mjs';
import { Icons, Select } from './icons.jsx';
import { Tool, say } from './CardTools.jsx';
import { ModalDialog } from './Modals.jsx';
import { canvasSize, ratioNames, lengthOf } from '../model.mjs';
import { ValueField } from './ValueField.jsx';
import { fpsOptions, formats, qualities, patterns, colorOf, colors, videoCodecs, bitrateModes, resPresets, colorSubsamplings, audioSampleRates, audioBitrates, estimateExportSizeBytes } from '../workspace-options.mjs';
import { useLT, setUi } from './LiveTheatreStore.mjs';

const keys = ['left', 'right', 'bottom'];
const defaults = { left: 396, right: 304, bottom: 268 };
const labels = {
  left: ['素材庫', 'Library', '라이브러리', '素材庫'],
  right: ['參數', 'Inspector', '속성', 'プロパティ'],
  bottom: ['時間軸', 'Timeline', '타임라인', 'タイムライン'],
  stageTools: ['畫布工具列', 'Stage Tools', '캔버스 도구', 'キャンバスツール'],
};

export function useDock(lang) {
  const [d, set] = useState(() => {
    try {
      return { ...defaults, ...JSON.parse(localStorage.getItem('alter.docks') || '{}') };
    } catch {
      return defaults;
    }
  });
  const [userResizedLeft, setUserResizedLeft] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('alter.docks') || '{}');
      return typeof saved.left === 'number' && Math.abs(saved.left - defaults.left) > 2;
    } catch {
      return false;
    }
  });
  const [userResizedRight, setUserResizedRight] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('alter.docks') || '{}');
      return typeof saved.right === 'number' && Math.abs(saved.right - defaults.right) > 2;
    } catch {
      return false;
    }
  });
  useEffect(() => {
    localStorage.setItem('alter.docks', JSON.stringify(d));
  }, [d]);

  const controls = [
    ...keys.map((k, i) => {
      const I = [Icons.Folder, Icons.Layers, Icons.Timeline][i];
      return (
        <Tool
          key={k}
          label={say(lang, ...labels[k])}
          aria-pressed={!d[k + 'Off']}
          onClick={() => set((s) => ({ ...s, [k + 'Off']: !s[k + 'Off'] }))}
        >
          <I size={14} />
        </Tool>
      );
    }),
    <Tool
      key="stageTools"
      label={say(lang, ...labels.stageTools)}
      aria-pressed={!d.stageToolsOff}
      onClick={() => set((s) => ({ ...s, stageToolsOff: !s.stageToolsOff }))}
    >
      <Icons.StageRail size={14} />
    </Tool>,
  ];

  const bound = (k, n) => {
    if (k === 'bottom') return Math.max(145, Math.min(innerHeight * 0.58, n));
    if (k === 'left') return Math.max(220, Math.min(Math.max(440, innerWidth * 0.62), n));
    return Math.max(220, Math.min(Math.max(460, innerWidth * 0.48), n));
  };
  const grip = (k) =>
    d[k + 'Off'] ? null : (
      <div
        role="separator"
        tabIndex={0}
        aria-label={say(lang, ...labels[k])}
        aria-orientation={k === 'bottom' ? 'horizontal' : 'vertical'}
        aria-valuenow={Math.round(d[k])}
        className={'ac-grip ' + k}
        onDoubleClick={k === 'left' || k === 'right' ? () => {
          if (k === 'left') setUserResizedLeft(true);
          else setUserResizedRight(true);
          set((s) => {
            const cur = Number(s[k]) || defaults[k];
            const next = k === 'left'
              ? (cur < 460 ? 520 : cur < 610 ? 660 : defaults.left)
              : (cur < 360 ? 380 : cur < 440 ? 460 : defaults.right);
            return { ...s, [k]: bound(k, next) };
          });
        } : undefined}
        onKeyDown={(e) => {
          if (!['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
          e.preventDefault();
          e.stopPropagation();
          const sign = ['ArrowRight', 'ArrowDown'].includes(e.key) ? 1 : -1;
          if (k === 'left') setUserResizedLeft(true);
          if (k === 'right') setUserResizedRight(true);
          set((s) => ({ ...s, [k]: bound(k, s[k] + sign * (k === 'left' ? 1 : -1) * 12) }));
        }}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          const el = e.currentTarget;
          const axis = k === 'bottom' ? 'clientY' : 'clientX';
          const x = e[axis];
          const base = d[k];
          el.setPointerCapture(e.pointerId);
          el.onpointermove = (m) => {
            if (k === 'left') setUserResizedLeft(true);
            if (k === 'right') setUserResizedRight(true);
            set((s) => ({ ...s, [k]: bound(k, base + (m[axis] - x) * (k === 'left' ? 1 : -1)) }));
          };
          el.onlostpointercapture = () => { el.onpointermove = null; };
        }}
      />
    );

  return {
    controls,
    grip,
    rightOff: !!d.rightOff,
    stageToolsOff: !!d.stageToolsOff,
    toggleStageTools: () => set((s) => ({ ...s, stageToolsOff: !s.stageToolsOff })),
    setRightOff: (val) => set((s) => ({ ...s, rightOff: typeof val === 'function' ? val(!!s.rightOff) : !!val })),
    props: {
      className:
        'ac-editor-main ' +
        keys.filter((k) => d[k + 'Off']).map((k) => 'hide-' + k).join(' ') +
        (d.stageToolsOff ? ' hide-stage-tools' : '') +
        (userResizedLeft ? ' user-resized-left' : '') +
        (userResizedRight ? ' user-resized-right' : ''),
      style: { '--dock-left': d.left + 'px', '--dock-right': d.right + 'px', '--dock-bottom': d.bottom + 'px' },
    },
  };
}

export function ProjectSettings({ p, media = [], lang, commit, close, exporting = false, onSmartReframe = null, reframeBusy = false }) {
  const { ui: ltUi } = useLT();
  const [s, set] = useState({
    ...p,
    exportConfig: {
      filename: p.exportConfig?.filename || p.name || 'altercut-export',
      resPreset: p.exportConfig?.resPreset || (p.ultraHD ? '4k' : p.fullHD ? '1080p' : '540p'),
      videoCodec: p.exportConfig?.videoCodec || (p.outputFormat === 'webm' ? 'vp9' : 'h264'),
      bitrateMode: p.exportConfig?.bitrateMode || 'recommended',
      customBitrateMbps: p.exportConfig?.customBitrateMbps || 14,
      colorSubsampling: p.exportConfig?.colorSubsampling || '420',
      rangeMode: p.exportConfig?.rangeMode || 'full',
      rangeIn: p.exportConfig?.rangeIn ?? 0,
      rangeOut: p.exportConfig?.rangeOut ?? 0,
      audioSampleRate: p.exportConfig?.audioSampleRate || 48000,
      audioBitrate: p.exportConfig?.audioBitrate || 192,
      loudnorm: Boolean(p.exportConfig?.loudnorm),
      audioDenoise: Boolean(p.exportConfig?.audioDenoise),
      exportSrt: Boolean(p.exportConfig?.exportSrt),
    },
  });
  const [fpsDetecting, setFpsDetecting] = useState(false);
  const [fpsNote, setFpsNote] = useState('');
  const [railLabels, setRailLabels] = useState(() => {
    try { return localStorage.getItem('alter.railLabels') !== '0'; } catch { return true; }
  });
  const toggleRailLabels = (next) => {
    setRailLabels(next);
    try { localStorage.setItem('alter.railLabels', next ? '1' : '0'); } catch {}
    window.dispatchEvent(new Event('alter:rail-labels'));
  };
  const put = (k, v) => set((a) => ({ ...a, [k]: v }));
  const putEc = (k, v) => set((a) => ({ ...a, exportConfig: { ...(a.exportConfig || {}), [k]: v } }));
  const tr = (...a) => say(lang, ...a);

  const handleSmartDetectFps = async () => {
    const ids = [...new Set([...(s.clips || []).map((c) => c.id), ...(s.mediaIds || [])].filter(Boolean))];
    if (!ids.length) {
      setFpsNote(T('目前專案尚無影片素材'));
      return;
    }
    setFpsDetecting(true);
    try {
      const r = await fetch('/api/project/detect-fps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids }),
      });
      const res = await r.json().catch(() => ({}));
      if (r.ok && res.recommendedFps) {
        put('fps', res.recommendedFps);
        const parts = (res.breakdown || []).map((b) => `${b.fps}fps ×${b.count}`).join(' · ');
        setFpsNote(
          res.totalChecked
            ? `${T('已配對')} ${res.recommendedFps} fps${parts ? `（${parts}）` : ''}`
            : T('目前專案尚無可偵測素材')
        );
      } else {
        setFpsNote(T('無法偵測素材幀率'));
      }
    } catch {
      setFpsNote(T('無法偵測素材幀率'));
    } finally {
      setFpsDetecting(false);
    }
  };
  const [w, h] = canvasSize(s);
  const supportsUHD=['wide','tall'].includes(s.size);
  const scale = s.ultraHD&&supportsUHD ? 4 : s.fullHD ? 2 : 1;
  const totalSec = Math.max(0.5, lengthOf(s) / (s.fps || 30));
  const ec = s.exportConfig || {};
  const resDims = (() => {
    if (s.customCanvas) return s.customCanvas;
    const baseShort = Math.min(w, h);
    const shortTarget = { '480p': 480, '540p': 540, '720p': 720, '1080p': 1080, '2k': 1440, '4k': 2160 }[ec.resPreset] || (baseShort * scale);
    const mult = shortTarget / Math.max(1, baseShort);
    return [Math.max(64, Math.round((w * mult) / 2) * 2), Math.max(64, Math.round((h * mult) / 2) * 2)];
  })();
  const exportRangeSec = ec.rangeMode === 'custom' && ec.rangeOut > ec.rangeIn
    ? Math.max(0.5, Math.min(totalSec, ec.rangeOut - ec.rangeIn))
    : totalSec;
  const estBytes = estimateExportSizeBytes({ ...ec, outputFormat: s.outputFormat, includeAudio: s.includeAudio }, exportRangeSec, resDims[0], resDims[1], s.fps || 30);
  const estMbText = estBytes >= 1024 * 1024 ? `~${(estBytes / (1024 * 1024)).toFixed(1)} MB` : `~${Math.max(10, Math.round(estBytes / 1024))} KB`;
  const title = exporting
    ? tr('匯出影片與參數設定', 'Export video', '영상 내보내기', '動画を書き出す')
    : tr('專案與畫布設定', 'Project & canvas', '프로젝트 설정', 'プロジェクト設定');

  const ratioGlyphSize = {
    tall: [8, 13],
    wide: [14, 8],
    square: [11, 11],
    portrait: [9, 12],
    classic: [12, 9],
    classicTall: [9, 12],
    cinema: [15, 6],
  };
  const bgMode = s.backgroundBlur ? 'blur' : s.backgroundPattern ? 'pattern' : 'solid';
  const curColor = colorOf(s).toLowerCase();
  const bgPresets = ['#000000', '#0f172a', '#18181b', '#ffffff', '#f4f4f5', '#312e81'];

  return (
    <ModalDialog title={title} close={close} wide={exporting}>
      <form
        className={exporting ? 'ac-export-modal' : 'ac-settings'}
        onSubmit={(e) => {
          e.preventDefault();
          close();
          commit(
            Object.fromEntries(
              ['name', 'size', 'customCanvas', 'fps', 'fullHD', 'ultraHD', 'outputFormat', 'quality', 'includeAudio', 'backgroundColor', 'backgroundBlur', 'backgroundPattern', 'exportConfig'].map((k) => [k, s[k]])
            )
          );
        }}
      >
        {!exporting && (
          <>
            <div className="ac-set-section">
              <span className="ac-set-label">{tr('畫布與背景', 'Canvas & background', '캔버스 및 배경', 'キャンバスと背景')}</span>
              <div className="ac-set-group">
                <div className="ac-set-row">
                  <div className="ac-set-row-copy">
                    <b>{tr('專案名稱', 'Name', '이름', '名前')}</b>
                  </div>
                  <div className="ac-set-row-ctrl is-grow">
                    <input
                      aria-label={tr('專案名稱', 'Name', '이름', '名前')}
                      className="ac-text-input"
                      maxLength={100}
                      value={s.name || ''}
                      onChange={(e) => set({ ...s, name: e.target.value })}
                    />
                  </div>
                </div>

                <div className="ac-set-row is-stack">
                  <div className="ac-set-row-head">
                    <div className="ac-set-row-copy">
                      <b>{tr('畫布比例', 'Canvas ratio', '화면 비율', '画面比率')}</b>
                    </div>
                    <span className="ac-meta-chip">
                      {s.customCanvas ? `${s.customCanvas[0]} × ${s.customCanvas[1]}` : `${w * scale} × ${h * scale}`}
                    </span>
                  </div>
                  <div className="ac-ratio-grid" role="radiogroup" aria-label={tr('畫布比例', 'Canvas ratio', '화면 비율', '画面比率')}>
                    {Object.entries(ratioNames).map(([k, r]) => {
                      const active = !s.customCanvas && s.size === k;
                      const [gw, gh] = ratioGlyphSize[k] || [11, 11];
                      return (
                        <button
                          key={k}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          className={`ac-ratio-card ${active ? 'is-active' : ''}`}
                          onClick={() => set({ ...s, size: k, customCanvas: null, ultraHD: s.ultraHD && ['wide', 'tall'].includes(k) })}
                        >
                          <span className="ac-ratio-glyph" style={{ width: gw, height: gh }} aria-hidden="true" />
                          <span>{r}</span>
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      role="radio"
                      aria-checked={Boolean(s.customCanvas)}
                      className={`ac-ratio-card ${s.customCanvas ? 'is-active' : ''}`}
                      onClick={() => set({ ...s, customCanvas: s.customCanvas || [w * scale, h * scale], fullHD: false, ultraHD: false })}
                    >
                      <span className="ac-ratio-glyph" style={{ width: 11, height: 11, borderStyle: 'dashed' }} aria-hidden="true" />
                      <span>{T('自訂')}</span>
                    </button>
                  </div>
                  {s.customCanvas && (
                    <div className="ac-param-grid-2">
                      {['寬度（px）', '高度（px）'].map((label, i) => (
                        <ValueField
                          key={label}
                          label={label}
                          unit="px"
                          min={64}
                          max={3840}
                          step={2}
                          quantum={2}
                          value={s.customCanvas[i]}
                          onCommit={(v) => set((a) => ({ ...a, customCanvas: a.customCanvas.map((n, j) => (i === j ? v : n)) }))}
                        />
                      ))}
                    </div>
                  )}
                  {!exporting && onSmartReframe && (s.clips?.length || 0) > 0 && (
                    <div className="ac-reframe-bar">
                      <div className="ac-set-row-copy">
                        <b>{tr('智能轉比例＋主體追蹤', 'Auto-Reframe Subject', '자동 비율 맞춤 · 인물 추적', '自動リフレーム＆被写体追跡')}</b>
                        <small>{tr('自動辨識畫面人物或焦點並置中滿版追蹤，不留黑邊。', 'Detects subject centroids and tracks framing with zero black bars.', '인물이나 피사체를 감지해 검은 여백 없이 중앙에 맞춰 추적합니다.', '人物や被写体を検出し、黒帯なしで中央に追従します。')}</small>
                      </div>
                      <button
                        type="button"
                        className="ac-secondary-btn sm"
                        disabled={reframeBusy}
                        onClick={async () => {
                          await onSmartReframe(s.size || 'tall');
                          close?.();
                        }}
                      >
                        <Icons.Crosshair size={13} />
                        <span>{reframeBusy ? tr('追蹤中…', 'Tracking…', '추적 중…', '追跡中…') : tr('自動主體置中', 'Auto-Reframe', '자동 리프레임', '自動リフレーム')}</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="ac-set-row">
                  <div className="ac-set-row-copy">
                    <b>{T('畫布背景')}</b>
                  </div>
                  <div className="ac-set-row-ctrl">
                    <div className="ac-seg-pills" role="radiogroup" aria-label={T('畫布背景')}>
                      {[
                        ['solid', tr('純色', 'Solid', '단색', '単色')],
                        ['blur', tr('模糊底片', 'Blur', '흐림', 'ぼかし')],
                        ['pattern', tr('漸層／紋理', 'Gradient', '그라데이션', 'グラデ')],
                      ].map(([mId, mLbl]) => (
                        <button
                          key={mId}
                          type="button"
                          role="radio"
                          aria-checked={bgMode === mId}
                          className={`ac-seg-pill ${bgMode === mId ? 'is-active' : ''}`}
                          onClick={() => {
                            if (mId === 'solid') set({ ...s, backgroundBlur: 0, backgroundPattern: '' });
                            else if (mId === 'blur') set({ ...s, backgroundBlur: s.backgroundBlur || 18, backgroundPattern: '' });
                            else set({ ...s, backgroundBlur: 0, backgroundPattern: s.backgroundPattern || 'dusk' });
                          }}
                        >
                          {mLbl}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {bgMode === 'solid' && (
                  <div className="ac-set-row">
                    <datalist id="ac-bg-colors">
                      {colors.map((c) => <option value={c} key={c} />)}
                    </datalist>
                    <div className="ac-set-row-copy">
                      <b>{T('背景顏色')}</b>
                    </div>
                    <div className="ac-set-row-ctrl">
                      {bgPresets.map((c) => (
                        <button
                          key={c}
                          type="button"
                          className={`ac-swatch-dot ${curColor === c ? 'is-active' : ''}`}
                          aria-label={`${T('背景顏色')} ${c}`}
                          style={{ background: c }}
                          onClick={() => put('backgroundColor', c)}
                        />
                      ))}
                      <label className="ac-color-pill" title={T('自訂背景顏色')}>
                        <input
                          type="color"
                          aria-label={T('背景顏色')}
                          list="ac-bg-colors"
                          value={colorOf(s)}
                          onChange={(e) => put('backgroundColor', e.target.value)}
                        />
                        <code>{colorOf(s)}</code>
                      </label>
                    </div>
                  </div>
                )}

                {bgMode === 'blur' && (
                  <div className="ac-set-row">
                    <div className="ac-set-row-copy">
                      <b>{T('模糊強度')}</b>
                    </div>
                    <div className="ac-set-row-ctrl">
                      <div className="ac-seg-pills" role="radiogroup" aria-label={T('模糊強度')}>
                        {[8, 18, 36].map((n, i) => (
                          <button
                            key={n}
                            type="button"
                            role="radio"
                            aria-checked={(s.backgroundBlur || 18) === n}
                            className={`ac-seg-pill ${(s.backgroundBlur || 18) === n ? 'is-active' : ''}`}
                            onClick={() => put('backgroundBlur', n)}
                          >
                            {['輕', '中', '強'][i]}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {bgMode === 'pattern' && (
                  <div className="ac-set-row">
                    <div className="ac-set-row-copy">
                      <b>{T('漸層／紋理樣式')}</b>
                    </div>
                    <div className="ac-set-row-ctrl">
                      <span className="ac-bg-swatch" style={{ background: patterns[s.backgroundPattern] }} aria-hidden="true" />
                      <Select
                        ariaLabel={T('漸層／紋理樣式')}
                        value={s.backgroundPattern || 'dusk'}
                        onChange={(e) => set({ ...s, backgroundPattern: Object.hasOwn(patterns, e.target.value) ? e.target.value : 'dusk', backgroundBlur: 0 })}
                      >
                        {['dusk', 'sea', 'paper'].map((k) => {
                          const label = {
                            dusk: tr('暮色漸層', 'Dusk gradient', '노을 그라데이션', '夕暮れグラデーション'),
                            sea: tr('海洋漸層', 'Ocean gradient', '오션 그라데이션', 'オーシャングラデーション'),
                            paper: tr('紙紋', 'Paper grain', '종이 질감', '紙テクスチャ'),
                          }[k];
                          return <option key={k} value={k}>{label}</option>;
                        })}
                        {['pattern', 'syntax'].map((g) => (
                          <optgroup key={g} label={g === 'pattern' ? 'Pattern Craft' : 'Syntax UI'}>
                            {Object.keys(patterns)
                              .filter((k) => k.startsWith(g + '-'))
                              .map((k) => (
                                <option key={k} value={k}>
                                  {g === 'pattern' ? 'Pattern Craft' : 'Syntax UI'} · {k.split('-')[1]}
                                </option>
                              ))}
                          </optgroup>
                        ))}
                      </Select>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="ac-set-section">
              <span className="ac-set-label">{tr('幀率與輸出預設', 'Frame rate & output', '프레임률 및 출력', 'フレームレートと出力')}</span>
              <div className="ac-set-group">
                <div className="ac-set-row">
                  <div className="ac-set-row-copy">
                    <b>{T('幀率')}</b>
                    {fpsNote && <small>{fpsNote}</small>}
                  </div>
                  <div className="ac-set-row-ctrl">
                    <button type="button" className="ac-ghost-btn xs" disabled={fpsDetecting} onClick={() => void handleSmartDetectFps()}>
                      <Icons.Sparkles size={11} />
                      <span>{fpsDetecting ? T('偵測中…') : T('智能配對')}</span>
                    </button>
                    <div className="ac-seg-pills" role="radiogroup" aria-label={T('幀率')}>
                      {fpsOptions.map((n) => (
                        <button
                          key={n}
                          type="button"
                          role="radio"
                          aria-checked={(s.fps || 30) === n}
                          className={`ac-seg-pill ${(s.fps || 30) === n ? 'is-active' : ''}`}
                          onClick={() => put('fps', n)}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {!s.customCanvas && (
                  <div className="ac-set-row">
                    <div className="ac-set-row-copy">
                      <b>{tr('輸出尺寸', 'Output size', '출력 크기', '出力サイズ')}</b>
                      <small>{w * scale} × {h * scale} px</small>
                    </div>
                    <div className="ac-set-row-ctrl">
                      <div className="ac-seg-pills" role="radiogroup" aria-label={T('輸出尺寸')}>
                        {(supportsUHD ? [1, 2, 4] : [1, 2]).map((x) => {
                          const shortEdge = Math.min(w, h) * x;
                          const lbl = x === 4 ? '4K UHD' : `${shortEdge}p`;
                          return (
                            <button
                              key={x}
                              type="button"
                              role="radio"
                              aria-checked={scale === x}
                              title={`${w * x} × ${h * x}`}
                              className={`ac-seg-pill ${scale === x ? 'is-active' : ''}`}
                              onClick={() => set({ ...s, fullHD: x === 2, ultraHD: x === 4 })}
                            >
                              {lbl}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                <div className="ac-set-row">
                  <div className="ac-set-row-copy">
                    <b>{tr('格式與品質', 'Format & quality', '형식 및 품질', '形式と品質')}</b>
                  </div>
                  <div className="ac-set-row-ctrl">
                    <Select ariaLabel={T('成片格式')} value={s.outputFormat || 'mp4'} onChange={(e) => put('outputFormat', e.target.value)}>
                      {formats.map((k) => <option key={k} value={k}>{k.toUpperCase()}</option>)}
                    </Select>
                    <div className="ac-seg-pills" role="radiogroup" aria-label={T('輸出品質')}>
                      {qualities.map((k, i) => (
                        <button
                          key={k}
                          type="button"
                          role="radio"
                          aria-checked={(s.quality || 'high') === k}
                          className={`ac-seg-pill ${(s.quality || 'high') === k ? 'is-active' : ''}`}
                          onClick={() => put('quality', k)}
                        >
                          {T(['低', '中', '高', '極高'][i])}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <label className="ac-set-row" style={{ cursor: 'pointer' }}>
                  <div className="ac-set-row-copy">
                    <b>{T('包含音訊軌')}</b>
                    <small>{T('輸出保留時間軸所有未靜音音訊')}</small>
                  </div>
                  <input type="checkbox" role="switch" checked={s.includeAudio !== false} onChange={(e) => put('includeAudio', e.target.checked)} />
                </label>
              </div>
            </div>

            <div className="ac-set-section">
              <span className="ac-set-label">{tr('工作台體驗', 'Workspace FX', '작업 공간 효과', 'ワークスペース演出')}</span>
              <div className="ac-set-group">
                <label className="ac-set-row" style={{ cursor: 'pointer' }}>
                  <div className="ac-set-row-copy">
                    <b>{tr('AI 實時操作滑鼠游標', 'AI Live Action Cursor', 'AI 실시간 작업 커서', 'AI リアルタイム操作カーソル')}</b>
                    <small>{tr('只在 AI 實際修改時間軸或執行功能時顯示單一真實游標，不會無故移動', 'Show a single accurate cursor only while AI performs a real edit', 'AI가 실제로 편집하거나 기능을 실행할 때만 커서 하나를 표시합니다', 'AI が実際に編集や機能を実行しているときだけカーソルを1つ表示します')}</small>
                  </div>
                  <input
                    type="checkbox"
                    role="switch"
                    aria-label={tr('啟用 AI 實時操作滑鼠游標', 'Enable AI Live Action Cursor', 'AI 실시간 작업 커서 사용', 'AI リアルタイム操作カーソルを有効にする')}
                    checked={Boolean(ltUi?.swarmFx)}
                    onChange={(e) => setUi({ swarmFx: e.target.checked, cursors: e.target.checked })}
                  />
                </label>
                <label className="ac-set-row" style={{ cursor: 'pointer' }}>
                  <div className="ac-set-row-copy">
                    <b>{tr('左欄顯示文字標籤', 'Show left rail text labels', '왼쪽 레일 라벨 표시', '左レールに文字ラベル表示')}</b>
                    <small>{tr('關閉時僅顯示精簡圖示，滑鼠懸停會提示名稱', 'Show clean icons only with hover tooltips when off', '끄면 아이콘만 표시되며 마우스를 올리면 이름이 표시됩니다', 'オフにするとアイコンのみ表示され、ホバーで名前を表示します')}</small>
                  </div>
                  <input
                    type="checkbox"
                    role="switch"
                    checked={railLabels}
                    onChange={(e) => toggleRailLabels(e.target.checked)}
                  />
                </label>
              </div>
            </div>

            <div className="ac-set-footer">
              <span className="ac-meta-chip">
                {s.customCanvas ? `${s.customCanvas[0]} × ${s.customCanvas[1]}` : `${w * scale} × ${h * scale}`} · {s.fps || 30} fps · {(s.outputFormat || 'mp4').toUpperCase()}
              </span>
              <div className="ac-set-footer-actions">
                <button type="button" className="ac-ghost-btn sm" onClick={close}>{T('取消')}</button>
            {(() => {
              const srcW = Math.max(0, ...(media || []).filter((m) => (s.clips || []).some((c) => c.id === m.id)).map((m) => Number(m.width) || 0));
              const srcH = Math.max(0, ...(media || []).filter((m) => (s.clips || []).some((c) => c.id === m.id)).map((m) => Number(m.height) || 0));
              const downscaled = srcW > 0 && resDims[0] < srcW;
              return (
                <span className={`ac-meta-chip ${downscaled ? 'is-warn' : ''}`} title={T('並列原片尺寸、畫布基底與實際匯出尺寸')}>
                  {srcW > 0 ? `${T('原片')} ${srcW}×${srcH} · ` : ''}{T('畫布')} {w}×{h} · {T('輸出')} <b>{resDims[0]}×{resDims[1]}</b>{downscaled ? ` (${T('縮小')})` : ''}
                </span>
              );
            })()}
            <button type="submit" className="ac-primary-btn">{tr('儲存設定', 'Save', '저장', '保存')}</button>
              </div>
            </div>
          </>
        )}
        {exporting && (
          <>
            <div className="ac-export-grid">
              <div className="ac-export-section">
                <span className="ac-export-section-title">{T('檔案與匯出範圍')}</span>
                <label className="ac-field">
                  <span>{T('成片檔案名稱')}</span>
                  <input
                    type="text"
                    className="ac-text-input"
                    maxLength={96}
                    value={ec.filename || ''}
                    placeholder={s.name || 'altercut-export'}
                    onChange={(e) => putEc('filename', e.target.value)}
                  />
                </label>
                <div className="ac-field">
                  <span>{T('匯出範圍')}</span>
                  <div className="ac-seg-pills" role="radiogroup" aria-label={T('匯出範圍')}>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={(ec.rangeMode || 'full') === 'full'}
                      className={`ac-seg-pill ${(ec.rangeMode || 'full') === 'full' ? 'is-active' : ''}`}
                      onClick={() => putEc('rangeMode', 'full')}
                    >
                      {T('完整時間軸')} ({totalSec.toFixed(1)}s)
                    </button>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={ec.rangeMode === 'custom'}
                      className={`ac-seg-pill ${ec.rangeMode === 'custom' ? 'is-active' : ''}`}
                      onClick={() => putEc('rangeMode', 'custom')}
                    >
                      {T('自訂區間 (In–Out)')}
                    </button>
                  </div>
                </div>
                <label className="ac-field">
                  <span>{tr('封裝格式', 'Container', '형식', '形式')}</span>
                  <Select ariaLabel={T('封裝格式')} value={s.outputFormat || 'mp4'} onChange={(e) => {
                    const fmt = e.target.value;
                    const nextCodec = fmt === 'webm' ? 'vp9' : fmt === 'mov' && ec.videoCodec === 'vp9' ? 'prores' : ec.videoCodec === 'vp9' ? 'h264' : ec.videoCodec;
                    set({ ...s, outputFormat: fmt, exportConfig: { ...ec, videoCodec: nextCodec } });
                  }}>
                    {formats.map((k) => (
                      <option key={k} value={k}>
                        {k === 'mp4' ? T('MP4 · 通用影片') : k === 'mov' ? T('MOV · 剪輯/ProRes') : k === 'webm' ? T('WebM · 網頁串流') : k === 'gif' ? 'GIF · 動圖' : k === 'wav' ? 'WAV · 無損純音訊' : 'MP3 · 純音訊'}
                      </option>
                    ))}
                  </Select>
                </label>
                {ec.rangeMode === 'custom' && (
                  <div className="ac-param-grid-2">
                    <ValueField label={T('起點 In')} symbol="IN" unit="s" min={0} max={Math.max(0.2, totalSec - 0.5)} step={0.1} value={ec.rangeIn || 0} onCommit={(v) => putEc('rangeIn', v)} />
                    <ValueField label={T('終點 Out')} symbol="OUT" unit="s" min={0.5} max={totalSec} step={0.1} value={ec.rangeOut > ec.rangeIn ? ec.rangeOut : totalSec} onCommit={(v) => putEc('rangeOut', v)} />
                  </div>
                )}
              </div>

              <div className="ac-export-section">
                <span className="ac-export-section-title">{T('畫質、幀率與編碼器')}</span>
                <div className="ac-field">
                  <span>{T('解析度')}</span>
                  <div className="ac-seg-pills" role="radiogroup" aria-label={T('解析度')}>
                    {resPresets.map((rp) => (
                      <button
                        key={rp}
                        type="button"
                        role="radio"
                        aria-checked={(ec.resPreset || '1080p') === rp}
                        className={`ac-seg-pill ${(ec.resPreset || '1080p') === rp ? 'is-active' : ''}`}
                        onClick={() => set({ ...s, fullHD: rp === '1080p' || rp === '720p', ultraHD: rp === '4k' && supportsUHD, exportConfig: { ...ec, resPreset: rp } })}
                      >
                        {rp.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="ac-field">
                  <div className="ac-set-row-head">
                    <span>{T('幀率')}</span>
                    <button type="button" className="ac-ghost-btn xs" disabled={fpsDetecting} onClick={() => void handleSmartDetectFps()}>
                      <Icons.Sparkles size={11} />
                      <span>{fpsDetecting ? T('偵測中…') : T('智能配對')}</span>
                    </button>
                  </div>
                  <div className="ac-seg-pills" role="radiogroup" aria-label={T('幀率')}>
                    {fpsOptions.map((n) => (
                      <button
                        key={n}
                        type="button"
                        role="radio"
                        aria-checked={(s.fps || 30) === n}
                        className={`ac-seg-pill ${(s.fps || 30) === n ? 'is-active' : ''}`}
                        onClick={() => put('fps', n)}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                  {fpsNote && <span className="ac-meta-chip">{fpsNote}</span>}
                </div>
                <div className="ac-field-row">
                  <label className="ac-field">
                    <span>{T('視訊編碼')}</span>
                    <Select ariaLabel={T('視訊編碼')} value={ec.videoCodec || 'h264'} onChange={(e) => putEc('videoCodec', e.target.value)} disabled={['wav', 'mp3', 'gif'].includes(s.outputFormat)}>
                      {videoCodecs.map((vc) => (
                        <option key={vc} value={vc}>
                          {vc === 'h264' ? T('H.264 (相容最高)') : vc === 'hevc' ? 'HEVC / H.265' : vc === 'prores' ? 'ProRes 422 (MOV)' : 'VP9 (WebM)'}
                        </option>
                      ))}
                    </Select>
                  </label>
                  <label className="ac-field">
                    <span>{T('色彩取樣')}</span>
                    <Select ariaLabel={T('色彩取樣')} value={ec.colorSubsampling || '420'} onChange={(e) => putEc('colorSubsampling', e.target.value)} disabled={['wav', 'mp3', 'gif'].includes(s.outputFormat)}>
                      {colorSubsamplings.map((cs) => <option key={cs} value={cs}>{cs === '422' ? 'YUV 4:2:2 (10-bit)' : T('YUV 4:2:0 (標準)')}</option>)}
                    </Select>
                  </label>
                </div>
                <div className="ac-field-row">
                  <label className="ac-field">
                    <span>{T('碼率控制')}</span>
                    <Select ariaLabel={T('碼率控制')} value={ec.bitrateMode || 'recommended'} onChange={(e) => {
                      const bm = e.target.value;
                      const qMap = { lower: 'medium', recommended: 'high', higher: 'very_high', custom: 'very_high' };
                      set({ ...s, quality: qMap[bm] || 'high', exportConfig: { ...ec, bitrateMode: bm } });
                    }}>
                      {bitrateModes.map((bm) => (
                        <option key={bm} value={bm}>
                          {bm === 'recommended' ? T('推薦碼率 (平衡)') : bm === 'higher' ? T('更高畫質') : bm === 'lower' ? T('較小檔案') : T('自訂碼率 (Mbps)')}
                        </option>
                      ))}
                    </Select>
                  </label>
                  {ec.bitrateMode === 'custom' && (
                    <ValueField label={T('目標碼率')} symbol="Mbps" unit="Mbps" min={1} max={120} step={1} value={ec.customBitrateMbps || 14} onCommit={(v) => putEc('customBitrateMbps', v)} />
                  )}
                </div>
              </div>
            </div>

            <div className="ac-export-section">
              <span className="ac-export-section-title">{T('音訊輸出與附帶檔案')}</span>
              <div className="ac-export-grid">
                <div className="ac-field-row">
                  <label className="ac-field">
                    <span>{T('取樣率')}</span>
                    <Select ariaLabel={T('音訊取樣率')} value={ec.audioSampleRate || 48000} onChange={(e) => putEc('audioSampleRate', +e.target.value)} disabled={s.includeAudio === false}>
                      {audioSampleRates.map((sr) => <option key={sr} value={sr}>{sr / 1000} kHz</option>)}
                    </Select>
                  </label>
                  <label className="ac-field">
                    <span>{T('音訊碼率')}</span>
                    <Select ariaLabel={T('音訊碼率')} value={ec.audioBitrate || 192} onChange={(e) => putEc('audioBitrate', +e.target.value)} disabled={s.includeAudio === false || s.outputFormat === 'wav'}>
                      {audioBitrates.map((br) => <option key={br} value={br}>{br} kbps</option>)}
                    </Select>
                  </label>
                </div>
                <div className="ac-export-extras">
                  <label className="ac-audio-check"><span>{T('匯出音訊軌')}</span><input type="checkbox" role="switch" checked={s.includeAudio !== false} onChange={(e) => put('includeAudio', e.target.checked)} /></label>
                  <label className="ac-audio-check"><span>{T('-14 LUFS 標準響度')}</span><input type="checkbox" role="switch" checked={Boolean(ec.loudnorm)} onChange={(e) => putEc('loudnorm', e.target.checked)} /></label>
                  <label className="ac-audio-check"><span>{T('全局人聲降噪')}</span><input type="checkbox" role="switch" checked={Boolean(ec.audioDenoise)} onChange={(e) => putEc('audioDenoise', e.target.checked)} /></label>
                  <label className="ac-audio-check"><span>{T('同時匯出 .SRT 字幕')}</span><input type="checkbox" role="switch" checked={Boolean(ec.exportSrt)} onChange={(e) => putEc('exportSrt', e.target.checked)} /></label>
                </div>
              </div>
            </div>

            <div className="ac-export-footer">
              {(() => {
                const srcW = Math.max(0, ...(media || []).filter((m) => (s.clips || []).some((c) => c.id === m.id)).map((m) => Number(m.width) || 0));
                const srcH = Math.max(0, ...(media || []).filter((m) => (s.clips || []).some((c) => c.id === m.id)).map((m) => Number(m.height) || 0));
                const downscaled = srcW > 0 && resDims[0] < srcW;
                return (
                  <span className={`ac-meta-chip ${downscaled ? 'is-warn' : ''}`} title={T('並列原片尺寸、畫布基底與實際匯出尺寸')}>
                    {srcW > 0 ? `${T('原片')} ${srcW}×${srcH} · ` : ''}{T('畫布')} {w}×{h} · {T('輸出')} <b>{resDims[0]}×{resDims[1]}</b>{downscaled ? ` (${T('縮小')})` : ''} · {s.fps || 30} fps · {estMbText}
                  </span>
                );
              })()}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  className="ac-secondary-btn sm"
                  onClick={() => {
                    const blob = new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' });
                    const u = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = u;
                    a.download = `${(ec.filename || p.name || 'project').replace(/[^\w.-]+/g, '_')}.altercut.json`;
                    a.click();
                    setTimeout(() => URL.revokeObjectURL(u), 2000);
                  }}
                >
                  <Icons.FileCode size={13} />
                  <span>{T('匯出 .altercut.json')}</span>
                </button>
                <button type="submit" className="ac-primary-btn">{T('開始匯出')}</button>
              </div>
            </div>
          </>
        )}
      </form>
    </ModalDialog>
  );
}
