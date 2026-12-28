// 可信公鑰（Ed25519，SPKI DER 轉 base64）。只放公鑰；私鑰永遠唔可以入 Git、log 或者任何包。
// 清單係空嘅話，所有效果包都會被拒絕。換密鑰時先加新嗰條，等舊包重出晒先拎走舊嗰條。
export const TRUSTED_KEYS = [
  'MCowBQYDK2VwAyEALxNJEElSw8o3ePtR9sVIhrSN0BfOSPJ+PAkQKxPZC1M=', // 2026-12-24 起
];
