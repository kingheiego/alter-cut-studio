// MCP tool definitions for the live AI theatre. Imported by mcp-server.mjs.
const text = { description: 'Plain string, or { zh, en, ko, ja } for four-language UI text', anyOf: [{ type: 'string' }, { type: 'object' }] };
const track = { type: 'string', description: 'Target track: FX, T, V1..V24 or A1..A24' };
const ops = {
  type: 'array',
  description: 'Timeline ops applied atomically with undo history. op = cutRange {sourceId, srcStart, srcEnd, reason} | addClip {clip, index} | updateClip {uid|index, patch} | removeClip {uid|index} | addLayer {layer} | updateLayer {id, patch} | removeLayer {id} | addCue {cue} | updateCue {id, patch} | removeCue {id} | set {key, value} | patch {patch}',
  items: { type: 'object' },
};

export const liveTheatreTools = [
  {
    name: 'altercut_live_plan',
    description: 'Start a live AI theatre session on the open editor: declare the step cards (lit one by one in the execution log) and the named agents (each gets a coloured cursor). Resets any previous session for the project unless reset=false.',
    inputSchema: {
      type: 'object', required: ['projectId', 'steps'],
      properties: {
        projectId: { type: 'string' }, title: text, statusLine: text, reset: { type: 'boolean' },
        steps: { type: 'array', items: { type: 'object', required: ['id', 'label'], properties: { id: { type: 'string' }, label: text, detail: text, agent: { type: 'string' } } } },
        agents: { type: 'array', items: { type: 'object', required: ['name'], properties: { name: { type: 'string' }, label: text, role: { type: 'string' }, color: { type: 'string' } } } },
      },
    },
  },
  {
    name: 'altercut_live_step',
    description: 'Update one step card (status active/waiting/done/error), optionally highlight the segment being processed (range), move the agent cursor, and apply timeline ops. Inserted captions/effects/B-roll fly from the library into their track with a landing flash. Old altercut_report_live_step still works for simple banners.',
    inputSchema: {
      type: 'object', required: ['projectId', 'stepId'],
      properties: {
        projectId: { type: 'string' }, stepId: { type: 'string' }, label: text, detail: text, note: text, statusLine: text,
        status: { enum: ['pending', 'active', 'waiting', 'done', 'error', 'skipped'] },
        agent: { type: 'string' },
        range: { type: 'object', properties: { start: { type: 'number' }, end: { type: 'number' }, track } },
        cursor: { type: 'object', properties: { timeSec: { type: 'number' }, track, label: text } },
        focusTimeSec: { type: 'number', minimum: 0 },
        ops,
        inserts: { type: 'array', description: 'Optional explicit fly-in visuals; derived from ops when omitted', items: { type: 'object', properties: { kind: { enum: ['broll', 'caption', 'effect', 'sound', 'clip', 'sticker'] }, track, timeSec: { type: 'number' }, label: text, assetId: { type: 'string' } } } },
      },
    },
  },
  {
    name: 'altercut_agent_cursor',
    description: 'Move a named agent cursor (e.g. "cut", "captions", "effects") to a timeline position so several agents visibly work at once.',
    inputSchema: {
      type: 'object', required: ['projectId', 'agent', 'timeSec'],
      properties: { projectId: { type: 'string' }, agent: { type: 'string' }, label: text, color: { type: 'string' }, timeSec: { type: 'number', minimum: 0 }, track, task: text, status: { enum: ['idle', 'working', 'done'] } },
    },
  },
  {
    name: 'altercut_ask_user',
    description: 'Put a "?" marker on the timeline at timeSec with a choice card (2-4 options A/B/C). Each option carries the timeline ops that realise it. The default option is treated as already applied (keep AI choice) unless alreadyApplied=false. The user answers in the app, copies the prompt back to you, or lets AI pick. Poll with altercut_get_answers.',
    inputSchema: {
      type: 'object', required: ['projectId', 'title', 'timeSec', 'options'],
      properties: {
        projectId: { type: 'string' }, id: { type: 'string' }, stepId: { type: 'string' }, agent: { type: 'string' },
        title: text, detail: text, toast: text, timeSec: { type: 'number', minimum: 0 }, track,
        defaultKey: { type: 'string' }, recommendedKey: { type: 'string' }, alreadyApplied: { type: 'boolean' },
        options: { type: 'array', minItems: 2, maxItems: 4, items: { type: 'object', required: ['key', 'label'], properties: { key: { type: 'string' }, label: text, detail: text, ops, focusTimeSec: { type: 'number' } } } },
      },
    },
  },
  {
    name: 'altercut_get_answers',
    description: 'Read answers to questions asked with altercut_ask_user. waitSec (max 60) long-polls until a new answer arrives. Pass since (ms timestamp from the previous call) to get only new answers.',
    inputSchema: { type: 'object', required: ['projectId'], properties: { projectId: { type: 'string' }, since: { type: 'number' }, waitSec: { type: 'number', minimum: 0, maximum: 60 } } },
  },
  {
    name: 'altercut_answer_question',
    description: 'Answer an open question on the user\'s behalf only when the user told you their choice (e.g. replied "1B"). key = option key, "keep" or "ai".',
    inputSchema: { type: 'object', required: ['projectId', 'questionId', 'key'], properties: { projectId: { type: 'string' }, questionId: { type: 'string' }, key: { type: 'string' } } },
  },
  {
    name: 'altercut_report_cuts',
    description: 'Remove segments from the timeline and list them in the cut list with reason (pause, noise, slip, repeat, other). Ranges are in SOURCE seconds of the media asset. Each cut can be restored by the user. apply=false only records cuts you already made.',
    inputSchema: {
      type: 'object', required: ['projectId', 'cuts'],
      properties: {
        projectId: { type: 'string' }, apply: { type: 'boolean' }, agent: { type: 'string' },
        cuts: { type: 'array', items: { type: 'object', required: ['sourceId', 'srcStart', 'srcEnd', 'reason'], properties: { id: { type: 'string' }, sourceId: { type: 'string' }, srcStart: { type: 'number' }, srcEnd: { type: 'number' }, reason: { enum: ['pause', 'noise', 'slip', 'repeat', 'other'] }, label: text } } },
      },
    },
  },
  {
    name: 'altercut_restore_cut',
    description: 'Restore one removed segment (cutId) or all of them (all=true).',
    inputSchema: { type: 'object', required: ['projectId'], properties: { projectId: { type: 'string' }, cutId: { type: 'string' }, all: { type: 'boolean' } } },
  },
  {
    name: 'altercut_change_summary',
    description: 'Finish the session and show the change summary banner (cuts, duration before -> after, captions added, open questions, View button). Counts are computed from the real timeline; overrides only when needed.',
    inputSchema: { type: 'object', required: ['projectId'], properties: { projectId: { type: 'string' }, note: text, statusLine: text, done: { type: 'boolean' }, overrides: { type: 'object' } } },
  },
  {
    name: 'altercut_live_state',
    description: 'Read the live theatre session: steps, agents, questions, cut list and computed summary.',
    inputSchema: { type: 'object', required: ['projectId'], properties: { projectId: { type: 'string' } } },
  },
];

export async function callLiveTheatreTool(name, args, api) {
  const pid = encodeURIComponent(args.projectId || '');
  switch (name) {
    case 'altercut_live_plan': return api('/api/live/plan', 'POST', args);
    case 'altercut_live_step': return api('/api/live/step', 'POST', args);
    case 'altercut_agent_cursor': return api('/api/live/cursor', 'POST', args);
    case 'altercut_ask_user': return api('/api/live/ask', 'POST', args);
    case 'altercut_get_answers': return api(`/api/live/answers?projectId=${pid}&since=${Number(args.since || 0)}&waitSec=${Number(args.waitSec || 0)}`);
    case 'altercut_answer_question': return api('/api/live/answer', 'POST', { ...args, by: 'agent' });
    case 'altercut_report_cuts': return api('/api/live/cuts', 'POST', args);
    case 'altercut_restore_cut': return api('/api/live/restore', 'POST', args);
    case 'altercut_change_summary': return api('/api/live/summary', 'POST', args);
    case 'altercut_live_state': return api(`/api/live/state?projectId=${pid}`);
    default: return undefined;
  }
}
