// 效果包登記：伺服器同編輯器共用。包入面嘅場景只可以用呢度交出去嘅工具，唔會自己 import 任何嘢。
import * as kit from './v7/kit.mjs';
import { rows, one, put, outline } from './v7/scenes-b.mjs';
import { addScenes } from './v7/index.mjs';
import { glPresets } from './ig-effects-catalog.mjs';
import { mofastIds } from './model.mjs';

// 效果包帶嚟嘅示範圖（檔名 → 已驗證內容）；舞台同匯出喺內置資料夾搵唔到先用
export const PACK_PICTURES = new Map();
export const PACK_API = Object.freeze({ ...kit, f: (n) => +Number(n).toFixed(2), rows, one, put, outline });

// factory＝包入面嘅 export default；回傳今次真係新加咗嘅代號（內置已經有嘅會略過）
export function registerEffects(factory) {
  const { scenes, edit } = factory(PACK_API), added = addScenes(scenes, edit);
  glPresets.unshift(...added);
  mofastIds.push(...added.map((p) => p.id));
  return added.map((p) => p.id);
}
