import React, { useState } from 'react';
import { Icons, Select } from './icons.jsx';
import { ValueField } from './ValueField.jsx';
import { normalizeAc } from '../ac-components.mjs';
import { userAsset } from '../workspace-options.mjs';

const SWATCHES = ['#76293b', '#1b2623', '#eeeae2', '#ffffff', '#4f46e5', '#0f766e', '#b45309', '#9f9087'];

function ColorRow({ label, value, fallback = '#76293b', onChange }) {
  const safe = /^#[0-9a-f]{6}$/i.test(String(value || '')) ? String(value) : fallback;
  return (
    <div className="ac-field">
      <span>{label}</span>
      <div className="ac-prim-color-row">
        <input type="color" aria-label={label} value={safe} onChange={(e) => onChange(e.target.value)} />
        <input
          type="text"
          className="ac-prim-hex-input"
          aria-label={`${label} 色碼`}
          value={safe}
          onChange={(e) => {
            if (/^#[0-9a-f]{6}$/i.test(e.target.value.trim())) onChange(e.target.value.trim());
          }}
        />
        <div className="ac-prim-swatches">
          {SWATCHES.slice(0, 5).map((c) => (
            <button key={c} type="button" className={`ac-swatch-dot ${safe.toLowerCase() === c.toLowerCase() ? 'active' : ''}`} aria-label={`${label} ${c}`} style={{ background: c }} onClick={() => onChange(c)} />
          ))}
        </div>
      </div>
    </div>
  );
}

export function PrimInspector({ layer, media = [], tab = 'content', onUpdateLayer }) {
  const ac = normalizeAc(layer.presetId, layer.props?.ac);
  const f = ac.fields || {};
  const id = layer.presetId;
  const [pickingMedia, setPickingMedia] = useState(false);

  const setF = (patch) => {
    const nextFields = { ...f, ...patch };
    onUpdateLayer(layer.id, { props: { ...(layer.props || {}), ac: { ...ac, fields: nextFields } } });
  };
  const numF = (k, d = 0) => (Number.isFinite(Number(f[k])) ? Number(f[k]) : d);
  const userMedia = media.filter((m) => userAsset(m) && !m.showcase);
  const curMediaId = layer.props?.slotMedia?.[0] || layer.props?.mediaId || '';
  const curMedia = media.find((m) => m.id === curMediaId);

  if (tab === 'content') {
    return (
      <div className="ac-prim-pane">
        {id === 'ac-prim-text' && (
          <>
            <label className="ac-field">
              <span>文字第一行</span>
              <input type="text" className="ac-text-input" value={f.title || ''} onChange={(e) => setF({ title: e.target.value })} />
            </label>
            <label className="ac-field">
              <span>文字第二行（選填）</span>
              <input type="text" className="ac-text-input" value={f.subtitle || ''} onChange={(e) => setF({ subtitle: e.target.value })} />
            </label>
            <label className="ac-field">
              <span>進場方式</span>
              <Select ariaLabel="進場方式" value={f.anim || 'none'} onChange={(e) => setF({ anim: e.target.value })}>
                <option value="none">直接顯示</option>
                <option value="slide-up">上浮進場</option>
                <option value="fade">柔和淡入</option>
                <option value="typewriter">逐字打字機</option>
                <option value="write">由左至右寫出</option>
              </Select>
            </label>
            {f.anim === 'typewriter' && (
              <ValueField label="打字速度" unit="字/秒" min={4} max={80} step={1} reset={25} value={numF('charsPerSec', 25)} onCommit={(v) => setF({ charsPerSec: String(v) })} />
            )}
          </>
        )}

        {id === 'ac-prim-text' && (
          <>
            {['slide-up', 'fade', 'write'].includes(f.anim) && <ValueField label="進場時長" unit="s" min={0.05} max={5} step={0.05} reset={0.45} value={numF('animDur', 0.45)} onCommit={(v) => setF({ animDur: String(v) })} />}
            <label className="ac-field">
              <span>文字方向</span>
              <Select ariaLabel="文字方向" value={f.writing || 'horizontal'} onChange={(e) => setF({ writing: e.target.value })}>
                <option value="horizontal">橫排</option>
                <option value="vertical">直排</option>
              </Select>
            </label>
            <div className="ac-param-grid-2">
              <ValueField label="沿圓面彎曲" min={-20} max={20} step={0.5} reset={0} value={numF('bend', 0)} onCommit={(v) => setF({ bend: String(v) })} />
              <ValueField label="幼筆畫加固（0＝自動）" min={0} max={144} step={1} reset={0} value={numF('opticalSize', 0)} onCommit={(v) => setF({ opticalSize: v < 6 ? '' : String(v) })} />
            </div>
            <label className="ac-field">
              <span>粗幼曲線（秒:字重，逐字用 | 分隔）</span>
              <textarea className="ac-text-input" rows={3} value={f.weightCurve || ''} placeholder="0:220,0.12:860|0.4:220,0.5:700" onChange={(e) => setF({ weightCurve: e.target.value })} />
            </label>
            {f.anim === 'write' && (
              <>
                <label className="ac-field">
                  <span>筆順（秒:橫:直，逐筆用 | 分隔；留空就由左至右）</span>
                  <textarea className="ac-text-input" rows={3} value={f.strokes || ''} placeholder="0:5:-40,0.12:5:-14|0.2:8:-40,0.3:26:-41" onChange={(e) => setF({ strokes: e.target.value })} />
                </label>
                {f.strokes && <ValueField label="筆尖闊度（字級 %）" unit="%" min={1} max={60} step={0.5} reset={14} value={numF('nib', 14)} onCommit={(v) => setF({ nib: String(v) })} />}
              </>
            )}
          </>
        )}

        {id === 'ac-prim-window' && (
          <>
            <label className="ac-field">
              <span>窗入面嘅字</span>
              <input type="text" className="ac-text-input" value={f.title || ''} onChange={(e) => setF({ title: e.target.value })} />
            </label>
            <div className="ac-param-grid-2">
              <ValueField label="打開時間（負數＝唔打開）" unit="s" min={-1} max={60} step={0.05} reset={-1} value={numF('openAt', -1)} onCommit={(v) => setF({ openAt: v < 0 ? '' : String(v) })} />
              <ValueField label="打開時長" unit="s" min={0.1} max={5} step={0.05} reset={0.7} value={numF('openDur', 0.7)} onCommit={(v) => setF({ openDur: String(v) })} />
              <ValueField label="穿入點 X" unit="%" min={0} max={100} step={0.1} reset={50} value={numF('focusX', 50)} onCommit={(v) => setF({ focusX: String(v) })} />
              <ValueField label="穿入點 Y" unit="%" min={0} max={100} step={0.1} reset={50} value={numF('focusY', 50)} onCommit={(v) => setF({ focusY: String(v) })} />
            </div>
          </>
        )}

        {id === 'ac-prim-media' && (
          <>
            <div className="ac-field">
              <span>視窗素材</span>
              <div className="ac-prim-media-card">
                {curMedia?.poster ? <img src={curMedia.poster} alt={curMedia.name || ''} /> : <div className="ac-prim-media-ph"><Icons.Film size={16} /></div>}
                <div className="ac-prim-media-meta">
                  <strong>{curMedia?.name || (curMediaId ? curMediaId.slice(0, 12) : '未指定')}</strong>
                  <button type="button" className="ac-secondary-btn xs" onClick={() => setPickingMedia((v) => !v)}>
                    {pickingMedia ? '收起清單' : '更換素材'}
                  </button>
                </div>
              </div>
              {pickingMedia && (
                <div className="ac-prim-media-pick">
                  {userMedia.slice(0, 12).map((m) => (
                    <button key={m.id} type="button" className="ac-prim-media-opt" onClick={() => {
                      onUpdateLayer(layer.id, { props: { ...(layer.props || {}), mediaId: m.id, slotMedia: [m.id] } });
                      setPickingMedia(false);
                    }}>
                      {m.poster ? <img src={m.poster} alt="" /> : <Icons.Film size={13} />}
                      <span>{m.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="ac-param-grid-2">
              <ValueField label="初始縮放" unit="×" min={0.5} max={2.5} step={0.02} reset={1} value={numF('zoom', 1)} onCommit={(v) => setF({ zoom: String(v) })} />
              <ValueField label="結束縮放" unit="×" min={0.5} max={2.5} step={0.02} reset={1} value={numF('zoomEnd', 1)} onCommit={(v) => setF({ zoomEnd: String(v) })} />
            </div>
            <ValueField label="素材起點" unit="s" min={0} max={120} step={0.1} reset={0} value={numF('mediaIn', 0)} onCommit={(v) => setF({ mediaIn: String(v) })} />
          </>
        )}

        {id === 'ac-prim-selection' && (
          <>
            <label className="ac-field">
              <span>徽章文字</span>
              <input type="text" className="ac-text-input" value={f.title || ''} onChange={(e) => setF({ title: e.target.value })} />
            </label>
            <label className="ac-field">
              <span>勾選符號</span>
              <Select ariaLabel="勾選符號" value={f.checkIcon || 'none'} onChange={(e) => setF({ checkIcon: e.target.value })}>
                <option value="none">不顯示</option>
                <option value="check">顯示向量勾號</option>
              </Select>
            </label>
            <ValueField label="出現時間" unit="s" min={0} max={20} step={0.05} reset={0.8} value={numF('appearAt', 0.8)} onCommit={(v) => setF({ appearAt: String(v) })} />
          </>
        )}

        {id === 'ac-prim-frame' && (
          <>
            <label className="ac-field">
              <span>線框樣式</span>
              <Select ariaLabel="線框樣式" value={f.shape || 'rect'} onChange={(e) => setF({ shape: e.target.value })}>
                <option value="rect">圓角矩形外框</option>
                <option value="divider">水平分隔線</option>
                <option value="underline">手繪弧線底線</option>
              </Select>
            </label>
            <div className="ac-param-grid-2">
              <ValueField label="出現時間" unit="s" min={0} max={20} step={0.05} reset={0} value={numF('appearAt', 0)} onCommit={(v) => setF({ appearAt: String(v) })} />
              <ValueField label="繪製時長" unit="s" min={0.05} max={5} step={0.05} reset={0.45} value={numF('drawDur', 0.45)} onCommit={(v) => setF({ drawDur: String(v) })} />
            </div>
          </>
        )}

        {id === 'ac-prim-waveform' && (
          <>
            <div className="ac-param-grid-2">
              <ValueField label="波柱數量" min={24} max={220} step={1} reset={155} value={numF('barCount', 155)} onCommit={(v) => setF({ barCount: String(v) })} />
              <ValueField label="掃描終點" unit="s" min={0.2} max={30} step={0.05} reset={2.21} value={numF('sweepEnd', 2.21)} onCommit={(v) => setF({ sweepEnd: String(v) })} />
            </div>
          </>
        )}

        {id === 'ac-prim-playhead' && (
          <div className="ac-param-grid-2">
            <ValueField label="指針粗細" unit="px" min={1} max={18} step={1} reset={5} value={numF('barWidth', 5)} onCommit={(v) => setF({ barWidth: String(v) })} />
            <ValueField label="掃描終點" unit="s" min={0.2} max={30} step={0.05} reset={2.21} value={numF('sweepEnd', 2.21)} onCommit={(v) => setF({ sweepEnd: String(v) })} />
          </div>
        )}

        {id === 'ac-prim-cursor' && (
          <>
            <div className="ac-param-grid-2">
              <ValueField label="起點 X" unit="%" min={-10} max={110} step={0.5} reset={58} value={numF('fromX', 58)} onCommit={(v) => setF({ fromX: String(v) })} />
              <ValueField label="起點 Y" unit="%" min={-10} max={110} step={0.5} reset={72} value={numF('fromY', 72)} onCommit={(v) => setF({ fromY: String(v) })} />
              <ValueField label="終點 X" unit="%" min={-10} max={110} step={0.5} reset={35.7} value={numF('toX', 35.7)} onCommit={(v) => setF({ toX: String(v) })} />
              <ValueField label="終點 Y" unit="%" min={-10} max={110} step={0.5} reset={61.1} value={numF('toY', 61.1)} onCommit={(v) => setF({ toY: String(v) })} />
            </div>
            <ValueField label="點擊時間" unit="s" min={0} max={20} step={0.05} reset={1.29} value={numF('clickAt', 1.29)} onCommit={(v) => setF({ clickAt: String(v) })} />
          </>
        )}

        {id === 'ac-prim-backdrop' && (
          <label className="ac-field">
            <span>轉場掃頁</span>
            <Select ariaLabel="轉場掃頁" value={f.wipeMode || 'none'} onChange={(e) => setF({ wipeMode: e.target.value })}>
              <option value="none">靜態紙底</option>
              <option value="paper-sweep">掃頁轉場條</option>
            </Select>
          </label>
        )}

        {id !== 'ac-prim-backdrop' && (
          <div className="ac-prim-box-grid">
            <span className="ac-block-label">畫布區域（%）</span>
            <div className="ac-param-grid-2">
              <ValueField label="左距 X" unit="%" min={-20} max={120} step={0.5} reset={numF('boxX', 0)} value={numF('boxX', 0)} onCommit={(v) => setF({ boxX: String(v) })} />
              <ValueField label="上距 Y" unit="%" min={-20} max={120} step={0.5} reset={numF('boxY', 0)} value={numF('boxY', 0)} onCommit={(v) => setF({ boxY: String(v) })} />
              <ValueField label="寬度 W" unit="%" min={1} max={150} step={0.5} reset={numF('boxW', 40)} value={numF('boxW', 40)} onCommit={(v) => setF({ boxW: String(v) })} />
              <ValueField label="高度 H" unit="%" min={0.5} max={150} step={0.5} reset={numF('boxH', 10)} value={numF('boxH', 10)} onCommit={(v) => setF({ boxH: String(v) })} />
            </div>
          </div>
        )}
      </div>
    );
  }

  // Style tab
  return (
    <div className="ac-prim-pane">
      {id === 'ac-prim-backdrop' && (
        <>
          <ColorRow label="紙張底色" value={f.fillColor} fallback="#eeeae2" onChange={(c) => setF({ fillColor: c })} />
          <ColorRow label="掃頁條色" value={f.wipeColor} fallback="#ded5c7" onChange={(c) => setF({ wipeColor: c })} />
          <ColorRow label="掃頁邊線色" value={f.wipeEdgeColor} fallback="#76293b" onChange={(c) => setF({ wipeEdgeColor: c })} />
        </>
      )}
      {['ac-prim-text', 'ac-prim-media', 'ac-prim-frame'].includes(id) && (
        <label className="ac-field">
          <span>同底片點混合</span>
          <Select ariaLabel="同底片點混合" value={layer.props?.blendMode || 'normal'} onChange={(e) => onUpdateLayer(layer.id, { props: { ...(layer.props || {}), blendMode: e.target.value } })}>
            <option value="normal">照原色</option>
            <option value="multiply">印落去（深色字）</option>
            <option value="screen">提亮（淺色字）</option>
            <option value="overlay">疊加</option>
            <option value="soft-light">柔光</option>
          </Select>
        </label>
      )}
      {id === 'ac-prim-window' && (
        <>
          <ColorRow label="蓋板顏色" value={f.sheetColor} fallback="#e9dfcf" onChange={(c) => setF({ sheetColor: c })} />
          <ColorRow label="切口顏色" value={f.edgeColor} fallback="#6d4a2a" onChange={(c) => setF({ edgeColor: c })} />
          <div className="ac-param-grid-2">
            <ValueField label="切口厚度" min={0} max={8} step={0.1} reset={0} value={numF('edgeDepth', 0)} onCommit={(v) => setF({ edgeDepth: String(v) })} />
            <ValueField label="切口方向" unit="°" min={-180} max={180} step={1} reset={45} value={numF('edgeAngle', 45)} onCommit={(v) => setF({ edgeAngle: String(v) })} />
            <ValueField label="字級（畫布高 %）" unit="%" min={5} max={200} step={1} reset={80} value={numF('fontSizePct', 80)} onCommit={(v) => setF({ fontSizePct: String(v) })} />
          </div>
        </>
      )}
      {id === 'ac-prim-text' && (
        <>
          <ColorRow label="文字顏色" value={f.textColor} fallback="#1b2623" onChange={(c) => setF({ textColor: c })} />
          <ColorRow label="底牌顏色" value={f.pillBg} fallback="#fffdf7" onChange={(c) => setF({ pillBg: c })} />
          <div className="ac-param-grid-2">
            <label className="ac-field">
              <span>字體</span>
              <Select ariaLabel="字體" value={f.fontFamily || 'mono'} onChange={(e) => setF({ fontFamily: e.target.value })}>
                <option value="mono">等寬 Mono</option>
                <option value="serif">襯線 Serif</option>
                <option value="serif-italic">斜體襯線 Italic</option>
                <option value="sans">無襯線 Sans</option>
                {[['anton','Anton'],['instrumentserifitalic','Instrument Serif Italic'],['abril','Abril'],['permanent','Permanent Marker'],['archivoblack','Archivo Black'],['fraunces','Fraunces'],['bricolage','Bricolage Grotesque'],['bakudai','莫大毛筆'],['sweispring','獅尾春風'],['notoseriftc','思源宋體'],['lxgwwenkaitc','霞鶩文楷'],['chirongoroundtc','昭源柔圓'],['delagothic','Dela Gothic One'],['notoserifjp','Noto Serif JP'],['zenmarugothicb','Zen Maru Gothic'],['hahmlet','Hahmlet'],['gowunbatang','Gowun Batang'],['nanumpenscript','Nanum Pen Script']].map(([id,name])=><option key={id} value={'face:'+id}>{name}</option>)}
              </Select>
            </label>
            <label className="ac-field">
              <span>對齊</span>
              <Select ariaLabel="對齊" value={f.align || 'left'} onChange={(e) => setF({ align: e.target.value })}>
                <option value="left">靠左</option>
                <option value="center">置中</option>
                <option value="right">靠右</option>
              </Select>
            </label>
          </div>
          <ValueField label="字級（畫布高 %）" unit="%" min={1} max={18} step={0.1} reset={3.2} withSlider value={numF('fontSizePct', 3.2)} onCommit={(v) => setF({ fontSizePct: String(v) })} />
        </>
      )}
      {id === 'ac-prim-media' && (
        <>
          <ValueField label="圓角" unit="px" min={0} max={80} step={1} reset={16} withSlider value={numF('radius', 16)} onCommit={(v) => setF({ radius: String(v) })} />
          <label className="ac-field">
            <span>裁切方式</span>
            <Select ariaLabel="裁切方式" value={f.fit || 'cover'} onChange={(e) => setF({ fit: e.target.value })}>
              <option value="cover">填滿裁切</option>
              <option value="contain">完整顯示</option>
            </Select>
          </label>
        </>
      )}
      {id === 'ac-prim-frame' && (
        <>
          <ColorRow label="線框顏色" value={f.strokeColor} fallback="#76293b" onChange={(c) => setF({ strokeColor: c })} />
          <ValueField label="線條粗細" unit="px" min={1} max={24} step={0.5} reset={6} withSlider value={numF('strokeWidth', 6)} onCommit={(v) => setF({ strokeWidth: String(v) })} />
          <ValueField label="圓角" unit="px" min={0} max={80} step={1} reset={16} withSlider value={numF('radius', 16)} onCommit={(v) => setF({ radius: String(v) })} />
        </>
      )}
      {id === 'ac-prim-selection' && (
        <>
          <ColorRow label="徽章底色" value={f.bgColor} fallback="#76293b" onChange={(c) => setF({ bgColor: c })} />
          <ColorRow label="徽章字色" value={f.textColor} fallback="#eeeae2" onChange={(c) => setF({ textColor: c })} />
          <ValueField label="字級（畫布高 %）" unit="%" min={1.2} max={10} step={0.1} reset={2.9} withSlider value={numF('fontSizePct', 2.9)} onCommit={(v) => setF({ fontSizePct: String(v) })} />
        </>
      )}
      {id === 'ac-prim-waveform' && (
        <>
          <ColorRow label="已播波形色" value={f.playedColor} fallback="#76293b" onChange={(c) => setF({ playedColor: c })} />
          <ColorRow label="未播波形色" value={f.unplayedColor} fallback="#9f9087" onChange={(c) => setF({ unplayedColor: c })} />
        </>
      )}
      {id === 'ac-prim-playhead' && (
        <ColorRow label="指針顏色" value={f.barColor} fallback="#1b2623" onChange={(c) => setF({ barColor: c })} />
      )}
      {id === 'ac-prim-cursor' && (
        <>
          <ColorRow label="游標填色" value={f.cursorColor} fallback="#151619" onChange={(c) => setF({ cursorColor: c })} />
          <ColorRow label="游標描邊" value={f.strokeColor} fallback="#fff7e4" onChange={(c) => setF({ strokeColor: c })} />
          <ColorRow label="點擊波紋色" value={f.ringColor} fallback="#fff8d5" onChange={(c) => setF({ ringColor: c })} />
          <ValueField label="游標大小" unit="×" min={0.4} max={2.5} step={0.05} reset={1} withSlider value={numF('cursorScale', 1)} onCommit={(v) => setF({ cursorScale: String(v) })} />
        </>
      )}
    </div>
  );
}
