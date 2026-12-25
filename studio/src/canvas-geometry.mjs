import { clipStyle, clipTransform, placement } from './edit-geometry.mjs';
import { visibleBox } from './crop.mjs';
import { igFilters, igTransitions } from './presets-taxonomy.mjs';

const clamp = (v, lo, hi, fallback = lo) => (Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Number(v))) : fallback);
const round1 = (n) => Math.round(n * 10) / 10;
const round2 = (n) => Math.round(n * 100) / 100;

export function rot2D(dx, dy, deg) {
  if (!deg) return { x: dx, y: dy };
  const rad = (deg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return { x: dx * c - dy * s, y: dx * s + dy * c };
}

function isVisibleNode(node, doc) {
  if (!node || node.nodeType !== 1) return false;
  const tag = node.tagName;
  if (tag === 'STYLE' || tag === 'SCRIPT' || tag === 'DEFS' || tag === 'TEMPLATE') return false;
  const cs = doc.defaultView?.getComputedStyle(node);
  if (!cs) return true;
  if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) <= 0.01) return false;
  return true;
}

function hasVisiblePaint(cs) {
  if (!cs) return false;
  const bg = cs.backgroundColor || '';
  const hasBgColor = Boolean(bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent');
  const hasBgImg = Boolean(cs.backgroundImage && cs.backgroundImage !== 'none');
  const bw =
    (parseFloat(cs.borderTopWidth) || 0) +
    (parseFloat(cs.borderRightWidth) || 0) +
    (parseFloat(cs.borderBottomWidth) || 0) +
    (parseFloat(cs.borderLeftWidth) || 0);
  const bc = cs.borderTopColor || cs.borderColor || '';
  const hasBorder = bw > 0 && Boolean(bc && bc !== 'rgba(0, 0, 0, 0)' && bc !== 'transparent');
  return hasBgColor || hasBgImg || hasBorder;
}

function isFullFrameRect(r, sw, sh) {
  return r.width >= sw * 0.94 && r.height >= sh * 0.94;
}

function textContentRect(el, doc) {
  if (!el || !el.textContent || !el.textContent.trim()) return null;
  if (typeof doc.createRange === 'function') {
    try {
      const range = doc.createRange();
      range.selectNodeContents(el);
      const r = range.getBoundingClientRect();
      if (r && r.width > 2 && r.height > 2) return r;
    } catch {}
  }
  const r = el.getBoundingClientRect();
  return r && r.width > 2 && r.height > 2 ? r : null;
}

function unionRects(rects, sw, sh, pad = 0) {
  const valid = rects.filter((r) => r && r.width > 1 && r.height > 1);
  if (!valid.length) return null;
  const x = Math.min(...valid.map((r) => r.left)) - pad;
  const y = Math.min(...valid.map((r) => r.top)) - pad;
  const r = Math.max(...valid.map((it) => it.right)) + pad;
  const b = Math.max(...valid.map((it) => it.bottom)) + pad;
  return {
    x,
    y,
    r,
    b,
    isFullCanvas: isFullFrameRect({ width: r - x, height: b - y }, sw, sh),
  };
}

function collectVisibleRects(els, doc, { textTight = false } = {}) {
  const out = [];
  for (const el of els) {
    if (!isVisibleNode(el, doc)) continue;
    const rect = textTight ? textContentRect(el, doc) : el.getBoundingClientRect();
    if (rect && rect.width > 1.5 && rect.height > 1.5) out.push(rect);
  }
  return out;
}

/**
 * Measure the tight visual bounding box of one rendered `.ac-stage-layer` DOM node.
 * Returns null if the layer currently renders nothing visible.
 */
export function measureLayerElement(doc, el, layer, surfaceRect) {
  if (!doc || !el || el.style.display === 'none') return null;
  const sw = Math.max(1, surfaceRect?.width || doc.documentElement?.clientWidth || 1);
  const sh = Math.max(1, surfaceRect?.height || doc.documentElement?.clientHeight || 1);
  const presetId = String(el.dataset.presetId || layer?.presetId || '');
  const design = layer?.props?.design || {};
  const isAtmo = Boolean(layer?.props?.atmosphere) || presetId.startsWith('atmo-');

  const v7Parts = [...el.querySelectorAll('[data-part]')];
  if (v7Parts.length) {
    // 撳中判定睇每件元素嘅實際範圍：元素伸出畫面外，唔等於成個效果鋪滿畫布
    const hitRects = v7Parts.map((n) => (n.querySelector(':scope > [data-box]') || n).getBoundingClientRect()).filter((r) => r.width > 2 && r.height > 1), small = hitRects.filter((r) => !isFullFrameRect(r, sw, sh));
    const v7Box = unionRects(small.length ? small : hitRects, sw, sh);
    if (v7Box) return { ...v7Box, isFullCanvas: false, isBackgroundLike: false, hitRects };
  }

  // Explicit full-canvas background or ambient particle layers
  if (presetId === 'kit-background' || presetId === 'ac-prim-backdrop' || isAtmo) {
    return {
      x: 0,
      y: 0,
      r: sw,
      b: sh,
      isFullCanvas: true,
      isBackgroundLike: true,
    };
  }

  // Brand kit templates (`brand-scenes.mjs`)
  if (presetId === 'kit-logo') {
    const rects = collectVisibleRects([...el.querySelectorAll('.logo, .paper-corner')], doc);
    const box = unionRects(rects, sw, sh);
    return box ? { ...box, isFullCanvas: false, isBackgroundLike: false } : null;
  }

  if (presetId === 'kit-arc') {
    const rects = collectVisibleRects([...el.querySelectorAll('.arc text')], doc);
    const box = unionRects(rects, sw, sh);
    if (box) return { ...box, isFullCanvas: false, isBackgroundLike: false };
  }

  if (presetId === 'kit-window') {
    const rects = collectVisibleRects([...el.querySelectorAll('.piece')], doc);
    const box = unionRects(rects, sw, sh);
    if (box) return { ...box, isBackgroundLike: false };
  }

  if (presetId === 'kit-paper' || presetId === 'kit-cutout') {
    const rects = [
      ...collectVisibleRects([...el.querySelectorAll('.frame, .cut .piece')], doc),
      ...collectVisibleRects([...el.querySelectorAll('.note .txt')], doc, { textTight: true }),
    ];
    const box = unionRects(rects, sw, sh);
    if (box) return { ...box, isFullCanvas: false, isBackgroundLike: false };
  }

  if (presetId === 'kit-compare' || presetId === 'kit-prompt') {
    if (!design.transparent) {
      return { x: 0, y: 0, r: sw, b: sh, isFullCanvas: true, isBackgroundLike: false };
    }
    const rects = [
      ...collectVisibleRects([...el.querySelectorAll('.piece, .pill, .scroll')], doc),
      ...collectVisibleRects([...el.querySelectorAll('.note .txt, .minor')], doc, { textTight: true }),
    ];
    const box = unionRects(rects, sw, sh);
    if (box) return { ...box, isBackgroundLike: false };
  }

  if (presetId.startsWith('kit-')) {
    const rects = [
      ...collectVisibleRects([...el.querySelectorAll('.free, .free .pen')], doc),
      ...collectVisibleRects([...el.querySelectorAll('.minor')], doc, { textTight: true }),
    ];
    if (rects.length) {
      const box = unionRects(rects, sw, sh);
      if (box) return { ...box, isFullCanvas: false, isBackgroundLike: false };
    }
    const headingRects = collectVisibleRects([...el.querySelectorAll('.heading')], doc);
    const hBox = unionRects(headingRects, sw, sh);
    if (hBox) return { ...hBox, isFullCanvas: false, isBackgroundLike: false };
  }

  // Native components (`ac-components.mjs`)
  const acRoot = el.querySelector('[id$="-ac"]');
  if (acRoot && presetId.startsWith('ac-prim-')) {
    const pEls = collectVisibleRects([...acRoot.querySelectorAll('.prim-box, .prim-cursor, .prim-playhead')], doc);
    const pBox = unionRects(pEls, sw, sh, 4);
    if (pBox) return { ...pBox, isBackgroundLike: false };
  }
  if (acRoot) {
    const pipWrap = acRoot.querySelector(':scope > .pipwrap');
    if (pipWrap && isVisibleNode(pipWrap, doc)) {
      const rects = [
        pipWrap.getBoundingClientRect(),
        ...collectVisibleRects([...acRoot.querySelectorAll('.cp')], doc),
      ];
      const box = unionRects(rects, sw, sh);
      if (box) return { ...box, isBackgroundLike: false };
    }
    const acc = acRoot.querySelector(':scope > .acc');
    if (acc && isVisibleNode(acc, doc)) {
      const cs = doc.defaultView?.getComputedStyle(acc);
      const ar = acc.getBoundingClientRect();
      if (hasVisiblePaint(cs) && !isFullFrameRect(ar, sw, sh)) {
        const rects = [ar, ...collectVisibleRects([...acc.querySelectorAll('.pip'), ...acRoot.querySelectorAll('.cp')], doc)];
        const box = unionRects(rects, sw, sh);
        if (box) return { ...box, isBackgroundLike: false };
      }
      // Transparent / full-bleed .acc (BARE_ACC, paperKit, HUDs, etc.)
      const childRects = [...acc.children]
        .filter((ch) => !ch.classList.contains('gridbg') && !ch.classList.contains('ln') && !ch.classList.contains('tape') && !ch.classList.contains('dd'))
        .filter((ch) => isVisibleNode(ch, doc))
        .map((ch) => ch.getBoundingClientRect())
        .filter((r) => r.width > 1.5 && r.height > 1.5);
      const nonFull = childRects.filter((r) => !isFullFrameRect(r, sw, sh));
      const cpRects = collectVisibleRects([...acRoot.querySelectorAll('.cp')], doc);
      const box = unionRects([...(nonFull.length ? nonFull : childRects), ...cpRects], sw, sh);
      if (box) return { ...box, isBackgroundLike: false };
    }
  }

  // Standard, Title-pack, Editorial (`art-direction.mjs`), Mockup, Signature, Depth, and Effect scenes
  const cardEl = el.querySelector('[id$="-card"]');
  if (cardEl && isVisibleNode(cardEl, doc)) {
    const cs = doc.defaultView?.getComputedStyle(cardEl);
    const cr = cardEl.getBoundingClientRect();
    if (!isFullFrameRect(cr, sw, sh) || !hasVisiblePaint(cs)) {
      if (!isFullFrameRect(cr, sw, sh) && cr.width > 2 && cr.height > 2) {
        return { x: cr.left, y: cr.top, r: cr.right, b: cr.bottom, isFullCanvas: false, isBackgroundLike: false };
      }
      const kids = [...cardEl.children]
        .filter((ch) => !ch.classList.contains('bg') && !ch.classList.contains('sky') && isVisibleNode(ch, doc))
        .map((ch) => ch.getBoundingClientRect())
        .filter((r) => r.width > 1.5 && r.height > 1.5);
      const tightKids = kids.filter((r) => !isFullFrameRect(r, sw, sh));
      if (tightKids.length) {
        const box = unionRects(tightKids, sw, sh);
        if (box) return { ...box, isBackgroundLike: false };
      }
    }
    if (cr.width > 2 && cr.height > 2) {
      return { x: cr.left, y: cr.top, r: cr.right, b: cr.bottom, isFullCanvas: isFullFrameRect(cr, sw, sh), isBackgroundLike: false };
    }
  }

  const tightSel = [
    '[id$="-dev"]',
    '[id$="-h1"]',
    '[id$="-h2"]',
    '.window',
    '.paper',
    '.steps',
    '.message',
    '.tt-card',
    '.tt-frame',
    '.tt-box',
    '.ac-step-row',
    '.ac-slot-card',
    '.orb',
    '.accent',
    '.track',
    '.pip',
    '[id$="-wrap"] > svg',
    'canvas',
  ].join(',');
  const tightRects = collectVisibleRects([...el.querySelectorAll(tightSel)], doc);
  const tightNonFull = tightRects.filter((r) => !isFullFrameRect(r, sw, sh));
  if (tightNonFull.length) {
    const box = unionRects(tightNonFull, sw, sh);
    if (box) return { ...box, isBackgroundLike: false };
  }
  if (tightRects.length) {
    const box = unionRects(tightRects, sw, sh);
    if (box) return { ...box, isBackgroundLike: false };
  }

  // Generic transparent wrapper descent
  const wrap = el.querySelector('[id$="-wrap"]') || el.firstElementChild || el;
  const descendants = [...wrap.children]
    .filter((ch) => !ch.classList.contains('gridbg') && !ch.classList.contains('grain') && !ch.classList.contains('mat'))
    .filter((ch) => isVisibleNode(ch, doc))
    .map((ch) => ch.getBoundingClientRect())
    .filter((r) => r.width > 2 && r.height > 2);
  const nonFullDesc = descendants.filter((r) => !isFullFrameRect(r, sw, sh));
  const fallbackBox = unionRects(nonFullDesc.length ? nonFullDesc : descendants.length ? descendants : [el.getBoundingClientRect()], sw, sh);
  return fallbackBox ? { ...fallbackBox, isBackgroundLike: false } : null;
}

/**
 * Measure all currently visible `.ac-stage-layer` elements grouped by layerId.
 */
export function layerBoxesAt(doc, p = null, surfaceRect = null) {
  if (!doc) return [];
  const layerMap = new Map((p?.layers || []).map((l) => [l.id, l]));
  const grouped = new Map();
  const els = [...doc.querySelectorAll('.ac-stage-layer')];

  els.forEach((el, domOrder) => {
    if (el.style.display === 'none') return;
    const id = el.dataset.layerId;
    if (!id) return;
    const layer = layerMap.get(id) || null;
    const measured = measureLayerElement(doc, el, layer, surfaceRect);
    if (!measured) return;

    const root = doc.getElementById(el.dataset.scid);
    const zIndex = Number.isFinite(Number(el.dataset.zIndex))
      ? Number(el.dataset.zIndex)
      : Number(el.style.zIndex || 31);

    const prev = grouped.get(id);
    if (!prev) {
      grouped.set(id, {
        id,
        zIndex,
        domOrder,
        isFullCanvas: Boolean(measured.isFullCanvas),
        ...(measured.hitRects ? { hitRects: measured.hitRects } : {}),
        isBackgroundLike: Boolean(measured.isBackgroundLike),
        root,
        roots: root ? [root] : [],
        x: measured.x,
        y: measured.y,
        r: measured.r,
        b: measured.b,
      });
    } else {
      prev.x = Math.min(prev.x, measured.x);
      prev.y = Math.min(prev.y, measured.y);
      prev.r = Math.max(prev.r, measured.r);
      prev.b = Math.max(prev.b, measured.b);
      prev.zIndex = Math.max(prev.zIndex, zIndex);
      prev.domOrder = Math.max(prev.domOrder, domOrder);
      prev.isFullCanvas = prev.isFullCanvas && Boolean(measured.isFullCanvas);
      prev.isBackgroundLike = prev.isBackgroundLike && Boolean(measured.isBackgroundLike);
      if (root && !prev.roots.includes(root)) prev.roots.push(root);
    }
  });

  return [...grouped.values()];
}

export function toBoxPct(box, rect) {
  const w = Math.max(1, rect.width);
  const h = Math.max(1, rect.height);
  const left = Math.max(0, Math.min(w, box.x));
  const top = Math.max(0, Math.min(h, box.y));
  const right = Math.max(left + 4, Math.min(w, box.r));
  const bottom = Math.max(top + 4, Math.min(h, box.b));
  return {
    xPct: round1((left / w) * 100),
    yPct: round1((top / h) * 100),
    wPct: round1(((right - left) / w) * 100),
    hPct: round1(((bottom - top) / h) * 100),
  };
}

export function describeLayerHit(layer, T = (s) => s) {
  const pid = String(layer?.presetId || '');
  const props = layer?.props || {};
  const design = props.design || {};
  const acFields = props.ac?.fields || {};

  let targetKind = 'fx';
  let badge = T('特效圖層');
  let editableText = false;

  if (pid === 'kit-logo') {
    targetKind = 'logo';
    badge = T('標誌');
  } else if (pid === 'kit-background') {
    targetKind = 'background';
    badge = T('背景');
  } else if (pid === 'kit-cutout' || pid === 'kit-stickers') {
    targetKind = 'fx';
    badge = T('貼紙／圖形');
    editableText = pid === 'kit-cutout' && Boolean(design.title);
  } else if (/^kit-(?:window|paper|compare|prompt)$/.test(pid)) {
    targetKind = 'fx';
    badge = T('版式圖層');
    editableText = pid !== 'kit-window';
  } else if (
    /^kit-(?:title|script|ring|letters|arc|step|tag)$/.test(pid) ||
    Boolean(props.titleSpec) ||
    /^(mf-reels|A025|A028|A036|A050|A054)/i.test(pid) ||
    /title|標題/i.test(`${layer?.kind || ''} ${layer?.label || ''}`)
  ) {
    targetKind = 'title';
    badge = T('標題／字體');
    editableText = true;
  } else if (Boolean(props.mockup) || pid.startsWith('mockup-')) {
    targetKind = 'mockup';
    badge = T('3D 裝置');
  } else if (Boolean(props.atmosphere) || pid.startsWith('atmo-')) {
    targetKind = 'fx';
    badge = T('氛圍粒子');
  } else if (pid.startsWith('ac-')) {
    targetKind = 'fx';
    badge = T('動態組件');
    editableText = true;
  } else if (Array.isArray(props.items) && props.items.some(Boolean)) {
    editableText = true;
  }

  const snippetRaw =
    (pid.startsWith('kit-') ? design.title || design.sub : '') ||
    (pid.startsWith('ac-') ? acFields.title || acFields.sender || acFields.message || acFields.price || acFields.kicker : '') ||
    (Array.isArray(props.items) ? props.items.find((s) => typeof s === 'string' && s.trim()) : '') ||
    '';
  const snippet = String(snippetRaw || '').replace(/\s+/g, ' ').trim().slice(0, 18);
  const baseLabel = String(layer?.label || pid || badge).trim();
  const targetLabel =
    snippet && !baseLabel.includes(snippet) ? `${snippet} · ${baseLabel}` : baseLabel;

  return { targetKind, badge, targetLabel, editableText };
}

export function hitTargetsAt(doc, p, media, curSecs, x, y, surfaceRect, opts = {}) {
  const { includeNonSpatial = true, T = (s) => s, uiLang = () => 0 } = opts;
  if (!doc || !p || !surfaceRect?.width) return [];
  const hits = [];
  const seenKeys = new Set();
  const pushHit = (item) => {
    if (!item || seenKeys.has(item.key)) return;
    seenKeys.add(item.key);
    hits.push(item);
  };

  // 1. Visible captions (top visual layer, z-index 100)
  const cueEls = [...doc.querySelectorAll('.ac-cue-line')].filter((el) => !el.hidden);
  for (const el of cueEls) {
    const span = el.querySelector('span') || el;
    const r = span.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    if (x >= r.left - 8 && x <= r.right + 8 && y >= r.top - 8 && y <= r.bottom + 8) {
      const cueId = el.dataset.cueId || '';
      const cueObj = (p.captionCues || []).find((c) => c.id === cueId);
      const txt = (cueObj?.text || el.textContent || '').trim().slice(0, 22);
      const st = Number(cueObj?.start ?? el.dataset.in ?? curSecs);
      const en = Number(cueObj?.end ?? el.dataset.out ?? st + 1.5);
      pushHit({
        key: `caption:${cueId || txt}`,
        targetKind: 'caption',
        targetId: cueId,
        badge: T('字幕'),
        targetLabel: txt ? `“${txt}”` : T('目前字幕'),
        rangeStart: round2(st),
        rangeEnd: round2(en),
        box: { x: r.left, y: r.top, r: r.right, b: r.bottom },
        boxPct: toBoxPct({ x: r.left, y: r.top, r: r.right, b: r.bottom }, surfaceRect),
        editableText: cueId && cueId !== '__project_caption__',
        locked: Boolean(p.trackStates?.T?.locked),
        isFullCanvas: false,
        isBackgroundLike: false,
        hitPriority: 100,
      });
    }
  }

  // 2. Active FX / Brand / Title / 3D Mockup layers in true visual z-order
  const layerBoxes = layerBoxesAt(doc, p, surfaceRect);
  for (const lb of layerBoxes) {
    const layer = (p.layers || []).find((l) => l.id === lb.id);
    if (!layer) continue;
    const isAtmo = Boolean(layer.props?.atmosphere) || String(layer.presetId || '').startsWith('atmo-');
    const pad = lb.isFullCanvas || isAtmo ? 0 : 8;
    const inRect = (r) => x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
    const hitInside = lb.hitRects ? lb.hitRects.some(inRect) : isAtmo || (x >= lb.x - pad && x <= lb.r + pad && y >= lb.y - pad && y <= lb.b + pad);
    if (!hitInside) continue;

    const info = describeLayerHit(layer, T);
    const box = isAtmo
      ? { x: 4, y: 4, r: surfaceRect.width - 4, b: surfaceRect.height - 4 }
      : { x: lb.x, y: lb.y, r: lb.r, b: lb.b };
    const st = Number(layer.start) || 0;
    const en = st + Math.max(0.2, Number(layer.duration) || 3);
    const locked = Boolean(layer.locked || p.trackStates?.[layer.track || 'FX']?.locked);
    const priority = lb.isBackgroundLike
      ? (layer.presetId === 'kit-background' ? 0 : 0.5) + lb.domOrder * 0.001
      : lb.zIndex + lb.domOrder * 0.001;

    pushHit({
      key: `layer:${layer.id}`,
      targetKind: info.targetKind,
      targetId: layer.id,
      layerId: layer.id,
      badge: info.badge,
      targetLabel: info.targetLabel,
      rangeStart: round2(st),
      rangeEnd: round2(en),
      box,
      boxPct: toBoxPct(box, surfaceRect),
      editableText: info.editableText,
      locked,
      isFullCanvas: lb.isFullCanvas,
      isBackgroundLike: lb.isBackgroundLike,
      hitPriority: priority,
    });
  }

  // 2b. Active FL filter/grade layers: full-canvas, lowest priority so a plain click still picks the clip,
  // but they appear in the overlap picker and are selectable from the canvas.
  for (const l of (p.layers || [])) {
    if (l.kind !== 'filter' || l.hidden || p.trackStates?.FL?.hidden) continue;
    const st = Number(l.start) || 0;
    const en = st + Math.max(0.05, Number(l.duration) || 0);
    if (curSecs < st - 0.02 || curSecs > en + 0.02) continue;
    const fb = { x: 3, y: 3, r: surfaceRect.width - 3, b: surfaceRect.height - 3 };
    pushHit({
      key: `layer:${l.id}`,
      targetKind: 'filter',
      targetId: l.id,
      layerId: l.id,
      badge: T('調色'),
      targetLabel: l.label || T('濾鏡調色層'),
      rangeStart: round2(st),
      rangeEnd: round2(en),
      box: fb,
      boxPct: toBoxPct(fb, surfaceRect),
      editableText: false,
      locked: Boolean(l.locked || p.trackStates?.FL?.locked),
      isFullCanvas: true,
      isBackgroundLike: true,
      hitPriority: -1,
    });
  }

  // 3. Active clips, transitions, and filters at curSecs
  const entries = placement(p)
    .filter((e) => !e.clip.hidden && !p.trackStates?.[`V${e.track}`]?.hidden)
    .filter((e) => curSecs >= e.at - 0.04 && curSecs <= e.at + e.duration + 0.04)
    .sort((a, b) => b.track - a.track || b.idx - a.idx);

  const fullBox = { x: 3, y: 3, r: surfaceRect.width - 3, b: surfaceRect.height - 3 };

  if (includeNonSpatial) {
    for (const e of entries) {
      const trId = e.clip.packSeam?.id || e.clip.transition || p.transition || 'cut';
      if (trId && trId !== 'cut') {
        const distStart = Math.abs(curSecs - e.at);
        const distEnd = Math.abs(curSecs - (e.at + e.duration));
        if (distStart <= 0.65 || distEnd <= 0.65) {
          const seamSec = distStart <= distEnd ? e.at : e.at + e.duration;
          const trMeta = igTransitions.find((t) => t.id === trId);
          const trLabel = e.clip.packSeam?.label || trMeta?.labels?.[uiLang()] || trMeta?.labels?.[0] || trId;
          pushHit({
            key: `transition:${e.idx}`,
            targetKind: 'transition',
            targetId: trId,
            clipIndex: e.idx,
            badge: T('轉場'),
            targetLabel: `${trLabel} (#${e.idx + 1})`,
            rangeStart: round2(Math.max(0, seamSec - 0.45)),
            rangeEnd: round2(seamSec + 0.45),
            box: fullBox,
            boxPct: toBoxPct(fullBox, surfaceRect),
            locked: false,
            isFullCanvas: true,
            isBackgroundLike: true,
            hitPriority: e.track + 0.4 + e.idx * 0.001,
          });
        }
      }
    }
  }

  for (const e of entries) {
    const vidEl = doc.getElementById(`v-${e.idx}`);
    const vr = vidEl && vidEl.style.display !== 'none' ? vidEl.getBoundingClientRect() : null;
    const vbox = vr && vr.width > 4 ? visibleBox(vidEl) : fullBox;
    if (x < vbox.x - 4 || x > vbox.r + 4 || y < vbox.y - 4 || y > vbox.b + 4) continue;

    if (includeNonSpatial) {
      const fltId = e.clip.filter && e.clip.filter !== 'none' ? e.clip.filter : '';
      const lookId = (e.clip.look || p.look || 'clean') !== 'clean' ? (e.clip.look || p.look) : '';
      const gradeLabel = e.clip.gradeLabel || '';
      if (fltId || lookId || gradeLabel) {
        const fltLabel =
          gradeLabel ||
          igFilters.find((f) => f.id === fltId)?.labels?.[uiLang()] ||
          igFilters.find((f) => f.id === fltId)?.labels?.[0] ||
          fltId ||
          lookId;
        pushHit({
          key: `filter:${e.idx}`,
          targetKind: 'filter',
          targetId: fltId || lookId || gradeLabel,
          clipIndex: e.idx,
          badge: T('濾鏡'),
          targetLabel: uiLang() ? `${fltLabel} (Clip #${e.idx + 1})` : `${fltLabel}（片段 #${e.idx + 1}）`,
          rangeStart: round2(e.at),
          rangeEnd: round2(e.at + e.duration),
          box: vbox,
          boxPct: toBoxPct(vbox, surfaceRect),
          locked: false,
          isFullCanvas: true,
          isBackgroundLike: true,
          hitPriority: e.track + 0.3 + e.idx * 0.001,
        });
      }
    }

    const assetName = (media || []).find((m) => m.id === e.clip.id)?.name || e.clip.id;
    pushHit({
      key: `clip:${e.idx}`,
      targetKind: 'clip',
      targetId: e.clip.id,
      clipIndex: e.idx,
      badge: T('主畫面'),
      targetLabel: uiLang() ? `Clip #${e.idx + 1} (${assetName})` : `片段 #${e.idx + 1}（${assetName}）`,
      rangeStart: round2(e.at),
      rangeEnd: round2(e.at + e.duration),
      box: vbox,
      boxPct: toBoxPct(vbox, surfaceRect),
      locked: Boolean(p.trackStates?.[`V${e.track}`]?.locked),
      isFullCanvas: false,
      isBackgroundLike: false,
      hitPriority: e.track + e.idx * 0.001,
    });
  }

  // Sort strictly descending by true visual z-order
  hits.sort((a, b) => (b.hitPriority ?? 0) - (a.hitPriority ?? 0));
  return hits;
}

function handlePoints(handle, box, altKey) {
  const cx = (box.x + box.r) / 2;
  const cy = (box.y + box.b) / 2;
  const hx = handle.includes('l') ? box.x : handle.includes('r') ? box.r : cx;
  const hy = handle.includes('t') ? box.y : handle.includes('b') ? box.b : cy;
  const ax = altKey ? cx : handle.includes('l') ? box.r : handle.includes('r') ? box.x : cx;
  const ay = altKey ? cy : handle.includes('t') ? box.b : handle.includes('b') ? box.y : cy;
  return { H0: { x: hx, y: hy }, A0: { x: ax, y: ay }, cx, cy };
}

/**
 * Compute anchored layer resize with optional non-proportional stretch.
 * Corners: default keeps aspect ratio locked; hold Shift for free non-proportional scale.
 * Edges (l/r/t/b): default stretches single axis; hold Shift for proportional scale.
 * Alt scales from the element's own center instead of the opposite anchor.
 */
export function computeLayerResize({ handle, pointer, box, stageW, stageH, layer, shiftKey, altKey }) {
  const sw = Math.max(1, stageW);
  const sh = Math.max(1, stageH);
  const x0 = Number(layer?.x ?? 0);
  const y0 = Number(layer?.y ?? 0);
  const s0 = Number(layer?.scale ?? 1) || 1;
  const sx0 = clamp(Number.isFinite(Number(layer?.scaleX)) ? layer.scaleX : s0, 0.1, 6, 1);
  const sy0 = clamp(Number.isFinite(Number(layer?.scaleY)) ? layer.scaleY : s0, 0.1, 6, 1);
  const r0 = Number(layer?.rotate ?? 0) || 0;

  const { H0, A0 } = handlePoints(handle, box, altKey);
  const isEdgeX = handle === 'l' || handle === 'r';
  const isEdgeY = handle === 't' || handle === 'b';
  const isCorner = !isEdgeX && !isEdgeY;
  const proportional = isCorner ? !shiftKey : Boolean(shiftKey);

  let rx = 1;
  let ry = 1;

  if (proportional) {
    const vx0 = H0.x - A0.x;
    const vy0 = H0.y - A0.y;
    const denom = Math.max(16, vx0 * vx0 + vy0 * vy0);
    const dot = (pointer.x - A0.x) * vx0 + (pointer.y - A0.y) * vy0;
    const k = clamp(dot / denom, 0.08, 12, 1);
    rx = k;
    ry = k;
  } else if (isCorner) {
    const d0 = rot2D(H0.x - A0.x, H0.y - A0.y, -r0);
    const d1 = rot2D(pointer.x - A0.x, pointer.y - A0.y, -r0);
    rx = Math.abs(d0.x) > 8 ? clamp(d1.x / d0.x, 0.08, 12, 1) : 1;
    ry = Math.abs(d0.y) > 8 ? clamp(d1.y / d0.y, 0.08, 12, 1) : 1;
  } else {
    const vx0 = H0.x - A0.x;
    const vy0 = H0.y - A0.y;
    const denom = Math.max(16, vx0 * vx0 + vy0 * vy0);
    const k = clamp(((pointer.x - A0.x) * vx0 + (pointer.y - A0.y) * vy0) / denom, 0.08, 12, 1);
    const rad = (r0 * Math.PI) / 180;
    const cosR = Math.abs(Math.cos(rad));
    const sinR = Math.abs(Math.sin(rad));
    const stretchLocalX = isEdgeX ? cosR >= sinR : sinR > cosR;
    if (stretchLocalX) rx = k;
    else ry = k;
  }

  let sx1 = clamp(sx0 * rx, 0.1, 6, sx0);
  let sy1 = clamp(sy0 * ry, 0.1, 6, sy0);
  if (proportional && Math.abs(sx0 - sy0) < 0.005) {
    const u = clamp(s0 * rx, 0.1, 6, s0);
    sx1 = u;
    sy1 = u;
  }
  const actualRx = sx1 / sx0;
  const actualRy = sy1 / sy0;

  // Keep anchor A0 fixed under transform-origin 50% 50%
  const Ox = sw / 2;
  const Oy = sh / 2;
  const tx0 = (x0 / 100) * sw;
  const ty0 = (y0 / 100) * sh;
  const localA = rot2D(A0.x - (Ox + tx0), A0.y - (Oy + ty0), -r0);
  const deltaT = rot2D((1 - actualRx) * localA.x, (1 - actualRy) * localA.y, r0);
  const x1 = clamp(((tx0 + deltaT.x) / sw) * 100, -250, 250, x0);
  const y1 = clamp(((ty0 + deltaT.y) / sh) * 100, -250, 250, y0);

  const uniform = Math.abs(sx1 - sy1) < 0.005;
  const scaleOut = round2(uniform ? sx1 : (sx1 + sy1) / 2);

  return {
    x: round1(x1),
    y: round1(y1),
    scale: scaleOut,
    scaleX: uniform ? undefined : round2(sx1),
    scaleY: uniform ? undefined : round2(sy1),
    freeAspect: !uniform,
    hudText: uniform ? `${Math.round(scaleOut * 100)}%` : `${Math.round(sx1 * 100)}% × ${Math.round(sy1 * 100)}%`,
  };
}

/**
 * Rotate layer smoothly around its own visual center instead of the canvas center.
 */
export function computeLayerRotate({ pointer, center, startAngle, stageW, stageH, layer, shiftKey }) {
  const sw = Math.max(1, stageW);
  const sh = Math.max(1, stageH);
  const x0 = Number(layer?.x ?? 0);
  const y0 = Number(layer?.y ?? 0);
  const r0 = Number(layer?.rotate ?? 0) || 0;

  const ang = Math.atan2(pointer.y - center.y, pointer.x - center.x);
  let nextRot = r0 + ((ang - startAngle) * 180) / Math.PI;
  if (shiftKey) nextRot = Math.round(nextRot / 15) * 15;
  while (nextRot > 180) nextRot -= 360;
  while (nextRot < -180) nextRot += 360;
  nextRot = clamp(round1(nextRot), -180, 180, r0);

  const Ox = sw / 2;
  const Oy = sh / 2;
  const tx0 = (x0 / 100) * sw;
  const ty0 = (y0 / 100) * sh;
  const vc = { x: center.x - (Ox + tx0), y: center.y - (Oy + ty0) };
  const rotVc = rot2D(vc.x, vc.y, nextRot - r0);
  const tx1 = tx0 + vc.x - rotVc.x;
  const ty1 = ty0 + vc.y - rotVc.y;

  return {
    x: clamp(round1((tx1 / sw) * 100), -250, 250, x0),
    y: clamp(round1((ty1 / sh) * 100), -250, 250, y0),
    rotate: nextRot,
    hudText: `${Math.round(nextRot)}°`,
  };
}

/**
 * Compute anchored video clip zoom / free-aspect stretch + pan compensation.
 */
export function computeClipResize({ handle, pointer, box, stageW, stageH, clip, shiftKey, altKey }) {
  const sw = Math.max(1, stageW);
  const sh = Math.max(1, stageH);
  const tr = clipTransform(clip || {});
  // 裁剪過嘅片：錨點用見到嘅框，位置補償用成張原片嘅中心
  const { H0, A0 } = handlePoints(handle, box, altKey), mid = box.full || box, cx = (mid.x + mid.r) / 2, cy = (mid.y + mid.b) / 2;
  const isEdgeX = handle === 'l' || handle === 'r';
  const isEdgeY = handle === 't' || handle === 'b';
  const isCorner = !isEdgeX && !isEdgeY;
  const proportional = isCorner ? !shiftKey : Boolean(shiftKey);

  let rx = 1;
  let ry = 1;
  let nextZoom = tr.zoom;
  let nextSx = tr.scaleX;
  let nextSy = tr.scaleY;

  if (proportional) {
    const vx0 = H0.x - A0.x;
    const vy0 = H0.y - A0.y;
    const denom = Math.max(16, vx0 * vx0 + vy0 * vy0);
    const k = clamp(((pointer.x - A0.x) * vx0 + (pointer.y - A0.y) * vy0) / denom, 0.1, 10, 1);
    nextZoom = clamp(round2(tr.zoom * k), 0.1, 5, tr.zoom);
    rx = nextZoom / tr.zoom;
    ry = rx;
  } else if (isCorner) {
    const d0 = rot2D(H0.x - A0.x, H0.y - A0.y, -tr.rotate);
    const d1 = rot2D(pointer.x - A0.x, pointer.y - A0.y, -tr.rotate);
    const kx = Math.abs(d0.x) > 8 ? clamp(d1.x / d0.x, 0.1, 10, 1) : 1;
    const ky = Math.abs(d0.y) > 8 ? clamp(d1.y / d0.y, 0.1, 10, 1) : 1;
    nextSx = clamp(round2(tr.scaleX * kx), 0.1, 5, tr.scaleX);
    nextSy = clamp(round2(tr.scaleY * ky), 0.1, 5, tr.scaleY);
    rx = nextSx / tr.scaleX;
    ry = nextSy / tr.scaleY;
  } else {
    const vx0 = H0.x - A0.x;
    const vy0 = H0.y - A0.y;
    const denom = Math.max(16, vx0 * vx0 + vy0 * vy0);
    const k = clamp(((pointer.x - A0.x) * vx0 + (pointer.y - A0.y) * vy0) / denom, 0.1, 10, 1);
    const rad = (tr.rotate * Math.PI) / 180;
    const stretchLocalX = isEdgeX ? Math.abs(Math.cos(rad)) >= Math.abs(Math.sin(rad)) : Math.abs(Math.sin(rad)) > Math.abs(Math.cos(rad));
    if (stretchLocalX) {
      nextSx = clamp(round2(tr.scaleX * k), 0.1, 5, tr.scaleX);
      rx = nextSx / tr.scaleX;
    } else {
      nextSy = clamp(round2(tr.scaleY * k), 0.1, 5, tr.scaleY);
      ry = nextSy / tr.scaleY;
    }
  }

  // Compensate clip center so anchor A0 remains pinned
  const relC = rot2D(cx - A0.x, cy - A0.y, -tr.rotate);
  const scaledC = rot2D(relC.x * rx, relC.y * ry, tr.rotate);
  const nextCx = A0.x + scaledC.x;
  const nextCy = A0.y + scaledC.y;

  const panX = clamp(round1((nextCx / sw - 0.5) * 100), -200, 200, tr.panX);
  const panY = clamp(round1((nextCy / sh - 0.5) * 100), -200, 200, tr.panY);

  const uniform = Math.abs(nextSx - nextSy) < 0.005;
  const hudText = uniform
    ? `${Math.round(nextZoom * nextSx * 100)}%`
    : `${Math.round(nextZoom * nextSx * 100)}% × ${Math.round(nextZoom * nextSy * 100)}%`;

  return {
    panX,
    panY,
    zoom: nextZoom,
    scaleX: nextSx,
    scaleY: nextSy,
    hudText,
  };
}

/**
 * Snap visual bounding-box center to stage center when dragging within threshold.
 */
export function snapVisualCenter({ box, dx, dy, stageW, stageH, altKey, thresholdPx = 6 }) {
  if (altKey || !box) return { dx, dy, snapX: false, snapY: false };
  const cx = (box.x + box.r) / 2;
  const cy = (box.y + box.b) / 2;
  const targetX = stageW / 2;
  const targetY = stageH / 2;
  const snapX = Math.abs(cx + dx - targetX) <= thresholdPx;
  const snapY = Math.abs(cy + dy - targetY) <= thresholdPx;
  return {
    dx: snapX ? targetX - cx : dx,
    dy: snapY ? targetY - cy : dy,
    snapX,
    snapY,
  };
}

/**
 * Compute updated (x, y) translation so changing scale/scaleX/scaleY/rotate keeps
 * the layer's visual center pinned in place on the canvas (prevents off-center
 * elements such as top-left logos from jumping off-screen).
 */
export function recenterLayerPatch({ doc, stageRect, layer, nextScale, nextScaleX, nextScaleY, nextRotate }) {
  const s0 = Number(layer?.scale ?? 1) || 1;
  const sx0 = clamp(Number.isFinite(Number(layer?.scaleX)) ? layer.scaleX : s0, 0.1, 6, 1);
  const sy0 = clamp(Number.isFinite(Number(layer?.scaleY)) ? layer.scaleY : s0, 0.1, 6, 1);
  const r0 = Number(layer?.rotate ?? 0) || 0;
  const x0 = Number(layer?.x ?? 0) || 0;
  const y0 = Number(layer?.y ?? 0) || 0;

  const s1 = clamp(nextScale ?? s0, 0.1, 6, s0);
  const sx1 = clamp(nextScaleX === undefined ? s1 : nextScaleX, 0.1, 6, s1);
  const sy1 = clamp(nextScaleY === undefined ? s1 : nextScaleY, 0.1, 6, s1);
  const r1 = clamp(nextRotate ?? r0, -180, 180, r0);

  if (!doc || !stageRect?.width || !stageRect?.height) {
    return { x: x0, y: y0, scale: round2(s1), scaleX: nextScaleX, scaleY: nextScaleY, rotate: round1(r1) };
  }
  const box = layerBoxesAt(doc, { layers: [layer] }, stageRect).find((n) => n.id === layer.id);
  if (!box) {
    return { x: x0, y: y0, scale: round2(s1), scaleX: nextScaleX, scaleY: nextScaleY, rotate: round1(r1) };
  }

  const sw = stageRect.width;
  const sh = stageRect.height;
  const Ox = sw / 2;
  const Oy = sh / 2;
  const C = { x: (box.x + box.r) / 2, y: (box.y + box.b) / 2 };
  const tx0 = (x0 / 100) * sw;
  const ty0 = (y0 / 100) * sh;
  const localC = rot2D(C.x - (Ox + tx0), C.y - (Oy + ty0), -r0);
  const uC = { x: localC.x / sx0, y: localC.y / sy0 };
  const movedC = rot2D(sx1 * uC.x, sy1 * uC.y, r1);
  const tx1 = C.x - Ox - movedC.x;
  const ty1 = C.y - Oy - movedC.y;

  return {
    x: clamp(round1((tx1 / sw) * 100), -250, 250, x0),
    y: clamp(round1((ty1 / sh) * 100), -250, 250, y0),
    scale: round2(s1),
    scaleX: nextScaleX,
    scaleY: nextScaleY,
    rotate: round1(r1),
  };
}

export function buildClipCss(clip, mediaRatio, canvasRatio) {
  return clipStyle(clip, mediaRatio, canvasRatio);
}
