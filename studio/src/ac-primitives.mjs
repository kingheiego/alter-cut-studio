// 原生拆層原子圖元（v6.6.0）：背景紙張、文字／打字機、影片／圖片視窗、外框／底線、選取徽章、波形、播放頭、游標。
// 舞台預覽、畫布選取與 HyperFrames MP4 匯出共用同一份 renderPrimitive，保證所見即所得。

export const PRIM_IDS = [
  'ac-prim-backdrop',
  'ac-prim-text',
  'ac-prim-media',
  'ac-prim-frame',
  'ac-prim-selection',
  'ac-prim-waveform',
  'ac-prim-playhead',
  'ac-prim-cursor',
];

export const isPrimPreset = (id) => PRIM_IDS.includes(String(id || ''));

const n = (v, lo, hi, d) => {
  const x = Number(v);
  return Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d;
};
const hx = (v, d) => (/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(String(v || '').trim()) ? String(v).trim() : d);

const PRIM_BASE_META = (id, labels, desc, fields) => ({
  id,
  cat: 'doc',
  labels,
  desc,
  dur: 2.04,
  valueKind: 'text',
  stagger: 0.2,
  start: 0,
  maxRows: 4,
  width: 100,
  dock: 'center',
  palette: 'paper',
  skin: 'editorial',
  combo: 'auto',
  font: 'sans',
  textFx: 'none',
  pip: 'none',
  fields,
  rows: [['元素', '']],
});

export const PRIM_PRESETS = [
  PRIM_BASE_META(
    'ac-prim-backdrop',
    ['背景紙張與轉場層', 'Backdrop / Paper Wipe', '배경 용지·와이프 레이어', '背景ペーパー・ワイプレイヤー'],
    ['純色紙張背景，可選掃頁轉場條', 'Solid paper backdrop with optional sweep wipe transition'],
    {
      fillColor: '#eeeae2',
      wipeMode: 'none',
      wipeColor: '#ded5c7',
      wipeEdgeColor: '#76293b',
      wipeDur: '0.38',
      wipeAt: '0',
      boxX: '0', boxY: '0', boxW: '100', boxH: '100',
    }
  ),
  PRIM_BASE_META(
    'ac-prim-text',
    ['獨立文字與打字機層', 'Atomic Text / Typewriter', '독립 텍스트·타자기', '独立テキスト・タイプライター'],
    ['精準座標定位文字，支援上浮與逐字打字動畫及色塊底牌', 'Positioned text primitive with slide-up, fade, or deterministic typewriter reveal'],
    {
      title: '文字內容',
      subtitle: '',
      fontFamily: 'mono',
      fontSizePct: '3.2',
      fontWeight: '700',
      textColor: '#1b2623',
      align: 'left',
      letterSpacing: '0.02',
      lineHeight: '1.15',
      pillBg: '',
      pillOpacity: '94',
      pillRadius: '8',
      pillPadX: '1.3',
      pillPadY: '0.9',
      anim: 'none',
      animDelay: '0',
      animDur: '0.45',
      charsPerSec: '25',
      hideAt: '',
      boxX: '5', boxY: '8', boxW: '40', boxH: '8',
    }
  ),
  PRIM_BASE_META(
    'ac-prim-media',
    ['獨立影片／圖片視窗層', 'Atomic Media Window', '독립 영상·이미지 창', '独立動画・画像ウィンドウ'],
    ['可拖曳縮放之圓角媒體框，支援微推鏡與全屏展開過場', 'Rounded media frame primitive with push-in zoom and optional fullscreen expand'],
    {
      image: '',
      radius: '16',
      fit: 'cover',
      zoom: '1',
      zoomEnd: '1',
      slideUpPct: '0',
      slideDelay: '0',
      slideDur: '0.46',
      mediaIn: '0',
      expandAt: '',
      expandDur: '0.83',
      boxX: '44.7', boxY: '20.4', boxW: '49.8', boxH: '53.8',
    }
  ),
  PRIM_BASE_META(
    'ac-prim-frame',
    ['獨立外框／分隔線／底線', 'Atomic Frame / Line', '독립 테두리·선', '独立枠・区切り線'],
    ['支援選取外框、水平分隔線與手繪弧線底線描邊動畫', 'Selection border, horizontal divider, or hand-drawn underline draw-in primitive'],
    {
      shape: 'rect',
      strokeColor: '#76293b',
      strokeWidth: '6',
      fillColor: '',
      radius: '16',
      appearAt: '0',
      drawDur: '0.45',
      hideAt: '',
      boxX: '5.5', boxY: '20.4', boxW: '43.6', boxH: '50',
    }
  ),
  PRIM_BASE_META(
    'ac-prim-selection',
    ['獨立選取動畫徽章', 'Atomic Selection Badge', '독립 선택 배지', '独立選択バッジ'],
    ['選取狀態彈出徽章（如 CAST、SELECTED），可自訂底色、字色與勾選圖示', 'Animated selection badge primitive with optional vector checkmark'],
    {
      title: 'SELECTED',
      checkIcon: 'none',
      bgColor: '#76293b',
      textColor: '#eeeae2',
      radius: '8',
      fontSizePct: '2.9',
      appearAt: '0.8',
      popDur: '0.28',
      hideAt: '',
      boxX: '53.7', boxY: '53.6', boxW: '10.8', boxH: '5.4',
    }
  ),
  PRIM_BASE_META(
    'ac-prim-waveform',
    ['獨立音訊波形層', 'Atomic Waveform Bars', '독립 오디오 파형', '独立オーディオ波形'],
    ['155 柱確定性向量波形，隨播放頭進度由未播色染成已播色', 'Deterministic multi-bar vector waveform with playhead color sweep'],
    {
      barCount: '155',
      seed: '1',
      playedColor: '#76293b',
      unplayedColor: '#9f9087',
      sweepStart: '0',
      sweepEnd: '2.21',
      hideAt: '',
      boxX: '5.7', boxY: '64.9', boxW: '88.6', boxH: '8.8',
    }
  ),
  PRIM_BASE_META(
    'ac-prim-playhead',
    ['獨立播放頭指針層', 'Atomic Playhead Bar', '독립 재생 헤드', '独立再生ヘッド'],
    ['隨波形進度橫向掃描之垂直指針線', 'Animated vertical playhead indicator bar synced to waveform sweep'],
    {
      barColor: '#1b2623',
      barWidth: '5',
      sweepStart: '0',
      sweepEnd: '2.21',
      hideAt: '',
      boxX: '5.7', boxY: '61.8', boxW: '88.6', boxH: '14.5',
    }
  ),
  PRIM_BASE_META(
    'ac-prim-cursor',
    ['獨立游標與點擊波紋', 'Atomic Cursor & Ripple', '독립 커서·클릭 리플', '独立カーソル・クリック波紋'],
    ['平滑曲線移動之向量箭嘴游標，附點擊縮放與擴散圓環', 'Smooth arc-moving vector arrow cursor with click bounce and ripple ring'],
    {
      cursorColor: '#151619',
      strokeColor: '#fff7e4',
      ringColor: '#fff8d5',
      cursorScale: '1',
      fromX: '58.1', fromY: '72.2',
      toX: '35.7', toY: '61.1',
      arcLift: '0',
      moveStart: '0.5',
      moveDur: '0.83',
      clickAt: '1.29',
      click2At: '',
      hideAt: '',
      boxX: '35.7', boxY: '61.1', boxW: '5', boxH: '7.5',
    }
  ),
];

const fontStack = (key) => {
  switch (String(key || 'mono')) {
    case 'serif': return "Georgia,'AlterLora','Times New Roman',serif";
    case 'serif-italic': return "Georgia,'AlterLora','Times New Roman',serif";
    case 'sans': return "'AlterInter',-apple-system,BlinkMacSystemFont,'PingFang TC',sans-serif";
    default: return "'AlterMono',Menlo,ui-monospace,monospace";
  }
};

export function renderPrimitive(sc, layer, ac, tk, esc, dur, opacity, resolveMediaSrc) {
  const id = layer.presetId;
  const f = ac.fields || {};
  const R = `#${sc}-ac`;
  const props = layer.props || {};
  const boxX = n(f.boxX, -50, 150, 0);
  const boxY = n(f.boxY, -50, 150, 0);
  const boxW = n(f.boxW, 0.5, 200, 100);
  const boxH = n(f.boxH, 0.2, 200, 100);

  let css = `${R}{position:absolute;inset:0;container-type:size;pointer-events:none;opacity:${opacity};overflow:hidden}${R} *{box-sizing:border-box}`;
  let body = '';
  let motion = '';

  const addHide = (sel, rawHide) => {
    if (rawHide !== '' && rawHide !== undefined && rawHide !== null && Number.isFinite(Number(rawHide))) {
      const ht = Math.max(0, Number(rawHide));
      motion += `tl.set(${JSON.stringify(sel)},{opacity:0},${ht.toFixed(3)});`;
    }
  };

  if (id === 'ac-prim-backdrop') {
    const fill = hx(f.fillColor, '#eeeae2');
    const wipeMode = String(f.wipeMode || 'none');
    const wipeColor = hx(f.wipeColor, '#ded5c7');
    const wipeEdge = hx(f.wipeEdgeColor, '#76293b');
    const wipeAt = n(f.wipeAt, 0, Math.max(0, dur), 0);
    const wipeDur = n(f.wipeDur, 0.1, 3, 0.38);
    css += `${R} .prim-backdrop{position:absolute;left:${boxX}%;top:${boxY}%;width:${boxW}%;height:${boxH}%;background:${esc(fill)};}`
      + `${R} .prim-wipe{position:absolute;top:0;bottom:0;width:33.34%;left:-40%;background:${esc(wipeColor)};pointer-events:none;z-index:2}`
      + `${R} .prim-wipe-edge{position:absolute;left:-2.2cqw;top:0;bottom:0;width:0.84cqw;background:${esc(wipeEdge)};}`;
    body = `<div class="prim-backdrop"></div>${wipeMode === 'paper-sweep' ? '<div class="prim-wipe"><i class="prim-wipe-edge"></i></div>' : ''}`;
    if (wipeMode === 'paper-sweep') {
      motion += `tl.fromTo(${JSON.stringify(R + ' .prim-wipe')},{left:'-40%',opacity:1},{left:'112%',opacity:1,duration:${wipeDur.toFixed(3)},ease:'none'},${wipeAt.toFixed(3)});`
        + `tl.set(${JSON.stringify(R + ' .prim-wipe')},{opacity:0},${(wipeAt + wipeDur).toFixed(3)});`;
    }
  } else if (id === 'ac-prim-text') {
    const ff = String(f.fontFamily || 'mono');
    const isItalic = ff === 'serif-italic';
    const fs = n(f.fontSizePct, 0.8, 30, 3.2);
    const fw = Math.round(n(f.fontWeight, 300, 900, isItalic ? 400 : 700));
    const col = hx(f.textColor, '#1b2623');
    const align = ['left', 'center', 'right'].includes(f.align) ? f.align : 'left';
    const ls = n(f.letterSpacing, -0.2, 1, 0);
    const lh = n(f.lineHeight, 0.8, 2.4, 1.15);
    const pillBg = f.pillBg ? hx(f.pillBg, '') : '';
    const pillOp = Math.round(n(f.pillOpacity, 0, 100, 94)) / 100;
    const pillRad = n(f.pillRadius, 0, 80, 8);
    const padX = n(f.pillPadX, 0, 10, 1.3);
    const padY = n(f.pillPadY, 0, 10, 0.9);
    const anim = String(f.anim || 'none');
    const delay = n(f.animDelay, 0, dur, 0);
    const adur = n(f.animDur, 0.05, 10, 0.45);
    const l1 = String(f.title || '');
    const l2 = String(f.subtitle || '');
    const jJust = align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start';

    const rgbaBg = pillBg ? `rgba(${parseInt(pillBg.slice(1,3),16)},${parseInt(pillBg.slice(3,5),16)},${parseInt(pillBg.slice(5,7),16)},${pillOp.toFixed(2)})` : 'transparent';

    css += `${R} .prim-box{position:absolute;left:${boxX}%;top:${boxY}%;width:${boxW}%;min-height:${boxH}%;display:flex;flex-direction:column;justify-content:center;align-items:${jJust};text-align:${align};color:${esc(col)};font-family:${fontStack(ff)};font-style:${isItalic ? 'italic' : 'normal'};font-size:${fs.toFixed(2)}cqh;font-weight:${fw};letter-spacing:${ls}em;line-height:${lh};white-space:pre-wrap;overflow:visible;${pillBg ? `background:${rgbaBg};border-radius:${(pillRad/10.8).toFixed(2)}cqh;padding:${padY}cqh ${padX}cqw;` : ''}}`
      + `${R} .prim-ln{display:block;white-space:nowrap}`
      + `${R} .prim-ch{display:inline-block;white-space:pre}`;

    if (anim === 'typewriter') {
      const wrapChars = (txt, offset) => [...txt].map((ch, i) => `<span class="prim-ch prim-ch-${offset + i}">${esc(ch)}</span>`).join('');
      body = `<div class="prim-box"><span class="prim-ln">${wrapChars(l1, 0)}</span>${l2 ? `<span class="prim-ln">${wrapChars(l2, l1.length)}</span>` : ''}</div>`;
      const totalChars = [...l1].length + [...l2].length;
      const cps = n(f.charsPerSec, 1, 120, 25);
      for (let i = 0; i < totalChars; i++) {
        const at = delay + i / cps;
        motion += `tl.fromTo(${JSON.stringify(R + ' .prim-ch-' + i)},{opacity:0},{opacity:1,duration:0.02,ease:'none'},${at.toFixed(3)});`;
      }
    } else {
      body = `<div class="prim-box"><span class="prim-ln">${esc(l1)}</span>${l2 ? `<span class="prim-ln">${esc(l2)}</span>` : ''}</div>`;
      if (anim === 'slide-up') {
        motion += `tl.fromTo(${JSON.stringify(R + ' .prim-box')},{y:'4.5cqh',opacity:0.96},{y:'0cqh',opacity:1,duration:${adur.toFixed(3)},ease:'power3.out'},${delay.toFixed(3)});`;
      } else if (anim === 'fade') {
        motion += `tl.fromTo(${JSON.stringify(R + ' .prim-box')},{opacity:0},{opacity:1,duration:${adur.toFixed(3)},ease:'power2.out'},${delay.toFixed(3)});`;
      }
    }
    addHide(R + ' .prim-box', f.hideAt);
  } else if (id === 'ac-prim-media') {
    const rawImg = String(f.image || '').trim();
    const imgLooksLikeId = rawImg && !/^(https?:|data:|blob:|\/)/.test(rawImg) && !/\.(mp4|mov|m4v|webm|jpe?g|png|webp|gif)(\?|$)/i.test(rawImg);
    const mediaId = props.slotMedia?.[0] || props.mediaId || (imgLooksLikeId ? rawImg : '');
    const src = mediaId && typeof resolveMediaSrc === 'function' ? resolveMediaSrc(mediaId) : rawImg;
    const isVideo = src && !/\.(jpe?g|png|webp|gif)(\?|$)/i.test(src) && !/^data:image\//.test(src);
    const rad = n(f.radius, 0, 120, 16);
    const fit = f.fit === 'contain' ? 'contain' : 'cover';
    const z0 = n(f.zoom, 0.2, 4, 1);
    const z1 = n(f.zoomEnd, 0.2, 4, z0);
    const slideUp = n(f.slideUpPct, -50, 50, 0);
    const slideDelay = n(f.slideDelay, 0, dur, 0);
    const slideDur = n(f.slideDur, 0.05, 5, 0.46);
    const mIn = n(f.mediaIn, 0, 3600, 0);
    const expandAt = f.expandAt !== '' && f.expandAt !== undefined && Number.isFinite(Number(f.expandAt)) ? Math.max(0, Number(f.expandAt)) : null;
    const expandDur = n(f.expandDur, 0.1, 5, 0.83);

    css += `${R} .prim-box{position:absolute;left:${boxX}%;top:${boxY}%;width:${boxW}%;height:${boxH}%;border-radius:${(rad/10.8).toFixed(2)}cqh;overflow:hidden;background:#111319;}`
      + `${R} .prim-media-el{width:100%;height:100%;object-fit:${fit};display:block;transform:scale(${z0.toFixed(3)});transform-origin:center center;}`;
    const inner = !src
      ? `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:#1e222d;color:#cbd5e1;font-family:'AlterInter',sans-serif;font-size:2.4cqh;font-weight:600;">尚未指定素材</div>`
      : isVideo
        ? `<video class="prim-media-el" src="${esc(src)}" data-media-start="${mIn.toFixed(3)}" muted playsinline loop preload="auto"></video>`
        : `<img class="prim-media-el" src="${esc(src)}" alt="" />`;
    body = `<div class="prim-box" data-slot-idx="0">${inner}</div>`;

    if (Math.abs(slideUp) > 0.05) {
      motion += `tl.fromTo(${JSON.stringify(R + ' .prim-box')},{y:'${slideUp}cqh'},{y:'0cqh',duration:${slideDur.toFixed(3)},ease:'power3.out'},${slideDelay.toFixed(3)});`;
    }
    if (Math.abs(z1 - z0) > 0.001) {
      motion += `tl.fromTo(${JSON.stringify(R + ' .prim-media-el')},{scale:${z0.toFixed(3)}},{scale:${z1.toFixed(3)},duration:${Math.max(0.1, dur).toFixed(3)},ease:'none'},0);`;
    }
    if (expandAt !== null) {
      motion += `tl.to(${JSON.stringify(R + ' .prim-box')},{left:'0%',top:'0%',width:'100%',height:'100%',borderRadius:'0px',duration:${expandDur.toFixed(3)},ease:'power3.out'},${expandAt.toFixed(3)});`;
    }
  } else if (id === 'ac-prim-frame') {
    const shape = String(f.shape || 'rect');
    const scCol = hx(f.strokeColor, '#76293b');
    const sw = n(f.strokeWidth, 1, 40, 6);
    const fill = f.fillColor ? hx(f.fillColor, '') : 'transparent';
    const rad = n(f.radius, 0, 120, 16);
    const appAt = n(f.appearAt, 0, dur, 0);
    const dDur = n(f.drawDur, 0.01, 5, 0.45);
    if (shape === 'divider') {
      css += `${R} .prim-box{position:absolute;left:${boxX}%;top:${boxY}%;width:${boxW}%;height:${Math.max(0.18, boxH)}%;background:${esc(scCol)};}`;
      body = `<div class="prim-box"></div>`;
      if (appAt > 0.01) {
        motion += `tl.fromTo(${JSON.stringify(R + ' .prim-box')},{opacity:0},{opacity:1,duration:0.15,ease:'none'},${appAt.toFixed(3)});`;
      }
    } else if (shape === 'underline') {
      css += `${R} .prim-box{position:absolute;left:${boxX}%;top:${boxY}%;width:${boxW}%;height:${Math.max(2.5, boxH)}%;overflow:visible;}`;
      body = `<div class="prim-box"><svg viewBox="0 0 600 32" preserveAspectRatio="none" width="100%" height="100%" style="overflow:visible"><path class="prim-line-p" d="M 4 22 Q 300 4 596 12" fill="none" stroke="${esc(scCol)}" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="620" stroke-dashoffset="620"/></svg></div>`;
      motion += `tl.fromTo(${JSON.stringify(R + ' .prim-line-p')},{strokeDashoffset:620},{strokeDashoffset:0,duration:${dDur.toFixed(3)},ease:'power3.out'},${appAt.toFixed(3)});`;
    } else {
      css += `${R} .prim-box{position:absolute;left:${boxX}%;top:${boxY}%;width:${boxW}%;height:${boxH}%;border:${(sw/10.8).toFixed(2)}cqh solid ${esc(scCol)};border-radius:${(rad/10.8).toFixed(2)}cqh;background:${fill ? esc(fill) : 'transparent'};}`;
      body = `<div class="prim-box"></div>`;
      if (appAt > 0.005) {
        motion += `tl.set(${JSON.stringify(R + ' .prim-box')},{opacity:0},0);tl.fromTo(${JSON.stringify(R + ' .prim-box')},{opacity:0,scale:0.985},{opacity:1,scale:1,duration:0.14,ease:'power2.out'},${appAt.toFixed(3)});`;
      }
    }
    addHide(R + ' .prim-box', f.hideAt);
  } else if (id === 'ac-prim-selection') {
    const label = String(f.title || 'SELECTED');
    const bg = hx(f.bgColor, '#76293b');
    const fg = hx(f.textColor, '#eeeae2');
    const rad = n(f.radius, 0, 60, 8);
    const fs = n(f.fontSizePct, 1, 14, 2.9);
    const appAt = n(f.appearAt, 0, dur, 0);
    const popDur = n(f.popDur, 0.08, 2, 0.24);
    const withCheck = String(f.checkIcon || 'none') === 'check';
    css += `${R} .prim-box{position:absolute;left:${boxX}%;top:${boxY}%;width:${boxW}%;height:${boxH}%;background:${esc(bg)};color:${esc(fg)};border-radius:${(rad/10.8).toFixed(2)}cqh;display:flex;align-items:center;justify-content:center;gap:0.55cqh;font-family:'AlterInter',-apple-system,sans-serif;font-weight:800;font-size:${fs.toFixed(2)}cqh;letter-spacing:0.05em;white-space:nowrap;}`;
    const checkSvg = withCheck
      ? `<svg width="1.05em" height="1.05em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>`
      : '';
    body = `<div class="prim-box"><span>${esc(label)}</span>${checkSvg}</div>`;
    if (appAt > 0.005) {
      motion += `tl.set(${JSON.stringify(R + ' .prim-box')},{opacity:0},0);tl.fromTo(${JSON.stringify(R + ' .prim-box')},{opacity:0,scale:0.86},{opacity:1,scale:1,duration:${popDur.toFixed(3)},ease:'back.out(1.7)'},${appAt.toFixed(3)});`;
    }
    addHide(R + ' .prim-box', f.hideAt);
  } else if (id === 'ac-prim-waveform') {
    const count = Math.round(n(f.barCount, 12, 240, 155));
    const seed = n(f.seed, 0, 100, 1);
    const played = hx(f.playedColor, '#76293b');
    const unplayed = hx(f.unplayedColor, '#9f9087');
    const s0 = n(f.sweepStart, 0, dur, 0);
    const s1 = n(f.sweepEnd, s0 + 0.05, Math.max(s0 + 0.05, dur), Math.max(0.2, dur));
    const bars = (col) => Array.from({ length: count }, (_, j) => {
      const h = 6 + Math.abs(Math.sin(j * 0.73 * seed) * Math.cos(j * 0.185)) * 85;
      return `<rect x="${(j * 11).toFixed(1)}" y="${(50 - h / 2).toFixed(1)}" width="7" height="${h.toFixed(1)}" rx="2" fill="${esc(col)}"/>`;
    }).join('');
    const vw = count * 11;
    css += `${R} .prim-box{position:absolute;left:${boxX}%;top:${boxY}%;width:${boxW}%;height:${boxH}%;overflow:hidden;}`
      + `${R} .prim-wf-layer{position:absolute;inset:0;width:100%;height:100%;}`
      + `${R} .prim-wf-played{clip-path:inset(0 100% 0 0);}`;
    body = `<div class="prim-box">`
      + `<div class="prim-wf-layer"><svg viewBox="0 0 ${vw} 100" preserveAspectRatio="none" width="100%" height="100%">${bars(unplayed)}</svg></div>`
      + `<div class="prim-wf-layer prim-wf-played"><svg viewBox="0 0 ${vw} 100" preserveAspectRatio="none" width="100%" height="100%">${bars(played)}</svg></div>`
      + `</div>`;
    motion += `tl.fromTo(${JSON.stringify(R + ' .prim-wf-played')},{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0% 0 0)',duration:${(s1 - s0).toFixed(3)},ease:'none'},${s0.toFixed(3)});`;
    addHide(R + ' .prim-box', f.hideAt);
  } else if (id === 'ac-prim-playhead') {
    const col = hx(f.barColor, '#1b2623');
    const bw = n(f.barWidth, 1, 24, 5);
    const s0 = n(f.sweepStart, 0, dur, 0);
    const s1 = n(f.sweepEnd, s0 + 0.05, Math.max(s0 + 0.05, dur), Math.max(0.2, dur));
    css += `${R} .prim-box{position:absolute;left:${boxX}%;top:${boxY}%;width:${boxW}%;height:${boxH}%;pointer-events:none;}`
      + `${R} .prim-playhead{position:absolute;top:0;bottom:0;left:0%;width:${(bw/19.2).toFixed(3)}cqw;min-width:2px;background:${esc(col)};border-radius:2px;transform:translateX(-50%);}`;
    body = `<div class="prim-box"><div class="prim-playhead"></div></div>`;
    motion += `tl.fromTo(${JSON.stringify(R + ' .prim-playhead')},{left:'0%'},{left:'100%',duration:${(s1 - s0).toFixed(3)},ease:'none'},${s0.toFixed(3)});`;
    addHide(R + ' .prim-box', f.hideAt);
  } else if (id === 'ac-prim-cursor') {
    const fill = hx(f.cursorColor, '#151619');
    const stroke = hx(f.strokeColor, '#fff7e4');
    const ringCol = hx(f.ringColor, '#fff8d5');
    const cScale = n(f.cursorScale, 0.3, 3, 1);
    const fx0 = n(f.fromX, -10, 110, 58);
    const fy0 = n(f.fromY, -10, 110, 72);
    const tx = n(f.toX, -10, 110, 35.7);
    const ty = n(f.toY, -10, 110, 61.1);
    const lift = n(f.arcLift, -40, 40, 0);
    const m0 = n(f.moveStart, 0, dur, 0);
    const mDur = n(f.moveDur, 0.05, 10, 0.83);
    const c1 = f.clickAt !== '' && f.clickAt !== undefined && Number.isFinite(Number(f.clickAt)) ? Math.max(0, Number(f.clickAt)) : null;
    const c2 = f.click2At !== '' && f.click2At !== undefined && Number.isFinite(Number(f.click2At)) ? Math.max(0, Number(f.click2At)) : null;
    css += `${R} .prim-cursor{position:absolute;left:${fx0}%;top:${fy0}%;width:${(3.4 * cScale).toFixed(2)}cqw;height:${(4.2 * cScale).toFixed(2)}cqw;transform-origin:0 0;pointer-events:none;overflow:visible;}`
      + `${R} .prim-cursor-ring{position:absolute;left:0;top:0;width:${(2.4 * cScale).toFixed(2)}cqw;height:${(2.4 * cScale).toFixed(2)}cqw;border-radius:50%;border:0.3cqh solid ${esc(ringCol)};transform:translate(-50%,-50%) scale(0.5);opacity:0;pointer-events:none;}`
      + `${R} .prim-cursor-arrow{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;transform-origin:0 0;}`;
    body = `<div class="prim-cursor prim-box">`
      + `<div class="prim-cursor-ring prim-ring-1"></div>`
      + (c2 !== null ? `<div class="prim-cursor-ring prim-ring-2"></div>` : '')
      + `<svg class="prim-cursor-arrow" viewBox="0 0 65 78"><path d="M2 2 L6 66 L23 49 L37 77 L52 70 L37 43 L62 41 Z" fill="${esc(fill)}" stroke="${esc(stroke)}" stroke-width="6" stroke-linejoin="round"/></svg>`
      + `</div>`;

    if (Math.abs(lift) > 0.2) {
      const steps = 16;
      motion += `tl.set(${JSON.stringify(R + ' .prim-cursor')},{left:'${fx0}%',top:'${fy0}%'},0);`;
      for (let s = 1; s <= steps; s++) {
        const u = s / steps;
        const e = 1 - Math.pow(1 - u, 4);
        const px = fx0 + (tx - fx0) * e;
        const py = fy0 + (ty - fy0) * e + Math.sin(e * Math.PI) * lift;
        const tAt = m0 + (mDur * (s - 1)) / steps;
        motion += `tl.to(${JSON.stringify(R + ' .prim-cursor')},{left:'${px.toFixed(2)}%',top:'${py.toFixed(2)}%',duration:${(mDur / steps).toFixed(4)},ease:'none'},${tAt.toFixed(4)});`;
      }
    } else {
      motion += `tl.fromTo(${JSON.stringify(R + ' .prim-cursor')},{left:'${fx0}%',top:'${fy0}%'},{left:'${tx}%',top:'${ty}%',duration:${mDur.toFixed(3)},ease:'power3.out'},${m0.toFixed(3)});`;
    }
    const addClick = (ringSel, at) => {
      motion += `tl.fromTo(${JSON.stringify(R + ' .prim-cursor-arrow')},{scale:1},{scale:0.82,duration:0.06,ease:'power2.in',immediateRender:false},${at.toFixed(3)});`
        + `tl.to(${JSON.stringify(R + ' .prim-cursor-arrow')},{scale:1,duration:0.12,ease:'power2.out'},${(at + 0.08).toFixed(3)});`
        + `tl.fromTo(${JSON.stringify(R + ' ' + ringSel)},{scale:0.9,opacity:0.95},{scale:3.6,opacity:0,duration:0.42,ease:'power2.out',immediateRender:false},${at.toFixed(3)});`;
    };
    if (c1 !== null) addClick('.prim-ring-1', c1);
    if (c2 !== null) addClick('.prim-ring-2', c2);
    addHide(R + ' .prim-cursor', f.hideAt);
  }

  return { html: `<div id="${sc}-ac">${body}</div>`, css, gsapScript: motion };
}
