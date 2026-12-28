export function captureStageAnnotationThumb({
  iframe,
  surfaceRect,
  canvasAspect = [540, 960],
  targetBoxPct = null,
  xPct = 50,
  yPct = 50,
}) {
  const doc = iframe?.currentDocument || iframe?.contentDocument;
  const cw = Math.max(1, Number(canvasAspect?.[0]) || 540);
  const ch = Math.max(1, Number(canvasAspect?.[1]) || 960);
  const maxEdge = 380;
  const scale = maxEdge / Math.max(cw, ch);
  const outW = Math.max(96, Math.round(cw * scale));
  const outH = Math.max(96, Math.round(ch * scale));

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { dataUrl: '', hadVideoFrame: false };

  ctx.fillStyle = '#090a11';
  ctx.fillRect(0, 0, outW, outH);

  const surfW = Math.max(1, surfaceRect?.width || outW);
  const surfH = Math.max(1, surfaceRect?.height || outH);
  const sx = outW / surfW;
  const sy = outH / surfH;

  let hadVideoFrame = false;

  if (doc) {
    // 1. Draw visible stage video clips preserving crop & CSS filters
    const vids = [...doc.querySelectorAll('.ac-stage-vid')]
      .filter((v) => v.style.display !== 'none')
      .sort((a, b) => (Number(a.style.zIndex) || 0) - (Number(b.style.zIndex) || 0));

    for (const v of vids) {
      if (v.readyState < 2 || !v.videoWidth || !v.videoHeight) continue;
      const vr = v.getBoundingClientRect();
      if (vr.width < 2 || vr.height < 2) continue;
      const cs = doc.defaultView?.getComputedStyle(v);
      const opacity = cs ? Math.max(0, Math.min(1, Number(cs.opacity) || 1)) : 1;
      if (opacity <= 0.01) continue;

      const dw = vr.width * sx;
      const dh = vr.height * sy;
      const dx = vr.left * sx;
      const dy = vr.top * sy;
      const vw = v.videoWidth;
      const vh = v.videoHeight;

      ctx.save();
      ctx.globalAlpha = opacity;
      if (cs?.filter && cs.filter !== 'none') {
        ctx.filter = cs.filter;
      }
      ctx.beginPath();
      ctx.rect(dx, dy, dw, dh);
      ctx.clip();

      const fit = cs?.objectFit || 'cover';
      if (fit === 'contain') {
        const k = Math.min(dw / vw, dh / vh);
        const rw = vw * k;
        const rh = vh * k;
        ctx.drawImage(v, 0, 0, vw, vh, dx + (dw - rw) / 2, dy + (dh - rh) / 2, rw, rh);
      } else {
        const k = Math.max(dw / vw, dh / vh);
        const sw = dw / k;
        const sh = dh / k;
        const srcX = Math.max(0, (vw - sw) / 2);
        const srcY = Math.max(0, (vh - sh) / 2);
        ctx.drawImage(v, srcX, srcY, sw, sh, dx, dy, dw, dh);
      }
      ctx.restore();
      hadVideoFrame = true;
    }

    // 2. Draw visible overlay layers (images, canvases, title cards & text blocks)
    const layers = [...doc.querySelectorAll('.ac-stage-layer')].filter((el) => el.style.display !== 'none');
    for (const layerEl of layers) {
      const imgs = [...layerEl.querySelectorAll('img, canvas')];
      for (const m of imgs) {
        const r = m.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) continue;
        try {
          ctx.drawImage(m, r.left * sx, r.top * sy, r.width * sx, r.height * sy);
        } catch {}
      }

      const cards = [...layerEl.querySelectorAll('.tt-card,.tt-frame,.tt-box,.ac-step-row,.ac-slot-card,[id$="-card"]')];
      for (const card of cards) {
        const cs = doc.defaultView?.getComputedStyle(card);
        if (!cs || Number(cs.opacity) <= 0.05 || cs.visibility === 'hidden') continue;
        const r = card.getBoundingClientRect();
        if (r.width < 4 || r.height < 4) continue;
        ctx.save();
        ctx.fillStyle = cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' ? cs.backgroundColor : 'rgba(15, 23, 42, 0.78)';
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(r.left * sx, r.top * sy, r.width * sx, r.height * sy, 6);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      const textEls = [...layerEl.querySelectorAll('[id$="-h1"],[id$="-h2"],.ac-step-row,h1,h2,h3,p,span')].filter((n) => {
        if (n.children.length > 0) return false;
        const txt = (n.innerText || n.textContent || '').trim();
        return txt.length > 0;
      });
      const drawnTxt = new Set();
      for (const node of textEls) {
        const cs = doc.defaultView?.getComputedStyle(node);
        if (!cs || Number(cs.opacity) <= 0.05 || cs.visibility === 'hidden') continue;
        const r = node.getBoundingClientRect();
        if (r.width < 4 || r.height < 4) continue;
        const txt = (node.innerText || node.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 28);
        const key = `${txt}@${Math.round(r.top)}`;
        if (!txt || drawnTxt.has(key)) continue;
        drawnTxt.add(key);
        ctx.save();
        const fontPx = Math.max(9, Math.min(20, (parseFloat(cs.fontSize) || 14) * sy));
        ctx.font = `700 ${fontPx.toFixed(1)}px "PingFang TC", Inter, sans-serif`;
        ctx.fillStyle = cs.color || '#ffffff';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(0,0,0,0.65)';
        ctx.shadowBlur = 4;
        ctx.fillText(txt, Math.max(6, r.left * sx + 4), (r.top + r.height / 2) * sy, Math.max(24, r.width * sx - 4));
        ctx.restore();
      }
    }

    // 3. Draw visible captions
    const cues = [...doc.querySelectorAll('.ac-cue-line')].filter((el) => !el.hidden);
    for (const cue of cues) {
      const span = cue.querySelector('span') || cue;
      const r = span.getBoundingClientRect();
      const txt = (span.innerText || span.textContent || '').trim().slice(0, 30);
      if (!txt || r.width < 4 || r.height < 4) continue;
      ctx.save();
      ctx.fillStyle = 'rgba(12, 14, 22, 0.85)';
      ctx.beginPath();
      ctx.roundRect(r.left * sx, r.top * sy, r.width * sx, r.height * sy, 5);
      ctx.fill();
      ctx.font = `700 ${Math.max(10, Math.min(18, r.height * sy * 0.56)).toFixed(1)}px "PingFang TC", Inter, sans-serif`;
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, (r.left + r.width / 2) * sx, (r.top + r.height / 2) * sy, Math.max(40, r.width * sx - 8));
      ctx.restore();
    }
  }

  // 4. Draw crisp highlight box + pin dot for the annotated element
  if (targetBoxPct && Number.isFinite(targetBoxPct.wPct)) {
    const bx = (targetBoxPct.xPct / 100) * outW;
    const by = (targetBoxPct.yPct / 100) * outH;
    const bw = Math.max(18, (targetBoxPct.wPct / 100) * outW);
    const bh = Math.max(14, (targetBoxPct.hPct / 100) * outH);
    ctx.save();
    ctx.fillStyle = 'rgba(79, 70, 229, 0.14)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(bx, by, bw, bh);
    ctx.strokeStyle = '#4f46e5';
    ctx.setLineDash([5, 3]);
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, bw, bh);
    ctx.restore();
  }

  const px = (Math.max(4, Math.min(96, xPct)) / 100) * outW;
  const py = (Math.max(4, Math.min(96, yPct)) / 100) * outH;
  ctx.save();
  ctx.fillStyle = '#4f46e5';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(px, py, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  try {
    return { dataUrl: canvas.toDataURL('image/jpeg', 0.86), hadVideoFrame };
  } catch {
    return { dataUrl: '', hadVideoFrame };
  }
}
