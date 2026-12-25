import { setBlock, textLine, glyphs, widthOf, fitSize, fontFor, inkOf, rnd, path, defs, tween, move, mix } from './kit.mjs';
import { rows, one, put } from './scenes-b.mjs';

const f = (n) => +Number(n).toFixed(2);

export const SCENES_G = [
  {
    id: 'v7-grain-gradient', use: 'hook', dur: 4.2, colors: ['#f2b48c', '#d9607a', '#5a3b77', '#1c1b3a', '#fbe9d2', '#f6c9a0'], bg: 'set-studio-portrait',
    names: ['粗粒漸變字卡', 'Grain Gradient Title', '거친 그라데이션 제목', '粒子グラデーションの題字'],
    find: '漸變|漸層|顆粒|海報字|gradient|grain|poster title|그라데이션|노이즈 질감|グラデーション|粒子感',
    fields: [
      { label: ['大字', 'Big line', '큰 글자', '大きな文字'], d: ['換個角度', 'Look again', '다시 보기', '見方を変える'] },
      { label: ['細字', 'Small line', '작은 글', '小さい文字'], d: ['同一張桌子，早上七時和晚上七時', 'One table, at seven and at seven', '7AM & 7PM · 같은 식탁의 두 시간', '7AM & 7PM · 同じ机の朝と夜'] },
    ],
    draw({ W, H, t, S, u, col, hint, R, P, K }) {
      const wide = W / H > 1.2, sq = !wide && W / H > 0.8, D = Math.max(W, H), blob = (cls, x, y, rx, ry, c) => `<g class="${cls}"><ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${c}"/></g>`, b = setBlock(t[0], R(0, { zh: 'sweisugar', en: 'abril', ko: 'songmyung', ja: 'kaiseiopti' }), W * 0.91, H * (wide ? 0.62 : sq ? 0.56 : 0.46), { maxLines: wide ? 1 : 2, hint, lead: 0.98, max: W * 0.6 }), x = W * 0.045, y = wide ? H * 0.88 - b.height : H * (sq ? 0.9 : 0.86) - b.height, q = one(t[1], R(1, { zh: 'chocolatesans', en: 'inter', ko: 'dohyeon', ja: 'zenkaku' }), hint, Math.min(W, H) * 0.044, W * 0.88), ny = H * (wide ? 0.09 : 0.095);
      return {
        svg: `<defs><filter id="${u('b')}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${f(D * 0.075)}"/></filter>${defs.grain(u('n'), 6, 0.95 * K('grain'))}${defs.grain(u('m'), 11, 0.8 * K('grain'))}<linearGradient id="${u('t')}" gradientUnits="userSpaceOnUse" x1="0" y1="${f(y)}" x2="0" y2="${f(y + b.height)}"><stop offset="0" stop-color="${col[4]}"/><stop offset=".55" stop-color="${col[5]}"/><stop offset="1" stop-color="${col[1]}"/></linearGradient></defs>
          ${P('field', W / 2, H / 2, `<g data-box="1"><g filter="url(#${u('n')})"><rect width="${W}" height="${H}" fill="${col[3]}"/><g filter="url(#${u('b')})">${blob('b1', W * 0.78, H * 0.1, D * 0.34, D * 0.24, col[0])}${blob('b2', W * 0.2, H * 0.3, D * 0.3, D * 0.2, col[1])}${blob('b3', W * 0.86, H * 0.56, D * 0.26, D * 0.22, col[2])}</g></g></g>`)}
          ${P('title', x + W * 0.45, y + b.height / 2, `<g filter="url(#${u('m')})">${rows(b, x, y, { fill: `url(#${u('t')})` })}</g>`)}${P('note', x + q.w / 2, ny + q.h / 2, `<g class="nt">${put(t[1], q, x, ny, { fill: col[3], weight: 500 })}</g>`)}`,
        js: tween(S('.b1'), { x: W * 0.16, y: -H * 0.1 }, { x: -W * 0.14 * K('drift'), y: H * 0.05 * K('drift'), duration: 4.2, ease: 'sine.inOut' }) + tween(S('.b2'), { x: -W * 0.2, y: H * 0.1 }, { x: W * 0.16 * K('drift'), y: -H * 0.04 * K('drift'), duration: 4.2, ease: 'sine.inOut' }) + tween(S('.b3'), { x: W * 0.2, y: H * 0.14 }, { x: -W * 0.1 * K('drift'), y: -H * 0.08 * K('drift'), duration: 4.2, ease: 'sine.inOut' }) + tween(S('.ln'), { opacity: 0, y: b.size * 0.34 }, { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.16 }, 0.15) + tween(S('.nt'), { opacity: 0 }, { opacity: 1, duration: 0.8 }, 0.9),
      };
    },
  },
];
