import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { T, LANG_OPTIONS } from './tr.mjs';
import { UpdateNotice } from './UpdateNotice.jsx';
import { Icons } from './icons.jsx';
import { langs } from '../i18n.mjs';
import { Tool, say } from './CardTools.jsx';
import { ratioNames } from '../model.mjs';

export function LanguageSwitcher({ lang = 0, onLangChange, compact = false, iconOnly = false }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 44, right: 12 });
  const wrapRef = useRef(null);
  const menuPortalRef = useRef(null);
  const current = LANG_OPTIONS.find((x) => x[0] === lang) || LANG_OPTIONS[0];

  useEffect(() => {
    if (!open) return;
    const syncPos = () => {
      const r = wrapRef.current?.getBoundingClientRect();
      if (!r) return;
      setPos({ top: Math.round(r.bottom + 6), right: Math.max(8, Math.round(window.innerWidth - r.right)) });
    };
    syncPos();
    const onDown = (e) => {
      if (!wrapRef.current?.contains(e.target) && !menuPortalRef.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', syncPos);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', syncPos);
    };
  }, [open]);

  if (!onLangChange) return null;
  return (
    <div className="ac-lang-wrap" ref={wrapRef}>
      <button
        type="button"
        className={`ac-lang-btn ${compact ? 'is-compact' : ''} ${iconOnly ? 'is-icon-only' : ''}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${T('介面語言')} · ${current[2]}`}
        title={`${T('介面語言')} · ${current[2]}`}
        onClick={() => setOpen((v) => !v)}
      >
        <Icons.Globe size={14} />
        {!iconOnly && <span>{current[1]}</span>}
        {!iconOnly && <Icons.ChevronDown size={11} />}
      </button>
      {open && createPortal(
        <div
          ref={menuPortalRef}
          className="ac-lang-menu"
          role="menu"
          aria-label={T('介面語言')}
          style={{ position: 'fixed', top: pos.top, right: pos.right, left: 'auto', zIndex: 2500 }}
        >
          {LANG_OPTIONS.map(([idx, shortLbl, fullLbl]) => (
            <button
              key={idx}
              type="button"
              role="menuitemradio"
              aria-checked={lang === idx}
              className={`ac-lang-item ${lang === idx ? 'active' : ''}`}
              onClick={() => { onLangChange(idx); setOpen(false); }}
            >
              <span>{fullLbl}</span>
              <small>{shortLbl}</small>
            </button>
          ))}
        </div>,
        document.body
      )}
    </div>
  );
}

export function HeaderBar({
  dock,
  onSettings,
  format,
  t,
  lang,
  onLangChange,
  dark,
  onToggleTheme,
  projectName,
  onRename,
  aspect,
  saveStatus,
  lastSavedAt = '',
  onRetrySave,
  saveFailed,
  sseConnected,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  aiOpen,
  onToggleAi,
  openAnnotationCount = 0,
  busy,
  rendering,
  allReady,
  onBackToProjects,
  onExport,
  onExportComposition,
  onOpenPacks,
  onOpenFile,
  onOpenShortcuts,
  onOpenCmdk,
  onOpenGuide,
  onOpenConnect,
  compareLaunch,
  fps = 30,
  isMobile = false,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [sysOpen, setSysOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e) => {
      if (!menuRef.current?.contains(e.target)) setMenuOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  return (
    <header className="ac-header">
      <div className="ac-header-left">
        {isMobile && (
          <Tool label={t('backProjects')} className="ac-mob-back-btn" onClick={onBackToProjects}>
            <Icons.ChevronLeft size={17} />
          </Tool>
        )}
        <div className="ac-brand-menu-wrap" ref={menuRef}>
          <button
            type="button"
            className="ac-brand-trigger"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label={T('Alter Cut 主選單')}
            onClick={() => setMenuOpen((v) => !v)}
          >
            <img src="/mark.svg" alt="" width="20" height="20" className="ac-brand-mark" />
            <span className="ac-hide-sm">Alter Cut</span>
            <Icons.ChevronDown size={13} />
          </button>

          {menuOpen && (
            <div className="ac-menu-popover" role="menu" aria-label={T('Alter Cut 選單')}>
              <button
                type="button"
                role="menuitem"
                className="ac-menu-item"
                onClick={() => { setMenuOpen(false); onBackToProjects(); }}
              >
                <span className="ac-menu-item-left"><Icons.ChevronLeft size={14} /><span>{t('backProjects')}</span></span>
              </button>
              <button
                type="button"
                role="menuitem"
                className="ac-menu-item"
                onClick={() => { setMenuOpen(false); onOpenFile?.(); }}
              >
                <span className="ac-menu-item-left"><Icons.Folder size={14} /><span>{T('開啟剪輯工程 (.json)')}</span></span>
              </button>
              <button
                type="button"
                role="menuitem"
                className="ac-menu-item"
                disabled={!!busy}
                onClick={() => { setMenuOpen(false); onExportComposition(); }}
              >
                <span className="ac-menu-item-left"><Icons.Code2 size={14} /><span>{t('exportComposition')} (HyperFrames)</span></span>
              </button>
              <button
                type="button"
                role="menuitem"
                className="ac-menu-item"
                onClick={() => { setMenuOpen(false); onSettings(); }}
              >
                <span className="ac-menu-item-left"><Icons.Sliders size={14} /><span>{T('專案與畫布設定…')}</span></span>
              </button>
              <button
                type="button"
                role="menuitem"
                className="ac-menu-item"
                onClick={() => { setMenuOpen(false); onOpenPacks(); }}
              >
                <span className="ac-menu-item-left"><Icons.Package size={14} /><span>{t('assetPacks')} (.alterpack)</span></span>
              </button>
              {!isMobile && (
                <button
                  type="button"
                  role="menuitem"
                  className="ac-menu-item"
                  onClick={() => { setMenuOpen(false); onOpenShortcuts?.(); }}
                >
                  <span className="ac-menu-item-left"><Icons.Keyboard size={14} /><span>{T('鍵盤快捷鍵')}</span></span>
                  <span className="ac-kbd">?</span>
                </button>
              )}
              <button
                type="button"
                role="menuitem"
                className="ac-menu-item"
                onClick={() => { setMenuOpen(false); onToggleTheme(); }}
              >
                <span className="ac-menu-item-left">{dark ? <Icons.Sun size={14} /> : <Icons.Moon size={14} />}<span>{dark ? t('light') : t('dark')}</span></span>
              </button>
              <div className="ac-menu-sep" />
              <div className="ac-menu-meta">
                <span>{T('介面語言')}</span>
              </div>
              <div className="ac-menu-lang-row">
                {['繁中', 'EN', '한국어', '日本語'].map((lbl, i) => (
                  <button
                    key={langs[i]}
                    type="button"
                    className={`ac-menu-lang-btn ${lang === i ? 'active' : ''}`}
                    onClick={() => onLangChange(i)}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <div className="ac-menu-sep" />
              <div className="ac-menu-meta">
                <span>{sseConnected ? T('MCP 即時連線中') : T('MCP 離線')}</span>
                <UpdateNotice buttonOnly onOpenModal={() => { setMenuOpen(false); setSysOpen(true); }} />
              </div>
            </div>
          )}
          <UpdateNotice modalOnly externalOpen={sysOpen} onExternalClose={() => setSysOpen(false)} />
        </div>
        <UpdateNotice buttonOnly freshOnly onOpenModal={() => setSysOpen(true)} />

        <div className="ac-proj-meta">
          <input
            aria-label={t('untitled')}
            title={projectName || t('untitled')}
            className="ac-proj-input"
            value={projectName}
            maxLength={100}
            placeholder={t('untitled')}
            onChange={(e) => onRename(e.target.value)}
            autoComplete="off"
          />
          {saveFailed ? (
            <button type="button" className="ac-secondary-btn xs" onClick={onRetrySave}>
              {T('未儲存 · 重試')}
            </button>
          ) : (
            <span
              className={`ac-sync-pill ${sseConnected ? 'online' : ''}`}
              title={lastSavedAt ? `${t('sseOnline')} · ${T('已自動儲存')} ${lastSavedAt}` : t('sseOnline')}
            >
              <span className="ac-dot" aria-hidden="true" />
              <span className="ac-hide-md">
                {T(saveStatus || '已就緒')}
                {lastSavedAt && (!saveStatus || saveStatus === t('saved')) ? ` · ${lastSavedAt}` : ''}
              </span>
            </span>
          )}
        </div>
      </div>

        {!isMobile && (
          <div className="ac-header-center">
            <div className="ac-header-group" role="group" aria-label={t('aspect')}>
              <button
                type="button"
                className="ac-ratio-chip"
                title={say(lang, '專案與畫布設定 (比例 / 幀率)', 'Canvas & project settings (Ratio / FPS)', '캔버스 · FPS 설정', 'キャンバス・FPS設定')}
                onClick={onSettings}
              >
                <span>{ratioNames[aspect] || aspect} · {fps}fps</span>
                <Icons.ChevronDown size={11} />
              </button>
              {dock}
              {compareLaunch}
            </div>

            <div className="ac-header-group">
              <Tool label={t('undo')} kbd="⌘Z" disabled={!canUndo} onClick={onUndo}>
                <Icons.Undo size={14} />
              </Tool>
              <Tool label={t('redo')} kbd="⌘⇧Z" disabled={!canRedo} onClick={onRedo}>
                <Icons.Redo size={14} />
              </Tool>
            </div>
          </div>
        )}

      <div className="ac-header-right">
        {isMobile ? (
          <>
            <Tool label={t('undo')} disabled={!canUndo} onClick={onUndo}>
              <Icons.Undo size={15} />
            </Tool>
            <Tool label={t('redo')} disabled={!canRedo} onClick={onRedo}>
              <Icons.Redo size={15} />
            </Tool>
          </>
        ) : (
          <>
            {onOpenConnect && (
              <Tool label={T('連接 AI 工具')} onClick={onOpenConnect}>
                <Icons.Plug size={14} />
              </Tool>
            )}
            <Tool className="ac-guide-trigger" label={T('新手 30 秒上手指南')} onClick={onOpenGuide}>
              <Icons.HelpCircle size={14} />
            </Tool>

            <button
              type="button"
              className="ac-cmdk-trigger"
              aria-label={T('搜尋全部功能')}
              title={T('搜尋全部功能')}
              onClick={onOpenCmdk}
            >
              <Icons.Search size={13} />
              <span className="ac-hide-md">{T('全部功能')}</span>
              <span className="ac-kbd">⌘K</span>
            </button>

            <button type="button" className={`ac-ai-trigger ${aiOpen ? 'active' : ''}`} aria-expanded={aiOpen} onClick={onToggleAi}>
              <Icons.Crosshair size={13} />
              <span className="ac-hide-sm">{t('aiCopilot')}</span>
              {openAnnotationCount > 0 && <span className="ac-count-pill">{openAnnotationCount}</span>}
            </button>
          </>
        )}

        {!isMobile && <LanguageSwitcher lang={lang} onLangChange={onLangChange} iconOnly />}

        {!isMobile && (
          <Tool label={dark ? t('light') : t('dark')} onClick={onToggleTheme}>
            {dark ? <Icons.Sun size={14} /> : <Icons.Moon size={14} />}
          </Tool>
        )}

        <button type="button" className="ac-primary-btn" disabled={!allReady || !!busy} onClick={onExport}>
          <Icons.Download size={14} />
          <span>{rendering ? t('working') : t('export')}</span>
        </button>
      </div>
    </header>
  );
}
