// MCP tools for the screen-recording toolkit. All tools edit a saved project by projectId
// through /api/screen-kit/* so the open editor updates live over SSE.
const pid = { type: 'string', description: 'Project id (see altercut_get_studio_state)' };
const sec = (d) => ({ type: 'number', minimum: 0, description: d });
const actionProp = { enum: ['add', 'update', 'remove', 'replace', 'clear'], description: 'add new items, update by id, remove by id(s), replace the whole list, or clear it' };

export const screenKitTools = [
  {
    name: 'altercut_screen_setup',
    description: 'Attach a screen recording and an optional webcam/face clip to a project (creates it when missing). Use library media ids, or absolute local file paths which are imported first. A recording with several audio streams is split: stream 1 stays as system audio, stream 2 becomes a separate mic track on A2. Optionally attach a separate mic file and auto-suggest zooms. Returns the screen-kit state.',
    inputSchema: {
      type: 'object', required: ['projectId'], additionalProperties: false,
      properties: {
        projectId: pid,
        name: { type: 'string' },
        size: { enum: ['wide', 'tall', 'square'], description: 'Output ratio 16:9 / 9:16 / 1:1' },
        recordingId: { type: 'string' }, recordingPath: { type: 'string', description: 'Absolute path of a local screen recording' },
        webcamId: { type: 'string', description: 'Library media id; empty string removes the webcam' }, webcamPath: { type: 'string' },
        micPath: { type: 'string', description: 'Absolute path of a separate microphone recording' }, micGain: { type: 'number', minimum: -30, maximum: 12 },
        replace: { type: 'boolean', description: 'Replace the current recording clip' },
        cursorLog: { type: 'string', description: 'Optional cursor log text: JSON [{t,x,y,click}] or CSV t,x,y,click (pixels or 0..1)' },
        autoZoom: { type: 'boolean', description: 'Suggest zoom regions right away (cursor log if present, else motion analysis)' },
      },
    },
  },
  {
    name: 'altercut_camera_bubble',
    description: 'Style the webcam bubble: shape circle/rounded/square, aspect (rounded only), size % of the short canvas side, corner tl/tr/bl/br or custom x/y %, margin %, shadow 0-100, border width and colour, mirror, crop zoom and crop x/y inside the bubble, behaviour during zooms (keep/shrink/hide), start time, clip offset and whether to use the webcam audio.',
    inputSchema: {
      type: 'object', required: ['projectId'], additionalProperties: false,
      properties: {
        projectId: pid, enabled: { type: 'boolean' }, shape: { enum: ['circle', 'rounded', 'square'] }, aspect: { enum: ['1:1', '4:3', '3:4', '16:9'] },
        size: { type: 'number', minimum: 8, maximum: 60 }, corner: { enum: ['tl', 'tr', 'bl', 'br', 'custom'] }, x: { type: 'number', minimum: 0, maximum: 100 }, y: { type: 'number', minimum: 0, maximum: 100 },
        margin: { type: 'number', minimum: 0, maximum: 20 }, shadow: { type: 'number', minimum: 0, maximum: 100 }, border: { type: 'number', minimum: 0, maximum: 16 }, borderColor: { type: 'string', pattern: '^#[0-9a-fA-F]{6}$' },
        mirror: { type: 'boolean' }, cropZoom: { type: 'number', minimum: 1, maximum: 3 }, cropX: { type: 'number', minimum: 0, maximum: 100 }, cropY: { type: 'number', minimum: 0, maximum: 100 },
        zoomBehavior: { enum: ['keep', 'shrink', 'hide'] }, at: sec('Timeline second the bubble appears'), offset: sec('Second inside the webcam clip to start from'), audio: { type: 'boolean' },
      },
    },
  },
  {
    name: 'altercut_zoom_regions',
    description: 'Manage zoom regions (times in recording seconds). action=auto suggests zooms from the cursor log (clicks and dwell points) or, without one, from ffmpeg frame-difference motion analysis; mode forces cursor or motion. Each zoom: start, end, x, y focus % of the recording, scale 1.25-4, easeIn/easeOut seconds, tilt flat/left/right/up. action=at_playhead adds one centred on `at`.',
    inputSchema: {
      type: 'object', required: ['projectId', 'action'], additionalProperties: false,
      properties: {
        projectId: pid, action: { enum: ['auto', 'add', 'update', 'remove', 'replace', 'clear', 'at_playhead'] },
        mode: { enum: ['auto', 'cursor', 'motion'] }, maxZooms: { type: 'integer', minimum: 1, maximum: 30 }, scale: { type: 'number', minimum: 1.25, maximum: 4 }, keepManual: { type: 'boolean' },
        at: sec('Recording second for at_playhead'), ids: { type: 'array', items: { type: 'string' } },
        items: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, start: { type: 'number' }, end: { type: 'number' }, x: { type: 'number' }, y: { type: 'number' }, scale: { type: 'number' }, easeIn: { type: 'number' }, easeOut: { type: 'number' }, tilt: { enum: ['flat', 'left', 'right', 'up'] } } } },
      },
    },
  },
  {
    name: 'altercut_click_effects',
    description: 'Click highlight effects at recording times/points (x, y in % of the recording). style ripple/spotlight/burst/rings with colour, size % of the frame width, opacity, duration. `style` sets the default and, with applyToAll, restyles every click. fromCursor=true rebuilds clicks from the imported cursor log. cursor sets the synthetic cursor (only when a cursor log exists): show, size, smoothing 0-1, motionBlur, bounce, color. cursorLog imports a new log.',
    inputSchema: {
      type: 'object', required: ['projectId'], additionalProperties: false,
      properties: {
        projectId: pid, action: actionProp, ids: { type: 'array', items: { type: 'string' } },
        items: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, t: { type: 'number' }, x: { type: 'number' }, y: { type: 'number' }, style: { enum: ['ripple', 'spotlight', 'burst', 'rings'] }, color: { type: 'string' }, size: { type: 'number' }, opacity: { type: 'number' }, duration: { type: 'number' } } } },
        style: { type: 'object', properties: { style: { enum: ['ripple', 'spotlight', 'burst', 'rings'] }, color: { type: 'string' }, size: { type: 'number', minimum: 2, maximum: 30 }, opacity: { type: 'number', minimum: 0.1, maximum: 1 }, duration: { type: 'number', minimum: 0.2, maximum: 3 } } },
        applyToAll: { type: 'boolean' }, fromCursor: { type: 'boolean' }, cursorLog: { type: 'string' },
        cursor: { type: 'object', properties: { show: { type: 'boolean' }, size: { type: 'number', minimum: 0.6, maximum: 4 }, smoothing: { type: 'number', minimum: 0, maximum: 1 }, motionBlur: { type: 'boolean' }, bounce: { type: 'boolean' }, color: { type: 'string' } } },
      },
    },
  },
  {
    name: 'altercut_frame_background',
    description: 'Background and screen frame. source wallpaper (aurora, dusk, mint, graphite, sunset, ocean, paper, blueprint) / gradient (from, to, angle) / solid (color) / image (imageUrl from an upload) / video (videoId) / none; bgBlur; padding per side pad {t,r,b,l} in % (or padding for all); radius % and shadow 0-100. size changes output ratio (wide 16:9, tall 9:16, square 1:1); fit contain shows the whole screen, crop fills the frame around focusX/focusY (%), optionally followCursor.',
    inputSchema: {
      type: 'object', required: ['projectId'], additionalProperties: false,
      properties: {
        projectId: pid, size: { enum: ['wide', 'tall', 'square'] }, source: { enum: ['wallpaper', 'gradient', 'solid', 'image', 'video', 'none'] },
        wallpaper: { enum: ['aurora', 'dusk', 'mint', 'graphite', 'sunset', 'ocean', 'paper', 'blueprint'] }, from: { type: 'string' }, to: { type: 'string' }, angle: { type: 'number' }, color: { type: 'string' },
        imageUrl: { type: 'string' }, videoId: { type: 'string' }, bgBlur: { type: 'number', minimum: 0, maximum: 40 },
        padding: { type: 'number', minimum: 0, maximum: 30 }, pad: { type: 'object', properties: { t: { type: 'number' }, r: { type: 'number' }, b: { type: 'number' }, l: { type: 'number' } } },
        radius: { type: 'number', minimum: 0, maximum: 12 }, shadow: { type: 'number', minimum: 0, maximum: 100 },
        fit: { enum: ['contain', 'crop'] }, focusX: { type: 'number' }, focusY: { type: 'number' }, followCursor: { type: 'boolean' },
      },
    },
  },
  {
    name: 'altercut_speed_segments',
    description: 'Speed segments in recording seconds (speed up loading screens, slow down gestures). rate one of 0.25, 0.5, 0.75, 1.5, 2, 3, 4. The recording clip is re-split so the timeline shortens or lengthens accordingly; zooms, clicks and annotations stay attached to recording time. For trim/split use altercut_update_timeline on clips.',
    inputSchema: {
      type: 'object', required: ['projectId', 'action'], additionalProperties: false,
      properties: {
        projectId: pid, action: actionProp, ids: { type: 'array', items: { type: 'string' } },
        items: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, start: { type: 'number' }, end: { type: 'number' }, rate: { type: 'number' } } } },
      },
    },
  },
  {
    name: 'altercut_annotations',
    description: 'Annotations in recording seconds and % of the recording frame: text callout (text, color, bg, fontSize), arrow (x,y start to x2,y2 end, color), image (imageUrl, w), blur or pixelate region (x, y, w, h, strength). captionAnim sets the caption animation preset fade/rise/pop/none for all captions.',
    inputSchema: {
      type: 'object', required: ['projectId'], additionalProperties: false,
      properties: {
        projectId: pid, action: actionProp, ids: { type: 'array', items: { type: 'string' } },
        items: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, kind: { enum: ['text', 'arrow', 'image', 'blur', 'pixelate'] }, start: { type: 'number' }, end: { type: 'number' }, x: { type: 'number' }, y: { type: 'number' }, w: { type: 'number' }, h: { type: 'number' }, x2: { type: 'number' }, y2: { type: 'number' }, text: { type: 'string' }, color: { type: 'string' }, bg: { type: 'string' }, fontSize: { type: 'number' }, imageUrl: { type: 'string' }, strength: { type: 'number' } } } },
        captionAnim: { enum: ['none', 'fade', 'rise', 'pop'] },
      },
    },
  },
  {
    name: 'altercut_screen_audio',
    description: 'Separate volumes in dB (-30..12) for system audio (the recording) and the microphone track, and read the current screen-kit state (zooms, clicks, speeds, annotations, camera, frame).',
    inputSchema: { type: 'object', required: ['projectId'], additionalProperties: false, properties: { projectId: pid, systemGain: { type: 'number' }, micGain: { type: 'number' } } },
  },
];

export async function callScreenKitTool(name, a, api) {
  const P = a.projectId;
  const up = (section, extra) => api('/api/screen-kit/update', 'POST', { projectId: P, section, ...extra });
  const list = (section) => {
    if (a.action === 'remove') return up(section, { action: 'remove', ids: a.ids || (a.items || []).map((x) => x.id) });
    return up(section, { action: a.action || 'add', items: a.items || [] });
  };
  const brief = (r) => ({ ok: true, screenKit: r.screenKit || r.p?.screenKit, ...(r.used ? { used: r.used, count: r.count } : {}) });
  switch (name) {
    case 'altercut_screen_setup': {
      let r = await api('/api/screen-kit/setup', 'POST', { projectId: P, ...a, autoZoom: a.cursorLog ? false : a.autoZoom });
      if (a.cursorLog) r = await api('/api/screen-kit/cursor', 'POST', { projectId: P, text: a.cursorLog, autoZoom: a.autoZoom });
      const sk = r.p.screenKit;
      return { ok: true, projectId: P, recordingId: sk.recordingId, webcamId: sk.camera.mediaId, zooms: sk.zooms.length, clicks: sk.clicks.length, micLayerId: sk.audio.micLayerId, imported: r.imported };
    }
    case 'altercut_camera_bubble': { const { projectId, ...patch } = a; return brief(await up('camera', { patch })); }
    case 'altercut_zoom_regions': {
      if (a.action === 'auto') return brief(await api('/api/screen-kit/auto-zoom', 'POST', { projectId: P, mode: a.mode || 'auto', maxZooms: a.maxZooms, scale: a.scale, keepManual: a.keepManual }));
      if (a.action === 'at_playhead') return brief(await up('zooms', { action: 'add', items: [{ start: Math.max(0, (a.at || 0) - 0.4), end: (a.at || 0) + 2.2, x: a.items?.[0]?.x ?? 50, y: a.items?.[0]?.y ?? 50, scale: a.scale || 2, source: 'ai' }] }));
      return brief(await list('zooms'));
    }
    case 'altercut_click_effects': {
      let r;
      if (a.cursorLog) r = await api('/api/screen-kit/cursor', 'POST', { projectId: P, text: a.cursorLog });
      if (a.fromCursor && !a.cursorLog) {
        const st = await api('/api/projects/' + encodeURIComponent(P));
        r = await api('/api/screen-kit/cursor', 'POST', { projectId: P, samples: (st.p.screenKit?.cursor?.log || []).map((s) => ({ t: s[0], x: s[1], y: s[2], click: s[3] })) });
      }
      if (a.style) r = await up('clickStyle', { patch: a.style, applyToAll: !!a.applyToAll });
      if (a.cursor) r = await up('cursor', { patch: a.cursor });
      if (a.action) r = await list('clicks');
      return r ? brief(r) : api('/api/screen-kit/state', 'POST', { projectId: P });
    }
    case 'altercut_frame_background': {
      const { projectId, size, padding, ...patch } = a;
      if (Number.isFinite(padding)) patch.pad = { t: padding, r: padding, b: padding, l: padding };
      if (size) {
        const doc = await api('/api/projects/' + encodeURIComponent(P));
        const { customCanvas, ...rest } = doc.p;
        await api('/api/timeline/patch', 'POST', { projectId: P, patch: { ...rest, size }, summary: 'screen kit: output ratio ' + size });
      }
      return brief(await up('frame', { patch }));
    }
    case 'altercut_speed_segments': return brief(await list('speeds'));
    case 'altercut_annotations': {
      let r;
      if (a.captionAnim) {
        const doc = await api('/api/projects/' + encodeURIComponent(P));
        r = await api('/api/timeline/patch', 'POST', { projectId: P, patch: { captionStyle: { ...(doc.p.captionStyle || {}), anim: a.captionAnim === 'none' ? undefined : a.captionAnim } }, summary: 'caption animation ' + a.captionAnim });
      }
      if (a.action || a.items) r = await list('annotations');
      return r?.screenKit || r?.p ? brief(r) : { ok: true };
    }
    case 'altercut_screen_audio': {
      const patch = {};
      if (Number.isFinite(a.systemGain)) patch.systemGain = a.systemGain;
      if (Number.isFinite(a.micGain)) patch.micGain = a.micGain;
      if (Object.keys(patch).length) await up('audio', { patch });
      return api('/api/screen-kit/state', 'POST', { projectId: P });
    }
    default: throw Error('Unknown tool: ' + name);
  }
}
