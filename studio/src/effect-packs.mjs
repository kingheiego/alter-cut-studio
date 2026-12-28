// 每週效果包（伺服器端）：驗簽名 → 驗每個檔案 → 先至執行。任何一步唔啱就成個包唔行。
// 包入面有可執行程式，所以只信 effect-pack-keys.mjs 入面嘅公鑰；清單係空就代表未啟用。
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash, createPublicKey, verify } from 'node:crypto';
import { registerEffects, PACK_PICTURES } from './effect-registry.mjs';
import { TRUSTED_KEYS } from './effect-pack-keys.mjs';
import { isOwnerEdition } from './edition-runtime.mjs';

export const FORMAT = 'altercut.effects/1', MANIFEST = 'altercut-effects.json';
const PIC = /^pics\/([a-z0-9][a-z0-9-]{1,44}\.(?:jpg|png))$/, SAFE = /^(effects\.mjs|README\.md|pics\/[a-z0-9][a-z0-9-]{1,44}\.(?:jpg|png)|previews\/(zh|en|ko|ja)\/v7-[a-z0-9-]{2,40}\.(jpg|mp4))$/, ID = /^v7-[a-z0-9-]{2,40}$/, MAX_FILE = 12 * 1024 * 1024;
// 簽名對象：鍵名排好次序嘅清單，唔包 signature 本身
export const canonical = (v) => (Array.isArray(v) ? `[${v.map(canonical).join(',')}]` : v && typeof v === 'object' ? `{${Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}` : JSON.stringify(v));
export const sha256 = (b) => createHash('sha256').update(b).digest('hex');
const keys = () => [...TRUSTED_KEYS, ...(isOwnerEdition() && process.env.ALTER_EFFECT_PACK_TEST_PUBKEY ? [process.env.ALTER_EFFECT_PACK_TEST_PUBKEY] : [])];
const signed = (m) => { const { signature, ...body } = m, data = Buffer.from(canonical(body)), sig = Buffer.from(String(signature || ''), 'base64'); return sig.length === 64 && keys().some((k) => { try { return verify(null, data, createPublicKey({ key: Buffer.from(k, 'base64'), format: 'der', type: 'spki' }), sig); } catch { return false; } }); };

async function readInside(dir, rel) {
  const root = await fs.realpath(dir), file = path.join(root, rel), st = await fs.lstat(file);
  if (!st.isFile() || st.size > MAX_FILE || !(await fs.realpath(file)).startsWith(root + path.sep)) throw Error('效果包檔案不符');
  return fs.readFile(file);
}
export const isEffectPack = (dir) => fs.access(path.join(dir, MANIFEST)).then(() => true, () => false);
export async function openEffectPack(dir) {
  const m = JSON.parse((await readInside(dir, MANIFEST)).toString('utf8'));
  if (m.format !== FORMAT || !/^[a-z0-9][a-z0-9-]{1,49}$/.test(m.id || '') || !/^\d+\.\d+\.\d+$/.test(m.version || '') || !Array.isArray(m.effects) || !m.effects.length || m.effects.length > 12 || !m.effects.every((e) => ID.test(e.id)) || !m.files?.['effects.mjs']) throw Error('不是支援的效果包');
  if (!keys().length) throw Error('這個版本尚未啟用效果包簽名，暫時不能加入');
  if (!signed(m)) throw Error('效果包簽名無效，已拒絕加入');
  const files = new Map();
  for (const [rel, hash] of Object.entries(m.files)) {
    if (!SAFE.test(rel)) throw Error('效果包包含不允許的檔案');
    const b = await readInside(dir, rel);
    if (sha256(b) !== hash) throw Error('效果包內容曾被改動，已拒絕加入');
    files.set(rel, b);
  }
  return { ...m, dir, files };
}

export function createEffectShelf(state) {
  const registry = path.join(state, 'effect-pack-folders.json'), packs = new Map(); let folders = [], warnings = [];
  // 直接用驗過嘅內容執行，唔會再讀一次檔案，中間冇機會被換走
  const load = async (dir) => {
    const p = await openEffectPack(dir), key = `${p.id}@${p.version}`, code = p.files.get('effects.mjs');
    const mod = await import(`data:text/javascript;base64,${code.toString('base64')}`);
    for (const [rel, b] of p.files) { const m = PIC.exec(rel); if (m) PACK_PICTURES.set(m[1], b); }
    p.added = registerEffects(mod.default);
    for (const [k, q] of packs) if (q.id === p.id && k !== key) { packs.delete(k); folders = folders.filter((d) => d !== q.dir); }
    packs.set(key, p); return key;
  };
  const save = async () => { await fs.mkdir(state, { recursive: true }); await fs.writeFile(registry + '.next', JSON.stringify(folders)); await fs.rename(registry + '.next', registry); };
  const managedRoots = [path.resolve(state, 'extra-packs-imported') + path.sep, path.resolve(state, 'effect-packs') + path.sep];
  return {
    async restart() { try { folders = JSON.parse(await fs.readFile(registry, 'utf8')).filter((x) => typeof x === 'string'); } catch { folders = []; } warnings = []; for (const d of folders) await load(d).catch((e) => warnings.push(e.message)); },
    async install(dir) { const key = await load(dir); if (!folders.includes(dir)) { folders.push(dir); await save(); } return key; },
    async remove(idOrKey) {
      const target = String(idOrKey || '').trim();
      if (!target) throw Error('缺少效果包代號');
      const hits = [...packs.entries()].filter(([k, p]) => k === target || p.id === target);
      if (!hits.length) throw Error('找不到這個已安裝的效果包');
      const removedKeys = [];
      for (const [k, p] of hits) {
        packs.delete(k);
        folders = folders.filter((d) => d !== p.dir);
        removedKeys.push(k);
        try {
          const resolvedDir = path.resolve(p.dir);
          if (managedRoots.some((mr) => resolvedDir.startsWith(mr))) {
            await fs.rm(resolvedDir, { recursive: true, force: true });
          }
        } catch {}
      }
      await save();
      return { removed: true, keys: removedKeys };
    },
    list: () => ({ warnings, packs: [...packs].map(([key, p]) => ({ key, id: p.id, version: p.version, week: p.week, names: p.names, effects: p.effects })) }),
    code: (key) => packs.get(key)?.files.get('effects.mjs') || null,
    preview(file, lang) { for (const p of packs.values()) { const b = p.files.get(`previews/${lang}/${file}`) || p.files.get(`previews/zh/${file}`); if (b) return b; } return null; },
  };
}
