import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const [directory, installation, revision] = process.argv.slice(2);
if (!directory || !installation || !/^[a-f0-9]{40}([a-f0-9]{24})?$/i.test(revision || '')) {
  throw Error('Usage: node prepare-workspace.mjs <production-root> <pinned-studio-root> <commit-or-sha256>');
}
const studio = fs.realpathSync(installation);
const pkg = JSON.parse(fs.readFileSync(path.join(studio, 'package.json')));
if (pkg.name !== 'alter-cut-studio') throw Error('Not an Alter Cut Studio installation');
const root = path.resolve(directory);
const contract = fs.realpathSync(fileURLToPath(new URL('../references/production-workspace.md', import.meta.url)));
const visualReview = fs.realpathSync(fileURLToPath(new URL('../references/final-visual-review.md', import.meta.url)));
function overlaps(a, b) {
  return a === b || a.startsWith(b + path.sep) || b.startsWith(a + path.sep);
}
if (overlaps(root, studio)) throw Error('Production and tool roots must be separate');
fs.mkdirSync(root, { recursive: true });
const actual = fs.realpathSync(root);
if (overlaps(actual, studio)) throw Error('Production and tool roots must be separate');
const data = path.join(actual, 'altercut-data');
const text = `本製作 Project 使用 Alter Cut Studio ${pkg.version}（${revision}）。工具：${studio}\n合約：${contract}\n交片前實看最終匯出，按此驗收：${visualReview}\n製作根目錄：${actual}\nALTER_DATA_DIR：${data}\n本批使用固定版不中斷剪片；通用改進以匿名繁中提示詞交工具 Project。只有 Owner 明確要求同一聊天室先改工具才切換。客戶素材不外傳。\n遇未明確風格或喜好要求時，AI 須以編號選擇題（A/B/C/D.唔知道/E.其他）引導使用者用 1B 2C 3... 4D 作答。\n`;
const entry = path.join(actual, 'AGENTS.md');
let needsMerge = false;
try { fs.writeFileSync(entry, text, { flag: 'wx' }); }
catch (e) {
  if (e.code !== 'EEXIST' || !fs.lstatSync(entry).isFile()) throw e;
  needsMerge = !fs.readFileSync(entry, 'utf8').includes(text.trim());
}
console.log(JSON.stringify({root:actual, data, contract, version:pkg.version, revision,
  contractSha256:crypto.createHash('sha256').update(fs.readFileSync(contract)).digest('hex'),
  entry, needsMerge, ...(needsMerge ? {guideToMerge:text}:{}), nativeRegistration:'PENDING_HOST_READBACK'}));
