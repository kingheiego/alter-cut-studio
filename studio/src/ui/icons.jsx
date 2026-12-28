import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const S = ({ children, size = 16, className = '', strokeWidth = 1.65 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
  >
    {children}
  </svg>
);

export const Icons = {
  Distort: (p) => <S {...p}><path d="M7 5h11l3 14H3z" /><circle cx="7" cy="5" r="1.6" fill="currentColor" /><circle cx="18" cy="5" r="1.6" fill="currentColor" /><circle cx="21" cy="19" r="1.6" fill="currentColor" /><circle cx="3" cy="19" r="1.6" fill="currentColor" /></S>,
  PullBoth: (p) => <S {...p}><path d="M8.5 6h7L20 19H4z" /><path d="M4.5 3.5 2 6l2.5 2.5M19.5 3.5 22 6l-2.5 2.5" /></S>,
  Board: (p) => <S {...p}><rect x="3" y="4" width="8" height="7" rx="1.2" /><rect x="13" y="4" width="8" height="7" rx="1.2" /><path d="M3 15h8M13 15h8M3 19h5M13 19h5" /></S>,
  Crop: (p) => <S {...p}><path d="M6 2v14a2 2 0 0 0 2 2h14" /><path d="M18 22V8a2 2 0 0 0-2-2H2" /></S>,
  Cutout: (p) => <S {...p}><circle cx="12" cy="8.5" r="3.5" /><path d="M5.5 20a6.5 6.5 0 0 1 13 0" /><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2" strokeDasharray="2.4 2.4" /></S>,
  Paste: (p) => <S {...p}><rect x="5" y="5" width="14" height="16" rx="2" /><path d="M9 5V3h6v2" /><path d="M12 10v7M9 14l3 3 3-3" /></S>,
  Mic: (p) => <S {...p}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0" /><path d="M12 18v3" /></S>,
  Plug: (p) => <S {...p}><path d="M9 2v5M15 2v5" /><path d="M6 7h12v4a6 6 0 0 1-12 0z" /><path d="M12 17v5" /></S>,
  ChevronDown: (p) => <S {...p}><path d="m6 9 6 6 6-6" /></S>,
  ChevronLeft: (p) => <S {...p}><path d="m15 18-6-6 6-6" /></S>,
  ChevronRight: (p) => <S {...p}><path d="m9 18 6-6-6-6" /></S>,
  ChevronUp: (p) => <S {...p}><path d="m18 15-6-6-6 6" /></S>,
  Play: (p) => <S {...p}><polygon points="6 4 20 12 6 20 6 4" fill="currentColor" stroke="none" /></S>,
  Pause: (p) => <S {...p}><rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none" /><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none" /></S>,
  StepBack: (p) => <S {...p}><path d="M19 5v14" /><polygon points="15 5 5 12 15 19 15 5" /></S>,
  StepForward: (p) => <S {...p}><path d="M5 5v14" /><polygon points="9 5 19 12 9 19 9 5" /></S>,
  Undo: (p) => <S {...p}><path d="M3 7v6h6" /><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" /></S>,
  Redo: (p) => <S {...p}><path d="M21 7v6h-6" /><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3l3 2.7" /></S>,
  RotateCcw: (p) => <S {...p}><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /></S>,
  Plus: (p) => <S {...p}><path d="M12 5v14M5 12h14" /></S>,
  Minus: (p) => <S {...p}><path d="M5 12h14" /></S>,
  Close: (p) => <S {...p}><path d="M18 6 6 18M6 6l12 12" /></S>,
  Check: (p) => <S {...p}><path d="M20 6 9 17l-5-5" /></S>,
  Search: (p) => <S {...p}><circle cx="11" cy="11" r="7" /><path d="m21 21-4.35-4.35" /></S>,
  Command: (p) => <S {...p}><path d="M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3" /></S>,
  Sun: (p) => <S {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2m-7.07-15.07 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" /></S>,
  Moon: (p) => <S {...p}><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" /></S>,
  Scissors: (p) => <S {...p}><circle cx="6" cy="6" r="3" /><circle cx="6" cy="18" r="3" /><path d="M20 4 8.12 15.88M14.47 14.48 20 20M8.12 8.12 12 12" /></S>,
  SplitLeft: (p) => <S {...p}><path d="M12 3v18" /><path d="m8 8-4 4 4 4" /><rect x="15" y="6" width="5" height="12" rx="1" fill="currentColor" opacity="0.28" /></S>,
  SplitRight: (p) => <S {...p}><path d="M12 3v18" /><path d="m16 8 4 4-4 4" /><rect x="4" y="6" width="5" height="12" rx="1" fill="currentColor" opacity="0.28" /></S>,
  Ripple: (p) => <S {...p}><path d="M4 6h5v12H4z" /><path d="M15 6h5v12h-5z" /><path d="M14 12H9m0 0 2-2m-2 2 2 2" /></S>,
  Bookmark: (p) => <S {...p}><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" /></S>,
  Copy: (p) => <S {...p}><rect width="13" height="13" x="9" y="9" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></S>,
  Trash: (p) => <S {...p}><path d="M3 6h18M8 6V4h8v2m-1 0v14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V6h10Z" /></S>,
  Sparkles: (p) => <S {...p}><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3Z" /></S>,
  Wand: (p) => <S {...p}><path d="m15 4 5 5L8 21l-5-5L15 4Z" /><path d="m12 7 5 5" /></S>,
  Download: (p) => <S {...p}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" /></S>,
  Film: (p) => <S {...p}><rect width="18" height="18" x="3" y="3" rx="2" /><path d="M7 3v18M17 3v18M3 7.5h4M3 12h18M3 16.5h4M17 7.5h4M17 16.5h4" /></S>,
  FilmPlus: (p) => <S {...p}><rect width="14" height="14" x="3" y="5" rx="2" /><path d="M7 5v14M13 5v14M19 8v6M16 11h6" /></S>,
  Layers: (p) => <S {...p}><path d="m12 2 10 5-10 5-10-5 10-5Z" /><path d="m2 12 10 5 10-5M2 17l10 5 10-5" /></S>,
  Camera: (p) => <S {...p}><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" /><circle cx="12" cy="13" r="3" /></S>,
  Transition: (p) => <S {...p}><rect x="3" y="5" width="7" height="14" rx="1.5" /><rect x="14" y="5" width="7" height="14" rx="1.5" /><path d="M10 12h4" /></S>,
  Captions: (p) => <S {...p}><rect width="18" height="14" x="3" y="5" rx="2" /><path d="M7 13h4M13 13h4M7 16h2M11 16h6" /></S>,
  Chat: (p) => <S {...p}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></S>,
  Grid: (p) => <S {...p}><rect width="7" height="7" x="3" y="3" rx="1" /><rect width="7" height="7" x="14" y="3" rx="1" /><rect width="7" height="7" x="14" y="14" rx="1" /><rect width="7" height="7" x="3" y="14" rx="1" /></S>,
  Palette: (p) => <S {...p}><circle cx="12" cy="12" r="9" /><circle cx="9" cy="10" r="1.2" fill="currentColor" /><circle cx="15" cy="10" r="1.2" fill="currentColor" /><circle cx="12" cy="15" r="1.2" fill="currentColor" /></S>,
  Volume: (p) => <S {...p}><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" /><path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14" /></S>,
  VolumeMute: (p) => <S {...p}><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" /><path d="m22 9-6 6M16 9l6 6" /></S>,
  Compare: (p) => <S {...p}><rect width="18" height="14" x="3" y="5" rx="2" /><path d="M12 3v18" /></S>,
  SafeFrame: (p) => <S {...p}><rect width="18" height="18" x="3" y="3" rx="2" /><rect width="10" height="12" x="7" y="6" rx="1" strokeDasharray="2 2" /></S>,
  Folder: (p) => <S {...p}><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9l-2-3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" /></S>,
  Package: (p) => <S {...p}><path d="m7.5 4.27 9 5.15" /><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" /><path d="m3.3 7 8.7 5 8.7-5M12 22V12" /></S>,
  Ban: (p) => <S {...p}><circle cx="12" cy="12" r="9" /><path d="m4.93 4.93 14.14 14.14" /></S>,
  Upload: (p) => <S {...p}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" /></S>,
  Timeline: (p) => <S {...p}><path d="M3 6h18M7 10h10M4 14h14M9 18h12" /></S>,
  Box3D: (p) => <S {...p}><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" /><path d="m3.3 7 8.7 5 8.7-5M12 22V12" /></S>,
  Smartphone: (p) => <S {...p}><rect width="14" height="20" x="5" y="2" rx="2.5" /><path d="M12 18h.01" /></S>,
  Laptop: (p) => <S {...p}><path d="M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16" /></S>,
  Code2: (p) => <S {...p}><path d="m18 16 4-4-4-4M6 8l-4 4 4 4M14.5 4l-5 16" /></S>,
  FileCode: (p) => <S {...p}><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" /><path d="M14 2v4a2 2 0 0 0 2 2h4M10 13l-2 2 2 2M14 17l2-2-2-2" /></S>,
  Terminal: (p) => <S {...p}><polyline points="4 17 10 11 4 5" /><line x1="12" x2="20" y1="19" y2="19" /></S>,
  Eye: (p) => <S {...p}><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></S>,
  EyeOff: (p) => <S {...p}><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" /><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" /><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" /><line x1="2" x2="22" y1="2" y2="22" /></S>,
  Lock: (p) => <S {...p}><rect width="18" height="11" x="3" y="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></S>,
  Unlock: (p) => <S {...p}><rect width="18" height="11" x="3" y="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 9.9-1" /></S>,
  Review: (p) => <S {...p}><rect width="18" height="14" x="3" y="5" rx="2" /><path d="M3 15h18" /><path d="m8 10 2 2 4-4" /><path d="M7 15v4M12 15v4M17 15v4" /></S>,
  Crosshair: (p) => <S {...p}><circle cx="12" cy="12" r="8" /><path d="M12 2v4M12 18v4M2 12h4M18 12h4" /></S>,
  Maximize2: (p) => <S {...p}><polyline points="15 3 21 3 21 9" /><polyline points="9 21 3 21 3 15" /><line x1="21" x2="14" y1="3" y2="10" /><line x1="3" x2="10" y1="21" y2="14" /></S>,
  Minimize2: (p) => <S {...p}><polyline points="4 14 10 14 10 20" /><polyline points="20 10 14 10 14 4" /><line x1="14" x2="21" y1="10" y2="3" /><line x1="3" x2="10" y1="21" y2="14" /></S>,
  StageRail: (p) => <S {...p}><rect width="18" height="16" x="3" y="4" rx="2" /><path d="M8.5 4v16" /><circle cx="5.8" cy="8.5" r="0.9" fill="currentColor" /><circle cx="5.8" cy="12" r="0.9" fill="currentColor" /><circle cx="5.8" cy="15.5" r="0.9" fill="currentColor" /></S>,
  ZoomIn: (p) => <S {...p}><circle cx="11" cy="11" r="7" /><path d="m21 21-4.35-4.35M11 8v6M8 11h6" /></S>,
  ZoomOut: (p) => <S {...p}><circle cx="11" cy="11" r="7" /><path d="m21 21-4.35-4.35M8 11h6" /></S>,
  Music: (p) => <S {...p}><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></S>,
  MusicPlus: (p) => <S {...p}><path d="M9 17V6l9-1.5V11" /><circle cx="6.5" cy="17" r="2.5" /><path d="M19 13v6M16 16h6" /></S>,
  Star: (p) => <S {...p}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></S>,
  StarFilled: (p) => <S {...p}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" fill="currentColor" /></S>,
  Clock: (p) => <S {...p}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></S>,
  Sliders: (p) => <S {...p}><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6" /></S>,
  Info: (p) => <S {...p}><circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" /></S>,
  HelpCircle: (p) => <S {...p}><circle cx="12" cy="12" r="9" /><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01" /></S>,
  Keyboard: (p) => <S {...p}><rect width="20" height="14" x="2" y="5" rx="2" /><path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 13h.01M10 13h.01M14 13h.01M18 13h.01M8 16h8" /></S>,
  Diamond: (p) => <S {...p}><path d="M12 3 21 12l-9 9-9-9 9-9Z" /></S>,
  DiamondFilled: (p) => <S {...p}><path d="M12 3 21 12l-9 9-9-9 9-9Z" fill="currentColor" /></S>,
  Globe: (p) => <S {...p}><circle cx="12" cy="12" r="9" /><path d="M3.6 9h16.8M3.6 15h16.8M12 3a13.5 13.5 0 0 1 0 18M12 3a13.5 13.5 0 0 0 0 18" /></S>,
  Link: (p) => <S {...p}><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></S>,
  Unlink: (p) => <S {...p}><path d="m18.84 12.25 1.72-1.71a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="m5.17 11.75-1.71 1.71a5 5 0 0 0 7.07 7.07l1.71-1.71" /><line x1="2" y1="2" x2="22" y2="22" /></S>,
  Menu: (p) => <S {...p}><path d="M4 6h16M4 12h16M4 18h16" /></S>,
  MoreHorizontal: (p) => <S {...p}><circle cx="5" cy="12" r="1.5" fill="currentColor" /><circle cx="12" cy="12" r="1.5" fill="currentColor" /><circle cx="19" cy="12" r="1.5" fill="currentColor" /></S>,
  AlignLeft: (p) => <S {...p}><path d="M4 4v16M8 8h10v8H8z" /></S>,
  AlignCenterH: (p) => <S {...p}><path d="M12 3v18M6 8h12v8H6z" /></S>,
  AlignRight: (p) => <S {...p}><path d="M20 4v16M6 8h10v8H6z" /></S>,
  AlignTop: (p) => <S {...p}><path d="M4 4h16M8 8h8v10H8z" /></S>,
  AlignCenterV: (p) => <S {...p}><path d="M3 12h18M7 6h10v12H7z" /></S>,
  AlignBottom: (p) => <S {...p}><path d="M4 20h16M8 6h8v10H8z" /></S>,
  RotateCw: (p) => <S {...p}><path d="M21 12a9 9 0 1 1-2.64-6.36" /><polyline points="21 3 21 9 15 9" /></S>,
  Magnet: (p) => <S {...p}><path d="m6 15-4-4 6.75-6.77a7.79 7.79 0 0 1 11 11L13 22l-4-4 6.39-6.36a2.14 2.14 0 0 0-3-3L6 15" /><path d="m5 8 4 4" /><path d="m12 15 4 4" /></S>,
  FlipH: (p) => <S {...p}><path d="M12 3v18M8 7l-5 5 5 5V7zM16 7l5 5-5 5V7z" /></S>,
  FlipV: (p) => <S {...p}><path d="M3 12h18M7 8l5-5 5 5H7zM7 16l5 5 5-5H7z" /></S>,
  Move: (p) => <S {...p}><polyline points="5 9 2 12 5 15" /><polyline points="9 5 12 2 15 5" /><polyline points="15 19 12 22 9 19" /><polyline points="19 9 22 12 19 15" /><line x1="2" x2="22" y1="12" y2="12" /><line x1="12" x2="12" y1="2" y2="22" /></S>,
};

function collectSelectItems(children, out = []) {
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;
    if (child.type === React.Fragment) {
      collectSelectItems(child.props?.children, out);
      return;
    }
    if (child.type === 'optgroup') {
      out.push({ kind: 'group', label: String(child.props?.label || '') });
      collectSelectItems(child.props?.children, out);
      return;
    }
    if (child.type === 'option') {
      const val = child.props?.value !== undefined ? String(child.props.value) : String(child.props?.children ?? '');
      const text = React.Children.toArray(child.props?.children).map((c) => (typeof c === 'string' || typeof c === 'number' ? String(c) : '')).join('');
      out.push({ kind: 'option', value: val, label: text || val, disabled: Boolean(child.props?.disabled) });
    }
  });
  return out;
}

export function Select({ value, onChange, ariaLabel, children, className = '', disabled = false }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [closing, setClosing] = useState(false);
  const [menuPos, setMenuPos] = useState(null);
  const btnRef = useRef(null);
  const menuRef = useRef(null);
  const items = useMemo(() => collectSelectItems(children), [children]);
  const currentVal = value !== undefined && value !== null ? String(value) : '';
  const selected = items.find((it) => it.kind === 'option' && it.value === currentVal) || items.find((it) => it.kind === 'option');

  useEffect(() => {
    if (open) {
      setMounted(true);
      setClosing(false);
      return undefined;
    }
    if (!mounted) return undefined;
    setClosing(true);
    const tid = setTimeout(() => {
      setMounted(false);
      setClosing(false);
    }, 150);
    return () => clearTimeout(tid);
  }, [open, mounted]);

  useLayoutEffect(() => {
    if (!mounted || !btnRef.current) return;
    const place = () => {
      if (!btnRef.current) return;
      const r = btnRef.current.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const width = Math.max(r.width, 150);
      const maxH = Math.min(280, Math.max(120, vh - 24));
      const spaceBelow = vh - r.bottom - 8;
      const spaceAbove = r.top - 8;
      const placeAbove = spaceBelow < 160 && spaceAbove > spaceBelow;
      const top = placeAbove ? Math.max(8, r.top - Math.min(maxH, spaceAbove) - 4) : Math.min(vh - 48, r.bottom + 4);
      const left = Math.max(8, Math.min(r.left, vw - width - 8));
      setMenuPos({ top, left, width, maxHeight: Math.min(maxH, placeAbove ? spaceAbove - 4 : spaceBelow), placeAbove });
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [mounted]);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (btnRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    window.addEventListener('pointerdown', onDown, true);
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [open]);

  const pick = (val) => {
    setOpen(false);
    if (val !== currentVal) onChange?.({ target: { value: val } });
    btnRef.current?.focus();
  };

  return (
    <span className={`ac-select-wrap ${className}`}>
      <button
        ref={btnRef}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        disabled={disabled}
        className={`ac-select ac-select-trigger ${open ? 'is-open' : ''}`}
        onClick={() => !disabled && setOpen((v) => !v)}
      >
        <span className="ac-select-label">{selected?.label ?? ''}</span>
        <span className="ac-select-chevron" aria-hidden="true">
          <Icons.ChevronDown size={13} />
        </span>
      </button>
      {mounted && menuPos && createPortal(
        <div
          ref={menuRef}
          role="listbox"
          aria-label={ariaLabel}
          data-placement={menuPos.placeAbove ? 'top' : 'bottom'}
          className={`ac-select-menu ${open && !closing ? 'is-open' : 'is-closing'}`}
          style={{ top: menuPos.top, left: menuPos.left, minWidth: menuPos.width, maxHeight: menuPos.maxHeight }}
        >
          {items.map((it, idx) =>
            it.kind === 'group' ? (
              <div key={`g-${idx}`} className="ac-select-group">{it.label}</div>
            ) : (
              <button
                key={`${it.value}-${idx}`}
                type="button"
                role="option"
                aria-selected={it.value === currentVal}
                disabled={it.disabled}
                className={`ac-select-option ${it.value === currentVal ? 'is-selected' : ''}`}
                onClick={() => pick(it.value)}
              >
                <span>{it.label}</span>
                {it.value === currentVal && <Icons.Check size={13} />}
              </button>
            )
          )}
        </div>,
        btnRef.current?.closest?.('dialog') || document.body
      )}
    </span>
  );
}
