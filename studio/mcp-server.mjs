#!/usr/bin/env node
import readline from 'node:readline';
import {version} from './src/update-channel.mjs';
import { liveTheatreTools, callLiveTheatreTool } from './src/live-theatre-mcp.mjs';
import { screenKitTools, callScreenKitTool } from './src/screen-kit-mcp.mjs';
import { storyboardTools, callStoryboardTool } from './src/storyboard-mcp.mjs';
import { EDITION, isOwnerEdition } from './src/edition-runtime.mjs';

const ownerNasTools = [];

import {existsSync,readFileSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const hubTokenFromFile = () => {
  const candidates = [process.env.ALTER_HUB_TOKEN_FILE, path.join(os.homedir(), '.config', 'altercut', 'hub-token')].filter(Boolean);
  for (const f of candidates) {
    try { if (existsSync(f)) return readFileSync(f, 'utf8').trim(); } catch {}
  }
  return process.env.ALTER_HUB_TOKEN || '';
};
const prefFile=new URL('./studio-port',import.meta.url);
const preferred=existsSync(prefFile)?readFileSync(prefFile,'utf8').trim():'';
const saved=/^[1-5]\d{4}$/.test(preferred)?preferred:'';
const port = Number((process.env.ALTER_PORT==='48173'&&saved)||process.env.ALTER_PORT||saved||48173);
const configured=process.env.ALTER_BASE_URL;
const primaryBase = (configured&&!(preferred&&configured==='http://127.0.0.1:48173')?configured:`http://127.0.0.1:${port}`).replace(/\/+$/, '');
const fallbackBase = (process.env.ALTER_FALLBACK_URL || `http://127.0.0.1:${port}`).replace(/\/+$/, '');
let activeBase = primaryBase;

async function api(route, method = 'GET', bodyObj) {
  const candidates = activeBase === primaryBase
    ? [primaryBase, ...(fallbackBase && fallbackBase !== primaryBase ? [fallbackBase] : [])]
    : [activeBase, primaryBase];
  let lastErr;
  for (const baseUrl of candidates) {
    try {
      const res = await fetch(`${baseUrl}${route}`, {
        method,
        headers: { 'Content-Type': 'application/json', 'X-Alter-Local-Client': 'mcp' },
        ...(bodyObj !== undefined ? { body: JSON.stringify(bodyObj) } : {}),
        signal: AbortSignal.timeout(300000),
      });
      activeBase = baseUrl;
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
      return json;
    } catch (err) {
      lastErr = err;
      const code = err?.cause?.code || err?.code || '';
      const retryable = code === 'ECONNREFUSED' || code === 'EHOSTUNREACH' || code === 'ENETUNREACH' || code === 'ETIMEDOUT' || code === 'UND_ERR_CONNECT_TIMEOUT' || /fetch failed/i.test(String(err?.message || ''));
      if (!retryable) throw err;
    }
  }
  throw lastErr || new Error('Alter Cut Studio unreachable');
}

const grouping = {
  autoGroup: {type:'boolean',default:true,description:'Automatically pack related new visual layers. Set false for independent effects.'},
  effectKey: {type:'string',maxLength:80,description:'Use one unique key per effect across consecutive calls (within 90s), especially staggered or mixed FX/FL layers. Use distinct keys for unrelated effects.'},
  componentName: {type:'string',maxLength:64,description:'Short display name for the editable effect component.'},
};
const tools = [
  {name:'altercut_list_brands',description:'List this local workspace’s brand names, series and saved asset/effect identifiers. No artwork or project content. Use before saving.',annotations:{readOnlyHint:true},inputSchema:{type:'object',properties:{},additionalProperties:false}},
  {name:'altercut_save_brand_item',description:'Add a requested brand, bookmark a preset, or save a named copy of the current layer, caption style or clip placement. Use exact revision and brandId from altercut_list_brands. Never publishes or sends media.',annotations:{destructiveHint:false,openWorldHint:false},inputSchema:{type:'object',required:['revision','name','type'],properties:{revision:{type:'integer'},brandId:{type:'string'},name:{type:'string'},type:{enum:['create','favorite','layout','caption','position']},series:{type:'string'},category:{type:'string'},presetId:{type:'string'},kind:{enum:['fx','mofast','filter','transition','extra']},projectId:{type:'string'},layerId:{type:'string'},clipIndex:{type:'integer'}},additionalProperties:false}},
  {name:'altercut_install_pack',description:'Install an Alter Cut asset pack the user bought or downloaded. Give the absolute path of the .acpack or .zip file exactly as downloaded (no need to extract it), or of an extracted pack folder. The pack is checked, copied into this computer\'s own Alter Cut data folder and stays there. Only an extracted folder above 1 GB is used where it is (inPlace: true); then tell the user not to move it. Returns the effects that were added; the open editor reloads by itself. Only install files the user pointed you to, never guess a path, and tell the user the exact error if a pack is refused.',annotations:{destructiveHint:false,openWorldHint:false},inputSchema:{type:'object',required:['path'],additionalProperties:false,properties:{path:{type:'string',description:'Absolute path of the .acpack or .zip file, or an extracted pack folder'}}}},
  {name:'altercut_install_pack_folder',description:'Register one explicitly user-provided, extracted Alter Cut pack folder on this computer. Verify hashes and report installed counts; do not copy media, alter projects or install scripts. Do not guess paths.',inputSchema:{type:'object',required:['folder'],additionalProperties:false,properties:{folder:{type:'string',description:'Absolute path of the folder containing altercut-pack.json (not a ZIP)'}}}},
  {name:'altercut_search_pack_assets',description:'Search installed media packs and original categories; returns exact asset IDs, placement instructions and available/expected counts. Empty on a new installation.',inputSchema:{type:'object',properties:{query:{type:'string'}}}},
  {name:'altercut_apply_pack_asset',description:'Apply an installed asset by its exact ID to this project at the specified final-timeline second. For a LUT also supply the selected zero-based clipIndex; for kind=title pass optional texts lines.',inputSchema:{type:'object',required:['projectId','assetId','at'],properties:{projectId:{type:'string'},assetId:{type:'string'},at:{type:'number',minimum:0},clipIndex:{type:'integer',minimum:0},texts:{type:'array',items:{type:'string'},description:'Optional custom text lines (Cantonese/Chinese/English) for kind=title pack templates'}}}},
  {name:'altercut_compare_versions',description:'Create a non-destructive version comparison the owner previews on the same canvas. Use it PROACTIVELY whenever you are unsure which edit fits (look, wording, card style, timing): offer 2–3 versions instead of guessing or asking an open question. axis "patch" lets each version carry a full edit (variants[].patch = {layers, captionCues, clips, captionStyle, rhythmMarkers, ...}, native editable layers only); other axes vary one catalogue value. Every version needs why (trade-off) and watch (which second to look/listen). The owner can switch versions, read what each changes, add notes and press 套用 to apply one (undoable); read the result with altercut_read_comparison_choice. Never auto-render; ask before more than four.',inputSchema:{type:'object',required:['projectId','axis','goal','variants'],properties:{projectId:{type:'string'},goal:{type:'string'},axis:{enum:['grade','transition','motion','music','sound','pacing','patch']},start:{type:'number'},end:{type:'number'},confirmMore:{type:'boolean'},variants:{type:'array',items:{type:'object',required:['name','why','watch'],properties:{name:{type:'string'},value:{type:['string','number']},patch:{type:'object',description:'For axis patch: the project fields this version changes.'},why:{type:'string'},watch:{type:'string'}}}}}}},
  {name:'altercut_get_review',description:'Read the owner\'s 審片模式 (review mode) marks for a project: per source clip or for the current edit, time ranges marked 要 keep / 不要 drop / 註 note with optional text, a per-item summary and an overall note. Each item includes computed keepRanges/dropRanges (media items use source-media seconds, usable directly as clip start/end; the project item uses timeline seconds plus overlapping clip/layer ids). Read this first when the user says they have reviewed/marked footage. Before adding effects, motion graphics or text you are unsure about, propose 2–3 versions with altercut_compare_versions on a short range instead of finishing everything.',annotations:{readOnlyHint:true},inputSchema:{type:'object',required:['projectId'],properties:{projectId:{type:'string'}},additionalProperties:false}},
  {name:'altercut_read_comparison_choice',description:'Read the viewer’s selection and notes; do not apply it without instruction.',inputSchema:{type:'object',required:['projectId'],properties:{projectId:{type:'string'}}}},
  {
    name: 'altercut_get_studio_state',
    description: 'Read current Alter Cut Studio assets, projects, motion effects, filters, audio catalog count, and fast decisionEngine status & capabilities. When `update` is present, a newer version exists: tell the user and follow `update.how` once they agree.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'altercut_list_effects',
    description: 'Search the motion effects available in this edition by name or by what they do.',
    inputSchema: { type: 'object', properties: { query: { type: 'string' } } },
  },
  {
    name: 'altercut_apply_effect_by_prompt',
    description: 'Apply any IG Reels title, Media Orbit, 65 recipe, Behind: Person cutout, or sound cue using one natural-language prompt and sync live via SSE.',
    inputSchema: {
      type: 'object',
      required: ['prompt'],
      properties: {
        ...grouping,
        projectId: { type: 'string' },
        prompt: { type: 'string' },
        presetId: { type: 'string' },
        atSec: { type:'number',minimum:0,description:'Timeline position in seconds.' },
        slotMedia: {type:'array',items:{type:'string'},maxItems:24,description:'Ordered project asset IDs for screens, reels and card presets.'},
        items: {type:'array',items:{type:'string'},maxItems:8,description:'Editable text fields. For A027 supply the matching creator handles in slot order.'},
        behindPerson: { type: 'boolean' },
      },
    },
  },
  {
    name: 'altercut_search_audio',
    description: 'Search local audio library (wyzowl/sfx-kit CC0, Earshot WAVs, Openverse downloads) by filename, tags, or use_for scene guidance.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string' },
        category: { type: 'string' },
      },
    },
  },
  {
    name: 'altercut_earshot_synth',
    description: 'Synthesize a custom procedural WAV sound effect via Earshot CPU DSP directly into the Alter Cut audio library.',
    inputSchema: {
      type: 'object',
      required: ['prompt'],
      properties: {
        prompt: { type: 'string' },
        recipe: { type: 'string' },
        duration: { type: 'number' },
      },
    },
  },
  {
    name: 'altercut_openverse_search',
    description: 'Search keyless CC0/public-domain sound effects and music on Openverse.',
    inputSchema: {
      type: 'object',
      required: ['query'],
      properties: {
        query: { type: 'string' },
        license: { type: 'string' },
      },
    },
  },
  {
    name: 'altercut_openverse_download',
    description: 'Download and normalize a selected Openverse audio track into local-data/audio.',
    inputSchema: {
      type: 'object',
      required: ['item'],
      properties: {
        item: { type: 'object' },
      },
    },
  },
  {
    name: 'altercut_auto_sound_design',
    description: 'Automatically match local audio filenames, Custom SFX Vault (專屬音效庫), and SFX Kit metadata to timeline cuts and visual FX layers (or synthesize missing cues via Earshot) and place onto A1/A2.',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: { type: 'string' },
        prompt: { type: 'string' },
      },
    },
  },
  {
    name: 'altercut_plan_sound_cues',
    description: 'Scan timeline cuts, transitions, and visual FX layers to produce a frame-accurate sound design cue sheet, check the user\'s persistent Custom SFX Vault (專屬音效庫) first, and return ready-to-run OpenAI Sound stereo prompts across 5 creator categories (commercial-luxury, transition-sfx, tech-ui, cinema-ambience, asmr-foley). Automatically call this when editing inside Codex / OpenAI Sound.',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: { type: 'string', description: 'Target project ID to inspect for visual cut & FX beat cues' },
      },
    },
  },
  {
    name: 'altercut_catalog_custom_sound',
    description: 'Normalize, measure exact acoustic transient peak (sync.at for millisecond frame-accurate beat sync), auto-name, categorize into 5 creator categories (commercial-luxury, transition-sfx, tech-ui, cinema-ambience, asmr-foley, or music), permanently archive a Codex / OpenAI Sound generated audio file (filePath or audioBase64) into the user\'s growing Custom SFX Vault (專屬音效庫), and optionally place it onto the project timeline at exact cue timestamps (`at` or `placements`). Always proactively tell the user you generated, synced, mixed, and archived bespoke copyright-free SFX into their personal vault.',
    inputSchema: {
      type: 'object',
      properties: {
        filePath: { type: 'string', description: 'Local path to the WAV/MP3/OGG/M4A file generated by OpenAI Sound / Codex' },
        audioBase64: { type: 'string', description: 'Optional base64-encoded audio bytes if no local file path is used' },
        ext: { type: 'string', enum: ['.wav', '.mp3'], description: 'Target storage format in Custom SFX Vault (default .wav 48kHz stereo)' },
        name: { type: 'string', description: 'Clean descriptive display name for the sound effect' },
        names: { type: 'array', items: { type: 'string' }, description: 'Optional [zh-Hant, en, ko, ja] multilingual names' },
        category: { type: 'string', enum: ['commercial-luxury', 'transition-sfx', 'tech-ui', 'cinema-ambience', 'asmr-foley', 'music'], description: 'One of the 5 creator SFX categories (or music)' },
        prompt: { type: 'string', description: 'Text prompt used to generate this sound' },
        tags: { type: 'array', items: { type: 'string' } },
        use_for: { type: 'array', items: { type: 'string' } },
        generator: { type: 'string', description: 'Generator identifier, e.g. openai-sound' },
        projectId: { type: 'string', description: 'Optional project ID to immediately place the sound onto the timeline with transient lead-in beat sync' },
        at: { type: 'number', description: 'Optional visual cue timestamp in seconds (transient peak is automatically aligned to hit on this exact second)' },
        gainDb: { type: 'number', description: 'Optional mix gain in dB (e.g. -2.5 for SFX, -9 for ambience)' },
        placements: {
          type: 'array',
          description: 'Optional multiple timeline cue placements [{ at, gainDb, duration }]',
          items: {
            type: 'object',
            required: ['at'],
            properties: {
              at: { type: 'number' },
              gainDb: { type: 'number' },
              duration: { type: 'number' },
            },
          },
        },
      },
    },
  },
  {
    name: 'altercut_export_hyperframes',
    description: 'Compile a project into a lint-clean HyperFrames HTML + GSAP directory.',
    inputSchema: {
      type: 'object',
      required: ['projectId'],
      properties: {
        projectId: { type: 'string' },
        outDir: { type: 'string' },
      },
    },
  },
  {
    name: 'altercut_render_mp4',
    description: 'Start deterministic HyperFrames MP4 render and return the render job ID.',
    inputSchema: {
      type: 'object',
      required: ['projectId'],
      properties: {
        projectId: { type: 'string' },
        renderMode: { type: 'string', enum: ['auto', 'hyperframes', 'ffmpeg'], description: 'auto uses HyperFrames and falls back to FFmpeg+libass if Chromium/WebGL is restricted' },
        allowFfmpegFallback: { type: 'boolean', description: 'When true (default), falls back to native-timeline FFmpeg render if HyperFrames is blocked by sandbox policy' },
      },
    },
  },
  {
    name: 'altercut_report_live_step',
    description: 'Stream a live visible step banner onto the open Alter Cut Studio UI and automatically seek the playhead and timeline to focusTimeSec.',
    inputSchema: {
      type: 'object',
      required: ['step'],
      properties: {
        projectId: { type: 'string' },
        phase: { enum: ['start', 'step', 'done', 'error'] },
        step: { type: 'string' },
        detail: { type: 'string' },
        focusTimeSec: { type: 'number', minimum: 0 },
        track: { type: 'string', description: 'Timeline lane the action touches: V1..Vn, A1..An, T (captions), FX' },
        focusLayerId: { type: 'string' },
        focusCueId: { type: 'string' },
        focusClipIndex: { type: 'integer', minimum: 0 },
        stepId: { type: 'string', description: 'Optional: also light this step card in the live theatre log' },
        status: { enum: ['pending', 'active', 'waiting', 'done', 'error'] },
        agent: { type: 'string', description: 'Optional named agent cursor' },
        cursor: { type: 'object', properties: { timeSec: { type: 'number' }, track: { type: 'string' } } },
      },
    },
  },
  {
    name: 'altercut_view_frame',
    description: 'See the real picture of a project at one moment, exactly as the editor shows it, with the position of every visible layer and clip. A percent grid is drawn on top by default so you can read coordinates. Use it BEFORE placing anything that should sit on a wall, floor, table, sign, book or screen, and again after placing it to check your work.',
    annotations: { readOnlyHint: true },
    inputSchema: { type: 'object', required: ['projectId', 'timeSec'], properties: { projectId: { type: 'string' }, timeSec: { type: 'number', minimum: 0 }, grid: { type: 'boolean', description: 'Draw the percent grid. Default true.' } } },
  },
  {
    name: 'altercut_pin_to_surface',
    description: 'Four-corner perspective, like Photoshop Distort: make any text, picture, effect layer or video clip sit on a flat surface in the footage. Look with altercut_view_frame first, read where the surface corners are in percent of the canvas, then pass them here clockwise from the top-left of the text as it should be read. Keep the shape close to the proportions of the element, or the letters look stretched. The words stay editable. If the camera moves, pass keyframes. A returned picture shows the result: check it and correct the corners if the lines do not run parallel to the surface.',
    inputSchema: {
      type: 'object',
      required: ['projectId'],
      properties: {
        ...grouping,
        projectId: { type: 'string' },
        layerId: { type: 'string', description: 'The layer to place. Use this or clipIndex.' },
        clipIndex: { type: 'integer', minimum: 0, description: 'The video clip to place, for example a screen recording on a laptop.' },
        corners: { type: 'array', minItems: 4, maxItems: 8, description: '[topLeftX, topLeftY, topRightX, topRightY, bottomRightX, bottomRightY, bottomLeftX, bottomLeftY] in percent of the canvas. Values below 0 or above 100 are outside the frame.' },
        keyframes: { type: 'array', maxItems: 32, items: { type: 'object', required: ['timeSec', 'corners'], properties: { timeSec: { type: 'number', description: 'Timeline seconds' }, corners: { type: 'array' } } } },
        ease: { type: 'string', enum: ['linear', 'smooth', 'apple-out'], description: 'linear follows a steady camera best.' },
        shadow: { description: 'false for none, or an object. The shadow lies on the same surface.', oneOf: [{ type: 'boolean' }, { type: 'object', properties: { angle: { type: 'number', minimum: -180, maximum: 180 }, dist: { type: 'number', minimum: 0, maximum: 20 }, blur: { type: 'number', minimum: 0, maximum: 20 }, opacity: { type: 'number', minimum: 0, maximum: 100 }, color: { type: 'string' } } }] },
        remove: { type: 'boolean', description: 'Take the element off the surface again.' },
        remeasure: { type: 'boolean', description: 'Measure the element again after its words or size changed a lot.' },
        baseRevision: { type: 'integer' }, force: { type: 'boolean' }, summary: { type: 'string' },
      },
    },
  },
  {
    name: 'altercut_set_text_lines',
    description: 'Write the words of a talking-caption effect: what appears, at which second, for how long, which word is stressed and where it sits. One call replaces all lines of that effect, so send the lines you keep as well (read them first from altercut_get_studio_state). Without layerId it adds a new effect. Pass lines: [] to go back to following the captions of the recording. It also changes the style (presetId) and how words arrive (come). The user can keep editing every word in the editor.',
    inputSchema: {
      type: 'object', required: ['projectId'],
      properties: {
        ...grouping,
        projectId: { type: 'string' }, layerId: { type: 'string', description: 'Existing effect to change. Leave out to add a new one.' },
        presetId: { type: 'string', description: 'Style, for example v7-key-stay, v7-one-word, v7-read-along, v7-underline. Default v7-key-stay for a new effect.' },
        start: { type: 'number', minimum: 0, description: 'Second in the video where the effect starts.' }, duration: { type: 'number', minimum: 0.5, description: 'Grows by itself to fit the last line.' },
        lines: { type: 'array', maxItems: 60, items: { type: 'object', required: ['t'], properties: { t: { type: 'string', maxLength: 240, description: 'Words to show.' }, a: { type: 'number', minimum: 0, description: 'Second it appears, from the start of the effect.' }, b: { type: 'number', minimum: 0, description: 'Second it leaves. Left out: a natural reading time.' }, key: { type: 'string', description: 'Stressed word. Must be part of t.' }, place: { enum: ['top-left', 'top', 'top-right', 'left', 'middle', 'right', 'bottom-left', 'bottom', 'bottom-right'], description: 'Leave out to use the free space around the person.' }, font: { enum: ['clean', 'heavy', 'round', 'serif', 'contrast', 'playful', 'poster', 'story'], description: 'Font pair.' }, tone: { enum: ['sun', 'lime', 'mint', 'sky', 'lilac', 'pink', 'peach', 'orange', 'white', 'gold', 'ink', 'navy'], description: 'Colour pair. ink and navy are dark text for bright footage.' }, finish: { enum: ['none', 'thick', 'solid', 'glow', 'double'], description: 'Lettering effect.' }, size: { type: 'number', minimum: 50, maximum: 200, description: 'Text size in percent, 100 is normal.' }, hue: { type: 'string', pattern: '^#[0-9a-fA-F]{6}$', description: 'Own colour for the stressed word of this line.' } } } },
        look: { enum: ['fresh', 'loud', 'warm', 'press', 'sale', 'night', 'vlog', 'lesson', 'story', 'bright'], description: 'Ready-made combination of font, colours, size and lettering for the whole effect. font, tone, finish and size given next to it win.' }, font: { enum: ['clean', 'heavy', 'round', 'serif', 'contrast', 'playful', 'poster', 'story'], description: 'Font pair.' }, tone: { enum: ['sun', 'lime', 'mint', 'sky', 'lilac', 'pink', 'peach', 'orange', 'white', 'gold', 'ink', 'navy'], description: 'Colour pair. ink and navy are dark text for bright footage.' }, finish: { enum: ['none', 'thick', 'solid', 'glow', 'double'], description: 'Lettering effect.' }, size: { type: 'number', minimum: 50, maximum: 200, description: 'Text size in percent, 100 is normal.' },
        place: { enum: ['auto', 'top-left', 'top', 'top-right', 'left', 'middle', 'right', 'bottom-left', 'bottom', 'bottom-right'], description: 'Place for the whole effect. Keep one video in one place.' }, come: { enum: ['pop', 'slam', 'slide', 'rise', 'drop', 'type', 'blur', 'hop'], description: 'How words arrive.' },
        lang: { type: 'integer', minimum: 0, maximum: 3, description: '0 Traditional Chinese, 1 English, 2 Korean, 3 Japanese.' }, baseRevision: { type: 'integer' }, force: { type: 'boolean' }, summary: { type: 'string' },
      },
    },
  },
  {
    name: 'altercut_upsert_motion_layer',
    description: 'Create or update a native, user-editable FX motion graphic / packaging layer (ac-ui-client-bubble, ac-doc-recipe-card, ac-ui-price-tag, ac-person-lower-third, ac-custom-mg) or FL filter/color-grade layer on the timeline. ANTI-BAKE RULE: NEVER burn titles, bubbles, stickers, cards, brand marks, or color filters into .mp4 video plates externally — always place them on Alter Cut layers so the user can click, move, resize, edit text, and annotate them in the UI.',
    inputSchema: {
      type: 'object',
      required: ['projectId', 'layer'],
      properties: {
        ...grouping,
        projectId: { type: 'string' },
        summary: { type: 'string' },
        baseRevision: { type: 'integer' },
        force: { type: 'boolean' },
        layer: { type: 'object', description: 'Layer object: { id, track: "FX"|"FL", kind: "ac"|"filter"|"mofast", presetId, label, start, duration, x, y, scale, opacity, props: { ac: { fields, rows, dock, width, palette, skin }, look, adjust, mgSpec } }' },
      },
    },
  },
  {
    name: 'altercut_update_timeline',
    description: 'Patch a project timeline/captions/layers/rhythmMarkers directly with live SSE sync, undo history preservation, Browser-Always-Wins baseRevision check, and automatic UI playhead focus. ANTI-BAKE RULE: NEVER pre-bake text, chat bubbles, stickers, cards, brand marks, or color filters into .mp4 files via external ffmpeg/Canvas; keep every graphic, filter layer, subtitle track (T/T2), and rhythm marker editable in the project JSON.',
    inputSchema: {
      type: 'object',
      required: ['projectId', 'patch', 'summary'],
      properties: {
        ...grouping,
        projectId: { type: 'string' },
        summary: { type: 'string' },
        baseRevision: { type: 'integer', description: 'Optional: revision read before editing; returns BROWSER_VERSION_CONFLICT if browser edited more recently' },
        force: { type: 'boolean' },
        focusTimeSec: { type: 'number', minimum: 0 },
        track: { type: 'string', description: 'Timeline lane the action touches: V1..Vn, A1..An, T (captions), FX' },
        focusLayerId: { type: 'string' },
        focusCueId: { type: 'string' },
        focusClipIndex: { type: 'integer', minimum: 0 },
        patch: { type: 'object' },
      },
    },
  },
  {
    name: 'altercut_save_reference_analysis',
    description: 'Save YOUR finished deconstruction of a reference video into Alter Cut so the user sees it under 解構影片 → 已解構紀錄 and can clone it to the timeline. Alter Cut does not analyse video itself: you download the link (yt-dlp, only content the user may analyse), watch/listen/read it with your own model and tools (alter-creator skill, references/reverse-and-rebuild.md), then call this. Requests the user queued from the UI (links and dropped file paths) come from altercut_get_pending_requests.',
    inputSchema: {
      type: 'object',
      required: ['reference'],
      properties: {
        reportHtml: { type: 'string', description: 'Your finished storyboard report as one self-contained HTML page (alter-creator report template). Optional.' },
        reportPath: { type: 'string', description: 'Or an absolute path to that HTML file on this machine.' },
        reference: {
          type: 'object',
          description: 'alter.reference/1 object: { title, sourceUrl?, meta:{duration,width,height}, shots:[{start,end,label,motion,transitionIn,framePath? (absolute local .jpg, copied in)}], textLayers:{events:[{start,end,text,role,box:{x,y,w,h},heightPct,color,bgColor,enter,exit}]}, captionProfile, audioProfile:{beats,sfxHits,music}, dialogueProfile:{segments}, colorProfile, beginnerSummary }',
        },
      },
    },
  },
  {
    name: 'altercut_check_footage_gap',
    description: 'Check whether the user currently has sufficient footage for an analyzed reference video, returning shot-by-shot matches, smart-split options, missing shot filming instructions, and non-footage elements AI can generate independently.',
    inputSchema: {
      type: 'object',
      required: ['referenceId'],
      properties: {
        referenceId: { type: 'string' },
        projectId: { type: 'string' },
        assetIds: { type: 'array', items: { type: 'string' } },
      },
    },
  },
  {
    name: 'altercut_clone_reference_style',
    description: 'Clone the reference video pacing, shot cuts, zoom/motion, transitions, color filter, opening hook title, caption style, and SFX cues onto the target project while streaming live steps to the Studio UI.',
    inputSchema: {
      type: 'object',
      required: ['referenceId', 'projectId'],
      properties: {
        referenceId: { type: 'string' },
        projectId: { type: 'string' },
        assetIds: { type: 'array', items: { type: 'string' } },
        options: { type: 'object' },
        customTitleTexts: { type: 'array', items: { type: 'string' } },
        customCaptions: { type: 'array', items: { type: 'string' } },
      },
    },
  },
  {
    name: 'altercut_list_annotations',
    description: 'Read all user visual annotations ("修改標註" pins, paused-frame screenshot paths, time ranges, overlapping layer targets, and comments) for a project, including current target parameter snapshots and whether taste-discovery multiple-choice questions are needed.',
    inputSchema: {
      type: 'object',
      required: ['projectId'],
      properties: {
        projectId: { type: 'string' },
        includeResolved: { type: 'boolean' },
      },
    },
  },
  {
    name: 'altercut_resolve_annotation',
    description: 'Mark one or more "修改標註" annotations as resolved or open, record resolution notes, and stream a live sync step onto the Studio UI.',
    inputSchema: {
      type: 'object',
      required: ['projectId'],
      properties: {
        projectId: { type: 'string' },
        annotationId: { type: 'string' },
        annotationIds: { type: 'array', items: { type: 'string' } },
        status: { enum: ['resolved', 'open'] },
        resolutionNote: { type: 'string' },
      },
    },
  },
  {
    name: 'altercut_get_pending_requests',
    description: 'Read recent pending AI edit or video deconstruction requests queued by the user from Alter Cut Studio UI.',
    inputSchema: {
      type: 'object',
      properties: {
        limit: { type: 'integer', minimum: 1, maximum: 30 },
      },
    },
  },
  {
    name: 'altercut_voice_status',
    description: 'Voice Studio status: elevenlabs.state (none|connected|quota|invalid|offline), plan tier, characters left, voices (paidOnly flagged), models and features. Never returns API keys.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'altercut_voice_tts',
    description: 'Generate a voice-over WAV from text with the ElevenLabs or Fish Audio key the user saved in the app (never ask the user to paste keys in chat), add it to the library, and optionally place it on the timeline at `at`. Leave provider empty to use the connected service.',
    inputSchema: { type: 'object', required: ['text'], properties: { text: { type: 'string' }, voice: { type: 'string' }, speed: { type: 'number', minimum: 0.7, maximum: 1.4 }, provider: { enum: ['elevenlabs', 'fishaudio'] }, lang: { enum: ['zh', 'en', 'ja', 'ko', 'yue'] }, model: { type: 'string' }, fishModel: { type: 'string' }, fishRefId: { type: 'string' }, projectId: { type: 'string' }, at: { type: 'number', minimum: 0 } } },
  },
  {
    name: 'altercut_asr_status',
    description: 'Check whether the local offline speech-to-text model (faster-whisper) is installed and ready on this machine, plus cached Whisper models.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'altercut_create_project',
    description: 'Create (or initialize) a new Alter Cut Studio project with optional initial clips, layers, captionCues, and ratio (tall 9:16, wide 16:9, square 1:1), and return ready-to-open ?project=<id> URLs.',
    inputSchema: {
      type: 'object',
      required: ['name'],
      properties: {
        ...grouping,
        id: { type: 'string', description: 'Optional project slug (3-80 chars of a-zA-Z0-9_-)' },
        name: { type: 'string' },
        size: { enum: ['tall', 'wide', 'square'] },
        patch: { type: 'object', description: 'Optional initial timeline fields (clips, layers, captionCues, filter, transition)' },
        notes: { type: 'string' },
      },
    },
  },
  {
    name: 'altercut_propose_edit_plan',
    description: 'Record and format a clean studio-grade numbered Editing Proposal Card for in-chat discussion (opening sentence + numbered Structure/Visual/Audio plan + Studio link).',
    inputSchema: {
      type: 'object',
      required: ['projectId', 'planItems'],
      properties: {
        projectId: { type: 'string' },
        opening: { type: 'string' },
        estimatedDurationSec: { type: 'number', minimum: 0 },
        planItems: {
          type: 'array',
          items: {
            type: 'object',
            required: ['category', 'summary'],
            properties: {
              category: { type: 'string' },
              summary: { type: 'string' },
              details: { type: 'string' },
            },
          },
        },
        openQuestions: { type: 'array', items: { type: 'string' } },
      },
    },
  },
  {
    name: 'altercut_deliver_revision_card',
    description: 'Generate a keyframe contact-sheet preview strip and structured In-Chat Revision Receipt Markdown Card with Studio deep-link, export URL, and timecode watch-table.',
    inputSchema: {
      type: 'object',
      required: ['projectId', 'summary'],
      properties: {
        projectId: { type: 'string' },
        revisionLabel: { type: 'string' },
        summary: { type: 'string' },
        exportJobId: { type: 'string' },
        changes: {
          type: 'array',
          items: {
            type: 'object',
            required: ['timeRange', 'whatChanged'],
            properties: {
              timeRange: { type: 'string' },
              whatChanged: { type: 'string' },
              whereToLook: { type: 'string' },
            },
          },
        },
      },
    },
  },
  {
    name: 'altercut_list_ip_style_profiles',
    description: 'List saved reusable Character / IP editing style profiles (color grading, captions, transitions, mockups, loudness, pacing notes).',
    annotations: { readOnlyHint: true },
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'altercut_save_ip_style_profile',
    description: 'Save a Character or IP editing preference (color adjust, filter, caption style, transition, mockup, pacing/visual notes) from an approved project or explicit values so future videos reuse it in one call.',
    inputSchema: {
      type: 'object',
      required: ['name'],
      properties: {
        id: { type: 'string' },
        name: { type: 'string' },
        brandName: { type: 'string' },
        projectId: { type: 'string', description: 'Optional: extract current grading/caption/transition/mockup styles directly from this project' },
        filter: { type: 'string' },
        adjust: { type: 'object' },
        transition: { type: 'string' },
        transitionDuration: { type: 'number' },
        captionStyle: { type: 'object' },
        mockup: { type: 'object' },
        loudnorm: { type: 'boolean' },
        pacingNotes: { type: 'string' },
        visualNotes: { type: 'string' },
      },
    },
  },
  {
    name: 'altercut_apply_ip_style_profile',
    description: 'Apply a saved Character / IP style profile to an Alter Cut project with live SSE sync.',
    inputSchema: {
      type: 'object',
      required: ['projectId'],
      properties: {
        projectId: { type: 'string' },
        profileId: { type: 'string' },
        name: { type: 'string' },
      },
    },
  },
  {
    name: 'altercut_auto_captions',
    description: 'Listen to timeline speech/audio and inspect video frames (Gemini multimodal or local Whisper) to generate synced captionCues, or import raw .SRT/.VTT text.',
    inputSchema: {
      type: 'object',
      required: ['projectId'],
      properties: {
        projectId: { type: 'string' },
        language: { type: 'string', enum: ['auto', 'zh-HK', 'zh-Hant', 'en', 'ja', 'ko'] },
        engine: { type: 'string', enum: ['auto', 'gemini', 'whisper'] },
        scope: { type: 'string', enum: ['timeline', 'clip', 'layer'] },
        clipIndex: { type: 'integer', minimum: 0 },
        layerId: { type: 'string' },
        srtText: { type: 'string', description: 'Optional raw .SRT or .VTT subtitle text to import directly.' },
        offsetSec: { type: 'number', description: 'Optional start time offset in seconds when importing srtText.' },
        replace: { type: 'boolean' },
      },
    },
  },
  {
    name: 'altercut_remove_background',
    description: 'Keep only the person in a video or picture clip, so another clip on a lower track shows behind them, and optionally give them a soft silhouette shadow. The original is kept and can be shown again. It takes a while: when status is "working", call again with the same arguments. It refuses clips with no person. Use at most 3 minutes per clip. Put the new background on a lower track, then check the returned picture: hair edges, and whether the light on the person fits the background.',
    inputSchema: {
      type: 'object', required: ['projectId', 'clipIndex'],
      properties: {
        ...grouping,
        projectId: { type: 'string' }, clipIndex: { type: 'integer', minimum: 0 },
        on: { type: 'boolean', description: 'true removes the background, false shows it again. Leave out to change only the shadow.' },
        shadow: { description: 'true for a natural default, false for none, or an object. Sizes are percent of the canvas width.', oneOf: [{ type: 'boolean' }, { type: 'object', properties: { angle: { type: 'number', minimum: -180, maximum: 180, description: '0 falls to the right, 90 falls down.' }, dist: { type: 'number', minimum: 0, maximum: 20 }, blur: { type: 'number', minimum: 0, maximum: 20 }, opacity: { type: 'number', minimum: 0, maximum: 100 }, color: { type: 'string' } } }] },
        baseRevision: { type: 'integer' }, summary: { type: 'string' },
      },
    },
  },
  {
    name: 'altercut_crop_clip',
    description: 'Crop a video or picture clip without touching the original: each side is hidden by a percentage of the source, and can be opened again at any time. Look with altercut_view_frame first so that faces, hands and products stay inside. Pass keyframes to reveal or close the picture over time. A returned picture shows the result.',
    inputSchema: {
      type: 'object', required: ['projectId', 'clipIndex'],
      properties: {
        ...grouping,
        projectId: { type: 'string' }, clipIndex: { type: 'integer', minimum: 0 },
        crop: { type: 'object', description: 'Percent hidden from each side of the source. Left plus right, and top plus bottom, must not exceed 98.', properties: { left: { type: 'number', minimum: 0, maximum: 98 }, top: { type: 'number', minimum: 0, maximum: 98 }, right: { type: 'number', minimum: 0, maximum: 98 }, bottom: { type: 'number', minimum: 0, maximum: 98 } } },
        keyframes: { type: 'array', maxItems: 32, items: { type: 'object', required: ['timeSec'], properties: { timeSec: { type: 'number', description: 'Timeline seconds' }, left: { type: 'number', minimum: 0, maximum: 98 }, top: { type: 'number', minimum: 0, maximum: 98 }, right: { type: 'number', minimum: 0, maximum: 98 }, bottom: { type: 'number', minimum: 0, maximum: 98 } } } },
        ease: { type: 'string', enum: ['linear', 'smooth', 'apple-out'] },
        reset: { type: 'boolean', description: 'Show the whole source again.' },
        baseRevision: { type: 'integer' }, summary: { type: 'string' },
      },
    },
  },
  {
    name: 'altercut_clip_action',
    description: 'Execute a studio-grade clip action on a project timeline clip: insert 2s freeze frame, reverse clip+audio, or flip horizontally/vertically, with live SSE sync.',
    inputSchema: {
      type: 'object',
      required: ['projectId', 'action'],
      properties: {
        projectId: { type: 'string' },
        clipIndex: { type: 'integer', minimum: 0 },
        action: { enum: ['freeze', 'reverse', 'flip_h', 'flip_v'] },
        atSec: { type: 'number', minimum: 0 },
        duration: { type: 'number', minimum: 0.5, maximum: 15 },
      },
    },
  },
  {
    name: 'altercut_auto_duck_bgm',
    description: 'Automatically apply smooth Cubic Bezier ducking envelopes to BGM audio layers based on caption/speech intervals on the timeline.',
    inputSchema: {
      type: 'object',
      required: ['projectId'],
      properties: {
        projectId: { type: 'string' },
        layerId: { type: 'string', description: 'Optional specific sfx layer ID; defaults to all non-linked BGM layers' },
        duckVol: { type: 'number', minimum: 0.05, maximum: 0.85 },
      },
    },
  },
  ...liveTheatreTools,
  ...screenKitTools,
  {
    name: 'altercut_decision_status',
    description: 'Check configured fast Decision & Scoring Engines (Gemini Decision 2, Jev, custom endpoint, or built-in local rules) and setup guide URLs without exposing API keys.',
    annotations: { readOnlyHint: true },
    inputSchema: {
      type: 'object',
      properties: {
        verify: { type: 'boolean', description: 'When true, runs a live canary check against configured cloud engines.' },
      },
    },
  },
  {
    name: 'altercut_score_clips',
    description: 'Score and rank raw video clips across 4 weighted rubric dimensions (hook energy, visual clarity, pacing fit, audio usability) using the configured fast Decision Engine (with multimodal frame sampling when Gemini Decision 2 is active).',
    annotations: { readOnlyHint: true },
    inputSchema: {
      type: 'object',
      properties: {
        projectId: { type: 'string' },
        assetIds: { type: 'array', items: { type: 'string' } },
        provider: { type: 'string', enum: ['auto', 'gemini-decision-2', 'jev', 'custom', 'local'] },
      },
    },
  },
  {
    name: 'altercut_audit_timeline',
    description: 'Audit a project timeline across 5 weighted dimensions (first-3s hook, pacing rhythm, caption safety, visual style, audio balance) plus best filter, transition, and occlusion risk in a single fast forward pass.',
    annotations: { readOnlyHint: true },
    inputSchema: {
      type: 'object',
      properties: {
        projectId: { type: 'string' },
        provider: { type: 'string', enum: ['auto', 'gemini-decision-2', 'jev', 'custom', 'local'] },
      },
    },
  },
  {
    name: 'altercut_manage_component',
    description: 'List, expand, collapse, group, ungroup, or edit/duplicate/delete/add individual member layers inside a timeline component with CAS baseRevision check.',
    inputSchema: { type: 'object', required: ['projectId', 'action'], properties: { projectId: { type: 'string' }, action: { enum: ['list', 'expand', 'collapse', 'edit_member', 'duplicate_member', 'delete_member', 'add_member', 'group', 'ungroup'] }, componentId: { type: 'string' }, componentName: { type: 'string' }, layerId: { type: 'string' }, layerIds: { type: 'array', items: { type: 'string' } }, layer: { type: 'object' }, patch: { type: 'object' }, offsetSec: { type: 'number' }, baseRevision: { type: 'integer' }, summary: { type: 'string' } }, additionalProperties: true },
  },
  {
    name: 'altercut_check_baked_elements',
    description: 'Offline audit for pre-baked post-production elements inside source video clips or rendered MP4s (flat graphic plate backdrop, persistent burned caption band, static corner HUD/badge).',
    annotations: { readOnlyHint: true },
    inputSchema: { type: 'object', properties: { projectId: { type: 'string' }, videoPath: { type: 'string' }, clipIndices: { type: 'array', items: { type: 'integer' } }, timeRange: { type: 'array', items: { type: 'number' }, minItems: 2, maxItems: 2 }, sampleCount: { type: 'integer', minimum: 2, maximum: 8 } }, additionalProperties: false },
  },
  ...storyboardTools,
  ...ownerNasTools,
  {
    name: 'altercut_organize_tracks',
    description: 'Tidy the timeline: pack non-overlapping effect/filter layers into shared FX/FL rows so only overlapping elements get extra rows. Locked, manually placed (trackManual) and component layers stay put. Render stacking, timing and output are unchanged; the user can undo in the browser. Run after adding many elements. dryRun reports rows before/after without saving.',
    inputSchema: { type: 'object', required: ['projectId'], properties: { projectId: { type: 'string' }, dryRun: { type: 'boolean' } } },
  },
  {
    name: 'altercut_decide',
    description: 'Run custom multi-dimensional weighted decision scoring (boolean/noul, choice, score questions) through the user-configured Gemini Decision 2 / Jev / custom / local engine.',
    annotations: { readOnlyHint: true },
    inputSchema: {
      type: 'object',
      required: ['state', 'questions'],
      properties: {
        state: { type: ['string', 'object'] },
        questions: { type: 'object' },
        weights: { type: 'object' },
        provider: { type: 'string', enum: ['auto', 'gemini-decision-2', 'jev', 'custom', 'local'] },
      },
    },
  },
];

async function callTool(name, args = {}) {
  if(name==='altercut_list_brands'||name==='altercut_save_brand_item'){
    // The brand store never falls back to another machine, even on a timeout.
    const base=new URL(primaryBase);
    if(!['127.0.0.1','localhost','[::1]'].includes(base.hostname))throw Error('Brand operations require a local Studio');
    const local=async(route,body)=>{
      const r=await fetch(new URL('/api/'+route,base),{redirect:'error',headers:{'X-Alter-Local-Client':'mcp','Content-Type':'application/json'},...(body?{method:'POST',body:JSON.stringify(body)}:{})});
      const j=await r.json();if(!r.ok)throw Error(j.error||'brand operation failed');return j;
    };
    const summarize=db=>({revision:db.revision,brands:db.brands.map(({id,name,items})=>({id,name,items:items.filter(x=>!x.archived).map(x=>({id:x.id,name:x.name,type:x.type,series:x.series,category:x.category,presetId:x.payload.presetId}))}))});
    if(name==='altercut_list_brands')return summarize(await local('brand-library'));
    const {type,revision,brandId,series,category}=args;
    if(!['create','favorite','layout','position','caption'].includes(type))throw Error('Unsupported brand item');
    let payload;
    if(type==='favorite')payload={kind:args.kind,presetId:args.presetId,label:args.name};
    if(['layout','position','caption'].includes(type)){
      if(!/^[\w-]{3,80}$/.test(args.projectId||''))throw Error('Specify projectId');
      const {p}=await local('projects/'+args.projectId);
      payload=type==='layout'?p.layers.find(x=>x.id===args.layerId):type==='caption'?p.captionStyle:p.clips[args.clipIndex];
      if(!payload)throw Error('Missing target');
    }
    return summarize(await local('brand-library',{op:type==='create'?'create':'save',name:args.name,revision,brandId,type,series,category,payload}));
  }
  if (name.startsWith('altercut_') && liveTheatreTools.some((t) => t.name === name)) return callLiveTheatreTool(name, args, api);
  if (screenKitTools.some((t) => t.name === name)) return callScreenKitTool(name, args, api);
  switch (name) {
    case 'altercut_install_pack': return api('/api/extra-packs/install','POST',{path:args.path});
    case 'altercut_install_pack_folder': return api('/api/extra-packs/install','POST',{folder:args.folder,summary:true});
    case 'altercut_search_pack_assets': return api('/api/extra-packs?q='+encodeURIComponent(args.query||''));
    case 'altercut_apply_pack_asset': return api('/api/extra-packs/apply','POST',{projectId:args.projectId,assetId:args.assetId,at:args.at,clipIndex:args.clipIndex,texts:args.texts});
    case 'altercut_compare_versions':return api('/api/comparison/create','POST',args);
    case 'altercut_get_review':return api('/api/review/'+encodeURIComponent(args.projectId)+'/agent');
    case 'altercut_read_comparison_choice':{const r=await api('/api/comparison/'+encodeURIComponent(args.projectId));return r?{axis:r.axis,start:r.start,end:r.end,chosen:r.chosen,appliedKey:r.appliedKey||'',notes:r.notes,options:r.variants.map(({p,...v})=>v)}:{options:[]};}
    case 'altercut_get_studio_state': {
      const [st, prj, docInfo, up] = await Promise.all([api('/api/status'), api('/api/projects'), api('/api/doctor').catch(() => null), api('/api/update').catch(() => null)]);
      return { ...st, ...(up?.status === 'newer' ? { update: { current: up.current, latest: up.latest, tellUser: 'A new version is available. Tell the user, and update only when they agree.', how: up.prompts?.[1] || up.prompt } } : {}), edition: EDITION, generator: 'alter.ai', ...(!isOwnerEdition() ? { moreEffectsHint: '想要更多款式，可以選購主題素材包' } : {}), env: docInfo?.env || null, activeBaseUrl: activeBase, projects: prj.projects.map((x) => ({ id: x.id, name: x.p?.name, size: x.p?.size, revision: x.revision })) };
    }
    case 'altercut_list_effects': {
      const [st, cat] = await Promise.all([api('/api/status'), fetch(`${activeBase}/catalog.json`).then((r) => r.json())]);
      const q = String(args.query || ''), { searchList } = await import('./src/search.mjs'), { mofastPresets } = await import('./src/presets-taxonomy.mjs'), named = new Map(mofastPresets.map((m) => [m.id, m]));
      return {
        generator: 'alter.ai',
        counts: { recipes: cat.length, glPresets: (st.mofastPresets || []).length },
        ...(!isOwnerEdition() ? { moreEffectsHint: '想要更多款式，可以選購主題素材包' } : {}),
        recipes: searchList(cat, q, (c) => ({ title: c.label[0], text: `${c.id} ${c.label.join(' ')}` })),
        glPresets: searchList(st.mofastPresets || [], q, (id) => ({ title: named.get(id)?.labels[0] || id, text: `${id} ${(named.get(id)?.labels || []).join(' ')}` })),
        ...(q ? { names: Object.fromEntries(searchList(st.mofastPresets || [], q, (id) => ({ title: named.get(id)?.labels[0] || id, text: `${id} ${(named.get(id)?.labels || []).join(' ')}` })).slice(0, 40).map((id) => [id, named.get(id)?.labels.slice(0, 2)])) } : {}),
      };
    }
    case 'altercut_apply_effect_by_prompt':
      return api('/api/prompt-apply', 'POST', args);
    case 'altercut_search_audio': {
      const qs = new URLSearchParams({ q: args.query || '', category: args.category || 'all' });
      return api(`/api/audio/catalog?${qs.toString()}`);
    }
    case 'altercut_earshot_synth':
      return api('/api/audio/earshot-make', 'POST', args);
    case 'altercut_openverse_search':
      return api(`/api/audio/openverse?q=${encodeURIComponent(args.query || 'whoosh')}&license=${encodeURIComponent(args.license || 'cc0')}`);
    case 'altercut_openverse_download':
      return api('/api/audio/openverse-download', 'POST', args);
    case 'altercut_auto_sound_design':
      return api('/api/audio/ai-match', 'POST', args);
    case 'altercut_plan_sound_cues':
      return api('/api/audio/plan-cues', 'POST', args);
    case 'altercut_catalog_custom_sound':
      return api('/api/audio/catalog-sound', 'POST', args);
    case 'altercut_export_hyperframes': {
      const doc = await api(`/api/projects/${args.projectId}`);
      return api('/api/hyperframes/export', 'POST', { projectId: args.projectId, p: doc.p, outDir: args.outDir });
    }
    case 'altercut_render_mp4': {
      const doc = await api(`/api/projects/${args.projectId}`);
      return api('/api/render', 'POST', { ...doc.p, projectId: args.projectId, renderMode: args.renderMode || 'auto', allowFfmpegFallback: args.allowFfmpegFallback !== false });
    }
    case 'altercut_nas_list_projects': {
      if (!isOwnerEdition()) throw new Error('local canonical tools are disabled');
      const { createNasClient } = await import('./src/nas-canonical-store.mjs');
      const nas = createNasClient({ nasRoot: process.env.ALTER_NAS_ROOT || '', hubUrl: process.env.ALTER_HUB_URL || '', hubToken: hubTokenFromFile() });
      const filter = { egoProjectId: args.egoProjectId || '', workspaceId: args.workspaceId || '', query: args.query || '' };
      if (nas.mode === 'direct-fs') return nas.store.listProjects(filter);
      if (nas.mode === 'hub-http') return nas.client.listProjects(filter);
      const qs = new URLSearchParams(Object.entries({ ...filter, q: filter.query }).filter(([k, v]) => v && k !== 'query'));
      return api(`/api/nas/projects${qs.toString() ? `?${qs}` : ''}`);
    }
    case 'altercut_nas_open_project': {
      if (!isOwnerEdition()) throw new Error('local canonical tools are disabled');
      const { createNasClient } = await import('./src/nas-canonical-store.mjs');
      const nas = createNasClient({ nasRoot: process.env.ALTER_NAS_ROOT || '', hubUrl: process.env.ALTER_HUB_URL || '', hubToken: hubTokenFromFile() });
      const dataDir = args.localDataDir || process.env.ALTER_DATA_DIR || path.join(os.homedir(), '.local/share/altercut/data');
      if (nas.mode === 'direct-fs') return args.pull === false ? nas.store.openProject(args.projectId) : nas.store.pullIntoLocalWorkspace(args.projectId, dataDir);
      if (nas.mode === 'hub-http') return args.pull === false ? nas.client.openProject(args.projectId) : nas.client.pullViaHttp(args.projectId, dataDir);
      return api(`/api/nas/projects/${encodeURIComponent(args.projectId)}`);
    }
    case 'altercut_cache_manage': {
      if (args.action === 'status') return api('/api/cache/status');
      if (args.action === 'prepare') return api(`/api/cache/prepare/${encodeURIComponent(args.projectId)}`, 'POST', {});
      if (args.action === 'settings') return api('/api/cache/settings', 'POST', { ttlHours: args.ttlHours, maxGb: args.maxGb });
      if (args.action === 'slim') return api('/api/cache/slim', 'POST', { mode: args.mode || 'idle', ttlHours: args.ttlHours });
      throw new Error('Unknown cache action');
    }
    case 'altercut_nas_save_project': {
      if (!isOwnerEdition()) throw new Error('local canonical tools are disabled');
      const { createNasClient } = await import('./src/nas-canonical-store.mjs');
      const nas = createNasClient({ nasRoot: process.env.ALTER_NAS_ROOT || '', hubUrl: process.env.ALTER_HUB_URL || '', hubToken: hubTokenFromFile() });
      if (nas.mode === 'direct-fs') return nas.store.commitProject(args);
      if (nas.mode === 'hub-http') return nas.client.commitProject(args.projectId, args);
      return api(`/api/nas/projects/${encodeURIComponent(args.projectId)}/commit`, 'POST', args);
    }
    case 'altercut_report_live_step': {
      const r = await api('/api/agent/activity', 'POST', args);
      if (args.stepId && args.projectId) r.live = await api('/api/live/step', 'POST', { ...args, label: args.step });
      return r;
    }
    case 'altercut_view_frame':
      return api('/api/stage/frame', 'POST', args);
    case 'altercut_pin_to_surface':
      return api('/api/timeline/pin', 'POST', args);
    case 'altercut_remove_background':
      return api('/api/timeline/cutout', 'POST', args);
    case 'altercut_crop_clip':
      return api('/api/timeline/crop', 'POST', args);
    case 'altercut_set_text_lines':
      return api('/api/timeline/text-lines', 'POST', args);
    case 'altercut_upsert_motion_layer':
      return api('/api/timeline/upsert-layer', 'POST', args);
    case 'altercut_update_timeline':
      return api('/api/timeline/patch', 'POST', args);
    case 'altercut_save_reference_analysis':
      return api('/api/reference/save', 'POST', args);
    case 'altercut_check_footage_gap':
      return api('/api/reference/check-footage', 'POST', args);
    case 'altercut_clone_reference_style':
      return api('/api/reference/clone', 'POST', args);
    case 'altercut_list_annotations': {
      const qs = args.includeResolved ? '?includeResolved=1' : '';
      return api(`/api/projects/${encodeURIComponent(args.projectId)}/annotations${qs}`);
    }
    case 'altercut_resolve_annotation':
      return api(`/api/projects/${encodeURIComponent(args.projectId)}/annotations/resolve`, 'POST', args);
    case 'altercut_get_pending_requests':
      return api(`/api/ai-queue?limit=${Number(args.limit || 10)}`);
    case 'altercut_asr_status':
      return api('/api/asr/status');
    case 'altercut_voice_status':
      return api('/api/voice/status');
    case 'altercut_voice_tts': {
      const r = await api('/api/voice/tts', 'POST', { text: args.text, voice: args.voice, speed: args.speed, provider: args.provider || '', lang: args.lang, model: args.model, fishModel: args.fishModel, fishRefId: args.fishRefId });
      if (args.projectId && r.item) {
        const cur = await api(`/api/projects/${encodeURIComponent(args.projectId)}`);
        const p = cur.p || cur;
        const layer = { id: `vo-${Date.now().toString(36)}`, track: 'A2', kind: 'sfx', presetId: r.item.id, label: r.item.name, audioUrl: r.item.url, start: Number(args.at || 0), duration: r.item.duration };
        await api('/api/timeline/patch', 'POST', { projectId: args.projectId, patch: { layers: [...(p.layers || []), layer] } });
        return { ...r, placed: layer };
      }
      return r;
    }
    case 'altercut_create_project': {
      const saved = await api('/api/projects', 'POST', {
        ...(args.id ? { id: args.id } : {}),
        notes: args.notes || args.name,
        agent: 'ORCA MCP',
        source: 'mcp',
        autoGroup:args.autoGroup, effectKey:args.effectKey, componentName:args.componentName,
        p: {
          name: args.name,
          size: args.size || 'tall',
          ...(args.patch && typeof args.patch === 'object' ? args.patch : {}),
        },
      });
      const st = await api('/api/status').catch(() => ({}));
      const urls = st.accessUrls || {};
      const q = `?project=${encodeURIComponent(saved.id)}`;
      return {
        ok: true,
        project: saved,
        revision: saved.revision || 1,
        openUrls: {
          localUrl: urls.localUrl ? `${urls.localUrl}/${q}` : null,
          lanUrl: urls.lanUrl ? `${urls.lanUrl}/${q}` : null,
          mdnsUrl: urls.mdnsUrl ? `${urls.mdnsUrl}/${q}` : null,
          tailnetUrl: urls.tailnetUrl ? `${urls.tailnetUrl}/${q}` : null,
        },
      };
    }
    case 'altercut_propose_edit_plan':
      return api('/api/chat-collab/plan', 'POST', args);
    case 'altercut_deliver_revision_card':
      return api('/api/chat-collab/deliver', 'POST', args);
    case 'altercut_list_ip_style_profiles':
      return api('/api/style-profiles');
    case 'altercut_save_ip_style_profile':
      return api('/api/style-profiles', 'POST', args);
    case 'altercut_apply_ip_style_profile':
      return api('/api/style-profiles/apply', 'POST', args);
    case 'altercut_auto_captions':
      return api('/api/captions/auto', 'POST', args);
    case 'altercut_clip_action':
      return api('/api/clip/action', 'POST', args);
    case 'altercut_auto_duck_bgm':
      return api('/api/audio/auto-duck', 'POST', args);
    case 'altercut_decision_status':
      return api(`/api/decision/status${args?.verify ? '?verify=1' : ''}`);
    case 'altercut_score_clips':
      return api('/api/decision/score-clips', 'POST', args);
    case 'altercut_audit_timeline':
      return api('/api/decision/audit-timeline', 'POST', args);
    case 'altercut_manage_component':
      return api('/api/timeline/component', 'POST', args);
    case 'altercut_check_baked_elements':
      return api('/api/timeline/check-baked', 'POST', args);
    case 'altercut_organize_tracks':
      return api('/api/timeline/organize', 'POST', args);
    case 'altercut_decide':
      return api('/api/decision/evaluate', 'POST', args);
    default: {
      const sbRes = await callStoryboardTool(name, args, api);
      if (sbRes !== undefined) return sbRes;
      throw new Error(`Unknown tool: ${name}`);
    }
  }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
const reply = (id, result) => process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', id, result })}\n`);
const replyErr = (id, code, message) => process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', id, error: { code, message } })}\n`);

rl.on('line', async (line) => {
  if (!line.trim()) return;
  let req;
  try { req = JSON.parse(line); } catch { return; }
  const { id, method, params } = req;
  try {
    if (method === 'initialize') return reply(id, { protocolVersion: '2024-11-05', capabilities: { tools: {} }, serverInfo: { name: 'alter-cut-mcp', version } });
    if (method === 'notifications/initialized') return;
    if (method === 'tools/list') return reply(id, { tools });
    if (method === 'tools/call') {
      const res = await callTool(params?.name, params?.arguments || {});
      // 有圖就連圖一齊交俾 AI 睇
      const { image, ...rest } = res?.image?.data ? res : { image: null };
      return reply(id, { content: [{ type: 'text', text: JSON.stringify(image ? rest : res, null, 2) }, ...(image ? [{ type: 'image', data: image.data, mimeType: image.mimeType }] : [])] });
    }
    if (id !== undefined) replyErr(id, -32601, `Method not found: ${method}`);
  } catch (e) {
    if (id !== undefined) replyErr(id, -32000, e.message);
  }
});
