const wide=new Set([]);
export const previewAspect=key=>wide.has(key)||/^transition-veil-\d{3}$/.test(key)&&(Number(key.slice(-3))-1)%10>=7?'16/9':'9/16';
for(const key of ['device-mockup-browser','device-mockup-ipad','device-mockup-macbook','mofast-ac-doc-versus','mofast-ac-doc-timeline','mofast-ac-chart-rank-bars','mofast-ac-chart-bar-line','mofast-ac-chart-compare-bars','mofast-ac-doc-radial-branches','mofast-ac-chart-bento-grid','mofast-ac-doc-tier-pyramid','mofast-ac-grade-quad-compare','mofast-ac-ui-viewfinder-hud','mofast-ac-ui-spotlight-callout','mofast-ac-hook-year-pill'])wide.add(key);
export const previewRelease='studio-701';
