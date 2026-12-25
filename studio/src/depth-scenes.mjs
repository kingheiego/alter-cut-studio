export const depthMode = () => '';
export const separatePasses = () => false;
export const effectBehind = (id, meta) => String(id || '').startsWith('cutout-') || !!meta?.defaultBehind;
