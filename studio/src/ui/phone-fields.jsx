// 手機嘅「調整」：上面揀類別，中間一條大滑桿，下面揀參數。每次只改一樣，畫面唔會被長表格遮住。
import React, { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { T, uiLang } from './tr.mjs';

export const PhoneSections = createContext(null), PhoneField = createContext(null);
// 每組：[次序, 繁中, 英, 韓, 日]
const SEC = {
  '畫面取景、翻轉與混合': [1, '畫面', 'Frame', '화면', '画面'], '濾鏡與 12 項專業調色': [2, '調色', 'Colour', '색감', '色'], '剪裁、節奏與速度': [3, '速度', 'Speed', '속도', '速度'],
  '音訊設定': [4, '聲音', 'Sound', '소리', '音'], '轉場與全片置頂文字': [5, '轉場', 'Cut', '전환', '切替'], '3D 裝置外框（已合併）': [6, '裝置', 'Device', '기기', '端末'], '一鍵套用 3D 裝置展示框': [6, '裝置', 'Device', '기기', '端末'],
  '內容與數據': [1, '內容', 'Content', '내용', '内容'], '文字與風格': [1, '文字', 'Text', '글자', '文字'], '配色組合': [2, '配色', 'Palette', '배색', '配色'], '配色與材質': [3, '材質', 'Material', '재질', '質感'], '字體與排版': [4, '字體', 'Font', '글꼴', '書体'],
  '圓角': [7, '圓角', 'Corners', '모서리', '角丸'], '時間與進出場節奏': [8, '時間', 'Timing', '시간', '時間'], '位置、縮放與關鍵幀': [9, '位置', 'Position', '위치', '位置'],
  '字幕句內容與時間': [1, '句子', 'Line', '문장', '文'], '全片字幕與聯動文字': [2, '樣式', 'Style', '스타일', '見た目'],
  '音效時間與電平': [1, '音量', 'Level', '음량', '音量'], '音量曲線與關鍵幀': [2, '曲線', 'Curve', '곡선', '曲線'], '速度倍率': [3, '速度', 'Speed', '속도', '速度'],
  '濾鏡與時間': [1, '濾鏡', 'Filter', '필터', '効果'], '色彩細調': [2, '細調', 'Fine-tune', '세부', '微調整'], '轉場效果調整': [1, '轉場', 'Transition', '전환', '切替'],
  '整體對齊': [1, '對齊', 'Align', '정렬', '整列'], '批量圓角與透明度': [2, '外觀', 'Look', '모양', '見た目'], '時間軸整體平移': [3, '時間', 'Timing', '시간', '時間'],
};
const TAB = { basic: ['畫面取景、翻轉與混合', '位置、縮放與關鍵幀'], adjust: ['濾鏡與 12 項專業調色'], speed: ['剪裁、節奏與速度', '速度倍率'], audio: ['音訊設定'], device: ['3D 裝置外框（已合併）', '一鍵套用 3D 裝置展示框'] };
const last = new Set(); // 記住上次揀開邊類，換第二段片都留喺同一類

export function PhoneInspector({ children }) {
  const [list, setList] = useState([]), [want, setWant] = useState(''), now = useRef([]); now.current = list;
  const active = list.some((s) => s.id === want) ? want : (list.find((s) => last.has(s.id)) || list[0])?.id || '';
  const pick = (id) => { for (const s of now.current) last.delete(s.id); last.add(id); setWant(id); };
  const ctx = useMemo(() => ({
    active,
    add: (s) => setList((l) => [...l.filter((q) => q.id !== s.id), s].sort((a, b) => a.rank - b.rank || (a.el.compareDocumentPosition(b.el) & 4 ? -1 : 1))),
    drop: (id, el) => setList((l) => l.filter((q) => q.id !== id || q.el !== el)),
  }), [active]);
  useEffect(() => {
    const to = (tab) => { const names = (TAB[tab] || []).map(T), hit = now.current.find((s) => names.includes(s.id)); if (hit) pick(hit.id); };
    const tab = (e) => { window.__acInspTab = ''; to(e.detail); }, sec = (e) => pick(e.detail);
    window.addEventListener('ac-insp-tab', tab); window.addEventListener('ac-phone-sec', sec);
    return () => { window.removeEventListener('ac-insp-tab', tab); window.removeEventListener('ac-phone-sec', sec); };
  }, []);
  // 搜尋打開面板嗰刻，面板可能仲未出現；出現咗先轉去指定類別
  useEffect(() => { if (window.__acInspTab && list.length) { const t = window.__acInspTab; window.__acInspTab = ''; window.dispatchEvent(new CustomEvent('ac-insp-tab', { detail: t })); } }, [list.length]);
  return (
    <PhoneSections.Provider value={ctx}>
      {list.length > 1 && (
        <div className="ac-phone-tabs" role="tablist" aria-label={T('片段參數分類')}>
          {list.map((s) => <button key={s.id} type="button" role="tab" aria-selected={s.id === active} title={s.id} onClick={() => pick(s.id)}>{s.name}</button>)}
        </div>
      )}
      {children}
    </PhoneSections.Provider>
  );
}

export function PhoneSection({ title, tab, rank, children }) {
  const { active, add, drop } = useContext(PhoneSections), el = useRef(null), ids = useRef([]), [field, setField] = useState('');
  useLayoutEffect(() => {
    const own = Object.keys(SEC).find((k) => T(k) === title), d = own && SEC[own], node = el.current;
    add({ id: title, name: tab || (d ? d[uiLang() + 1] : title), rank: rank || d?.[0] || 5, el: node });
    return () => drop(title, node);
  }, [title, tab, rank]);
  const ctx = useMemo(() => ({
    field, pick: setField,
    claim: (id) => { ids.current.push(id); setField((f) => (ids.current.includes(f) ? f : id)); },
    leave: (id) => { ids.current = ids.current.filter((q) => q !== id); setField((f) => (f === id ? ids.current[0] || '' : f)); },
  }), [field]);
  return <section ref={el} className="ac-phone-sec" data-phone-sec={title} hidden={active !== title}><PhoneField.Provider value={ctx}>{children}</PhoneField.Provider></section>;
}
// 桌面照舊直接顯示；手機就自成一類
export function PhoneOnlySection({ title, children }) { return useContext(PhoneSections) ? <PhoneSection title={title}>{children}</PhoneSection> : children; }
