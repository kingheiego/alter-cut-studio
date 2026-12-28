// Screen-kit tabs: zoom regions, click effects, speed, annotations, audio.
import React from 'react';
import { Icons } from './icons.jsx';
import { SkIcons } from './ScreenKitIcons.jsx';
import { SkSlider, SkSeg, SkToggle, SkColor, SkGroup, SkFileButton, SkBtn, SkTime, useSkSelection, skSelection, fmtSec } from './ScreenKitControls.jsx';
import { skUid, tlToSrc, srcToTl, SK_RATES } from '../screen-kit.mjs';

// The UI shows and edits recording (source) time; the playhead is converted through the pieces.
const srcNow = (pieces, t) => tlToSrc(pieces, t) ?? 0;

function ItemList({ items, selId, onSelect, render, empty, onRemove, L }) {
  if (!items.length) return <p className="sk-empty">{empty}</p>;
  return (
    <ul className="sk-list">
      {items.map((it, i) => (
        <li key={it.id} className={selId === it.id ? 'is-on' : ''}>
          <button type="button" className="sk-list-main" aria-pressed={selId === it.id} onClick={() => onSelect(it)}>
            <span className="sk-list-no">{i + 1}</span>
            {render(it)}
          </button>
          <button type="button" className="sk-list-del" aria-label={L('刪除', 'Delete', '삭제', '削除')} title={L('刪除', 'Delete', '삭제', '削除')} onClick={() => onRemove(it)}>
            <Icons.Trash size={13} />
          </button>
        </li>
      ))}
    </ul>
  );
}

export function ZoomTab({ L, sk, pieces, curTime, update, run, commit, p, busy, onNotice, onSeek }) {
  const ui = useSkSelection();
  const z = sk.zooms.find((x) => x.id === ui.zoomId);
  const seekSrc = (s) => { const t = srcToTl(pieces, s); if (t !== null) onSeek?.(t); };
  const markHere = () => {
    const s = srcNow(pieces, curTime);
    const id = skUid('zm');
    update({ section: 'zooms', action: 'add', item: { id, start: Math.max(0, s - 0.4), end: s + 2.2, x: 50, y: 50, scale: 2, source: 'manual' } });
    skSelection.set({ zoomId: id });
  };
  const auto = (mode) => run('auto', async () => {
    const { skPost } = await import('./ScreenKitPanel.jsx');
    const r = await skPost('auto-zoom', { p, mode, keepManual: true });
    commit(r.p, true);
    onNotice?.(r.used === 'cursor'
      ? L(`依游標紀錄建議了 ${r.count} 個放大`, `${r.count} zooms suggested from the cursor log`, `커서 기록으로 줌 ${r.count}개 제안`, `カーソル記録からズームを ${r.count} 件提案`)
      : L(`依畫面變化建議了 ${r.count} 個放大`, `${r.count} zooms suggested from screen motion`, `화면 변화로 줌 ${r.count}개 제안`, `画面の変化からズームを ${r.count} 件提案`));
  });
  const upd = (o, push = true) => update({ section: 'zooms', action: 'update', item: { id: z.id, ...o } }, push);
  return (
    <>
      <SkGroup title={L('放大區段', 'Zoom regions', '줌 구간', 'ズーム区間')}>
        <div className="sk-row is-wrap">
          <SkBtn primary disabled={!!busy} onClick={() => auto('auto')}>
            <Icons.Wand size={14} />
            <span>{busy === 'auto' ? L('分析中…', 'Analysing…', '분석 중…', '解析中…') : sk.zooms.length ? L('重新建議', 'Regenerate', '다시 제안', '再提案') : L('自動建議放大', 'Suggest zooms', '줌 자동 제안', 'ズームを自動提案')}</span>
          </SkBtn>
          <SkBtn onClick={markHere}>
            <Icons.Plus size={14} />
            <span>{L('在播放頭加入', 'Add at playhead', '재생 위치에 추가', '再生位置に追加')}</span>
          </SkBtn>
          <SkBtn danger disabled={!sk.zooms.length} onClick={() => { update({ section: 'zooms', action: 'clear' }); skSelection.set({ zoomId: '' }); }}>
            <Icons.Trash size={13} />
            <span>{L('全部移除', 'Remove all', '모두 제거', 'すべて削除')}</span>
          </SkBtn>
        </div>
        <p className="sk-hint">{sk.cursor.log.length
          ? L('會依游標點擊與停留位置建議放大。', 'Suggestions use cursor clicks and dwell points.', '커서 클릭과 머문 위치로 제안합니다.', 'クリックと停止位置から提案します。')
          : L('沒有游標紀錄，會分析畫面變化位置。', 'No cursor log: suggestions use frame differences.', '커서 기록이 없어 화면 변화를 분석합니다.', 'カーソル記録がないため、画面の変化を解析します。')}</p>
        <ItemList L={L} items={sk.zooms} selId={ui.zoomId} empty={L('尚未有放大區段。', 'No zoom regions yet.', '줌 구간이 없습니다.', 'ズーム区間はまだありません。')}
          onSelect={(it) => { skSelection.set({ zoomId: it.id }); seekSrc(it.start + it.easeIn); }}
          onRemove={(it) => update({ section: 'zooms', action: 'remove', id: it.id })}
          render={(it) => <span className="sk-list-text">{fmtSec(it.start)}–{fmtSec(it.end)} · {it.scale}× <small>{({ manual: L('手動', 'manual', '수동', '手動'), clicks: L('點擊', 'clicks', '클릭', 'クリック'), dwell: L('停留', 'dwell', '머묾', '停止'), motion: L('畫面變化', 'motion', '움직임', '動き'), ai: 'AI' })[it.source]}</small></span>} />
      </SkGroup>
      {z && (
        <SkGroup title={L('已選放大', 'Selected zoom', '선택한 줌', '選択中のズーム')}>
          <div className="sk-row">
            <SkTime label={L('開始', 'Start', '시작', '開始')} value={z.start} onChange={(v) => upd({ start: v, end: Math.max(v + 0.3, z.end) })} />
            <SkTime label={L('結束', 'End', '끝', '終了')} value={z.end} onChange={(v) => upd({ end: Math.max(z.start + 0.3, v) })} />
          </div>
          <SkSlider label={L('放大倍數', 'Magnification', '배율', '倍率')} value={z.scale} min={1.25} max={4} step={0.05} unit="×" onChange={(v, push) => upd({ scale: v }, push)} />
          <SkSlider label={L('焦點水平', 'Focus X', '초점 X', '焦点 X')} value={z.x} min={0} max={100} unit="%" onChange={(v, push) => upd({ x: v }, push)} />
          <SkSlider label={L('焦點垂直', 'Focus Y', '초점 Y', '焦点 Y')} value={z.y} min={0} max={100} unit="%" onChange={(v, push) => upd({ y: v }, push)} />
          <p className="sk-hint">{L('可於畫面直接拖曳焦點。', 'Drag focus dot on preview.', '화면에서 초점을 드래그하세요.', '画面で焦点をドラッグできます。')}</p>
          <SkSlider label={L('推入時間', 'Ease in', '진입 시간', 'イン')} value={z.easeIn} min={0.05} max={3} step={0.05} unit="s" onChange={(v, push) => upd({ easeIn: v }, push)} />
          <SkSlider label={L('拉出時間', 'Ease out', '복귀 시간', 'アウト')} value={z.easeOut} min={0.05} max={3} step={0.05} unit="s" onChange={(v, push) => upd({ easeOut: v }, push)} />
          <SkSeg label={L('立體傾斜', '3D tilt', '3D 기울기', '3D 傾き')} value={z.tilt} cols={4} onChange={(v) => upd({ tilt: v })} options={[['flat', L('平面', 'Flat', '평면', 'なし')], ['left', L('向左', 'Left', '왼쪽', '左')], ['right', L('向右', 'Right', '오른쪽', '右')], ['up', L('向上', 'Up', '위', '上')]]} />
        </SkGroup>
      )}
    </>
  );
}

export function ClicksTab({ L, sk, pieces, curTime, update, patch, onSeek }) {
  const ui = useSkSelection();
  const cs = sk.clickStyle;
  const c = sk.clicks.find((x) => x.id === ui.clickId);
  const setStyle = (o, push = true) => update({ section: 'clickStyle', patch: o, applyToAll: true }, push);
  return (
    <>
      <SkGroup title={L('點擊效果樣式', 'Click effect style', '클릭 효과 스타일', 'クリック効果')}>
        <SkSeg value={cs.style} cols={4} onChange={(v) => setStyle({ style: v })} options={[['ripple', L('水波', 'Ripple', '물결', '波紋')], ['spotlight', L('聚光', 'Spotlight', '스포트라이트', 'スポット')], ['burst', L('爆發', 'Burst', '버스트', 'バースト')], ['rings', L('光環', 'Rings', '링', 'リング')]]} />
        <div className="sk-row"><SkColor label={L('顏色', 'Colour', '색상', '色')} value={cs.color} onChange={(v) => setStyle({ color: v }, false)} /></div>
        <SkSlider label={L('大小', 'Size', '크기', 'サイズ')} value={cs.size} min={2} max={30} step={0.5} unit="%" onChange={(v, push) => setStyle({ size: v }, push)} />
        <SkSlider label={L('不透明度', 'Opacity', '불투명도', '不透明度')} value={cs.opacity} min={0.1} max={1} step={0.05} onChange={(v, push) => setStyle({ opacity: v }, push)} />
        <SkSlider label={L('持續時間', 'Duration', '지속 시간', '長さ')} value={cs.duration} min={0.2} max={3} step={0.05} unit="s" onChange={(v, push) => setStyle({ duration: v }, push)} />
      </SkGroup>
      <SkGroup title={L('點擊位置', 'Click points', '클릭 위치', 'クリック位置')}>
        <div className="sk-row is-wrap">
          <SkBtn onClick={() => { const id = skUid('ck'); update({ section: 'clicks', action: 'add', item: { id, t: srcNow(pieces, curTime), x: 50, y: 50 } }); skSelection.set({ clickId: id }); }}>
            <Icons.Plus size={14} /><span>{L('在播放頭加入', 'Add at playhead', '재생 위치에 추가', '再生位置に追加')}</span>
          </SkBtn>
          <SkBtn danger disabled={!sk.clicks.length} onClick={() => update({ section: 'clicks', action: 'clear' })}><Icons.Trash size={13} /><span>{L('全部移除', 'Remove all', '모두 제거', 'すべて削除')}</span></SkBtn>
        </div>
        <ItemList L={L} items={sk.clicks} selId={ui.clickId} empty={L('尚未有點擊效果。', 'No click effects yet.', '클릭 효과가 없습니다.', 'クリック効果はまだありません。')}
          onSelect={(it) => { skSelection.set({ clickId: it.id }); const t = srcToTl(pieces, it.t); if (t !== null) onSeek?.(t + 0.1); }}
          onRemove={(it) => update({ section: 'clicks', action: 'remove', id: it.id })}
          render={(it) => <span className="sk-list-text">{fmtSec(it.t)} · {Math.round(it.x)}%, {Math.round(it.y)}%</span>} />
        {c && (
          <>
            <SkTime label={L('時間', 'Time', '시간', '時間')} value={c.t} onChange={(v) => update({ section: 'clicks', action: 'update', item: { id: c.id, t: v } })} />
            <p className="sk-hint">{L('可於畫面拖曳圓點調位。', 'Drag dot on preview.', '화면에서 점을 드래그하세요.', '画面の点をドラッグして調整。')}</p>
          </>
        )}
      </SkGroup>
      <SkGroup title={L('游標', 'Cursor', '커서', 'カーソル')}>
        {sk.cursor.log.length > 1 ? (
          <>
            <SkToggle label={L('顯示平滑游標', 'Show smoothed cursor', '부드러운 커서 표시', '滑らかなカーソルを表示')} checked={sk.cursor.show} onChange={(v) => patch('cursor', { show: v })} />
            <SkSlider label={L('游標大小', 'Cursor size', '커서 크기', 'カーソルの大きさ')} value={sk.cursor.size} min={0.6} max={4} step={0.1} unit="×" onChange={(v, push) => patch('cursor', { size: v }, push)} />
            <SkSlider label={L('平滑程度', 'Smoothing', '부드러움', '滑らかさ')} value={sk.cursor.smoothing} min={0} max={1} step={0.05} onChange={(v, push) => patch('cursor', { smoothing: v }, push)} />
            <div className="sk-row is-wrap">
              <SkToggle label={L('動態模糊', 'Motion blur', '모션 블러', 'モーションブラー')} checked={sk.cursor.motionBlur} onChange={(v) => patch('cursor', { motionBlur: v })} />
              <SkToggle label={L('點擊彈跳', 'Click bounce', '클릭 바운스', 'クリック時に弾む')} checked={sk.cursor.bounce} onChange={(v) => patch('cursor', { bounce: v })} />
            </div>
            <SkColor label={L('游標顏色', 'Cursor colour', '커서 색', 'カーソルの色')} value={sk.cursor.color} onChange={(v) => patch('cursor', { color: v }, false)} />
          </>
        ) : (
          <p className="sk-hint">{L('匯入游標紀錄後，才可使用平滑游標與放大游標。', 'Import a cursor log to enable the smoothed, larger cursor.', '커서 기록을 가져오면 부드러운 커서를 쓸 수 있습니다.', 'カーソル記録を読み込むと滑らかなカーソルが使えます。')}</p>
        )}
      </SkGroup>
    </>
  );
}

export function SpeedTab({ L, sk, pieces, curTime, update, onSplit, onSeek }) {
  const ui = useSkSelection();
  const s = sk.speeds.find((x) => x.id === ui.speedId);
  const add = (rate) => { const t = srcNow(pieces, curTime); const id = skUid('sp'); update({ section: 'speeds', action: 'add', item: { id, start: t, end: t + 3, rate } }); skSelection.set({ speedId: id }); };
  return (
    <>
      <SkGroup title={L('速度區段', 'Speed segments', '속도 구간', '速度区間')}>
        <p className="sk-hint">{L('以原錄影時間軸設定加／減速區段。', 'Runs on source recording time.', '원본 녹화 시간 기준.', '元録画時間を基準に設定。')}</p>
        <div className="sk-row is-wrap">
          <SkBtn onClick={() => add(3)}><Icons.Plus size={14} /><span>{L('加速區段', 'Speed up', '빠르게', '早送り')}</span></SkBtn>
          <SkBtn onClick={() => add(0.5)}><Icons.Plus size={14} /><span>{L('慢動作區段', 'Slow down', '느리게', 'スロー')}</span></SkBtn>
        </div>
        <ItemList L={L} items={sk.speeds} selId={ui.speedId} empty={L('尚未有速度區段。', 'No speed segments yet.', '속도 구간이 없습니다.', '速度区間はまだありません。')}
          onSelect={(it) => { skSelection.set({ speedId: it.id }); const t = srcToTl(pieces, it.start); if (t !== null) onSeek?.(t); }}
          onRemove={(it) => update({ section: 'speeds', action: 'remove', id: it.id })}
          render={(it) => <span className="sk-list-text">{fmtSec(it.start)}–{fmtSec(it.end)} · {it.rate}×</span>} />
        {s && (
          <>
            <div className="sk-row">
              <SkTime label={L('開始', 'Start', '시작', '開始')} value={s.start} onChange={(v) => update({ section: 'speeds', action: 'update', item: { id: s.id, start: v, end: Math.max(v + 0.2, s.end) } })} />
              <SkTime label={L('結束', 'End', '끝', '終了')} value={s.end} onChange={(v) => update({ section: 'speeds', action: 'update', item: { id: s.id, end: Math.max(s.start + 0.2, v) } })} />
            </div>
            <SkSeg label={L('速度', 'Rate', '속도', '速度')} value={s.rate} cols={4} onChange={(v) => update({ section: 'speeds', action: 'update', item: { id: s.id, rate: v } })} options={SK_RATES.filter((r) => r !== 1).map((r) => [r, `${r}×`])} />
          </>
        )}
      </SkGroup>
      <SkGroup title={L('剪輯', 'Trim & split', '자르기·분할', 'カット')}>
        <p className="sk-hint">{L('於時間軸拖曳兩端修剪片段。', 'Drag edges on timeline to trim.', '타임라인에서 끝을 드래그해 자르세요.', 'タイムライン端をドラッグして調整。')}</p>
        <SkBtn onClick={() => onSplit?.(curTime)}><Icons.Scissors size={14} /><span>{L('在播放頭分割', 'Split at playhead', '재생 위치에서 분할', '再生位置で分割')}</span></SkBtn>
      </SkGroup>
    </>
  );
}

export function NotesTab({ L, sk, pieces, curTime, update, p, commit, run, busy, onSeek }) {
  const ui = useSkSelection();
  const a = sk.annotations.find((x) => x.id === ui.annId);
  const add = (kind) => {
    const s = srcNow(pieces, curTime), id = skUid('an');
    const base = { id, kind, start: s, end: s + 3, x: 30, y: 30, w: 26, h: 14 };
    const item = kind === 'text' ? { ...base, text: L('重點說明', 'Key point', '핵심 포인트', 'ポイント') } : kind === 'arrow' ? { ...base, x: 30, y: 30, x2: 52, y2: 52, color: '#f43f5e' } : base;
    update({ section: 'annotations', action: 'add', item });
    skSelection.set({ annId: id });
  };
  const upd = (o, push = true) => update({ section: 'annotations', action: 'update', item: { id: a.id, ...o } }, push);
  const kindName = { text: L('文字', 'Text', '텍스트', 'テキスト'), arrow: L('箭嘴', 'Arrow', '화살표', '矢印'), image: L('圖片', 'Image', '이미지', '画像'), blur: L('模糊', 'Blur', '흐림', 'ぼかし'), pixelate: L('馬賽克', 'Pixelate', '모자이크', 'モザイク') };
  const anim = p.captionStyle?.anim || 'none';
  return (
    <>
      <SkGroup title={L('加入標示', 'Add annotation', '주석 추가', '注釈を追加')}>
        <div className="sk-add-grid">
          {[['text', <SkIcons.Text size={16} />], ['arrow', <SkIcons.Arrow size={16} />], ['image', <SkIcons.Image size={16} />], ['blur', <SkIcons.Blur size={16} />], ['pixelate', <SkIcons.Pixel size={16} />]].map(([k, icon]) => (
            <button key={k} type="button" className="sk-add-btn" onClick={() => add(k)}>{icon}<span>{kindName[k]}</span></button>
          ))}
        </div>
        <ItemList L={L} items={sk.annotations} selId={ui.annId} empty={L('尚未有標示。', 'No annotations yet.', '주석이 없습니다.', '注釈はまだありません。')}
          onSelect={(it) => { skSelection.set({ annId: it.id }); const t = srcToTl(pieces, it.start); if (t !== null) onSeek?.(t + 0.5); }}
          onRemove={(it) => update({ section: 'annotations', action: 'remove', id: it.id })}
          render={(it) => <span className="sk-list-text">{kindName[it.kind]} · {fmtSec(it.start)}–{fmtSec(it.end)}{it.text ? ` · ${it.text}` : ''}</span>} />
      </SkGroup>
      {a && (
        <SkGroup title={`${L('已選', 'Selected', '선택', '選択中')} · ${kindName[a.kind]}`}>
          <div className="sk-row">
            <SkTime label={L('開始', 'Start', '시작', '開始')} value={a.start} onChange={(v) => upd({ start: v, end: Math.max(v + 0.2, a.end) })} />
            <SkTime label={L('結束', 'End', '끝', '終了')} value={a.end} onChange={(v) => upd({ end: Math.max(a.start + 0.2, v) })} />
          </div>
          {a.kind === 'text' && (
            <>
              <label className="sk-select"><span>{L('文字內容', 'Text', '텍스트', 'テキスト')}</span><textarea rows={2} value={a.text} maxLength={140} onChange={(e) => upd({ text: e.target.value }, false)} /></label>
              <SkSlider label={L('字體大小', 'Font size', '글꼴 크기', '文字サイズ')} value={a.fontSize} min={1} max={8} step={0.1} onChange={(v, push) => upd({ fontSize: v }, push)} />
              <div className="sk-row"><SkColor label={L('文字色', 'Text', '글자색', '文字色')} value={a.color} onChange={(v) => upd({ color: v }, false)} /><SkColor label={L('底色', 'Background', '배경색', '背景色')} value={a.bg} onChange={(v) => upd({ bg: v }, false)} /></div>
            </>
          )}
          {a.kind === 'arrow' && <SkColor label={L('顏色', 'Colour', '색상', '色')} value={a.color} onChange={(v) => upd({ color: v }, false)} />}
          {a.kind === 'image' && <div className="sk-row"><SkFileButton icon={<SkIcons.Image size={14} />} label={a.imageUrl ? L('更換圖片', 'Replace image', '이미지 교체', '画像を差し替え') : L('上載圖片', 'Upload image', '이미지 업로드', '画像をアップロード')} accept="image/png,image/jpeg,image/webp,image/gif" disabled={!!busy} onFile={(f) => run('img', async () => { const { skUploadImage } = await import('./ScreenKitPanel.jsx'); upd({ imageUrl: await skUploadImage(f) }); })} /></div>}
          {(a.kind === 'blur' || a.kind === 'pixelate') && <SkSlider label={L('強度', 'Strength', '강도', '強さ')} value={a.strength} min={2} max={40} onChange={(v, push) => upd({ strength: v }, push)} />}
          <p className="sk-hint">{a.kind === 'arrow' ? L('在預覽畫面拖曳箭嘴兩端。', 'Drag both ends of the arrow on the preview.', '미리보기에서 화살표 양 끝을 드래그하세요.', 'プレビューで矢印の両端をドラッグします。') : L('在預覽畫面拖曳移動，拖曳右下角改變大小。', 'Drag on the preview to move; drag the corner to resize.', '미리보기에서 드래그해 이동, 모서리로 크기 조절.', 'プレビューでドラッグして移動、角でサイズ変更。')}</p>
        </SkGroup>
      )}
      <SkGroup title={L('字幕動畫', 'Caption animation', '자막 애니메이션', '字幕アニメーション')}>
        <SkSeg value={anim} cols={4} onChange={(v) => commit({ ...p, captionStyle: { ...(p.captionStyle || {}), anim: v === 'none' ? undefined : v } }, true)} options={[['none', L('無', 'None', '없음', 'なし')], ['fade', L('淡入', 'Fade', '페이드', 'フェード')], ['rise', L('上升', 'Rise', '상승', '上昇')], ['pop', L('彈出', 'Pop', '팝', 'ポップ')]]} />
        <p className="sk-hint">{L('套用到「字幕」頁面的所有字幕。', 'Applies to every caption in the Captions page.', '자막 페이지의 모든 자막에 적용됩니다.', '字幕ページのすべての字幕に適用されます。')}</p>
      </SkGroup>
    </>
  );
}

export function AudioTab({ L, sk, p, patch, update, commit, run, busy, onNotice }) {
  const micLayer = (p.layers || []).find((l) => l.id === sk.audio.micLayerId);
  const attach = (file) => run('mic', async () => {
    const r = await fetch('/api/screen-kit/import', { method: 'POST', headers: { 'x-file-name': encodeURIComponent(file.name), 'x-sk-role': 'audio' }, body: file });
    const j = await r.json();
    if (!r.ok) throw Error(j.error || 'failed');
    const { skPost } = await import('./ScreenKitPanel.jsx');
    commit((await skPost('setup', { p, micAudio: j.audio, micGain: sk.audio.micGain })).p, true);
    onNotice?.(L('已加入麥克風音軌', 'Mic track attached', '마이크 트랙을 추가했습니다', 'マイク音声を追加しました'));
  });
  return (
    <SkGroup title={L('聲音分軌', 'Audio tracks', '오디오 트랙', '音声トラック')}>
      <p className="sk-hint">{L('錄影檔有多條音軌時，第二條會自動分出為麥克風；也可另外加入麥克風錄音。', 'If the recording has several audio streams the second becomes the mic track; you can also attach a separate mic file.', '녹화에 여러 오디오가 있으면 두 번째가 마이크가 됩니다. 별도 마이크 파일도 추가할 수 있습니다.', '録画に複数の音声がある場合、2 本目をマイクとして分離します。別のマイク音声も追加できます。')}</p>
      <SkSlider label={L('系統聲音（錄影原聲）', 'System audio (recording)', '시스템 소리 (녹화)', 'システム音（録画）')} value={sk.audio.systemGain} min={-30} max={12} step={0.5} unit=" dB" onChange={(v, push) => patch('audio', { systemGain: v }, push)} />
      <SkSlider label={L('麥克風', 'Microphone', '마이크', 'マイク')} value={sk.audio.micGain} min={-30} max={12} step={0.5} unit=" dB" disabled={!micLayer} onChange={(v, push) => patch('audio', { micGain: v }, push)} />
      <div className="sk-file-chip">
        <SkIcons.Audio size={16} />
        <span>{micLayer ? micLayer.label : L('尚未有麥克風音軌', 'No mic track yet', '마이크 트랙 없음', 'マイク音声なし')}</span>
      </div>
      <div className="sk-row"><SkFileButton icon={<Icons.Upload size={14} />} label={micLayer ? L('更換麥克風錄音', 'Replace mic audio', '마이크 교체', 'マイク音声を差し替え') : L('加入麥克風錄音', 'Attach mic audio', '마이크 추가', 'マイク音声を追加')} accept="audio/*,video/*" disabled={!!busy} onFile={attach} /></div>
    </SkGroup>
  );
}
