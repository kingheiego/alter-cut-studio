// AI 分鏡審批工作台 MCP 工具定義與派發（v6.6.0）
export const storyboardTools = [
  {
    name: 'altercut_storyboard_save_draft',
    description: 'Create or update an AI storyboard approval draft with A/B/C visual preview options. Drafts are stored separately and NEVER modify the project timeline until approved and applied. Locked shots are preserved.',
    inputSchema: {
      type: 'object', required: ['projectId'],
      properties: {
        projectId: { type: 'string' },
        title: { type: 'string' },
        mode: { enum: ['preview_first', 'auto_director'] },
        shots: { type: 'array', items: { type: 'object' } },
      },
      additionalProperties: true,
    },
  },
  {
    name: 'altercut_storyboard_get_draft',
    description: 'Read the current storyboard draft, A/B/C preview URLs, user selections, instructions, lock/approval status, and timeline revision conflict state.',
    annotations: { readOnlyHint: true },
    inputSchema: {
      type: 'object', required: ['projectId'],
      properties: { projectId: { type: 'string' } },
      additionalProperties: false,
    },
  },
  {
    name: 'altercut_storyboard_set_variants',
    description: 'Update the A/B/C visual options for a single storyboard shot (refuses if locked unless force=true).',
    inputSchema: {
      type: 'object', required: ['projectId', 'shotId', 'variants'],
      properties: {
        projectId: { type: 'string' },
        shotId: { type: 'string' },
        variants: { type: 'array', minItems: 1, maxItems: 3, items: { type: 'object' } },
        force: { type: 'boolean' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'altercut_storyboard_select',
    description: 'Select A/B/C variant, swap media, edit shot instruction, switch workbench mode (preview_first / auto_director), or toggle shot lock. Does not modify the timeline.',
    inputSchema: {
      type: 'object', required: ['projectId'],
      properties: {
        projectId: { type: 'string' },
        shotId: { type: 'string' },
        chosenVariant: { enum: ['A', 'B', 'C'] },
        mode: { enum: ['preview_first', 'auto_director'] },
        instruction: { type: 'string' },
        captionText: { type: 'string', description: 'Visible subtitle for the three previews. The editing instruction is kept separate.' },
        mediaId: { type: 'string' },
        clipStart: { type: 'number' },
        clipEnd: { type: 'number' },
        applyToAllVariants: { type: 'boolean' },
        locked: { type: 'boolean' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'altercut_storyboard_approve',
    description: 'Approve selected storyboard shots (or approveAll=true). Does not mutate the project timeline until altercut_storyboard_apply is called.',
    inputSchema: {
      type: 'object', required: ['projectId'],
      properties: {
        projectId: { type: 'string' },
        shotIds: { type: 'array', items: { type: 'string' } },
        approveAll: { type: 'boolean' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'altercut_storyboard_apply',
    description: 'Apply approved storyboard shots to the live timeline with strict approval (DRAFT_NOT_APPROVED) and revision conflict (REVISION_CONFLICT) protection. Pass action="rebase" to sync draft baseRevision to current project revision first.',
    inputSchema: {
      type: 'object', required: ['projectId'],
      properties: {
        projectId: { type: 'string' },
        expectedRevision: { type: 'integer' },
        shotIds: { type: 'array', items: { type: 'string' } },
        action: { enum: ['apply', 'rebase'] },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'altercut_storyboard_prepare_assets',
    description: 'Search and filter local project/library media assets suitable for storyboard shots (orientation, minDuration, keyword).',
    annotations: { readOnlyHint: true },
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string' },
        orientation: { enum: ['any', 'portrait', 'landscape'] },
        minDuration: { type: 'number' },
      },
      additionalProperties: false,
    },
  },
];

export async function callStoryboardTool(name, args, api) {
  switch (name) {
    case 'altercut_storyboard_save_draft': return api('/api/storyboard/draft', 'POST', args);
    case 'altercut_storyboard_get_draft': return api(`/api/storyboard/draft?projectId=${encodeURIComponent(args.projectId)}`);
    case 'altercut_storyboard_set_variants': return api('/api/storyboard/variants', 'POST', args);
    case 'altercut_storyboard_select': return api('/api/storyboard/select', 'POST', args);
    case 'altercut_storyboard_approve': return api('/api/storyboard/approve', 'POST', args);
    case 'altercut_storyboard_apply': return api(args.action === 'rebase' ? '/api/storyboard/rebase' : '/api/storyboard/apply', 'POST', args);
    case 'altercut_storyboard_prepare_assets': return api('/api/storyboard/assets', 'POST', args);
    default: return undefined;
  }
}
