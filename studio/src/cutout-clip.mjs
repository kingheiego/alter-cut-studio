// 移除背景：瀏覽器同伺服器共用。cutout = { on, id, file, from, to }，from／to 係原片入面已經去背嗰段。
import { normalizeShadow, pinShadowCss } from './corner-pin.mjs';
export const CUTOUT_FILE = /^[a-f0-9]{24}-cut\.(webm|png)$/;
const r3 = (n) => Math.round(n * 1000) / 1000;
// 剪短或者分割咗，仍然喺已去背嗰段入面就照用；換咗素材或者拉長過界就要再做
export function normalizeCutout(raw, clip) {
  if (!raw || typeof raw !== 'object' || !CUTOUT_FILE.test(String(raw.file || '')) || raw.id !== clip?.id) return undefined;
  const from = Number(raw.from), to = Number(raw.to), still = raw.file.endsWith('.png');
  if (!still && (!Number.isFinite(from) || !Number.isFinite(to) || clip.start < from - 0.02 || clip.end > to + 0.02)) return undefined;
  return { on: raw.on !== false, id: raw.id, file: raw.file, from: still ? 0 : r3(from), to: still ? 0 : r3(to) };
}
export const liveCutout = (clip) => { const c = normalizeCutout(clip?.cutout, clip); return c?.on ? c : null; };
// 透明人物或者透明圖片先有剪影陰影；一般影片四四方方，唔會用到
export const clipShade = (clip, w, seeThrough) => { const shadow = seeThrough && normalizeShadow(clip?.shadow); return shadow ? pinShadowCss({ shadow }, w) : ''; };
