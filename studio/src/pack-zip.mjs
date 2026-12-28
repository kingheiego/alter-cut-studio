// 解開效果包壓縮檔。唔靠系統嘅 unzip，Windows、Mac、Linux 都一樣用得。
import fs from 'node:fs/promises';
import path from 'node:path';
import { unzipSync } from 'fflate';

export const PACK_LIMIT = 250 * 1024 * 1024;
const MAX_OPEN = 1024 * 1024 * 1024, MAX_FILES = 40000;
const JUNK = /(^|\/)(__MACOSX\/|\.DS_Store$|Thumbs\.db$|desktop\.ini$)/i;
export const safeEntry = (n) => Boolean(n) && !/^[\/\\]|^[a-z]:|\\|\0/i.test(n) && !n.split('/').includes('..');

export function readPackZip(bytes) {
  let total = 0, count = 0;
  const files = unzipSync(bytes, { filter: (f) => {
    if (!safeEntry(f.name)) throw Error('壓縮檔包含不安全路徑');
    if (f.name.endsWith('/') || JUNK.test(f.name)) return false;
    total += Math.max(f.size, f.originalSize); count += 1;   // 壓縮檔自己寫嘅大細唔可信，要同實際資料一齊計
    if (total > MAX_OPEN || count > MAX_FILES) throw Error('壓縮檔解開後太大');
    return true;
  } });
  if (!count) throw Error('壓縮檔是空的');
  // 有啲壓縮工具用 UTF-8 寫中文檔名但冇標明，要自己還原
  const utf8 = new TextDecoder('utf-8', { fatal: true });
  for (const n of Object.keys(files)) if (/[\x80-\xff]/.test(n) && !/[^\x00-\xff]/.test(n)) { let t; try { t = utf8.decode(Uint8Array.from(n, (c) => c.charCodeAt(0))); } catch { continue; } if (!safeEntry(t)) throw Error('壓縮檔包含不安全路徑'); if (t !== n) { files[t] = files[n]; delete files[n]; } }
  return files;
}
// 客人有時會將成個資料夾再壓一次：清單喺邊一層，就由嗰層開始當係包
export function packRoot(names, manifests) {
  const hits = names.filter((n) => manifests.includes(n.split('/').pop())).sort((a, b) => a.split('/').length - b.split('/').length);
  return hits.length ? hits[0].split('/').slice(0, -1).join('/') : null;
}
export async function writePack(files, dir) {
  const root = path.resolve(dir);
  for (const [name, data] of Object.entries(files)) {
    const f = path.resolve(root, name);
    if (!f.startsWith(root + path.sep)) throw Error('壓縮檔包含不安全路徑');
    await fs.mkdir(path.dirname(f), { recursive: true });
    await fs.writeFile(f, data);
  }
}
