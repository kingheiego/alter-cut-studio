// 素材包頁面：加入素材包，同已安裝嘅效果包
import React, { useEffect, useRef, useState } from 'react';
import { Icons } from './icons.jsx';
import { say, isTouchPrimary, canHoverFine } from './CardTools.jsx';
import { mofastPresets, fieldsFor } from '../presets-taxonomy.mjs';
import { effectBehind } from '../depth-scenes.mjs';
import { startAlterDrag, clearAlterDrag } from '../drag-bus.mjs';
import { usePack, setPack, hooks, installPacks, effectPacks, lookForNew, loaded, saveAndReload, removeEffectPack } from './pack-install.mjs';

export const KEPT = ['素材包會保存在這部電腦。', 'The pack is kept on this computer.', '팩은 이 컴퓨터에 보관됩니다.', 'パックはこのパソコンに保存されます。'];
const AI = [
  '請幫我安裝剛下載的 Alter Cut 素材包（.acpack 或 .zip）：使用 altercut_install_pack，path 填該檔案的完整路徑。如果找不到或不確定是哪個檔案，請先問我。',
  'Please install the Alter Cut pack I just downloaded (.acpack or .zip): call altercut_install_pack with path set to the full path of that file. If you cannot find it or are not sure which file it is, ask me first.',
  '방금 내려받은 Alter Cut 팩(.acpack 또는 .zip)을 설치해 주세요. altercut_install_pack을 호출하고 path에는 그 파일의 전체 경로를 넣으세요. 파일을 찾지 못하거나 어느 파일인지 확실하지 않으면 먼저 물어보세요.',
  'ダウンロードしたばかりの Alter Cut パック（.acpack か .zip）をインストールしてください。altercut_install_pack を使い、path にはそのファイルのフルパスを指定してください。見つからない場合や、どのファイルか分からない場合は、先に聞いてください。',
];
export const packTitle = (p, lang) => p.names?.[lang] || p.names?.[1] || p.name || p.id;
export const effectCount = (p, lang) => say(lang, `${p.count ?? p.effects.length} 款${p.effects ? '效果' : '素材'}`, `${p.count ?? p.effects.length} ${p.effects ? 'effects' : 'items'}`, `${p.effects ? '효과' : '소재'} ${p.count ?? p.effects.length}개`, `${p.effects ? '効果' : '素材'} ${p.count ?? p.effects.length} 点`);
const shot = (id, lang, version, ext = 'jpg') => `/card-preview/mofast-${id}.${ext}?v=${encodeURIComponent(version)}${['', '&lang=en', '&lang=ko', '&lang=ja'][lang] || ''}`;
const nameOf = (e, lang) => e.names?.[lang] || e.names?.[1] || e.id;

export function PackFileButton({ lang, label, first = false, className = 'ac-primary-btn' }) {
  const input = useRef(null);
  // 手機嘅檔案選擇器可能唔識 .acpack，唔好用 accept 鎖住
  const accept = isTouchPrimary() ? undefined : '.acpack,.zip';
  return (
    <>
      <button type="button" data-first={first || undefined} data-pack-choose className={className} onClick={() => input.current.click()}>
        <Icons.Upload size={14} />
        <span>{label || say(lang, '選擇檔案', 'Choose file', '파일 선택', 'ファイルを選択')}</span>
      </button>
      <input ref={input} type="file" hidden data-pack-input accept={accept} multiple onChange={(e) => { const files = Array.from(e.target.files || []); e.target.value = ''; void installPacks(files); }} />
    </>
  );
}

function AiInstall({ lang }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return undefined;
    const timer = setInterval(() => { if (document.visibilityState === 'visible') void lookForNew(); }, 4000);
    const reset = setTimeout(() => setCopied(false), 1800);
    const stop = setTimeout(() => clearInterval(timer), 600000);
    return () => { clearInterval(timer); clearTimeout(reset); clearTimeout(stop); };
  }, [copied]);
  return (
    <button
      type="button"
      className="ac-secondary-btn sm ac-pack-subbtn"
      data-pack-ai
      title={say(lang, '複製安裝指令貼給 AI 工具代裝', 'Copy prompt for your AI tool to install', 'AI 설치 프롬프트 복사', 'AI 自動追加用プロンプトをコピー')}
      onClick={async () => {
        try { await navigator.clipboard.writeText(AI[lang] || AI[0]); setCopied(true); } catch {}
      }}
    >
      {copied ? <Icons.Check size={13} /> : <Icons.Sparkles size={13} />}
      <span>{copied
        ? say(lang, '已複製指令', 'Copied', '복사됨', 'コピー済み')
        : say(lang, 'AI 代裝', 'AI install', 'AI 설치', 'AI 追加')}</span>
    </button>
  );
}

export function PackAdd({ lang, isMobile = false, onFolder }) {
  const [over, set] = useState(false);
  const touch = isMobile || isTouchPrimary();
  return (
    <div className={`ac-pack-add is-clean ${over ? 'is-over' : ''}`} data-pack-add data-find-at="packadd" role="group" aria-label={say(lang, '加入素材包', 'Add a pack', '팩 추가', 'パックを追加')}
      onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); set(true); } }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) set(false); }}
      onDrop={(e) => { set(false); const files = Array.from(e.dataTransfer.files || []); if (files.length) { e.preventDefault(); void installPacks(files); } }}>
      <div className="ac-pack-add-title">
        <Icons.Package size={16} />
        <strong>{touch
          ? say(lang, '加入 .acpack 素材包', 'Add .acpack pack', '.acpack 팩 추가', '.acpack を追加')
          : say(lang, '拖放 .acpack 素材包至此', 'Drop .acpack pack here', '.acpack 파일을 여기에 놓기', '.acpack をここにドロップ')}</strong>
      </div>
      <PackFileButton lang={lang} />
      <div className="ac-pack-quick-row">
        <AiInstall lang={lang} />
        <button
          type="button"
          className="ac-secondary-btn sm ac-pack-subbtn"
          data-pack-folder
          title={say(lang, '選擇已解壓的素材包資料夾', 'Choose an extracted pack folder', '압축 해제된 팩 폴더 선택', '展開済みパックフォルダを選択')}
          onClick={onFolder}
        >
          <Icons.Folder size={13} />
          <span>{say(lang, '選資料夾', 'Folder', '폴더 선택', 'フォルダ')}</span>
        </button>
      </div>
      <a
        className="ac-pack-store-link"
        data-pack-store-link
        href={`https://alter-cut-scenes.egow.workers.dev/packs?from=studio&lang=${['zh-hant', 'en', 'ko', 'ja'][lang] || 'en'}#checkout`}
        target="_blank"
        rel="noopener noreferrer"
      >
        <span>{say(lang, '訂閱會員更新包 · 選購主題素材包 ↗', 'Member Updates & Theme Packs ↗', '멤버 업데이트 · 테마 팩 ↗', 'メンバー更新 · テーマパック ↗')}</span>
      </a>
    </div>
  );
}

// 結果視窗入面嘅細預覽
export function PackEffectShots({ pack, lang }) {
  return (
    <ul className="ac-pack-shots">
      {pack.effects.map((e) => (
        <li key={e.id} data-pack-shot={e.id}>
          <img src={shot(e.id, lang, pack.version)} alt="" onError={(ev) => { ev.currentTarget.style.visibility = 'hidden'; }} />
          <span>{nameOf(e, lang)}</span>
        </li>
      ))}
    </ul>
  );
}

const payloadOf = (e, lang) => {
  const meta = mofastPresets.find((m) => m.id === e.id), label = nameOf(e, lang);
  return { kind: 'mofast', presetId: e.id, label, duration: meta?.dur || 3, behindPerson: effectBehind(e.id, meta), props: { items: fieldsFor(e.id, label, [], lang), theme: 'dark', lang } };
};

function EffectCard({ e, lang, version }) {
  const [hover, show] = useState(false);
  const [added, flash] = useState(false);
  const name = nameOf(e, lang), fine = canHoverFine() && !isTouchPrimary();
  return (
    <button type="button" className="ac-pack-card" data-pack-effect={e.id}
      aria-label={`${say(lang, '加入影片', 'Add to video', '영상에 추가', '動画に追加')}: ${name}`}
      draggable={fine}
      onDragStart={(ev) => startAlterDrag(ev, payloadOf(e, lang))}
      onDragEnd={clearAlterDrag}
      onMouseEnter={() => fine && !matchMedia('(prefers-reduced-motion:reduce)').matches && show(true)}
      onMouseLeave={() => show(false)}
      onClick={async () => { show(false); await hooks.add?.(payloadOf(e, lang)); flash(true); setTimeout(() => flash(false), 1600); }}>
      <span className="ac-pack-film">
        <img src={shot(e.id, lang, version)} alt="" draggable={false} />
        {hover && <video src={shot(e.id, lang, version, 'mp4')} muted autoPlay loop playsInline />}
      </span>
      <span className="ac-pack-card-name">{name}</span>
      <span className="ac-pack-card-add">{added ? <Icons.Check size={12} /> : <Icons.Plus size={12} />}{added ? say(lang, '已加入', 'Added', '추가됨', '追加済み') : say(lang, '加入影片', 'Add to video', '영상에 추가', '動画に追加')}</span>
    </button>
  );
}

export function EffectPacks({ lang, onList }) {
  const { stamp, focus } = usePack();
  const [packs, set] = useState([]);
  const [open, toggle] = useState('');
  const box = useRef(null);
  useEffect(() => { effectPacks().then((list) => { if (!list) return; set(list); onList?.(list.length); if (list.length === 1) toggle((k) => k || list[0].key); }); }, [stamp]);
  useEffect(() => {
    if (!focus || !packs.some((p) => p.key === focus)) return undefined;
    toggle(focus);
    setPack({ focus: '' });
    const timer = setTimeout(() => {
      const el = box.current?.querySelector('[data-pack-open-key]');
      // 矮畫面直接捲到效果卡
      (matchMedia('(max-height:520px)').matches ? el?.querySelector('.ac-pack-cards') || el : el)?.scrollIntoView({ block: 'start' });
      el?.querySelector('[data-pack-effect]')?.focus({ preventScroll: true });
    }, 80);
    return undefined;
  }, [focus, packs]);
  if (!packs.length) return null;
  return (
    <div className="ac-pack-mine" ref={box}>
      <h3>{say(lang, '效果包', 'Effect packs', '효과 팩', '効果パック')}</h3>
      {packs.map((p) => (
        <div key={p.key} className="ac-pack-group" data-pack-key={p.key} data-pack-open-key={open === p.key ? '' : undefined}>
          <button type="button" className="ac-pack-head" aria-expanded={open === p.key} onClick={() => toggle(open === p.key ? '' : p.key)}>
            <span><strong>{packTitle(p, lang)}</strong><small>{say(lang, '版本', 'Version', '버전', 'バージョン')} {p.version} · {effectCount(p, lang)}</small></span>
            <Icons.ChevronRight size={14} />
          </button>
          {open === p.key && (loaded(p)
            ? (
              <>
                <div className="ac-pack-cards">{p.effects.map((e) => <EffectCard key={e.id} e={e} lang={lang} version={p.version} />)}</div>
                <div className="ac-pack-foot-row">
                  <button
                    type="button"
                    className="ac-ghost-btn xs"
                    data-pack-remove={p.key}
                    onClick={() => {
                      const msg = say(
                        lang,
                        `確定要移除效果包「${packTitle(p, lang)}」嗎？（不會刪除你的專案與影片，隨時可重新拖入 .acpack 安裝）`,
                        `Remove effect pack "${packTitle(p, lang)}"? (Your projects and videos are untouched; you can re-install the .acpack anytime.)`,
                        `"${packTitle(p, lang)}" 효과 팩을 제거할까요? (프로젝트와 영상은 유지되며 언제든 다시 설치할 수 있습니다.)`,
                        `エフェクトパック「${packTitle(p, lang)}」を削除しますか？（プロジェクトや動画は削除されず、いつでも再追加できます）`
                      );
                      if (window.confirm(msg)) void removeEffectPack(p.key);
                    }}
                  >
                    <Icons.Trash size={12} />
                    <span>{say(lang, '移除此效果包', 'Remove pack', '팩 제거', 'このパックを削除')}</span>
                  </button>
                </div>
              </>
            )
            : <button type="button" className="ac-primary-btn" onClick={() => saveAndReload()}>{say(lang, '重新整理並使用', 'Refresh to use them', '새로 고쳐 사용', '再読み込みして使う')}</button>)}
        </div>
      ))}
    </div>
  );
}
