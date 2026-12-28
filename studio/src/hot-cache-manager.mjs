// 本機 SSD 熱快取管理與自動瘦身（v6.6.1）
import { existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { sha256File } from './project-integrity.mjs';

import { stillFields } from './still-url.mjs';
const VALID_ID = /^[a-zA-Z0-9_-]{3,80}$/;

export function createHotCacheManager({ dataDir, nasBackend, broadcast = () => {} }) {
  const stateFile = path.join(dataDir, 'cache-state.json');
  const mediaDir = path.join(dataDir, 'media');
  const fxMediaDir = path.join(dataDir, 'fxmedia');
  const projectsDir = path.join(dataDir, 'projects');
  const previewsDir = path.join(dataDir, 'previews');
  const activeDownloads = new Map();

  let state = {
    schema: 'altercut.hot-cache/1',
    ttlHours: Math.max(1, Number(process.env.ALTER_CACHE_TTL_HOURS || 72)),
    maxGb: Math.max(2, Number(process.env.ALTER_CACHE_MAX_GB || 35)),
    projects: {},
    recentEvictions: [],
    lastSlimAt: null,
  };

  async function load() {
    await fs.mkdir(mediaDir, { recursive: true });
    await fs.mkdir(previewsDir, { recursive: true });
    try {
      const raw = JSON.parse(await fs.readFile(stateFile, 'utf8'));
      if (raw && typeof raw === 'object') {
        state = {
          ...state,
          ...raw,
          projects: raw.projects && typeof raw.projects === 'object' ? raw.projects : {},
          recentEvictions: Array.isArray(raw.recentEvictions) ? raw.recentEvictions.slice(0, 20) : [],
        };
      }
    } catch {}
    return state;
  }

  async function save() {
    const tmp = `${stateFile}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(state, null, 2) + '\n', 'utf8');
    await fs.rename(tmp, stateFile);
  }

  async function measureMediaBytes() {
    let total = 0;
    const perAsset = {};
    try {
      const files = await fs.readdir(mediaDir);
      for (const f of files) {
        if (f.endsWith('.json')) continue;
        const st = await fs.stat(path.join(mediaDir, f)).catch(() => null);
        if (!st || !st.isFile()) continue;
        total += st.size;
        const id = path.parse(f).name;
        perAsset[id] = (perAsset[id] || 0) + st.size;
      }
    } catch {}
    return { totalBytes: total, perAsset };
  }

  function mediaIdsOfDoc(doc) {
    const p = doc?.p || {};
    return [...new Set([...(p.mediaIds || []), ...(p.clips || []).map((c) => c?.id)].filter((id) => id && VALID_ID.test(id)))];
  }

  async function markOpened(projectId, doc = null) {
    if (!VALID_ID.test(projectId)) return;
    await load();
    const ids = doc ? mediaIdsOfDoc(doc) : (state.projects[projectId]?.mediaIds || []);
    const rev = Number(doc?.revision || state.projects[projectId]?.syncedRevision || 0);
    state.projects[projectId] = {
      ...(state.projects[projectId] || {}),
      name: doc?.p?.name || state.projects[projectId]?.name || projectId,
      lastOpenedAt: Date.now(),
      mediaIds: ids,
      syncedRevision: rev,
    };
    await save();
  }

  async function getStatus() {
    await load();
    const { totalBytes, perAsset } = await measureMediaBytes();
    const cachedProjectIds = [];
    const projectBytes = {};
    for (const [pid, meta] of Object.entries(state.projects)) {
      const ids = meta?.mediaIds || [];
      let b = 0;
      let present = 0;
      for (const id of ids) {
        if (perAsset[id]) { b += perAsset[id]; present++; }
      }
      projectBytes[pid] = b;
      if (ids.length === 0 || present === ids.length) cachedProjectIds.push(pid);
    }
    return {
      ok: true,
      cachedBytes: totalBytes,
      cachedMb: Math.round(totalBytes / 1048576 * 10) / 10,
      cachedGb: Math.round(totalBytes / 1073741824 * 100) / 100,
      ttlHours: state.ttlHours,
      maxGb: state.maxGb,
      cachedProjectIds,
      projectBytes,
      activeDownloads: [...activeDownloads.values()],
      recentEvictions: state.recentEvictions,
      lastSlimAt: state.lastSlimAt,
      storageMode: nasBackend?.mode || 'disabled',
    };
  }

  async function prepareProject(projectId, { assetsMap = null } = {}) {
    if (!VALID_ID.test(projectId)) throw Object.assign(new Error('無效專案 ID'), { status: 400 });
    await load();
    if (nasBackend?.mode === 'disabled') {
      const fp = path.join(projectsDir, `${projectId}.json`);
      const doc = existsSync(fp) ? JSON.parse(await fs.readFile(fp, 'utf8')) : null;
      await markOpened(projectId, doc);
      return { ok: true, projectId, alreadyCached: true, downloadedFiles: 0, downloadedBytes: 0, doc };
    }
    const emit = (payload) => {
      activeDownloads.set(projectId, { projectId, ...payload, updatedAt: Date.now() });
      broadcast('cache-progress', { projectId, ...payload });
    };
    try {
      emit({ phase: 'checking', doneFiles: 0, totalFiles: 0, doneBytes: 0, totalBytes: 0, fileName: '' });
      const remote = nasBackend.mode === 'direct-fs'
        ? await nasBackend.store.openProject(projectId)
        : await nasBackend.client.openProject(projectId);
      const entry = remote?.entry || {};
      const doc = remote?.doc;
      const mediaEntries = Object.entries(entry.mediaShas || {}).filter(([id]) => VALID_ID.test(id));
      const toFetch = [];
      let totalBytes = 0;

      await fs.mkdir(fxMediaDir, { recursive: true });
      for (const [mid, info] of mediaEntries) {
        const ext = info?.ext || '.mp4';
        const isFx = info?.dir === 'fxmedia' || /^[a-f0-9]{24}-cut$/.test(mid);
        const localBin = path.join(isFx ? fxMediaDir : mediaDir, `${mid}${ext}`);
        if (!isFx) {
          const localMeta = path.join(mediaDir, `${mid}.json`);
          if (info?.meta && !existsSync(localMeta)) {
            await fs.writeFile(localMeta, JSON.stringify(info.meta, null, 2) + '\n', 'utf8');
          }
        }
        let okLocal = false;
        if (existsSync(localBin)) {
          if (!info?.sha256) okLocal = true;
          else {
            const st = await fs.stat(localBin).catch(() => null);
            if (st && (!info.size || st.size === info.size)) {
              const cur = await sha256File(localBin).catch(() => '');
              okLocal = cur === info.sha256;
            }
          }
        }
        if (!okLocal && info?.sha256) {
          const sz = Number(info.size || 0);
          totalBytes += sz;
          toFetch.push([mid, info, localBin, sz, isFx]);
        }
      }

      let doneBytes = 0;
      for (let i = 0; i < toFetch.length; i++) {
        const [mid, info, localBin, sz, isFx] = toFetch[i];
        const label = info?.meta?.name || `${mid}${info.ext || '.mp4'}`;
        emit({ phase: 'downloading', doneFiles: i, totalFiles: toFetch.length, doneBytes, totalBytes, fileName: label });
        if (nasBackend.mode === 'direct-fs') {
          const hit = nasBackend.store.poolFile(info.sha256, info.ext || '.mp4');
          await fs.copyFile(hit, localBin);
        } else {
          await nasBackend.client.downloadMedia(info.sha256, localBin);
        }
        doneBytes += sz;
        if (!isFx && !mid.endsWith('-still') && assetsMap && info?.meta) {
          assetsMap.set(mid, { id: mid, name: info.meta.name || mid, duration: Number(info.meta.duration || 0), width: Number(info.meta.width || 0), height: Number(info.meta.height || 0), audio: !!info.meta.audio, ...stillFields(info.meta), file: localBin });
        }
      }

      if (doc) {
        await fs.mkdir(projectsDir, { recursive: true });
        await fs.writeFile(path.join(projectsDir, `${projectId}.json`), JSON.stringify(doc, null, 2) + '\n', 'utf8');
        await markOpened(projectId, doc);
      }

      activeDownloads.delete(projectId);
      broadcast('cache-progress', { projectId, phase: 'ready', doneFiles: toFetch.length, totalFiles: toFetch.length, doneBytes, totalBytes, fileName: '' });
      return { ok: true, projectId, alreadyCached: toFetch.length === 0, downloadedFiles: toFetch.length, downloadedBytes: doneBytes, doc };
    } catch (e) {
      activeDownloads.delete(projectId);
      broadcast('cache-progress', { projectId, phase: 'error', error: e.message || String(e) });
      throw e;
    }
  }

  async function updateSettings({ ttlHours, maxGb } = {}) {
    await load();
    if (Number.isFinite(Number(ttlHours)) && Number(ttlHours) >= 1) state.ttlHours = Math.round(Number(ttlHours));
    if (Number.isFinite(Number(maxGb)) && Number(maxGb) >= 2) state.maxGb = Math.round(Number(maxGb));
    await save();
    return getStatus();
  }

  async function slimCache({ mode = 'idle', activeProjectId = '', ttlHours = null } = {}) {
    await load();
    if (nasBackend?.mode === 'disabled') {
      return { ok: true, skipped: 'nas-disabled', freedBytes: 0, evictedProjects: [] };
    }
    const now = Date.now();
    const effTtlMs = (ttlHours !== null ? Math.max(0, Number(ttlHours)) : state.ttlHours) * 3600 * 1000;
    const { totalBytes } = await measureMediaBytes();

    const keptProjects = new Set();
    const candidateEvict = [];
    const sorted = Object.entries(state.projects).sort((a, b) => Number(b[1]?.lastOpenedAt || 0) - Number(a[1]?.lastOpenedAt || 0));

    for (const [pid, meta] of sorted) {
      if (pid === activeProjectId) { keptProjects.add(pid); continue; }
      const ageMs = now - Number(meta?.lastOpenedAt || 0);
      if (mode === 'all-except-active' || ageMs >= effTtlMs) candidateEvict.push([pid, meta]);
      else keptProjects.add(pid);
    }

    if (mode === 'idle' && totalBytes > state.maxGb * 1073741824) {
      for (const [pid, meta] of [...sorted].reverse()) {
        if (pid === activeProjectId || candidateEvict.some(([x]) => x === pid)) continue;
        keptProjects.delete(pid);
        candidateEvict.push([pid, meta]);
      }
    }

    const safeKeepMedia = new Set();
    for (const pid of keptProjects) {
      for (const mid of (state.projects[pid]?.mediaIds || [])) safeKeepMedia.add(mid);
    }

    let remoteIdx = null;
    try {
      remoteIdx = nasBackend.mode === 'direct-fs'
        ? await nasBackend.store.listProjects({})
        : await nasBackend.client.listProjects({});
    } catch {
      return { ok: false, error: 'NAS 暫時未能連線，為保安全已略過自動瘦身', freedBytes: 0, evictedProjects: [] };
    }
    const remoteById = new Map((remoteIdx?.projects || []).map((p) => [p.projectId, p]));

    const evictedProjects = [];
    let freedBytes = 0;

    for (const [pid, meta] of candidateEvict) {
      const rem = remoteById.get(pid);
      if (!rem) {
        for (const mid of (meta?.mediaIds || [])) safeKeepMedia.add(mid);
        continue;
      }
      const localFp = path.join(projectsDir, `${pid}.json`);
      if (existsSync(localFp)) {
        const loc = JSON.parse(await fs.readFile(localFp, 'utf8').catch(() => '{}'));
        if (Number(loc?.revision || 0) > Number(rem.revision || 0)) {
          for (const mid of (meta?.mediaIds || [])) safeKeepMedia.add(mid);
          continue;
        }
      }
      let projFreed = 0;
      for (const mid of (meta?.mediaIds || [])) {
        if (safeKeepMedia.has(mid)) continue;
        for (const ext of ['.mp4', '.mov', '.m4v', '.webm', '.wav', '.mp3', '.m4a']) {
          const f = path.join(mediaDir, `${mid}${ext}`);
          if (existsSync(f)) {
            const st = await fs.stat(f).catch(() => null);
            await fs.rm(f, { force: true });
            if (st) projFreed += st.size;
          }
        }
      }
      if (projFreed > 0) {
        freedBytes += projFreed;
        evictedProjects.push({ projectId: pid, name: meta?.name || pid, freedBytes: projFreed });
      }
    }

    state.lastSlimAt = now;
    if (evictedProjects.length > 0) {
      state.recentEvictions.unshift({
        at: now,
        mode,
        freedBytes,
        freedMb: Math.round(freedBytes / 1048576 * 10) / 10,
        projects: evictedProjects,
      });
      state.recentEvictions = state.recentEvictions.slice(0, 20);
      broadcast('cache-slimmed', { freedBytes, evictedProjects, at: now });
    }
    await save();
    return { ok: true, freedBytes, freedMb: Math.round(freedBytes / 1048576 * 10) / 10, evictedProjects };
  }

  return { load, markOpened, getStatus, prepareProject, updateSettings, slimCache, previewsDir };
}
