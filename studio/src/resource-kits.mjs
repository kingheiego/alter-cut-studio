// Data-only kits. A kit is not an executable effect pack. Never evaluate the AI notes.
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { writePack } from './pack-zip.mjs';
import { displayOrder } from './display-order.mjs';
import { REFERENCE_MARK } from './reference-style.mjs';

const types = {
  set: { ext: 'jpg', extra: id => `Examples/${id}.jpg` },
  field: { ext: 'jpg', extra: id => `Examples/${id}.jpg` },
  body: { ext: 'webp', extra: id => `Mapping/${id}.json` },
  veil: { ext: 'png' },
};
const assetId = /^(?:(?:field|body|veil)-\d{3}|set-[a-z0-9-]{2,45})$/;
const hash = b => createHash('sha256').update(b).digest('hex');
const parse = b => JSON.parse(Buffer.from(b).toString('utf8'));
const check = ok => { if (!ok) throw Error('素材索引、檔案或校驗碼不符'); };
const matches = (data, ext) => {
  const b = Buffer.from(data);
  if (ext === 'jpg') return b[0] === 255 && b[1] === 216;
  if (ext === 'png') return b.subarray(0, 8).toString('hex') === '89504e470d0a1a0a';
  return b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP';
};

export function inspectKit(files) {
  check(files['index.json']?.length <= 256000);
  const items = parse(files['index.json']), seen = new Set(), allowed = new Set(['README.md', 'index.json']);
  check(Array.isArray(items) && [3, 20, 80].includes(items.length));
  for (const {id, names, file, sha256} of items) {
    check(typeof id === 'string' && assetId.test(id) && !seen.has(id));
    seen.add(id);
    const {ext, extra} = types[id.split('-')[0]];
    check(file === `${id}.${ext}` && files[file]?.length < 2 ** 21 && matches(files[file], ext) && hash(files[file]) === sha256);
    check(['zh-Hant','en','ja','ko'].every(k => typeof names?.[k] === 'string' && names[k].length > 0 && names[k].length < 161));
    const note = `AI/${id}.txt`;
    check(files[note]?.length > 0 && files[note].length < 32768);
    allowed.add(file); allowed.add(note);
    if (extra) {
      const key = extra(id);
      allowed.add(key);
      if (key.endsWith('.jpg')) check(files[key]?.length < 2 ** 21 && matches(files[key], 'jpg'));
      else {
        check(files[key]?.length < 4096);
        const mapping = parse(files[key]);
        check(mapping.id === id && mapping.w > 0 && mapping.h > 0 && Array.isArray(mapping.q)
          && mapping.q.length === 8 && mapping.q.every(n => Number.isFinite(n) && n >= 0 && n <= 100));
      }
    }
  }
  check(Object.keys(files).every(f => allowed.has(f)));
  const sum = createHash('sha256');
  for (const key of Object.keys(files).sort()) sum.update(key).update('\0').update(hash(files[key]));
  return {items, key: `kit-${sum.digest('hex').slice(0,24)}`};
}

export async function installKit(state, files) {
  const {items, key} = inspectKit(files);
  const parent = path.join(state, 'resource-kits'), dest = path.join(parent, key);
  await fs.mkdir(parent, {recursive:true, mode:0o700});
  const tmp = path.join(parent, `.tmp-${randomUUID()}`);
  let already = false;
  try {
    await writePack(files, tmp);
    try { await fs.rename(tmp, dest); }
    catch (error) {
      if (!['EEXIST','ENOTEMPTY','EPERM'].includes(error.code)) throw error;
      for (const [name, b] of Object.entries(files)) check(hash(await fs.readFile(path.join(dest, name))) === hash(b));
      already = true;
    }
    return {ok:true, key, kind:'resources', count:items.length, already, ids:items.map(x=>x.id)};
  } finally { await fs.rm(tmp,{force:true,recursive:true}); }
}

export async function findResources(state, query = '') {
  const parent = path.join(state, 'resource-kits'), found = new Map();
  const entries = await fs.readdir(parent, {withFileTypes:true}).catch(e=>{if(e.code==='ENOENT')return []; throw e});
  for (const d of entries) {
    if (!d.isDirectory() || !/^kit-[a-f0-9]{24}$/.test(d.name)) continue;
    const dir = path.join(parent, d.name);
    for (const {id,names,file,sha256} of parse(await fs.readFile(path.join(dir, 'index.json')))) {
      if (!assetId.test(id)) continue;
      const type = types[id.split('-')[0]];
      check(file === `${id}.${type.ext}`);
      if (![id,...Object.values(names)].some(s => s.toLowerCase().includes(String(query).toLowerCase()))) continue;
      if (found.has(id)) {
        const current=found.get(id);
        check(current.sha256 === sha256);
        const next=path.join(dir,`AI/${id}.txt`);
        if(!(await fs.readFile(current.note,'utf8')).startsWith(REFERENCE_MARK) &&
          (await fs.readFile(next,'utf8')).startsWith(REFERENCE_MARK)) current.note=next;
        continue;
      }
      const resource = {id,names,sha256,asset:path.join(dir,file),note:path.join(dir,`AI/${id}.txt`)};
      if (type.extra) resource[id.startsWith('body-')?'mapping':'example'] = path.join(dir,type.extra(id));
      if (id === query) check(hash(await fs.readFile(resource.asset)) === sha256);
      found.set(id,resource);
    }
  }
  return {ok:true, count:found.size, items:displayOrder([...found.values()])};
}
