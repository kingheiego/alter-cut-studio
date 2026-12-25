// 工程完整性檢查與安全雜湊工具（吸收自雲端交接實測）。
import { createHash } from 'node:crypto';
import { createReadStream, existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';

export async function sha256File(filePath) {
  const h = createHash('sha256');
  for await (const chunk of createReadStream(filePath)) h.update(chunk);
  return h.digest('hex');
}

export async function validateProjectFolder(workspaceDir, projectId) {
  const projPath = path.join(workspaceDir, 'projects', `${projectId}.json`);
  if (!existsSync(projPath)) return { ok: false, projectId, errors: ['missing_project_json'] };
  let doc;
  try {
    doc = JSON.parse(await fs.readFile(projPath, 'utf8'));
  } catch (e) {
    return { ok: false, projectId, errors: [`invalid_json: ${e.message}`] };
  }
  const errors = [];
  const warnings = [];
  if (doc.id !== projectId) errors.push(`id_mismatch: expected ${projectId}, got ${doc.id}`);
  if (!Number.isInteger(doc.revision) || doc.revision < 1) errors.push(`invalid_revision: ${doc.revision}`);
  const p = doc.p || {};
  if (!Array.isArray(p.clips)) errors.push('clips_not_array');

  const ids = new Set();
  for (const m of p.mediaIds || []) if (m) ids.add(String(m));
  for (const c of p.clips || []) if (c?.id) ids.add(String(c.id));

  const mediaDir = path.join(workspaceDir, 'media');
  const checkedMedia = {};
  for (const id of ids) {
    if (/^(asian-|west-|ugc-|scenic-|pack-|local-|talk$|food$)/.test(id)) {
      checkedMedia[id] = { builtin: true };
      continue;
    }
    if (!/^[a-zA-Z0-9_-]{3,80}$/.test(id)) {
      errors.push(`bad_media_id: ${id}`);
      continue;
    }
    const metaPath = path.join(mediaDir, `${id}.json`);
    const mp4Path = path.join(mediaDir, `${id}.mp4`);
    if (!existsSync(metaPath)) errors.push(`missing_media_meta: ${id}.json`);
    if (!existsSync(mp4Path)) {
      errors.push(`missing_media_file: ${id}.mp4`);
      continue;
    }
    const st = await fs.stat(mp4Path);
    if (st.size <= 0) errors.push(`empty_media_file: ${id}.mp4`);
    let meta = {};
    if (existsSync(metaPath)) {
      try { meta = JSON.parse(await fs.readFile(metaPath, 'utf8')); } catch { warnings.push(`bad_meta_json: ${id}`); }
    }
    for (const c of p.clips || []) {
      if (c.id === id && Number.isFinite(meta.duration)) {
        if (Number(c.start) < 0 || Number(c.end) > Number(meta.duration) + 0.1 || Number(c.end) <= Number(c.start)) {
          errors.push(`invalid_clip_trim: ${id} ${c.start}-${c.end} (dur ${meta.duration})`);
        }
      }
    }
    checkedMedia[id] = { bytes: st.size, duration: meta.duration ?? null };
  }

  for (const c of p.captionCues || []) {
    if (!Number.isFinite(Number(c.start)) || !Number.isFinite(Number(c.end)) || Number(c.end) <= Number(c.start)) {
      errors.push(`invalid_caption_cue: ${c.id || c.text}`);
    }
  }

  return {
    ok: errors.length === 0,
    projectId,
    name: p.name || '',
    revision: doc.revision,
    clipCount: (p.clips || []).length,
    layerCount: (p.layers || []).length,
    cueCount: (p.captionCues || []).length,
    mediaCount: Object.keys(checkedMedia).length,
    errors,
    warnings,
  };
}

export function isSafeArchivePath(entryName) {
  const n = String(entryName || '').replace(/\/+$/, '');
  if (!n || n.startsWith('/') || n.includes('\\') || n.includes(':')) return false;
  return n.split('/').every((seg) => seg && seg !== '.' && seg !== '..');
}
