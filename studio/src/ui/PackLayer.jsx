// 成個視窗嘅素材包拖放目標、安裝進度同結果
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icons } from './icons.jsx';
import { say } from './CardTools.jsx';
import { usePack, getPack, hooks, installPacks, isPackName, loaded, refusalText, closeResult, saveAndReload, showPack, effectPacks, remember, lookForNew } from './pack-install.mjs';
import { PackEffectShots, PackFileButton, packTitle, effectCount, KEPT } from './PackAdd.jsx';

const ZIP = /^(application|multipart)\/(x-)?zip(-compressed)?$/;
// 拖緊嗰陣瀏覽器唔俾睇檔名，只可以睇類型；影片、圖片、聲音等一律唔理
function dragKind(dt) {
  const types = Array.from(dt?.types || []);
  if (!types.includes('Files') || types.includes('application/x-altercut')) return '';
  const items = Array.from(dt.items || []).filter((i) => i.kind === 'file');
  if (items.some((i) => ZIP.test(i.type))) return 'zip';
  return items.every((i) => !i.type || i.type === 'application/octet-stream') ? 'unknown' : '';
}

function useWindowDrop() {
  const [kind, setKind] = useState('');
  useEffect(() => {
    let inside = false, cleaning = false, timer = 0, last = null;
    // 底下元件嘅拖放提示（畫布、素材區、時間軸）要收返
    const tidy = (el) => {
      cleaning = true;
      const dt = new DataTransfer();
      dt.items.add(new File([''], 'x'));
      for (let i = 0; i < 32 && el?.isConnected; i++) el.dispatchEvent(new DragEvent('dragleave', { bubbles: true, dataTransfer: dt }));
      window.dispatchEvent(new Event('dragend'));
      cleaning = false;
    };
    const hide = () => { clearTimeout(timer); setKind(''); };
    const over = (e) => {
      const k = inside || getPack().phase === 'busy' ? '' : dragKind(e.dataTransfer);
      if (!k) return;
      setKind(k);
      clearTimeout(timer);
      last = e.target;
      timer = setTimeout(() => { hide(); tidy(last); }, 700); // 取消咗或者拖走咗就唔會再有 dragover
    };
    // 冇元件接手嘅位置都要收得到，順便唔俾瀏覽器直接開咗個檔
    const accept = (e) => {
      if (inside || !dragKind(e.dataTransfer) || e.defaultPrevented) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
    };
    const leave = (e) => { if (!cleaning && !e.relatedTarget) hide(); };
    const drop = (e) => {
      if (cleaning) return;
      hide();
      const files = Array.from(e.dataTransfer?.files || []), packs = files.filter((f) => isPackName(f.name));
      if (inside || !packs.length) return;
      e.preventDefault();
      if (packs.length === files.length) {
        e.stopPropagation();
        tidy(e.target);
      }
      void installPacks(packs);
    };
    // 喺頁面入面開始嘅拖放（效果卡、圖片）唔關事
    const start = () => { inside = true; };
    const end = () => { if (cleaning) return; inside = false; hide(); };
    // 拖放被取消時收唔到 dragend：撳掣或者冇撳住咁郁滑鼠就當完咗
    const press = () => { inside = false; };
    const roam = (e) => { if (!e.buttons) inside = false; };
    const stray = (e) => { if (!e.defaultPrevented && !inside && dragKind(e.dataTransfer)) e.preventDefault(); };
    const on = [['dragenter', over, true], ['dragover', over, true], ['dragenter', accept], ['dragover', accept], ['dragleave', leave, true], ['drop', drop, true], ['drop', stray], ['dragstart', start, true], ['dragend', end, true], ['pointerdown', press, true], ['pointermove', roam, true]];
    on.forEach(([n, f, c]) => window.addEventListener(n, f, c));
    return () => { clearTimeout(timer); on.forEach(([n, f, c]) => window.removeEventListener(n, f, c)); };
  }, []);
  return kind;
}

function DropMessage({ kind, lang }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el?.showPopover) return;
    if (kind && !el.matches(':popover-open')) el.showPopover();
    else if (!kind && el.matches(':popover-open')) el.hidePopover();
  }, [kind]);
  // popover 係為咗蓋住彈窗；pointer-events:none，唔會接走任何拖放
  return createPortal(
    <div ref={ref} popover="manual" className={`ac-pack-drop ${kind ? 'is-on' : ''} ${kind === 'unknown' ? 'is-soft' : ''}`} data-pack-drop={kind || undefined}>
      {kind && (
        <div className="ac-pack-drop-card" role="status">
          <Icons.Package size={30} />
          <strong>{say(lang, '加入素材包', 'Add a pack', '팩 추가', 'パックを追加')}</strong>
          <span>{kind === 'zip'
            ? say(lang, '放開 .acpack 或 .zip 檔案即可安裝', 'Release to install the pack', '놓으면 팩을 설치합니다', '離すとパックをインストールします')
            : say(lang, '如果是 .acpack 或 .zip 素材包，放開即可安裝', 'If this is an .acpack or .zip pack, release to install it', '.acpack 또는 .zip 팩이면 놓아서 설치하세요', '.acpack か .zip のパックなら、離すとインストールします')}</span>
          <small>{say(lang, ...KEPT)}</small>
        </div>
      )}
    </div>,
    document.body,
  );
}

const HEAD = {
  added: ['已加入素材包', 'Pack added', '팩을 추가했습니다', 'パックを追加しました'],
  updated: ['素材包已更新', 'Pack updated', '팩을 업데이트했습니다', 'パックを更新しました'],
  same: ['這個素材包已經安裝', 'This pack is already installed', '이미 설치된 팩입니다', 'このパックはインストール済みです'],
  older: ['已改用較早的版本', 'Switched to an older version', '이전 버전으로 바꿨습니다', '以前のバージョンに切り替えました'],
  error: ['未能加入素材包', 'Pack not added', '팩을 추가하지 못했습니다', 'パックを追加できませんでした'],
};
const STEPS = {
  send: ['正在傳送檔案…', 'Sending the file…', '파일을 보내는 중…', 'ファイルを送信中…'],
  check: ['正在檢查並安裝…', 'Checking and installing…', '확인하고 설치하는 중…', '確認してインストール中…'],
  reload: ['安裝完成。正在儲存剪輯並重新整理…', 'Installed. Saving your edit and refreshing…', '설치했습니다. 작업을 저장하고 새로 고치는 중…', 'インストールしました。編集を保存して再読み込み中…'],
  stuck: ['素材包已安裝，但剪輯未能儲存，所以尚未重新整理。', 'The pack is installed, but your edit could not be saved, so the page has not refreshed.', '팩은 설치했지만 작업을 저장하지 못해 새로 고치지 않았습니다.', 'パックはインストールしましたが、編集を保存できないため再読み込みしていません。'],
};

function Dialog({ title, lang, onClose, focusKey, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    return () => { if (d?.open) d.close(); };
  }, []);
  useEffect(() => { (ref.current?.querySelector('[data-first]') || ref.current)?.focus(); }, [focusKey]);
  return createPortal(
    <dialog ref={ref} tabIndex={-1} className="ac-modal ac-pack-dialog" aria-label={title}
      onClick={(e) => { e.stopPropagation(); if (e.target === ref.current) onClose?.(); }}
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      onCancel={(e) => { e.preventDefault(); onClose?.(); }}>
      <div className="ac-modal-head">
        <h2>{title}</h2>
        {onClose && <button type="button" className="ac-icon-btn sm" aria-label={say(lang, '關閉', 'Close', '닫기', '閉じる')} onClick={onClose}><Icons.Close size={16} /></button>}
      </div>
      <div className="ac-modal-body">{children}</div>
    </dialog>,
    document.body,
  );
}

function Result({ r, lang }) {
  if (r.kind === 'error') {
    return (
      <div className="ac-pack-result is-error" data-pack-result="error">
        <Icons.Info size={20} />
        <div>
          <strong>{r.file}</strong>
          <p role="alert">{refusalText(r.error, lang)}</p>
        </div>
      </div>
    );
  }
  return (
    <div className="ac-pack-result" data-pack-result={r.status}>
      <div className="ac-pack-result-name">
        <Icons.Check size={18} />
        <div>
          <strong>{packTitle(r, lang)}</strong>
          <small>{say(lang, '版本', 'Version', '버전', 'バージョン')} {r.version} · {effectCount(r, lang)}</small>
        </div>
      </div>
      {r.effects && <PackEffectShots pack={r} lang={lang} />}
    </div>
  );
}

function Outcome({ lang }) {
  const s = usePack();
  if (s.phase === 'busy') {
    const stuck = s.step === 'stuck';
    return (
      <Dialog key="busy" lang={lang} title={say(lang, '加入素材包', 'Add a pack', '팩 추가', 'パックを追加')} onClose={stuck ? closeResult : null} focusKey={s.step}>
        <div className="ac-pack-progress" role="status" aria-live="polite" data-pack-step={s.step}>
          {!stuck && <span className="ac-pack-spin" aria-hidden="true" />}
          <div>
            <p>{say(lang, ...(STEPS[s.step] || STEPS.check))}</p>
            {s.step !== 'reload' && !stuck && <small>{s.file}</small>}
          </div>
        </div>
        {stuck && <div className="ac-pack-actions"><button type="button" data-first className="ac-primary-btn" onClick={() => saveAndReload()}>{say(lang, '再試一次', 'Try again', '다시 시도', 'もう一度試す')}</button></div>}
      </Dialog>
    );
  }
  if (s.phase !== 'done' || !s.results.length) return null;
  const good = s.results.filter((r) => r.kind !== 'error'), target = good[0];
  const stale = good.some((r) => r.effects && !loaded(r));
  return (
    <Dialog key="done" lang={lang} title={say(lang, ...HEAD[target ? target.status : 'error'])} onClose={closeResult} focusKey={s.stamp}>
      {s.results.map((r, i) => <Result key={i} r={r} lang={lang} />)}
      {stale && <p className="ac-pack-note">{say(lang, '重新整理一次，新效果便會出現。', 'Refresh once and the new effects appear.', '한 번 새로 고치면 새 효과가 나타납니다.', '一度再読み込みすると、新しい効果が表示されます。')}</p>}
      {target && <p className="ac-pack-note">{say(lang, ...KEPT)}</p>}
      <div className="ac-pack-actions">
        {!target && <PackFileButton lang={lang} first label={say(lang, '選擇另一個檔案', 'Choose another file', '다른 파일 선택', '別のファイルを選ぶ')} />}
        <button type="button" className="ac-secondary-btn" onClick={closeResult}>{target ? say(lang, '完成', 'Done', '완료', '完了') : say(lang, '關閉', 'Close', '닫기', '閉じる')}</button>
        {target && (stale
          ? <button type="button" data-first className="ac-primary-btn" onClick={() => saveAndReload()}>{say(lang, '重新整理並使用', 'Refresh to use them', '새로 고쳐 사용', '再読み込みして使う')}</button>
          : <button type="button" data-first className="ac-primary-btn" data-pack-open onClick={() => showPack(target)}>{target.effects ? say(lang, '打開這些效果', 'Open these effects', '이 효과 열기', 'この効果を開く') : target.sounds ? say(lang, '打開這些音效', 'Open these sounds', '이 효과음 열기', 'この効果音を開く') : say(lang, '打開素材包', 'Open the pack', '팩 열기', 'パックを開く')}</button>)}
      </div>
    </Dialog>
  );
}

export function PackLayer({ lang, add, open }) {
  const kind = useWindowDrop();
  hooks.add = add;
  hooks.open = open;
  useEffect(() => {
    let ready = false;
    const first = () => effectPacks().then((packs) => { if (packs) { remember(packs); ready = true; } });
    void first();
    const check = () => { if (document.visibilityState === 'visible') void (ready ? lookForNew() : first()); };
    window.addEventListener('focus', check);
    document.addEventListener('visibilitychange', check);
    return () => { window.removeEventListener('focus', check); document.removeEventListener('visibilitychange', check); };
  }, []);
  return <><DropMessage kind={kind} lang={lang} /><Outcome lang={lang} /></>;
}
