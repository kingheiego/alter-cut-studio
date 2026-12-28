// 移除背景：一粒掣；做緊見到進度，做完先出現陰影。原片一直保留，隨時可以顯示返背景。
import React from 'react';
import { liveCutout, normalizeCutout } from '../cutout-clip.mjs';
import { Icons } from './icons.jsx';
import { ShadowFields } from './PinControls.jsx';
import { uiLang } from './tr.mjs';

const TX = {
  remove: ['移除背景', 'Remove background', '배경 제거', '背景を削除'],
  show: ['顯示背景', 'Show background', '배경 표시', '背景を表示'],
  busy: ['移除背景中', 'Removing background', '배경 제거 중', '背景を削除中'],
  stop: ['停止等候', 'Stop waiting', '기다리기 중지', '待機を中止'],
};
export const ct = (k) => TX[k][uiLang()] || TX[k][1];

export function CutoutButton({ cutoutMode, clip, disabled = false }) {
  const job = cutoutMode.jobOf(clip), on = Boolean(liveCutout(clip)), pct = Math.round((job?.progress || 0) * 100);
  if (job) {
    return (
      <button type="button" className="ac-secondary-btn sm ac-cutout-busy" data-cutout="busy" title={ct('stop')} aria-label={`${ct('busy')} ${pct}% · ${ct('stop')}`} onClick={() => cutoutMode.stop(clip)}>
        <i aria-hidden="true" style={{ width: `${pct}%` }} /><Icons.Close size={12} /><span>{pct}%</span>
      </button>
    );
  }
  return (
    <button type="button" className="ac-secondary-btn sm" data-cutout={on ? 'on' : 'off'} aria-pressed={on} disabled={disabled} onClick={() => cutoutMode.toggle(clip)}>
      <Icons.Cutout size={14} /><span>{ct(on ? 'show' : 'remove')}</span>
    </button>
  );
}
// 淨係透明嘅人物或者圖片先有剪影陰影
export function CutoutShadow({ clip, transparent, onPreview, onCommit }) {
  if (!liveCutout(clip) && !transparent) return null;
  return <div className="ac-cutout-shadow" data-find-at="shadow"><ShadowFields shadow={clip.shadow} onPreview={onPreview} onCommit={onCommit} /></div>;
}
export const hasCutout = (clip) => Boolean(normalizeCutout(clip?.cutout, clip));
