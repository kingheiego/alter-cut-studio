import React, { useMemo, useState } from 'react';
import { getDefaultShortcuts, ACTIONS } from '../timeline/commands.mjs';
import { ModalDialog } from './Modals.jsx';
import { Icons } from './icons.jsx';
import { T, uiLang } from './tr.mjs';
import { say } from './CardTools.jsx';

export function combo(e) {
  const raw = e.key.toLowerCase();
  if (['control', 'meta', 'alt', 'shift', 'dead', 'unidentified'].includes(raw)) return '';
  const key = { ' ': 'space', arrowleft: 'left', arrowright: 'right', arrowup: 'up', arrowdown: 'down' }[raw] || raw;
  return [e.ctrlKey || e.metaKey ? 'ctrl' : '', e.altKey ? 'alt' : '', e.shiftKey ? 'shift' : '', key].filter(Boolean).join('+');
}

const CAT_LABELS = {
  playback: ['播放與穿梭', 'Playback & Shuttle', '재생·셔틀', '再生・シャトル'],
  navigation: ['畫格導航', 'Frame Navigation', '프레임 이동', 'フレーム移動'],
  editing: ['時間軸剪輯', 'Timeline Editing', '타임라인 편집', 'タイムライン編集'],
  timeline: ['時間軸縮放與書籤', 'Zoom & Bookmarks', '줌·북마크', 'ズーム・ブックマーク'],
  selection: ['選取與圖層', 'Selection & Layers', '선택·레이어', '選択・レイヤー'],
  history: ['歷史紀錄', 'History', '실행 기록', '履歴'],
  workspace: ['全域搜尋與工作台', 'Workspace & Search', '검색·작업 공간', '検索・ワークスペース'],
  assets: ['素材庫操作', 'Media Assets', '미디어 작업', 'メディア操作'],
};

const CAT_ORDER = ['playback', 'editing', 'navigation', 'timeline', 'selection', 'history', 'workspace', 'assets'];

function prettyCombo(k) {
  return k
    .replace('ctrl+', '⌘ / Ctrl + ')
    .replace('shift+', '⇧ + ')
    .replace('alt+', '⌥ + ')
    .replace('space', 'Space')
    .replace('backspace', '⌫')
    .replace('delete', 'Del')
    .replace('escape', 'Esc');
}

export function ShortcutEditor({ keys, labels, update, close }) {
  const [record, set] = useState('');
  const [msg, tell] = useState('');
  const [q, setQ] = useState('');

  function capture(e) {
    if (!record) return;
    e.preventDefault();
    e.stopPropagation();
    const k = combo(e);
    if (!k) return;
    if (k === '?' || k === 'shift+?' || (keys[k] && keys[k] !== record)) {
      tell(say(uiLang(), '此按鍵已被佔用，請按另一組。', 'Key already bound — press another combination.', '이미 사용 중인 키입니다.', '既に使用されています。別のキーを押してください。'));
      return;
    }
    const rest = Object.fromEntries(Object.entries(keys).filter(([, a]) => a !== record));
    update({ ...rest, [k]: record });
    set('');
    tell(T('已儲存快捷鍵'));
  }

  const groups = useMemo(() => {
    const term = q.trim().toLowerCase();
    const map = new Map();
    for (const cat of CAT_ORDER) map.set(cat, []);
    for (const [actionId, rawLabel] of Object.entries(labels)) {
      const label = T(rawLabel);
      const cat = ACTIONS[actionId]?.category || 'workspace';
      const bound = Object.entries(keys).filter(([, id]) => id === actionId).map(([k]) => k);
      if (term && !label.toLowerCase().includes(term) && !rawLabel.toLowerCase().includes(term) && !actionId.toLowerCase().includes(term) && !bound.join(' ').toLowerCase().includes(term)) {
        continue;
      }
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat).push({ actionId, label, bound });
    }
    return [...map.entries()].filter(([, list]) => list.length > 0);
  }, [keys, labels, q]);

  return (
    <ModalDialog title={T('鍵盤快捷鍵一覽與自訂')} close={close} wide>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} onKeyDownCapture={capture}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div className="ac-search-row" style={{ flex: 1 }}>
            <Icons.Search size={13} />
            <input
              type="search"
              className="ac-search-input"
              placeholder={T('搜尋動作名稱或按鍵（例如 分割、s、cmd+k）…')}
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              className="ac-secondary-btn sm"
              onClick={() => {
                update({ ...getDefaultShortcuts(), a: 'tool-select', t: 'tool-trim', b: 'tool-blade', g: 'toggle-safe-guides', d: 'toggle-source-audio', up: 'jump-prev-cut', down: 'jump-next-cut' });
                set('');
                tell(T('已套用 Edits / Mac 剪接快捷鍵預設'));
              }}
            >
              <Icons.Scissors size={13} />
              <span>{T('套用 Edits 快捷鍵')}</span>
            </button>
            <button
              type="button"
              className="ac-secondary-btn sm"
              onClick={() => {
                update(getDefaultShortcuts());
                set('');
                tell(T('已還原全部預設快捷鍵'));
              }}
            >
              <Icons.RotateCcw size={13} />
              <span>{T('還原預設')}</span>
            </button>
          </div>
        </div>

        <div className="ac-keys-grid">
          {groups.map(([cat, rows]) => (
            <section key={cat} className="ac-keys-group">
              <h3>{(CAT_LABELS[cat]?.[uiLang()] || CAT_LABELS[cat]?.[0] || cat)}</h3>
              {rows.map(({ actionId, label, bound }) => (
                <div key={actionId} className="ac-keys-row">
                  <span>{label}</span>
                  <button
                    type="button"
                    className="ac-keys-btn"
                    onClick={() => {
                      set(actionId);
                      tell(T('請按下新的快捷鍵組合…'));
                    }}
                  >
                    {record === actionId ? T('按下新組合…') : bound.map(prettyCombo).join(' / ') || T('未綁定')}
                  </button>
                </div>
              ))}
            </section>
          ))}
        </div>
        {msg && <span role="status" className="ac-meta-chip">{msg}</span>}
      </div>
    </ModalDialog>
  );
}
