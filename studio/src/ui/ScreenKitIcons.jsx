import React from 'react';

const S = ({ children, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.65} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

export const SkIcons = {
  Screen: (p) => <S {...p}><rect x="2.5" y="4" width="19" height="13" rx="2" /><path d="M8 21h8M12 17v4" /><circle cx="17.5" cy="13" r="2.2" fill="currentColor" stroke="none" /></S>,
  Bubble: (p) => <S {...p}><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="10" r="3" /><path d="M6.6 18.2a6.5 6.5 0 0 1 10.8 0" /></S>,
  ZoomRegion: (p) => <S {...p}><rect x="3" y="3" width="18" height="14" rx="2" /><rect x="11" y="8" width="7" height="6" rx="1" strokeDasharray="2 1.6" /><path d="M5 21h14" /><path d="M9 21v-2M15 21v-2" /></S>,
  Click: (p) => <S {...p}><path d="m9 9 11 4-5 1.6L13.2 20z" /><path d="M5.5 5.5 4 4M9 4V2M4 9H2M13 5l1.4-1.4M5 13l-1.4 1.4" /></S>,
  Frame: (p) => <S {...p}><rect x="2.5" y="3.5" width="19" height="17" rx="3" /><rect x="6" y="7" width="12" height="10" rx="1.6" /></S>,
  Speed: (p) => <S {...p}><path d="M4 18a8.5 8.5 0 1 1 16 0" /><path d="m12 14 4.5-5" /><circle cx="12" cy="14" r="1.3" fill="currentColor" stroke="none" /></S>,
  Note: (p) => <S {...p}><path d="M4 4h16v11H9l-5 4z" /><path d="M8 8h8M8 11h5" /></S>,
  Audio: (p) => <S {...p}><path d="M4 9v6M8 6v12M12 3v18M16 7v10M20 10v4" /></S>,
  Circle: (p) => <S {...p}><circle cx="12" cy="12" r="8" /></S>,
  Rounded: (p) => <S {...p}><rect x="4" y="6" width="16" height="12" rx="4" /></S>,
  Square: (p) => <S {...p}><rect x="5" y="5" width="14" height="14" rx="1" /></S>,
  Arrow: (p) => <S {...p}><path d="M5 19 19 5M10 5h9v9" /></S>,
  Text: (p) => <S {...p}><path d="M5 6V4h14v2M12 4v16M9 20h6" /></S>,
  Image: (p) => <S {...p}><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="m21 16-5-5-9 9" /></S>,
  Blur: (p) => <S {...p}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M7 9h.01M11 9h.01M15 9h.01M9 13h.01M13 13h.01M17 13h.01M7 16h.01M11 16h.01M15 16h.01" /></S>,
  Pixel: (p) => <S {...p}><path d="M3 3h6v6H3zM9 9h6v6H9zM15 3h6v6h-6zM3 15h6v6H3zM15 15h6v6h-6z" /></S>,
  Target: (p) => <S {...p}><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></S>,
  Cursor: (p) => <S {...p}><path d="M5 3v15l4.2-3.8 2.8 6.3 2.7-1.2-2.8-6.2H17z" /></S>,
};
