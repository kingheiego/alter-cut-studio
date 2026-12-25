// 改字、改色、拖部件：舞台其他嘢一字不差嗰陣，只換有變嗰幾個效果圖層，唔使重開成個舞台。
// 唔肯定就回傳 null，由後面重建一個新舞台頂上。
import { typeCSS, facesIn } from './creative-fonts.mjs';

const FACE = /@font-face\s*\{[^}]*\}/g;
const LIVE = /<(video|canvas|iframe|audio)\b/i; // 有自己播放狀態嘅嘢唔好中途換
const inner = (html) => html.slice(html.indexOf('>') + 1, html.lastIndexOf('</div>'));
const scOf = (html) => /^<div class="ac-stage-layer"[^>]*? data-scid="([^"]+)"/.exec(html)?.[1] || '';
const hostTag = (html) => html.slice(0, html.indexOf('>')).replace(/ data-(start|dur)="[^"]*"/g, '');

export function layerDiff(a, b) {
  if (!a || !b || a.shell !== b.shell || a.blocks.length !== b.blocks.length) return null;
  const out = [];
  for (let i = 0; i < a.blocks.length; i++) {
    const x = a.blocks[i], y = b.blocks[i];
    if (x === y) continue;
    if (!scOf(y) || hostTag(x) !== hostTag(y) || LIVE.test(inner(x)) || LIVE.test(inner(y)) || y.split('<script').length !== 2) return null;
    out.push({ sc: scOf(y), html: y });
  }
  return out;
}

// 新字體同新圖要入好先換；全部已經喺度就即刻換，回傳 null
export function prepareSwap(doc, diff, shown = '') {
  const wait = [];
  for (const k of facesIn(diff.map((d) => d.html).join(''))) {
    const has = [...doc.fonts].some((f) => f.family.replace(/["']/g, '') === `ACFace_${k}`);
    if (!has) { const st = doc.createElement('style'); st.textContent = typeCSS('/type/', [k]); doc.head.append(st); }
    if (!has || !doc.fonts.check(`16px ACFace_${k}`, shown || 'A')) wait.push(doc.fonts.load(`16px ACFace_${k}`, shown || 'A'));
  }
  const old = new Set([...doc.querySelectorAll('.ac-stage-layer image, .ac-stage-layer img')].map((e) => e.getAttribute('href') || e.getAttribute('src')));
  for (const [, u] of diff.map((d) => d.html).join('').matchAll(/<(?:image|img)\b[^>]*?\s(?:href|src)="([^"]+)"/g)) {
    if (old.has(u) || u.startsWith('data:')) continue;
    const im = new doc.defaultView.Image(); im.src = u.replace(/&amp;/g, '&'); wait.push(im.decode().catch(() => {}));
  }
  return wait.length ? Promise.race([Promise.allSettled(wait), new Promise((r) => setTimeout(r, 1200))]) : null;
}

export function applySwap(win, diff) {
  const doc = win.document;
  for (const { sc, html } of diff) {
    const host = doc.querySelector(`.ac-stage-layer[data-scid="${sc}"]`), root = host?.firstElementChild, tpl = doc.createElement('template');
    if (!root || root.id !== sc) throw new Error(`stage layer ${sc} is missing`);
    tpl.innerHTML = html;
    const nextHost = tpl.content.firstElementChild, next = nextHost.firstElementChild, script = next.querySelector('script'), faces = next.querySelector(':scope > style[data-faces]');
    script.remove();
    // 字體宣告留喺原位唔好郁：一重貼，瀏覽器就當係新字體再載入，字會閃。淨係補返未有嗰啲，其他全部換走
    const kept = [...root.querySelectorAll(':scope > style[data-faces]')], had = new Set(kept.flatMap((s) => s.textContent.match(FACE) || [])), extra = (faces?.textContent.match(FACE) || []).filter((f) => !had.has(f));
    if (extra.length) faces.textContent = extra.join('\n'); else faces?.remove();
    win.__timelines[sc]?.kill();
    root.setAttribute('style', next.getAttribute('style') || '');
    for (const k of ['start', 'dur']) host.dataset[k] = nextHost.dataset[k];
    for (const n of [...root.childNodes]) if (!kept.includes(n)) n.remove();
    root.append(...next.childNodes);
    new win.Function(script.textContent)();
  }
}
