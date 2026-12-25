// 俾 AI 睇畫面：用無頭瀏覽器開返編輯器同一個舞台，影低某一秒，同時量度每個元素嘅位置。
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = path.dirname(fileURLToPath(import.meta.url));
let queue = Promise.resolve();

// 百分比格線：AI 對住數字就知四隻角應該放邊
const gridSvg = () => {
  let s = '';
  for (let i = 10; i < 100; i += 10) s += `<path d="M${i} 0V100M0 ${i}H100" stroke="#000" stroke-opacity=".45" stroke-width="3" vector-effect="non-scaling-stroke"/><path d="M${i} 0V100M0 ${i}H100" stroke="#fff" stroke-opacity="${i === 50 ? 0.95 : 0.6}" stroke-width="1" vector-effect="non-scaling-stroke"/>`;
  const tag = (x, y, n) => `<b style="position:absolute;left:${x}%;top:${y}%;transform:translate(-50%,-50%);font:700 13px/1 monospace;color:#fff;background:rgba(0,0,0,.72);padding:2px 3px">${n}</b>`;
  let t = ''; for (let i = 10; i < 100; i += 10) t += tag(i, 1.6, i) + tag(2.6, i, i);
  return `<div id="ai-grid" style="position:fixed;inset:0;z-index:99999;pointer-events:none"><svg viewBox="0 0 100 100" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%">${s}</svg>${t}</div>`;
};

export function captureStage(opts) {
  const job = queue.then(() => capture(opts));
  queue = job.catch(() => {});
  return job;
}
async function capture({ html, p, base, browserPath, time, w, h, grid = false, picture = true, maxEdge = 1280 }) {
  if (!browserPath) throw Object.assign(Error('找不到 Chrome、Edge 或 Chromium，暫時不能看畫面'), { public: true });
  const { chromium } = await import('playwright-core'), k = Math.min(1, maxEdge / Math.max(w, h)), vw = Math.round(w * k), vh = Math.round(h * k);
  const browser = await chromium.launch({ executablePath: browserPath, args: ['--mute-audio', ...(process.platform === 'linux' ? ['--no-sandbox'] : [])] });
  try {
    const page = await browser.newPage({ viewport: { width: vw, height: vh } });
    page.setDefaultTimeout(20000);
    // 只准讀本機工作台，唔會去外面任何網址
    await page.route('**/*', async (route) => {
      const u = new URL(route.request().url());
      if (u.origin !== base) return /^(data|blob):$/.test(u.protocol) ? route.continue() : route.abort();
      if (u.pathname === '/__ai_stage') return route.fulfill({ body: html, contentType: 'text/html; charset=utf-8' });
      if (u.pathname.startsWith('/__ai_src/')) {
        const f = path.resolve(SRC, '.' + u.pathname.slice('/__ai_src'.length));
        if (!f.startsWith(SRC + path.sep) || !f.endsWith('.mjs')) return route.abort();
        return route.fulfill({ body: await fs.readFile(f), contentType: 'text/javascript; charset=utf-8' });
      }
      return route.continue();
    });
    await page.goto(`${base}/__ai_stage`, { waitUntil: 'load' });
    await page.evaluate(async (t) => {
      const soon = (ms) => new Promise((r) => setTimeout(r, ms));
      window.__alterStage.seek(t);
      await Promise.race([document.fonts.ready, soon(6000)]);
      for (let i = 0; i < 60; i++) { const v = [...document.querySelectorAll('video.ac-stage-vid')].filter((x) => x.style.display !== 'none'); if (v.every((x) => x.readyState >= 2 && !x.seeking)) break; await soon(100); }
      await Promise.race([Promise.all([...document.images].filter((x) => !x.hidden).map((x) => x.decode().catch(() => {}))), soon(6000)]);
      window.__alterStage.seek(t); await soon(250);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    }, time);
    const items = await page.evaluate(async ({ p, t }) => {
      const G = await import('/__ai_src/canvas-geometry.mjs'), { visibleBox } = await import('/__ai_src/crop.mjs'), W = innerWidth, H = innerHeight, r1 = (n) => Math.round(n * 10) / 10, out = [];
      const pct = (x, y, r, b) => [r1((x / W) * 100), r1((y / H) * 100), r1(((r - x) / W) * 100), r1(((b - y) / H) * 100)];
      for (const l of p.layers || []) {
        if (['sfx', 'filter'].includes(l.kind) || t < l.start || t > l.start + l.duration) continue;
        const el = [...document.querySelectorAll('.ac-stage-layer')].find((e) => e.dataset.layerId === l.id && e.style.display !== 'none'), m = el && G.measureLayerElement(document, el, l, { width: W, height: H });
        if (m) out.push({ layerId: l.id, label: l.label, presetId: l.presetId, box: pct(m.x, m.y, m.r, m.b), ...(l.pin?.on !== false && l.pin?.q ? { corners: l.pin.q } : {}) });
      }
      for (const v of document.querySelectorAll('[data-clip-idx]')) {
        if (v.style.display === 'none' || v.hidden) continue;
        const i = Number(v.dataset.clipIdx), c = p.clips[i] || {}, k = visibleBox(v), b = { left: k.x, top: k.y, right: k.r, bottom: k.b };
        out.push({ clipIndex: i, mediaId: c.id, box: pct(Math.max(0, b.left), Math.max(0, b.top), Math.min(W, b.right), Math.min(H, b.bottom)), ...(c.pin?.on !== false && c.pin?.q ? { corners: c.pin.q } : {}) });
      }
      return out;
    }, { p: { layers: p.layers || [], clips: p.clips || [] }, t: time });
    if (grid) await page.evaluate((g) => document.body.insertAdjacentHTML('beforeend', g), gridSvg());
    const image = picture ? (await page.screenshot({ type: 'jpeg', quality: 82 })).toString('base64') : '';
    return { items, image, width: vw, height: vh };
  } finally { await browser.close().catch(() => {}); }
}
