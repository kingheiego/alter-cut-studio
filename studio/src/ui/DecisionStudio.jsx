import React, { useEffect, useState } from 'react';
import { Icons } from './icons.jsx';
import { ModalDialog } from './Modals.jsx';
import { say } from './CardTools.jsx';
import { T } from './tr.mjs';
import { userAsset } from '../workspace-options.mjs';
import { startRealCursorAction, finishRealCursorAction, clearRealCursorAction, pulseRealCursorAction } from './LiveTheatreStore.mjs';
import voiceCss from '../../public/voice.css' with { type: 'text' };

// 高速決策與評分面板（視覺圖卡化 + 點擊步驟教學彈窗）
// API 金鑰只寫入本機 decision/credentials.json（權限 600），介面只顯示最後 4 碼，永不上傳或寫入專案檔。
const DECISION_CSS = `
.ac-ds { gap: 10px; }
.ac-ds-topbar { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 7px 6px; padding: 8px 9px; border-radius: 10px; border: 1px solid var(--line); background: var(--surface); }
.ac-ds-status-row { display: flex; align-items: center; justify-content: space-between; gap: 6px; width: 100%; min-width: 0; }
.ac-ds-status-chip { display: inline-flex; align-items: center; gap: 6px; flex: 1 1 auto; min-width: 0; font-size: 12px; font-weight: 650; color: var(--ink); }
.ac-ds-status-chip b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ac-ds-subnote { display: inline-flex; align-items: center; gap: 4px; width: 100%; padding: 4px 7px; border-radius: 7px; border: 1px solid color-mix(in srgb, var(--vs-warn, #f59e0b) 42%, transparent); background: color-mix(in srgb, var(--vs-warn, #f59e0b) 10%, transparent); color: var(--ink); font-size: 10.5px; text-align: left; cursor: pointer; }
.ac-ds-subnote:hover { border-color: var(--vs-warn, #f59e0b); }
.ac-ds-info-btn { width: 28px; height: 28px; min-height: 28px; padding: 0; border-radius: 99px; border: 1px solid var(--line-strong); background: var(--surface-2); color: var(--muted); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; flex: none; transition: border-color 120ms ease, color 120ms ease, background 120ms ease; }
.ac-ds-info-btn:hover, .ac-ds-info-btn.is-open { border-color: var(--accent); color: var(--accent); background: var(--accent-soft); }
.ac-ds-info-pop { display: flex; flex-direction: column; gap: 5px; padding: 8px 10px; border-radius: 9px; border: 1px solid color-mix(in srgb, var(--accent) 45%, var(--line-strong)); background: color-mix(in srgb, var(--accent-soft) 50%, var(--surface)); font-size: 11px; line-height: 1.45; color: var(--ink); }
.ac-ds-info-pop-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
.ac-ds-info-pop-head b { font-size: 11.5px; font-weight: 700; color: var(--ink); }
.ac-ds-info-close { width: 28px; height: 28px; min-height: 28px; padding: 0; border-radius: 99px; display: inline-flex; align-items: center; justify-content: center; border: none; background: transparent; color: var(--muted); cursor: pointer; }
.ac-ds-info-close:hover { background: var(--surface-2); color: var(--ink); }
.ac-ds-info-pop ul { margin: 0; padding: 0 0 0 15px; display: grid; gap: 3px; color: var(--muted); font-size: 10.5px; }
.ac-ds-top-btns { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; width: 100%; }
.ac-ds-pill-btn { display: inline-flex; align-items: center; justify-content: center; gap: 5px; height: 28px; padding: 0 8px; border-radius: 8px; border: 1px solid var(--line-strong); background: var(--surface-2); color: var(--ink); font-size: 11px; font-weight: 600; cursor: pointer; white-space: nowrap; }
.ac-ds-pill-btn:hover { border-color: var(--accent); color: var(--accent); }
.ac-ds-pill-btn.is-active { background: var(--accent-soft); border-color: var(--accent); color: var(--accent); }

.ac-ds-drawer { display: flex; flex-direction: column; gap: 8px; padding: 10px; border-radius: 10px; border: 1px solid var(--line); background: var(--surface); }
.ac-ds-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.ac-ds-card { position: relative; display: flex; flex-direction: column; align-items: flex-start; justify-content: center; gap: 4px; min-height: 52px; padding: 8px 9px; border-radius: 9px; border: 1px solid var(--line); background: var(--surface-2); color: var(--ink); text-align: left; cursor: pointer; width: 100%; box-sizing: border-box; transition: border-color 140ms ease, background 140ms ease; }
.ac-ds-card:hover { border-color: color-mix(in srgb, var(--accent) 55%, var(--line-strong)); }
.ac-ds-card.active { border-color: var(--accent); background: var(--accent-soft); box-shadow: inset 0 0 0 1px var(--accent); }
.ac-ds-card-top { display: flex; align-items: center; justify-content: space-between; gap: 4px; width: 100%; }
.ac-ds-card b { font-size: 11.5px; font-weight: 650; color: var(--ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ac-ds-card em { font-style: normal; font-size: 10px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
.ac-ds-badge { display: inline-flex; align-items: center; justify-content: center; padding: 1px 6px; border-radius: 99px; font-size: 9.5px; font-weight: 700; background: var(--accent); color: #fff; white-space: nowrap; flex: none; }
.ac-ds-dot-mini { width: 7px; height: 7px; border-radius: 50%; background: var(--subtle, #94a3b8); flex: none; }
.ac-ds-dot-mini.is-connected { background: var(--vs-ok); box-shadow: 0 0 0 3px color-mix(in srgb, var(--vs-ok) 22%, transparent); }
.ac-ds-dot-mini.is-quota, .ac-ds-dot-mini.is-offline { background: var(--vs-warn); }
.ac-ds-dot-mini.is-invalid { background: var(--vs-bad); }
.ac-ds-dot-mini.is-configured { background: var(--accent); }

.ac-ds-conn-compact { display: flex; flex-direction: column; gap: 7px; padding-top: 4px; border-top: 1px solid var(--line); }
.ac-ds-conn-row { display: flex; align-items: center; justify-content: space-between; gap: 6px; flex-wrap: wrap; }
.ac-ds-conn-actions { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
.ac-ds-conn-actions > button { display: inline-flex; align-items: center; justify-content: center; gap: 4px; }

/* 圖文並茂功能卡 */
.ac-ds-hero-cards { display: flex; flex-direction: column; gap: 9px; }
.ac-ds-vis-card { display: flex; flex-direction: column; gap: 8px; padding: 10px; border-radius: 11px; border: 1px solid var(--line); background: var(--surface); }
.ac-ds-vis-media { position: relative; border-radius: 8px; border: 1px solid var(--line); background: var(--surface-2); overflow: hidden; height: 82px; display: flex; align-items: center; justify-content: center; }
.ac-ds-vis-media svg { width: 100%; height: 100%; display: block; }
.ac-ds-vis-thumbs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; width: 100%; height: 100%; padding: 6px; box-sizing: border-box; }
.ac-ds-vis-thumb { position: relative; border-radius: 6px; overflow: hidden; background: #0f172a; border: 1px solid var(--line-strong); display: flex; align-items: flex-end; }
.ac-ds-vis-thumb img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0.88; }
.ac-ds-vis-thumb-tag { position: relative; z-index: 2; display: inline-flex; align-items: center; justify-content: center; margin: 4px; padding: 1px 6px; border-radius: 99px; font-size: 9.5px; font-weight: 700; font-variant-numeric: tabular-nums; background: rgba(15, 23, 42, 0.84); color: #fff; }
.ac-ds-vis-thumb.is-gold .ac-ds-vis-thumb-tag { background: var(--accent); }
.ac-ds-vis-body { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.ac-ds-vis-copy { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.ac-ds-vis-title-row { display: flex; align-items: center; gap: 5px; min-width: 0; }
.ac-ds-vis-copy b { font-size: 12.5px; font-weight: 680; color: var(--ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ac-ds-vis-copy span { font-size: 10.5px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ac-ds-go-btn { display: inline-flex; align-items: center; justify-content: center; gap: 5px; height: 32px; padding: 0 11px; flex: none; white-space: nowrap; }

.ac-ds-panel { display: flex; flex-direction: column; gap: 9px; padding: 11px; border-radius: 10px; border: 1px solid var(--line); background: var(--surface); }
.ac-ds-panel-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.ac-ds-ring-row { display: flex; align-items: center; gap: 11px; }
.ac-ds-ring { position: relative; width: 58px; height: 58px; flex: none; display: inline-flex; align-items: center; justify-content: center; }
.ac-ds-ring svg { width: 58px; height: 58px; transform: rotate(-90deg); }
.ac-ds-ring b { position: absolute; font-size: 15px; font-weight: 750; font-variant-numeric: tabular-nums; color: var(--ink); }
.ac-ds-dims { display: flex; flex-direction: column; gap: 5px; flex: 1; min-width: 0; }
.ac-ds-dim { display: flex; flex-direction: column; gap: 2px; }
.ac-ds-dim-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; font-size: 10.5px; color: var(--ink); }
.ac-ds-dim-top code { font-family: var(--font-mono); font-size: 10.5px; color: var(--muted); font-variant-numeric: tabular-nums; }
.ac-ds-bar { height: 5px; border-radius: 99px; background: var(--surface-2); overflow: hidden; }
.ac-ds-bar i { display: block; height: 100%; border-radius: 99px; background: var(--accent); }
.ac-ds-recs { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.ac-ds-rec-box { display: flex; flex-direction: column; gap: 2px; padding: 6px 8px; border-radius: 8px; background: var(--surface-2); min-width: 0; }
.ac-ds-rec-box span { font-size: 10px; color: var(--muted); }
.ac-ds-rec-box b { font-size: 11.5px; color: var(--ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ac-ds-apply-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; width: 100%; min-height: 34px; }
.ac-ds-fixes { margin: 0; padding: 0 0 0 15px; display: grid; gap: 3px; font-size: 11px; line-height: 1.4; color: var(--muted); }

.ac-ds-clips { display: flex; flex-direction: column; gap: 6px; }
.ac-ds-clip { display: flex; align-items: center; gap: 8px; padding: 7px; border-radius: 9px; border: 1px solid var(--line); background: var(--surface-2); }
.ac-ds-clip.is-top { border-color: color-mix(in srgb, var(--accent) 48%, var(--line)); }
.ac-ds-clip-thumb { width: 42px; height: 42px; border-radius: 6px; object-fit: cover; background: #0f172a; flex: none; }
.ac-ds-clip-mid { display: flex; flex-direction: column; gap: 3px; min-width: 0; flex: 1; }
.ac-ds-clip-title { display: flex; align-items: center; gap: 5px; min-width: 0; }
.ac-ds-clip-title b { font-size: 11.5px; color: var(--ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ac-ds-clip-tags { display: flex; flex-wrap: wrap; gap: 3px; }
.ac-ds-clip-tags span { font-size: 9.5px; padding: 1px 5px; border-radius: 5px; background: var(--surface); color: var(--muted); border: 1px solid var(--line); font-variant-numeric: tabular-nums; }
.ac-ds-score-pill { padding: 3px 8px; border-radius: 99px; font-size: 12px; font-weight: 700; font-variant-numeric: tabular-nums; background: var(--accent-soft); color: var(--accent); flex: none; }

/* 互動圖解步驟視窗 */
.ac-ds-modal { display: flex; flex-direction: column; gap: 14px; }
.ac-ds-stepper { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.ac-ds-step-tab { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 34px; padding: 0 8px; border-radius: 9px; border: 1px solid var(--line-strong); background: var(--surface-2); color: var(--muted); font-size: 12px; font-weight: 600; cursor: pointer; }
.ac-ds-step-tab.active { border-color: var(--accent); background: var(--accent-soft); color: var(--accent); }
.ac-ds-step-num { display: inline-flex; align-items: center; justify-content: center; width: 18px; height: 18px; border-radius: 99px; font-size: 10.5px; font-weight: 700; background: var(--surface); color: inherit; border: 1px solid currentColor; }
.ac-ds-diagram { border-radius: 12px; border: 1px solid var(--line-strong); background: var(--surface-2); padding: 14px; display: flex; flex-direction: column; align-items: center; gap: 10px; }
.ac-ds-diagram svg { width: 100%; max-width: 520px; height: auto; display: block; }
.ac-ds-step-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding-top: 6px; border-top: 1px solid var(--line); }
.ac-ds-step-actions { display: flex; align-items: center; gap: 8px; }
.ac-ds-modal-links { display: flex; flex-wrap: wrap; gap: 8px; width: 100%; justify-content: center; }
.ac-ds-modal-links a { display: inline-flex; align-items: center; justify-content: center; gap: 6px; text-decoration: none; }

@media (max-width: 820px), (pointer: coarse) {
  .ac-ds .ac-ds-card { min-height: 54px; }
  .ac-ds .ac-text-input { font-size: 16px; }
  .ac-ds-stepper { grid-template-columns: 1fr; }
}
`;

function useDecisionCss() {
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (!document.getElementById('ac-voice-css')) {
      const v = document.createElement('style');
      v.id = 'ac-voice-css';
      v.textContent = voiceCss;
      document.head.appendChild(v);
    }
    if (!document.getElementById('ac-decision-css')) {
      const d = document.createElement('style');
      d.id = 'ac-decision-css';
      d.textContent = DECISION_CSS;
      document.head.appendChild(d);
    }
  }, []);
}

const PROVIDERS = [
  {
    id: 'gemini-decision-2',
    short: 'Gemini Decision 2',
    title: ['Gemini Decision 2', 'Gemini Decision 2', 'Gemini Decision 2', 'Gemini Decision 2'],
    sub: ['Google API Key (AIza…)', 'Google API Key (AIza…)', 'Google API Key (AIza…)', 'Google API Key (AIza…)'],
    badge: ['推薦', 'Recommended', '추천', '推奨'],
    placeholder: 'AIza…',
  },
  {
    id: 'custom',
    short: '自訂 API',
    title: ['自訂 API', 'Custom API', '사용자 지정 API', 'カスタム API'],
    sub: ['任何 API 網址與模型', 'Any endpoint & model', '모든 API 엔드포인트', '任意の API / モデル'],
    placeholder: '輸入 API Key…',
  },
];

const providerLabel = (id, st = null, L = (a) => a) => {
  if (id === 'gemini-decision-2') return 'Gemini Decision 2';
  if (id === 'custom') {
    const cm = st?.providers?.custom?.customModel;
    return cm && cm !== 'default' ? cm : L('自訂 API', 'Custom API', '사용자 지정 API', 'カスタム API');
  }
  if (id === 'jev') return L('自訂 API', 'Custom API', '사용자 지정 API', 'カスタム API');
  if (id === 'local') return L('本機規則評分', 'Local rules', '로컬 규칙 평가', 'ローカル規則評価');
  return id || L('自訂 API', 'Custom API', '사용자 지정 API', 'カスタム API');
};

function InfoPopover({ title, bullets = [], onClose }) {
  return (
    <div className="ac-ds-info-pop" role="note">
      <div className="ac-ds-info-pop-head">
        <b>{title}</b>
        <button type="button" className="ac-ds-info-close" aria-label="關閉說明" onClick={onClose}>
          <Icons.Close size={12} />
        </button>
      </div>
      <ul>
        {bullets.map((b, i) => <li key={i}>{b}</li>)}
      </ul>
    </div>
  );
}

function HookIllustration({ lang }) {
  return (
    <svg viewBox="0 0 280 76" aria-hidden="true">
      <rect x="8" y="14" width="174" height="48" rx="8" fill="var(--surface)" stroke="var(--line-strong)" />
      <rect x="14" y="21" width="76" height="16" rx="4" fill="color-mix(in srgb, var(--accent) 24%, transparent)" stroke="var(--accent)" />
      <text x="52" y="32" textAnchor="middle" fontSize="8.2" fontWeight="700" fill="var(--accent)">{say(lang, '0–3 秒 黃金開頭', '0–3s Hook', '0–3초 도입부', '冒頭の3秒')}</text>
      <rect x="94" y="21" width="38" height="16" rx="4" fill="var(--surface-2)" stroke="var(--line-strong)" />
      <rect x="136" y="21" width="40" height="16" rx="4" fill="var(--surface-2)" stroke="var(--line-strong)" />
      <path d="M14 48 Q44 38 70 50 T124 46 T176 50" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round" />
      <circle cx="232" cy="38" r="22" fill="none" stroke="var(--surface)" strokeWidth="6" />
      <circle cx="232" cy="38" r="22" fill="none" stroke="var(--accent)" strokeWidth="6" strokeDasharray="116 140" strokeLinecap="round" transform="rotate(-90 232 38)" />
      <text x="232" y="42" textAnchor="middle" fontSize="13" fontWeight="800" fill="var(--ink)">92</text>
    </svg>
  );
}

function PickerIllustration({ media = [] }) {
  const userClips = (media || []).filter((m) => m?.id && userAsset(m));
  const curatedIds = ['girl-talk-sofa', 'broll-serum', 'broll-cliffhouse-v'];
  const curatedClips = curatedIds.map((id) => (media || []).find((m) => m.id === id)).filter(Boolean);
  const realThumbs = (userClips.length >= 2 ? userClips : curatedClips.length >= 2 ? curatedClips : (media || []).filter((m) => m?.id)).slice(0, 3);
  const posterFor = (m) => m.poster || (['talk', 'food'].includes(m.id) ? `/assets/${m.id}.jpg` : m.showcase ? `/showcase-media/${m.id}.jpg` : `/api/filmstrip/${encodeURIComponent(m.id)}.jpg`);
  if (realThumbs.length >= 2) {
    return (
      <div className="ac-ds-vis-thumbs">
        {realThumbs.map((m, idx) => (
          <div key={m.id} className={`ac-ds-vis-thumb ${idx === 0 ? 'is-gold' : ''}`}>
            <img src={posterFor(m)} alt="" />
            <span className="ac-ds-vis-thumb-tag">#{idx + 1} · {[94, 86, 78][idx] || 75}</span>
          </div>
        ))}
      </div>
    );
  }
  return (
    <svg viewBox="0 0 280 76" aria-hidden="true">
      {[0, 1, 2].map((i) => {
        const x = 14 + i * 86;
        return (
          <g key={i}>
            <rect x={x} y="10" width="76" height="56" rx="7" fill="var(--surface)" stroke={i === 0 ? 'var(--accent)' : 'var(--line-strong)'} strokeWidth={i === 0 ? 1.8 : 1} />
            <circle cx={x + 26} cy="30" r="9" fill={i === 0 ? 'var(--accent-soft)' : 'var(--surface-2)'} />
            <path d={`M${x + 8} 54 L${x + 28} 38 L${x + 44} 48 L${x + 58} 34 L${x + 70} 54 Z`} fill="color-mix(in srgb, var(--accent) 22%, transparent)" />
            <rect x={x + 6} y="14" width="34" height="14" rx="7" fill={i === 0 ? 'var(--accent)' : 'var(--surface-2)'} />
            <text x={x + 23} y="24" textAnchor="middle" fontSize="8" fontWeight="700" fill={i === 0 ? '#fff' : 'var(--ink)'}>#{i + 1} · {[94, 86, 74][i]}</text>
          </g>
        );
      })}
    </svg>
  );
}

function StepArchitectureSvg() {
  return (
    <svg viewBox="0 0 500 170" aria-hidden="true">
      <rect x="14" y="26" width="128" height="116" rx="12" fill="var(--surface)" stroke="var(--line-strong)" />
      <rect x="28" y="42" width="100" height="52" rx="7" fill="color-mix(in srgb, var(--accent) 16%, var(--surface-2))" stroke="var(--accent)" />
      <polygon points="70,58 70,78 88,68" fill="var(--accent)" />
      <text x="78" y="114" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="var(--ink)">{T('1. 抽出關鍵幀')}</text>
      <text x="78" y="130" textAnchor="middle" fontSize="9.5" fill="var(--muted)">{T('畫面 / 節奏 / 聲音')}</text>

      <path d="M148 84 H182" stroke="var(--accent)" strokeWidth="2.2" strokeDasharray="4 3" />
      <polygon points="180,79 190,84 180,89" fill="var(--accent)" />

      <rect x="192" y="18" width="144" height="132" rx="12" fill="var(--surface)" stroke="var(--accent)" strokeWidth="1.8" />
      <rect x="210" y="34" width="108" height="22" rx="11" fill="var(--accent)" />
      <text x="264" y="49" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#fff">Gemini Decision 2</text>
      <rect x="210" y="64" width="108" height="22" rx="7" fill="var(--surface-2)" stroke="var(--line-strong)" />
      <text x="264" y="79" textAnchor="middle" fontSize="10" fontWeight="650" fill="var(--ink)">{T('或 自訂 API 端點')}</text>
      <text x="264" y="112" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#10b981">{T('$0 輸出 Token')}</text>
      <text x="264" y="130" textAnchor="middle" fontSize="9.5" fill="var(--muted)">{T('1 秒內回傳 AI 剪接決策')}</text>

      <path d="M342 84 H374" stroke="#10b981" strokeWidth="2.2" />
      <polygon points="372,79 382,84 372,89" fill="#10b981" />

      <rect x="384" y="26" width="102" height="116" rx="12" fill="var(--surface)" stroke="var(--line-strong)" />
      <rect x="396" y="40" width="78" height="24" rx="6" fill="color-mix(in srgb, #10b981 18%, var(--surface-2))" />
      <text x="435" y="56" textAnchor="middle" fontSize="10" fontWeight="700" fill="#10b981">{T('前 3 秒體檢')}</text>
      <rect x="396" y="72" width="78" height="24" rx="6" fill="var(--surface-2)" />
      <text x="435" y="88" textAnchor="middle" fontSize="10" fontWeight="650" fill="var(--ink)">{T('素材選鏡')}</text>
      <rect x="396" y="104" width="78" height="24" rx="6" fill="var(--surface-2)" />
      <text x="435" y="120" textAnchor="middle" fontSize="10" fontWeight="650" fill="var(--ink)">{T('MCP AI 共用')}</text>
    </svg>
  );
}

function StepAiStudioSvg({ lang }) {
  return (
    <svg viewBox="0 0 500 170" aria-hidden="true">
      <rect x="18" y="14" width="464" height="142" rx="12" fill="var(--surface)" stroke="var(--line-strong)" />
      <rect x="18" y="14" width="464" height="26" rx="12" fill="var(--surface-2)" />
      <circle cx="36" cy="27" r="4" fill="#ef4444" />
      <circle cx="50" cy="27" r="4" fill="#f59e0b" />
      <circle cx="64" cy="27" r="4" fill="#10b981" />
      <text x="250" y="31" textAnchor="middle" fontSize="10" fontWeight="650" fill="var(--muted)">aistudio.google.com/apikey</text>

      <rect x="36" y="56" width="196" height="80" rx="9" fill="var(--surface-2)" stroke="var(--accent)" strokeWidth="1.6" />
      <text x="50" y="78" fontSize="11" fontWeight="700" fill="var(--ink)">{say(lang, 'A · 點擊 Create API key', 'A · Click Create API key', 'A · Create API key 클릭', 'A · Create API key をクリック')}</text>
      <rect x="50" y="90" width="140" height="28" rx="7" fill="var(--accent)" />
      <text x="120" y="108" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#fff">+ Create API key (AIza...)</text>

      <rect x="268" y="56" width="196" height="80" rx="9" fill="var(--surface-2)" stroke="var(--line-strong)" />
      <text x="282" y="78" fontSize="11" fontWeight="700" fill="var(--ink)">{say(lang, 'B · 若達額度上限 (429)', 'B · Quota reached (429)', 'B · 할당량 초과 (429)', 'B · 上限に達した場合 (429)')}</text>
      <rect x="282" y="90" width="166" height="28" rx="7" fill="var(--surface)" stroke="#f59e0b" />
      <text x="365" y="108" textAnchor="middle" fontSize="10" fontWeight="650" fill="#f59e0b">{say(lang, '調高 Spend 上限或切換專案', 'Raise cap or switch projects', '한도 상향 또는 프로젝트 전환', '上限を上げるかプロジェクト変更')}</text>
    </svg>
  );
}

function DecisionGuideModal({
  open,
  close,
  initialStep = 0,
  lang = 0,
  docs = {},
  st,
  onStatusUpdate,
}) {
  const [step, setStep] = useState(initialStep);
  const [provider, setProvider] = useState('gemini-decision-2');
  const [keyVal, setKeyVal] = useState('');
  const [customUrl, setCustomUrl] = useState('');
  const [customModel, setCustomModel] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const L = (...a) => say(lang, ...a);

  useEffect(() => {
    if (open) {
      setStep(initialStep);
      setFeedback(null);
      if (st?.providers?.custom) {
        setCustomUrl(st.providers.custom.customUrl || '');
        setCustomModel(st.providers.custom.customModel === 'default' ? '' : (st.providers.custom.customModel || ''));
      }
    }
  }, [open, initialStep]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.target.closest?.('input,textarea')) return;
      if (e.key === 'ArrowRight') setStep((s) => Math.min(2, s + 1));
      else if (e.key === 'ArrowLeft') setStep((s) => Math.max(0, s - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!open) return null;

  const verifyKey = async () => {
    if (provider === 'custom' ? !customUrl.trim() : !keyVal.trim()) return;
    setBusy(true);
    setFeedback(null);
    try {
      const patch = provider === 'custom'
        ? { customUrl: customUrl.trim(), customModel: customModel.trim() || 'default', ...(keyVal.trim() ? { customKey: keyVal.trim() } : {}) }
        : { geminiKey: keyVal.trim() };
      const res = await fetch('/api/decision/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const d = await res.json();
      onStatusUpdate?.(d);
      if (d?.testResult) {
        setFeedback({ ok: d.testResult.ok, text: d.testResult.message });
      } else {
        setFeedback({ ok: true, text: L('已儲存並連接 API', 'API connected', 'API 저장 및 연결됨', 'API を保存して接続しました') });
      }
      setKeyVal('');
    } catch (e) {
      setFeedback({ ok: false, text: e?.message || L('驗證失敗', 'Verification failed', '인증 실패', '認証に失敗しました') });
    } finally {
      setBusy(false);
    }
  };

  const tabs = [
    [0, L('AI 決策簡介', 'Overview', '개요', '概要')],
    [1, L('取得免費 Key', 'Get API Key', '키 발급', 'キー取得')],
    [2, L('貼上連接', 'Connect', '연결', '接続')],
  ];

  return (
    <ModalDialog title={L('AI 決策 · 3 步連接教學', 'AI Decision · 3-Step Setup', 'AI 결정 3단계 가이드', 'AI 判定 3ステップガイド')} close={close} wide>
      <div className="ac-ds-modal">
        <div className="ac-ds-stepper" role="tablist">
          {tabs.map(([idx, lbl]) => (
            <button
              key={idx}
              type="button"
              role="tab"
              aria-selected={step === idx}
              className={`ac-ds-step-tab ${step === idx ? 'active' : ''}`}
              onClick={() => setStep(idx)}
            >
              <span className="ac-ds-step-num">{idx + 1}</span>
              <span>{lbl}</span>
            </button>
          ))}
        </div>

        {step === 0 && (
          <div className="ac-ds-diagram">
            <StepArchitectureSvg />
            <p className="ac-muted-note" style={{ margin: 0, textAlign: 'center' }}>
              {L(
                '直接看畫面抽幀評分（開頭留存、構圖、色調、聲音），而且所有 AI（MCP）工具都會自動接入使用。',
                'Scores actual video frames for hook, framing, color, and audio — automatically shared with MCP AI agents.', '실제 영상 프레임으로 훅, 구도, 색감, 오디오를 평가하며 모든 MCP AI 도구와 자동으로 공유됩니다.', '実際の映像フレームでフック・構図・色調・音声を評価し、すべての MCP AI ツールと自動で共有されます。'
              )}
            </p>
          </div>
        )}

        {step === 1 && (
          <div className="ac-ds-diagram">
            <StepAiStudioSvg lang={lang} />
            <div className="ac-ds-modal-links">
              <a
                className="ac-primary-btn sm"
                href={docs.geminiApiKeyUrl || 'https://aistudio.google.com/apikey'}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icons.Link size={13} />
                <span>{L('開啟 Google AI Studio 取得免費 Key', 'Open Google AI Studio API Keys', 'Google AI Studio에서 무료 키 받기', 'Google AI Studio で無料キーを取得')}</span>
              </a>
              <a
                className="ac-secondary-btn sm"
                href={docs.geminiSpendCapUrl || 'https://aistudio.google.com/spend'}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icons.Sliders size={13} />
                <span>{L('調整 Spend 上限', 'Manage Spend Cap', 'Spend 한도 관리', 'Spend 上限を管理')}</span>
              </a>
              <a
                className="ac-ghost-btn sm"
                href={docs.geminiDocsUrl || 'https://ai.google.dev/gemini-api/docs/decisions'}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icons.Info size={13} />
                <span>{L('官方文件', 'Docs', '문서', 'ドキュメント')}</span>
              </a>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="ac-ds-diagram" style={{ alignItems: 'stretch' }}>
            <div className="ac-vs-seg" role="tablist">
              <button type="button" role="tab" aria-selected={provider === 'gemini-decision-2'} className={provider === 'gemini-decision-2' ? 'active' : ''} onClick={() => setProvider('gemini-decision-2')}>
                Gemini Decision 2
              </button>
              <button type="button" role="tab" aria-selected={provider === 'custom'} className={provider === 'custom' ? 'active' : ''} onClick={() => setProvider('custom')}>
                {L('自訂 API', 'Custom API', '사용자 지정 API', 'カスタム API')}
              </button>
            </div>
            {provider === 'custom' && (
              <>
                <label className="ac-field">
                  <span>{L('API 網址 (Endpoint URL)', 'Endpoint URL', 'API 주소 (Endpoint URL)', 'API URL (Endpoint URL)')}</span>
                  <input
                    type="url"
                    className="ac-text-input"
                    placeholder="https://…/v1/…"
                    value={customUrl}
                    disabled={busy}
                    onChange={(e) => setCustomUrl(e.target.value)}
                  />
                </label>
                <label className="ac-field">
                  <span>{L('模型名稱 (Model)', 'Model Name', '모델 이름 (Model)', 'モデル名 (Model)')}</span>
                  <input
                    type="text"
                    className="ac-text-input"
                    placeholder={L('輸入模型 ID…', 'Enter model ID…', '모델 ID 입력…', 'モデル ID を入力…')}
                    value={customModel}
                    disabled={busy}
                    onChange={(e) => setCustomModel(e.target.value)}
                  />
                </label>
              </>
            )}
            <label className="ac-field">
              <span>{provider === 'custom' ? L('API Key（選填）', 'API Key (optional)', 'API Key (선택)', 'API Key（任意）') : 'Google AI Studio API Key (AIza…)'}</span>
              <input
                type="password"
                autoComplete="off"
                spellCheck={false}
                className="ac-text-input"
                placeholder={provider === 'custom' ? L('貼上 API Key…', 'Paste API Key…', 'API Key 붙여넣기…', 'API Key を貼り付け…') : 'AIza…'}
                value={keyVal}
                disabled={busy}
                onChange={(e) => setKeyVal(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') void verifyKey(); }}
              />
            </label>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <span className="ac-voice-note" style={{ margin: 0 }}>
                {L('輸入什麼 API 即用該模型，並自動接入所有 MCP 工具', 'Uses whichever API model you connect, shared with MCP tools', '연결한 API 모델을 그대로 사용하며 모든 MCP 도구에 자동 연결됩니다', '接続した API のモデルをそのまま使い、すべての MCP ツールに自動接続します')}
                {st?.providers?.[provider]?.keyHint ? ` · ${st.providers[provider].keyHint}` : ''}
              </span>
              <button type="button" className="ac-primary-btn sm" disabled={busy || (provider === 'custom' ? !customUrl.trim() : !keyVal.trim())} onClick={() => void verifyKey()}>
                {busy ? L('驗證中…', 'Verifying…', '인증 중…', '認証中…') : L('驗證並連接', 'Verify & Connect', '인증 후 연결', '認証して接続')}
              </button>
            </div>
            {feedback && (
              <p className={`ac-vs-msg ${feedback.ok ? 'ok' : 'bad'}`} style={{ margin: 0 }}>
                {feedback.text}
              </p>
            )}
          </div>
        )}

        <div className="ac-ds-step-foot">
          <button type="button" className="ac-ghost-btn sm" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>
            <Icons.ChevronLeft size={13} /><span>{L('上一步', 'Back', '이전', '戻る')}</span>
          </button>
          <div className="ac-ds-step-actions">
            {step < 2 ? (
              <button type="button" className="ac-primary-btn sm" onClick={() => setStep((s) => Math.min(2, s + 1))}>
                <span>{L('下一步', 'Next', '다음', '次へ')}</span><Icons.ChevronRight size={13} />
              </button>
            ) : (
              <button type="button" className="ac-primary-btn sm" onClick={close}>
                <Icons.Check size={13} /><span>{L('完成', 'Done', '완료', '完了')}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </ModalDialog>
  );
}

export function DecisionStudio({
  lang = 0,
  projectId = '',
  p = {},
  media = [],
  onPatchProject,
  onAppendMediaClip,
  onNotice,
}) {
  useDecisionCss();
  const L = (...a) => say(lang, ...a);
  const [st, setSt] = useState(null);
  const [loadErr, setLoadErr] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [guideStartStep, setGuideStartStep] = useState(0);
  const [selected, setSelected] = useState('gemini-decision-2');
  const [checking, setChecking] = useState(false);
  const [msg, setMsg] = useState(null);
  const [editKey, setEditKey] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [customUrl, setCustomUrl] = useState('');
  const [customModel, setCustomModel] = useState('');
  const [auditBusy, setAuditBusy] = useState(false);
  const [auditRes, setAuditRes] = useState(null);
  const [scoreBusy, setScoreBusy] = useState(false);
  const [scoreRes, setScoreRes] = useState(null);
  const [openInfo, setOpenInfo] = useState(null);

  const load = async (verify = false) => {
    setLoadErr(false);
    if (verify) setChecking(true);
    try {
      const res = await fetch(`/api/decision/status${verify ? '?verify=1' : ''}`);
      if (!res.ok) throw new Error('status failed');
      const d = await res.json();
      setSt(d);
      if (d?.providers?.custom) {
        setCustomUrl(d.providers.custom.customUrl || '');
        setCustomModel(d.providers.custom.customModel === 'default' ? '' : (d.providers.custom.customModel || ''));
      }
      return d;
    } catch {
      setLoadErr(true);
      return null;
    } finally {
      if (verify) setChecking(false);
    }
  };

  useEffect(() => {
    let alive = true;
    void load(false).then((d) => {
      if (!alive || !d?.providers) return;
      const needsProbe = ['gemini-decision-2', 'custom'].some(
        (id) => d.providers[id]?.configured && d.providers[id]?.status === 'configured'
      );
      if (needsProbe) void load(true);
    });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!openInfo) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setOpenInfo(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openInfo]);

  if (!st) {
    return (
      <div className="ac-voice ac-vs ac-ds">
        <p className="ac-muted-note">
          {loadErr
            ? L('無法載入決策評分設定，請確認 Alter Cut 伺服器正在執行。', 'Could not load decision engine settings.', '의사결정 엔진 설정을 불러올 수 없습니다. Alter Cut 서버가 실행 중인지 확인하세요.', '意思決定エンジンの設定を読み込めません。Alter Cut サーバーが起動しているか確認してください。')
            : L('載入中…', 'Loading…', '불러오는 중…', '読み込み中…')}
        </p>
        {loadErr && (
          <button type="button" className="ac-secondary-btn sm" onClick={() => void load(false)}>
            {L('重新檢查', 'Re-check', '다시 확인', '再確認')}
          </button>
        )}
      </div>
    );
  }

  const provInfo = st.providers?.[selected] || {};
  const docs = st.docs || {};
  const state = checking ? 'checking' : (provInfo.status || (provInfo.configured ? 'configured' : 'none'));
  const stLabel = {
    none: L('未連接', 'Not connected', '연결 안 됨', '未接続'),
    configured: L('本機已存', 'Saved locally', '로컬에 저장됨', 'ローカルに保存済み'),
    checking: L('測試中…', 'Testing…', '테스트 중…', 'テスト中…'),
    connected: provInfo.latencyMs ? `${L('已連接', 'Connected', '연결됨', '接続済み')} · ${provInfo.latencyMs}ms` : L('已連接', 'Connected', '연결됨', '接続済み'),
    invalid: L('金鑰無效', 'Invalid key', '잘못된 키', '無効なキー'),
    quota: provInfo.spendCapHit ? L('達額度上限', 'Spend cap hit', '사용 한도 도달', '上限に到達') : L('額度已滿', 'Quota limit', '할당량 초과', 'クォータ上限'),
    offline: L('無法連線', 'Offline', '오프라인', 'オフライン'),
  }[state] || L('未連接', 'Not connected', '연결 안 됨', '未接続');

  const activeProvMeta = PROVIDERS.find((x) => x.id === st.activeProvider) || null;
  const activeDisplayName = providerLabel(st.activeProvider, st, L);
  const activeProvInfo = st.providers?.[st.activeProvider] || {};
  const activeDot = st.activeProvider === 'local'
    ? ''
    : activeProvInfo.status === 'connected'
      ? 'is-connected'
      : activeProvInfo.status === 'quota' || activeProvInfo.status === 'offline'
        ? `is-${activeProvInfo.status}`
        : activeProvInfo.configured
          ? 'is-configured'
          : '';

  const showForm = !provInfo.configured || editKey || state === 'invalid';

  const saveAndVerify = async (explicitKey = '') => {
    setChecking(true);
    setMsg(null);
    try {
      const patch = {};
      if (selected === 'gemini-decision-2') patch.geminiKey = (explicitKey || apiKey).trim();
      else if (selected === 'custom') {
        patch.customUrl = customUrl.trim();
        patch.customModel = customModel.trim() || 'default';
        if ((explicitKey || apiKey).trim()) patch.customKey = (explicitKey || apiKey).trim();
      }
      const res = await fetch('/api/decision/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const d = await res.json();
      setSt(d);
      setApiKey('');
      setEditKey(false);
      setMsg(d.testResult ? { ok: d.testResult.ok, text: d.testResult.message } : { ok: true, text: L('已儲存並連接 API', 'Saved', 'API 저장 및 연결됨', 'API を保存して接続しました') });
    } catch (e) {
      setMsg({ ok: false, text: e?.message || L('儲存失敗', 'Save failed', '저장 실패', '保存に失敗しました') });
    } finally {
      setChecking(false);
    }
  };

  const runTest = async () => {
    setChecking(true);
    setMsg(null);
    try {
      const res = await fetch('/api/decision/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: selected }),
      });
      const t = await res.json();
      setMsg({ ok: t.ok, text: t.message });
      await load(false);
    } catch {
      setMsg({ ok: false, text: L('測試失敗', 'Test failed', '테스트 실패', 'テストに失敗しました') });
    } finally {
      setChecking(false);
    }
  };

  const clearProviderKey = async () => {
    setChecking(true);
    setMsg(null);
    try {
      const patch = selected === 'gemini-decision-2' ? { clearGemini: true } : { clearCustom: true };
      const res = await fetch('/api/decision/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const d = await res.json();
      setSt(d);
      setEditKey(false);
      setApiKey('');
      setMsg({ ok: true, text: L('已移除金鑰', 'Key removed', '키 삭제됨', 'キーを削除しました') });
    } finally {
      setChecking(false);
    }
  };

  const toggleAutoFailover = async (checked) => {
    const res = await fetch('/api/decision/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ preferredProvider: checked ? 'auto' : selected, autoFailover: checked }),
    });
    if (res.ok) setSt(await res.json());
  };

  const resolvedProjectId = projectId || (typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('project') || '' : '');

  const runAudit = async () => {
    setAuditBusy(true);
    startRealCursorAction({ id: 'ds-audit', selector: '.ac-ds-vis-card, .ac-timeline [data-lane="V1"]' });
    try {
      const res = await fetch('/api/decision/audit-timeline', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: resolvedProjectId, p }),
      });
      const d = await res.json();
      if (!res.ok || !d.ok) throw new Error(d.error || 'Audit failed');
      setAuditRes(d);
      finishRealCursorAction('ds-audit', { selector: '.ac-ds-vis-card' });
      onNotice?.(L(`體檢完成：${d.overallScore}/100（${providerLabel(d.providerUsed, st, L)}）`, `Audit ready: ${d.overallScore}/100`, `점검 완료: ${d.overallScore}/100 (${providerLabel(d.providerUsed, st, L)})`, `診断完了：${d.overallScore}/100（${providerLabel(d.providerUsed, st, L)}）`));
    } catch (e) {
      clearRealCursorAction('ds-audit');
      onNotice?.(e?.message || L('體檢失敗', 'Audit failed', '점검 실패', '診断に失敗しました'));
    } finally {
      setAuditBusy(false);
    }
  };

  const runScoreClips = async () => {
    setScoreBusy(true);
    startRealCursorAction({ id: 'ds-score', selector: '.ac-ds-vis-card:nth-of-type(2), .ac-media-grid' });
    try {
      const res = await fetch('/api/decision/score-clips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: resolvedProjectId }),
      });
      const d = await res.json();
      if (!res.ok || !d.ok) throw new Error(d.error || 'Score failed');
      setScoreRes(d);
      finishRealCursorAction('ds-score', { selector: '.ac-ds-vis-card:nth-of-type(2)' });
      onNotice?.(L(`完成 ${d.rankings?.length || 0} 段好鏡頭排序`, `Ranked ${d.rankings?.length || 0} clips`, `클립 ${d.rankings?.length || 0}개 순위 완료`, `${d.rankings?.length || 0} 件のクリップをランク付けしました`));
    } catch (e) {
      clearRealCursorAction('ds-score');
      onNotice?.(e?.message || L('選鏡失敗', 'Clip picking failed', '클립 선택 실패', 'クリップ選択に失敗しました'));
    } finally {
      setScoreBusy(false);
    }
  };

  const applyRecommendedLook = () => {
    const rec = auditRes?.recommendations;
    if (!rec || !onPatchProject) return;
    pulseRealCursorAction({ id: 'ds-look', selector: '.ac-stage-frame' });
    onPatchProject({ look: rec.filter, transition: rec.transition });
    onNotice?.(L(`已套用「${rec.filter}」與「${rec.transition}」`, `Applied "${rec.filter}" & "${rec.transition}"`, `"${rec.filter}" 및 "${rec.transition}" 적용됨`, `「${rec.filter}」と「${rec.transition}」を適用しました`));
  };

  const openGuideAt = (stepIdx = 0) => {
    setGuideStartStep(stepIdx);
    setGuideOpen(true);
  };

  const ringCirc = 2 * Math.PI * 23;
  const ringDash = auditRes ? `${Math.round((auditRes.overallScore / 100) * ringCirc)} ${Math.round(ringCirc)}` : `0 ${Math.round(ringCirc)}`;

  const thumbOf = (clipId) => {
    const m = (media || []).find((x) => x.id === clipId);
    if (m?.poster) return m.poster;
    if (['talk', 'food'].includes(clipId)) return `/assets/${clipId}.jpg`;
    if (m?.showcase) return `/showcase-media/${clipId}.jpg`;
    return `/api/filmstrip/${encodeURIComponent(clipId)}.jpg`;
  };

  return (
    <div className="ac-voice ac-vs ac-ds">
      {/* 1. 精簡頂欄：API 模型狀態 + ⓘ 說明 + 教學 / API 設定 */}
      <div className="ac-ds-topbar">
        <div className="ac-ds-status-row">
          <div className="ac-ds-status-chip" title={activeProvMeta ? (activeProvMeta.title[lang] || activeProvMeta.title[0]) : activeDisplayName}>
            <i className={`ac-ds-dot-mini ${activeDot}`} />
            <b>{activeDisplayName}{activeProvInfo.latencyMs ? ` · ${activeProvInfo.latencyMs}ms` : ''}</b>
          </div>
          <button
            type="button"
            className={`ac-ds-info-btn ${openInfo === 'engine' ? 'is-open' : ''}`}
            aria-label={L('了解 AI 決策模型', 'AI Decision info', 'AI 의사결정 모델 정보', 'AI 意思決定モデルについて')}
            aria-expanded={openInfo === 'engine'}
            onClick={() => setOpenInfo((v) => (v === 'engine' ? null : 'engine'))}
          >
            <Icons.Info size={12} />
          </button>
        </div>
        {st.providers?.['gemini-decision-2']?.status === 'quota' && (
          <button type="button" className="ac-ds-subnote" onClick={() => openGuideAt(1)}>
            <span>{L('Gemini Decision 2 達額度上限（點擊調整 Spend 上限）', 'Gemini Decision 2 cap hit (Manage Spend)', 'Gemini Decision 2 한도 도달 (클릭하여 Spend 한도 관리)', 'Gemini Decision 2 上限に到達（クリックで Spend 上限を管理）')}</span>
          </button>
        )}
        <div className="ac-ds-top-btns">
          <button type="button" className="ac-ds-pill-btn" onClick={() => openGuideAt(0)}>
            <Icons.HelpCircle size={12} />
            <span>{L('圖解教學', 'Guide', '가이드', 'ガイド')}</span>
          </button>
          <button
            type="button"
            className={`ac-ds-pill-btn ${drawerOpen ? 'is-active' : ''}`}
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen((v) => !v)}
          >
            <Icons.Sliders size={12} />
            <span>{L('API 設定', 'API Setup', 'API 설정', 'API 設定')}</span>
          </button>
        </div>
      </div>

      {openInfo === 'engine' && (
        <InfoPopover
          title={L('AI 決策引擎說明', 'AI Decision Engine', 'AI 의사결정 엔진', 'AI 意思決定エンジン')}
          onClose={() => setOpenInfo(null)}
          bullets={[
            L('推薦使用 Gemini Decision 2：原生看懂畫面並快速輸出剪輯與留存建議，$0 輸出 Token。', 'Gemini Decision 2: fast multimodal editing decisions with $0 output tokens.', 'Gemini Decision 2 추천: 화면을 직접 이해해 편집·유지율 제안을 빠르게 제공하며 출력 Token은 $0입니다.', 'おすすめは Gemini Decision 2：映像をネイティブに理解し、編集と視聴維持の提案を素早く出力します。出力 Token は $0 です。'),
            L('自訂 API：貼上任何相容的 API 網址、模型名稱與 Key，即按該模型運行。', 'Custom API: enter your endpoint URL, model name, and key to use any model directly.', '사용자 지정 API: 호환되는 API 주소, 모델 이름, 키를 입력하면 해당 모델로 실행됩니다.', 'カスタム API：互換性のある API URL、モデル名、キーを入力すると、そのモデルで実行します。'),
            L('已連接的 API 會自動同步至所有 Alter Cut MCP 工具共用。', 'Connected API credentials automatically power Alter Cut MCP tools.', '연결된 API는 모든 Alter Cut MCP 도구와 자동으로 공유됩니다.', '接続した API はすべての Alter Cut MCP ツールと自動で共有されます。'),
          ]}
        />
      )}

      {/* 2. 二選一精簡 API 設定：Gemini Decision 2 或 自訂 API */}
      {drawerOpen && (
        <section className="ac-ds-drawer">
          <div className="ac-ds-grid" role="tablist" aria-label={L('AI 決策模型選項', 'AI Decision models', 'AI 의사결정 모델', 'AI 意思決定モデル')}>
            {PROVIDERS.map((it) => {
              const info = st.providers?.[it.id] || {};
              const dotClass = info.status === 'connected'
                ? 'is-connected'
                : info.status === 'quota' || info.status === 'offline'
                  ? `is-${info.status}`
                  : info.status === 'invalid'
                    ? 'is-invalid'
                    : info.configured
                      ? 'is-configured'
                      : '';
              return (
                <button
                  key={it.id}
                  type="button"
                  role="tab"
                  aria-selected={selected === it.id}
                  className={`ac-ds-card ${selected === it.id ? 'active' : ''}`}
                  onClick={() => { setSelected(it.id); setEditKey(false); setApiKey(''); setMsg(null); }}
                >
                  <div className="ac-ds-card-top">
                    <b>{it.short}</b>
                    {it.badge ? <span className="ac-ds-badge">{say(lang, ...it.badge)}</span> : <i className={`ac-ds-dot-mini ${dotClass}`} />}
                  </div>
                  <em>{say(lang, ...it.sub)}</em>
                </button>
              );
            })}
          </div>

          <div className="ac-ds-conn-compact" aria-live="polite">
            <div className="ac-ds-conn-row">
              <span className="ac-vs-pill"><i className="ac-vs-dot" />{stLabel}</span>
              {provInfo.keyHint && <code className="ac-vs-hint">{provInfo.keyHint}</code>}
              {st.storageBackend === 'macos-keychain' && (
                <span className="ac-kc-badge">{L('鑰匙圈加密', 'Keychain', '키체인 보호', 'キーチェーン保護')}</span>
              )}
            </div>

            {msg && <p className={`ac-vs-msg ${msg.ok ? 'ok' : 'bad'}`} style={{ margin: 0 }}>{msg.text}</p>}

            {showForm ? (
              <div className="ac-vs-keyform">
                {selected === 'custom' && (
                  <>
                    <input
                      type="url"
                      className="ac-text-input ac-vs-touch"
                      value={customUrl}
                      placeholder={L('API 網址 (https://…)', 'API URL (https://…)', 'API 주소 (https://…)', 'API URL (https://…)')}
                      disabled={checking}
                      onChange={(e) => setCustomUrl(e.target.value)}
                    />
                    <input
                      type="text"
                      className="ac-text-input ac-vs-touch"
                      value={customModel}
                      placeholder={L('模型名稱 (Model)', 'Model name', '모델 이름 (Model)', 'モデル名 (Model)')}
                      disabled={checking}
                      onChange={(e) => setCustomModel(e.target.value)}
                    />
                  </>
                )}
                <input
                  type="password"
                  autoComplete="off"
                  spellCheck={false}
                  className="ac-text-input ac-vs-touch"
                  value={apiKey}
                  placeholder={PROVIDERS.find((x) => x.id === selected)?.placeholder || ''}
                  disabled={checking}
                  onChange={(e) => { setApiKey(e.target.value); setMsg(null); }}
                  onKeyDown={(e) => { if (e.key === 'Enter') void saveAndVerify(); }}
                />
                <div className="ac-ds-conn-actions">
                  <button
                    type="button"
                    className="ac-primary-btn xs"
                    disabled={checking || (selected === 'custom' ? !customUrl.trim() : !apiKey.trim())}
                    onClick={() => void saveAndVerify()}
                  >
                    {checking ? L('驗證中…', 'Verifying…', '인증 중…', '認証中…') : L('驗證並連接', 'Verify & Connect', '인증 후 연결', '認証して接続')}
                  </button>
                  {selected === 'gemini-decision-2' && (
                    <button type="button" className="ac-secondary-btn xs" onClick={() => openGuideAt(1)}>
                      <Icons.HelpCircle size={12} /><span>{L('取 Key 教學', 'How to get key', '키 받는 방법', 'キーの取得方法')}</span>
                    </button>
                  )}
                  {provInfo.configured && editKey && (
                    <button type="button" className="ac-ghost-btn xs" onClick={() => { setEditKey(false); setApiKey(''); setMsg(null); }}>
                      {L('取消', 'Cancel', '취소', 'キャンセル')}
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="ac-ds-conn-actions">
                <button type="button" className="ac-secondary-btn xs" disabled={checking} onClick={() => void runTest()}>
                  <Icons.RotateCw size={11} /><span>{L('測試連線', 'Test', '연결 테스트', '接続テスト')}</span>
                </button>
                <button type="button" className="ac-ghost-btn xs" onClick={() => { setEditKey(true); setMsg(null); }}>
                  {L('修改設定', 'Edit', '설정 수정', '設定を編集')}
                </button>
                <button type="button" className="ac-ghost-btn xs ac-vs-danger" onClick={() => void clearProviderKey()}>
                  {L('清除', 'Clear', '지우기', 'クリア')}
                </button>
                {selected === 'gemini-decision-2' && (
                  <button type="button" className="ac-ghost-btn xs" onClick={() => openGuideAt(1)}>
                    <Icons.Link size={11} /><span>AI Studio</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 3. 圖文並茂雙機能視覺卡 + 可點擊 ⓘ 說明 */}
      <div className="ac-ds-hero-cards">
        <article className="ac-ds-vis-card">
          <div className="ac-ds-vis-media">
            <HookIllustration lang={lang} />
          </div>
          <div className="ac-ds-vis-body">
            <div className="ac-ds-vis-copy">
              <div className="ac-ds-vis-title-row">
                <b>{L('黃金 3 秒體檢', '3s Hook Audit', '3초 훅 점검', '3秒フック診断')}</b>
                <button
                  type="button"
                  className={`ac-ds-info-btn ${openInfo === 'audit' ? 'is-open' : ''}`}
                  aria-label={L('黃金 3 秒體檢說明', '3s Hook Audit info', '3초 훅 점검 정보', '3秒フック診断について')}
                  aria-expanded={openInfo === 'audit'}
                  onClick={() => setOpenInfo((v) => (v === 'audit' ? null : 'audit'))}
                >
                  <Icons.Info size={12} />
                </button>
              </div>
              <span>{L('留存 · 節奏 · 濾鏡建議', 'Hook · pace · look', '훅 · 페이스 · 룩', 'フック · テンポ · ルック')}</span>
            </div>
            <button type="button" className="ac-primary-btn sm ac-ds-go-btn" disabled={auditBusy} onClick={() => void runAudit()}>
              <Icons.Sliders size={13} />
              <span>{auditBusy ? L('體檢中…', 'Auditing…', '점검 중…', '診断中…') : L('立即體檢', 'Audit', '점검하기', '診断する')}</span>
            </button>
          </div>
          {openInfo === 'audit' && (
            <InfoPopover
              title={L('黃金 3 秒體檢準則', '3s Hook Audit Criteria', '3초 훅 점검 기준', '3秒フック診断の基準')}
              onClose={() => setOpenInfo(null)}
              bullets={[
                L('四大權重維度：前 3 秒留存 Hook 35%、剪接節奏 Pace 25%、畫面濾鏡一致性 Visual 20%、音畫卡點 Audio 20%。', '4 dimensions: Hook 35%, Pace 25%, Visual 20%, Audio 20%.', '4가지 기준: Hook 35%, Pace 25%, Visual 20%, Audio 20%.', '4つの評価軸：Hook 35%、Pace 25%、Visual 20%、Audio 20%。'),
                L('會直接檢查時間軸片段長短、字幕分布與轉場節奏，回傳具體修改點與勝率預測。', 'Checks clip pacing, captions, and transitions with concrete fixes.', '클립 길이, 자막 분포, 전환 리듬을 확인하고 구체적인 수정안을 제시합니다.', 'クリップの長さ、字幕の配置、トランジションのテンポを確認し、具体的な修正点を提示します。'),
                L('體檢完可一鍵套用推薦的 Instagram 濾鏡與轉場效果。', 'Apply the top recommended filter and transition in one click.', '추천 필터와 전환 효과를 한 번에 적용할 수 있습니다.', 'おすすめのフィルターとトランジションをワンクリックで適用できます。'),
              ]}
            />
          )}
        </article>

        <article className="ac-ds-vis-card">
          <div className="ac-ds-vis-media">
            <PickerIllustration media={media} />
          </div>
          <div className="ac-ds-vis-body">
            <div className="ac-ds-vis-copy">
              <div className="ac-ds-vis-title-row">
                <b>{L('AI 最佳鏡頭排行', 'Best-Shot Picker', '베스트 샷 선택', 'ベストショット選定')}</b>
                <button
                  type="button"
                  className={`ac-ds-info-btn ${openInfo === 'picker' ? 'is-open' : ''}`}
                  aria-label={L('AI 最佳鏡頭排行說明', 'Best-Shot Picker info', '베스트 샷 선택 정보', 'ベストショット選定について')}
                  aria-expanded={openInfo === 'picker'}
                  onClick={() => setOpenInfo((v) => (v === 'picker' ? null : 'picker'))}
                >
                  <Icons.Info size={12} />
                </button>
              </div>
              <span>{L('構圖 · 清晰 · 動作節奏', 'Framing · clarity · motion', '구도 · 선명도 · 움직임', '構図 · 鮮明さ · 動き')}</span>
            </div>
            <button type="button" className="ac-secondary-btn sm ac-ds-go-btn" disabled={scoreBusy} onClick={() => void runScoreClips()}>
              <Icons.Sparkles size={13} />
              <span>{scoreBusy ? L('分析中…', 'Analyzing…', '분석 중…', '分析中…') : L('自動選鏡', 'Pick Best', '자동 선택', '自動選定')}</span>
            </button>
          </div>
          {openInfo === 'picker' && (
            <InfoPopover
              title={L('AI 最佳鏡頭排行原理', 'Best-Shot Picker', '베스트 샷 선택 원리', 'ベストショット選定の仕組み')}
              onClose={() => setOpenInfo(null)}
              bullets={[
                L('自動為素材庫每段影片抽出代表關鍵幀，評估構圖主體、清晰穩定度、動作張力與開頭吸睛度。', 'Scores sampled clip frames on framing, clarity, motion, and hook power.', '클립에서 샘플 프레임을 추출해 구도, 선명도, 움직임, 훅 강도를 평가합니다.', '各クリップから代表フレームを抽出し、構図・鮮明さ・動き・フックの強さを評価します。'),
                L('按總分由高至低排序，最高分素材標記為 #1 推薦開場鏡頭。', 'Ranks clips highest-to-lowest to surface the best opening shot (#1).', '총점 순으로 정렬하며 최고점 클립을 #1 추천 오프닝 샷으로 표시합니다.', '総合スコア順に並べ、最高スコアのクリップを #1 おすすめオープニングショットとして表示します。'),
                L('點擊右側 + 即可將該段好鏡頭直接放入時間軸 V1 主軌。', 'Click + on any ranked clip to append it straight onto track V1.', '순위 클립의 + 를 클릭하면 V1 트랙에 바로 추가됩니다.', 'ランク付けされたクリップの + をクリックすると、V1 トラックに直接追加されます。'),
              ]}
            />
          )}
        </article>
      </div>

      {/* 4. 體檢視覺化儀表卡 */}
      {auditRes && (
        <section className="ac-ds-panel">
          <div className="ac-ds-panel-head">
            <b>{L('時間軸體檢報告', 'Timeline Audit', '타임라인 점검 보고서', 'タイムライン診断レポート')}</b>
            <span className="ac-meta-chip">{providerLabel(auditRes.providerUsed, st, L)} · {auditRes.latencyMs}ms</span>
            <small>{auditRes.multimodalUsed ? L('已分析抽樣畫面','Sampled frames analysed','샘플 프레임 분석 완료','抽出フレームを解析済み') : L('未分析畫面內容','No visual analysis','화면 내용 미분석','映像内容は未解析')} · {auditRes.audioAnalyzed ? L('已分析原聲','Audio analysed','원음 분석 완료','音声を解析済み') : L('未分析原聲','No audio analysis','원음 미분석','音声は未解析')}</small>
          </div>
          <div className="ac-ds-ring-row">
            <div className="ac-ds-ring">
              <svg viewBox="0 0 58 58">
                <circle cx="29" cy="29" r="23" fill="none" stroke="var(--surface-2)" strokeWidth="6" />
                <circle cx="29" cy="29" r="23" fill="none" stroke="var(--accent)" strokeWidth="6" strokeDasharray={ringDash} strokeLinecap="round" />
              </svg>
              <b>{auditRes.overallScore}</b>
            </div>
            <div className="ac-ds-dims">
              {Object.entries(auditRes.dimensions || {}).map(([k, dim]) => (
                <div key={k} className="ac-ds-dim">
                  <div className="ac-ds-dim-top">
                    <span>{dim.label}</span>
                    <code>{dim.score100}</code>
                  </div>
                  <div className="ac-ds-bar"><i style={{ width: `${dim.score100}%` }} /></div>
                </div>
              ))}
            </div>
          </div>
          {auditRes.recommendations && (
            <>
              <div className="ac-ds-recs">
                <div className="ac-ds-rec-box">
                  <span>{L('建議濾鏡', 'Filter', '추천 필터', 'おすすめフィルター')}</span>
                  <b>{auditRes.recommendations.filter} ({auditRes.recommendations.filterProb}%)</b>
                </div>
                <div className="ac-ds-rec-box">
                  <span>{L('建議轉場', 'Transition', '추천 전환', 'おすすめトランジション')}</span>
                  <b>{auditRes.recommendations.transition} ({auditRes.recommendations.transitionProb}%)</b>
                </div>
              </div>
              {onPatchProject && (
                <button type="button" className="ac-secondary-btn sm ac-ds-apply-btn" onClick={applyRecommendedLook}>
                  <Icons.Check size={13} />
                  <span>{L('一鍵套用建議濾鏡與轉場', 'Apply Recommended Look & Transition', '추천 룩 및 전환 적용', 'おすすめのルックとトランジションを適用')}</span>
                </button>
              )}
            </>
          )}
          {Array.isArray(auditRes.actionableFixes) && auditRes.actionableFixes.length > 0 && (
            <ul className="ac-ds-fixes">
              {auditRes.actionableFixes.slice(0, 3).map((tip, i) => <li key={i}>{tip}</li>)}
            </ul>
          )}
        </section>
      )}

      {/* 5. 揀鏡縮圖排行卡 */}
      {scoreRes && (
        <section className="ac-ds-panel">
          <div className="ac-ds-panel-head">
            <b>{L('鏡頭排行', 'Clip Rankings', '클립 순위', 'クリップランキング')}</b>
            <span className="ac-meta-chip">{providerLabel(scoreRes.providerUsed, st, L)} · {scoreRes.latencyMs}ms</span>
            <small>{scoreRes.rankings?.some(r=>r.multimodalUsed) ? L('部分或全部鏡頭已抽幀分析','Sample frames analysed for some or all shots','일부 또는 전체 장면의 샘플 프레임 분석','一部または全カットの抽出画像を解析') : L('僅依素材資料評分，未分析畫面或原聲','Metadata only; no picture or audio analysis','메타데이터만 평가하며 영상과 음성은 분석하지 않음','素材情報のみで評価。映像・音声は未解析')}</small>
          </div>
          <div className="ac-ds-clips">
            {(scoreRes.rankings || []).map((c) => (
              <div key={c.id} className={`ac-ds-clip ${c.recommended ? 'is-top' : ''}`}>
                <img className="ac-ds-clip-thumb" src={thumbOf(c.id)} alt="" />
                <div className="ac-ds-clip-mid">
                  <div className="ac-ds-clip-title">
                    <span className="ac-ds-badge">#{c.rank}</span>
                    <b title={c.name}>{c.name}</b>
                  </div>
                  <div className="ac-ds-clip-tags">
                    {Object.entries(c.dimensions || {}).slice(0, 3).map(([dk, dv]) => (
                      <span key={dk}>{dv.label} {dv.score100}</span>
                    ))}
                  </div>
                </div>
                <span className="ac-ds-score-pill">{c.totalScore}</span>
                {onAppendMediaClip && (
                  <button type="button" className="ac-ghost-btn xs" aria-label={L('加入時間軸 (+ V1)', 'Add to V1', 'V1에 추가', 'V1 に追加')} onClick={() => onAppendMediaClip(c.id)}>
                    <Icons.Plus size={13} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      <DecisionGuideModal
        open={guideOpen}
        close={() => setGuideOpen(false)}
        initialStep={guideStartStep}
        lang={lang}
        docs={docs}
        st={st}
        onStatusUpdate={setSt}
      />
    </div>
  );
}
