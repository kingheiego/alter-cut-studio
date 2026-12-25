import React, { useEffect, useState } from 'react';
import { ModalDialog } from './Modals.jsx';
import { Icons } from './icons.jsx';
import { T, uiLang } from './tr.mjs';
import { say } from './CardTools.jsx';

export function PauseCutModal({ analysis, clip, close, onApply }) {
  const [rows, setRows] = useState([]);
  const lang = uiLang();

  useEffect(() => {
    if (!analysis) return;
    const segs = analysis.speechSegments || [];
    const cues = analysis.suggestedCaptionCues || [];
    setRows(
      segs.map((s, idx) => ({
        id: `seg-${idx}`,
        start: Number(s.start) || 0,
        end: Number(s.end) || 0,
        keep: true,
        text: cues[idx]?.text || `${say(lang, '口播段落', 'Segment', '구간', 'セグメント')} ${String(idx + 1).padStart(2, '0')}`,
      }))
    );
  }, [analysis]);

  if (!analysis) return null;
  const totalDur = Math.max(0.5, Number(analysis.duration) || clip?.end || 4);
  const kept = rows.filter((r) => r.keep && r.end > r.start);
  const keptDur = kept.reduce((s, r) => s + (r.end - r.start), 0);

  return (
    <ModalDialog title={T('口播靜音偵測與初剪確認')} close={close} wide>
      <>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          <span className="ac-meta-chip">
            {say(
              lang,
              `原長 ${totalDur.toFixed(1)}s → 保留 ${kept.length} 段（${keptDur.toFixed(1)}s） · 節省 ${Math.max(0, totalDur - keptDur).toFixed(1)}s`,
              `${totalDur.toFixed(1)}s → Keep ${kept.length} clips (${keptDur.toFixed(1)}s) · Saved ${Math.max(0, totalDur - keptDur).toFixed(1)}s`,
              `원본 ${totalDur.toFixed(1)}s → ${kept.length}구간 유지 (${keptDur.toFixed(1)}s)`,
              `元 ${totalDur.toFixed(1)}s → ${kept.length}区間維持 (${keptDur.toFixed(1)}s)`
            )}
          </span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button type="button" className="ac-ghost-btn sm" onClick={() => setRows((rs) => rs.map((r) => ({ ...r, keep: true })))}>{T('全選')}</button>
            <button type="button" className="ac-ghost-btn sm" onClick={() => setRows((rs) => rs.map((r) => ({ ...r, keep: false })))}>{T('全不選')}</button>
          </div>
        </div>

        <div className="ac-pause-bar" aria-label={say(lang, '人聲段落視覺分佈', 'Speech timeline', '음성 분포', '音声分布')}>
          {rows.map((r) => (
            <div
              key={r.id}
              className="ac-pause-seg"
              style={{
                left: `${(r.start / totalDur) * 100}%`,
                width: `${Math.max(1.5, ((r.end - r.start) / totalDur) * 100)}%`,
                opacity: r.keep ? 0.85 : 0.2,
              }}
              title={`${r.start.toFixed(2)}s – ${r.end.toFixed(2)}s`}
            />
          ))}
        </div>

        <div className="ac-pause-list">
          {rows.map((r, idx) => (
            <div key={r.id} className="ac-pause-row">
              <input
                type="checkbox"
                checked={r.keep}
                aria-label={`${say(lang, '保留段落', 'Keep segment', '구간 유지', '区間維持')} ${idx + 1}`}
                onChange={(e) => setRows((rs) => rs.map((v, j) => (j === idx ? { ...v, keep: e.target.checked } : v)))}
              />
              <span className="ac-meta-chip">{r.start.toFixed(2)}s – {r.end.toFixed(2)}s</span>
              <input
                type="text"
                className="ac-text-input"
                value={r.text}
                aria-label={`${say(lang, '段落字幕', 'Segment caption', '구간 자막', '区間字幕')} ${idx + 1}`}
                onChange={(e) => setRows((rs) => rs.map((v, j) => (j === idx ? { ...v, text: e.target.value } : v)))}
              />
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="ac-secondary-btn sm" onClick={close}>{T('取消')}</button>
          <button
            type="button"
            className="ac-secondary-btn sm"
            disabled={!kept.length}
            onClick={() => onApply(kept, false)}
          >
            {T('只產生時間軸字幕')}
          </button>
          <button
            type="button"
            className="ac-primary-btn sm"
            disabled={!kept.length}
            onClick={() => onApply(kept, true)}
          >
            <Icons.Scissors size={13} />
            <span>{T('套用初剪與字幕')}</span>
          </button>
        </div>
      </>
    </ModalDialog>
  );
}
