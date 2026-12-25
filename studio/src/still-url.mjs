// 圖片素材：瀏覽器同伺服器共用嘅細節
export const STILL_DEFAULT = 4; // 放落時間軸嗰陣預設幾多秒
// 素材網址尾段帶住圖片格式，例如 /media/<id>.mp4#png；當影片用嘅地方唔受影響
export const stillUrl = (url) => { const m = /^(.*\/media\/[a-f0-9-]{36})\.mp4#(png|jpg)$/.exec(String(url || '')); return m ? `${m[1]}-still.${m[2]}` : ''; };
// 素材記錄入面同圖片有關嘅欄位；免費版都要用，所以唔可以放喺只限擁有人嘅檔案
export const stillFields = (meta) => (['png', 'jpg'].includes(meta?.still) ? { still: meta.still, ...(meta.alpha ? { alpha: true } : {}) } : {});
