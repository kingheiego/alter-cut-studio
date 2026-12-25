const ACTIONS = {
  "toggle-play": { description: "Play/Pause", category: "playback" },
  "toggle-fullscreen": { description: "Toggle fullscreen playback preview", category: "playback" },
  "stop-playback": { description: "Stop playback", category: "playback" },
  "seek-forward": { description: "Seek forward 1 second", category: "playback", args: { seconds: "number" } },
  "seek-backward": { description: "Seek backward 1 second", category: "playback", args: { seconds: "number" } },
  "frame-step-forward": { description: "Frame step forward", category: "navigation" },
  "frame-step-backward": { description: "Frame step backward", category: "navigation" },
  "jump-forward": { description: "Jump forward 5 seconds", category: "navigation", args: { seconds: "number" } },
  "jump-backward": { description: "Jump backward 5 seconds", category: "navigation", args: { seconds: "number" } },
  "goto-start": { description: "Go to timeline start", category: "navigation" },
  "goto-end": { description: "Go to timeline end", category: "navigation" },
  split: { description: "Split elements at playhead", category: "editing" },
  "split-left": { description: "Split and remove left", category: "editing" },
  "split-right": { description: "Split and remove right", category: "editing" },
  "delete-selected": { description: "Delete selected elements", category: "editing" },
  "copy-selected": { description: "Copy selected elements", category: "editing" },
  "paste-copied": { description: "Paste elements at playhead", category: "editing" },
  "duplicate-selected": { description: "Duplicate selected element", category: "editing" },
  "toggle-snapping": { description: "Toggle snapping", category: "editing" },
  "toggle-ripple-editing": { description: "Toggle ripple editing", category: "editing" },
  "toggle-source-audio": { description: "Extract or recover source audio", category: "editing" },
  "freeze-frame": { description: "Insert 2s freeze frame at playhead", category: "editing" },
  "flip-horizontal": { description: "Mirror / flip clip horizontally", category: "editing" },
  "tool-select": { description: "Select & scrub tool (Edits)", category: "editing" },
  "tool-trim": { description: "Slip / Trim tool (Edits)", category: "editing" },
  "tool-blade": { description: "Blade cut tool (Edits)", category: "editing" },
  "tool-hand": { description: "Hand pan timeline tool (Edits)", category: "editing" },
  "jump-prev-cut": { description: "Jump to previous cut point (Edits)", category: "navigation" },
  "jump-next-cut": { description: "Jump to next cut point (Edits)", category: "navigation" },
  "volume-up": { description: "Increase selected audio volume", category: "editing" },
  "volume-down": { description: "Decrease selected audio volume", category: "editing" },
  "toggle-safe-guides": { description: "Toggle 9:16 social safe-zone guides", category: "workspace" },
  "select-all": { description: "Select all elements", category: "selection" },
  "deselect-all": { description: "Deselect all elements", category: "selection" },
  "cancel-interaction": { description: "Cancel current interaction", category: "selection" },
  "toggle-elements-muted-selected": { description: "Mute/unmute selected elements", category: "selection" },
  "toggle-elements-visibility-selected": { description: "Show/hide selected elements", category: "selection" },
  "toggle-bookmark": { description: "Toggle bookmark at playhead", category: "timeline" },
  undo: { description: "Undo", category: "history" },
  redo: { description: "Redo", category: "history" },
  "open-command-palette": { description: "Open global command palette", category: "workspace" },
  "timeline-zoom-in": { description: "Zoom in timeline", category: "timeline" },
  "timeline-zoom-out": { description: "Zoom out timeline", category: "timeline" },
  "timeline-zoom-fit": { description: "Fit timeline to viewport", category: "timeline" },
  "remove-media-asset": { description: "Remove media asset", category: "assets", args: { projectId: "string", assetId: "string" } },
  "remove-media-assets": { description: "Remove media assets", category: "assets", args: { projectId: "string", assetIds: "string[]" } },
};

const ACTION_DEFAULT_SHORTCUTS = {
  "toggle-play": ["space", "k"],
  "toggle-fullscreen": ["shift+f"],
  "stop-playback": ["shift+space"],
  "seek-forward": ["l"],
  "seek-backward": ["j"],
  "frame-step-forward": ["right"],
  "frame-step-backward": ["left"],
  "jump-forward": ["shift+right"],
  "jump-backward": ["shift+left"],
  "goto-start": ["home", "enter"],
  "goto-end": ["end"],
  split: ["s", "ctrl+b"],
  "split-left": ["q", "["],
  "split-right": ["w", "]"],
  "freeze-frame": ["f"],
  "flip-horizontal": ["h", "shift+x"],
  "delete-selected": ["backspace", "delete"],
  "copy-selected": ["ctrl+c"],
  "paste-copied": ["ctrl+v"],
  "duplicate-selected": ["ctrl+d"],
  "toggle-snapping": ["n"],
  "toggle-ripple-editing": ["r"],
  "toggle-source-audio": ["ctrl+shift+d", "alt+ctrl+s", "d"],
  "tool-select": ["a"],
  "tool-trim": ["t"],
  "tool-blade": ["b"],
  "tool-hand": ["alt+h"],
  "jump-prev-cut": ["up"],
  "jump-next-cut": ["down"],
  "volume-up": ["alt+up"],
  "volume-down": ["alt+down"],
  "toggle-safe-guides": ["g"],
  "toggle-bookmark": ["m"],
  "select-all": ["ctrl+a"],
  "deselect-all": ["ctrl+shift+a"],
  "cancel-interaction": ["escape"],
  "toggle-elements-muted-selected": ["shift+m"],
  "toggle-elements-visibility-selected": ["v"],
  undo: ["ctrl+z"],
  redo: ["ctrl+shift+z", "ctrl+y"],
  "open-command-palette": ["ctrl+k"],
  "timeline-zoom-in": ["=", "ctrl+="],
  "timeline-zoom-out": ["-", "ctrl+-"],
  "timeline-zoom-fit": ["shift+z", "ctrl+0"],
};

function getActionDefinition({ action }) {
  return {
    ...ACTIONS[action],
    defaultShortcuts: ACTION_DEFAULT_SHORTCUTS[action] || [],
  };
}

function getDefaultShortcuts() {
  const shortcuts = {};
  for (const [action, defaultShortcuts] of Object.entries(ACTION_DEFAULT_SHORTCUTS)) {
    for (const shortcut of defaultShortcuts) {
      shortcuts[shortcut] = action;
    }
  }
  return shortcuts;
}

export {
  ACTIONS,
  ACTION_DEFAULT_SHORTCUTS,
  getActionDefinition,
  getDefaultShortcuts,
};
