import {patternCraftGradients} from './palettes/pattern-craft.mjs';
import {syntaxUIGradients} from './palettes/syntax-ui.mjs';
export {colors} from './palettes/solid.mjs';
export const fpsOptions=[24,25,30,50,60,120], formats=['mp4','mov','webm','gif','wav','mp3'], qualities=['low','medium','high','very_high'];
export const videoCodecs = ['h264', 'hevc', 'prores', 'vp9'];
export const bitrateModes = ['recommended', 'higher', 'lower', 'custom'];
export const resPresets = ['480p', '540p', '720p', '1080p', '2k', '4k'];
export const colorSubsamplings = ['420', '422'];
export const audioSampleRates = [44100, 48000];
export const audioBitrates = [128, 192, 256, 320];

export function estimateExportSizeBytes(cfg = {}, durationSec = 5, width = 1080, height = 1920, fps = 30) {
  const dur = Math.max(0.5, Number(durationSec) || 5);
  const fmt = String(cfg.outputFormat || 'mp4');
  const sr = Number(cfg.audioSampleRate || 48000);
  if (fmt === 'wav') {
    return Math.round(dur * sr * 2 * 2); // 16-bit stereo PCM
  }
  const audBps = cfg.includeAudio === false ? 0 : (Number(cfg.audioBitrate || 192) * 1000);
  if (fmt === 'mp3') {
    return Math.round((dur * (Number(cfg.audioBitrate || 192) * 1000)) / 8);
  }
  const codec = fmt === 'webm' ? 'vp9' : String(cfg.videoCodec || 'h264');
  let vidMbps = Number(cfg.customBitrateMbps);
  if (!(cfg.bitrateMode === 'custom' && Number.isFinite(vidMbps) && vidMbps > 0)) {
    const px = Math.max(64 * 64, (Number(width) || 1080) * (Number(height) || 1920));
    const basePx = 1080 * 1920;
    const fpsMul = Math.max(0.6, (Number(fps) || 30) / 30);
    const qualMul = { lower: 0.55, recommended: 1.0, higher: 1.55 }[cfg.bitrateMode || 'recommended'] || 1.0;
    const codecMul = codec === 'prores' ? 6.5 : codec === 'hevc' ? 0.72 : codec === 'vp9' ? 0.76 : 1.0;
    const fmtMul = fmt === 'gif' ? 0.65 : 1.0;
    vidMbps = Math.max(0.8, 12.0 * (px / basePx) * Math.sqrt(fpsMul) * qualMul * codecMul * fmtMul);
  }
  const vidBps = fmt === 'gif' ? vidMbps * 1e6 : vidMbps * 1e6;
  return Math.round((dur * (vidBps + (fmt === 'gif' ? 0 : audBps))) / 8);
}
export const grades=[
 ['alpine','高山冷調','Alpine cool','contrast(1.13) saturate(.8) sepia(.15) hue-rotate(158deg)'],
 ['amber','夕陽琥珀','Golden hour','sepia(.52) saturate(1.45) contrast(1.09)'],
 ['silver','銀鹽黑白','Silver print','grayscale(1) contrast(1.5)'],
 ['pastel','柔霧粉彩','Soft pastel','contrast(.78) brightness(1.18) saturate(.77)'],
 ['faded','褪色底片','Faded film','sepia(.35) contrast(.82) brightness(1.1)'],
 ['vivid','鮮明山色','Vivid landscape','saturate(1.75) contrast(1.18)'],
 // 2026-12-13 Alter Cut 原創調色（純 CSS 濾鏡配方，冇外部 LUT）
 ['matcha-latte','抹茶拿鐵','Matcha latte','sepia(.18) hue-rotate(14deg) saturate(.86) contrast(1.03) brightness(1.06)'],
 ['peach-soda','蜜桃汽水','Peach soda','sepia(.18) hue-rotate(-14deg) saturate(1.3) brightness(1.08) contrast(.96)'],
 ['tokyo-night','東京夜車','Tokyo night','contrast(1.2) saturate(1.35) hue-rotate(-12deg) brightness(.92)'],
 
 ['kodak-gold','暖金膠卷','Warm gold stock','sepia(.38) saturate(1.38) contrast(1.06) brightness(1.04) hue-rotate(-6deg)'],
 ['cine-teal','電影青橙','Cine teal & orange','contrast(1.16) saturate(1.22) hue-rotate(-8deg) sepia(.12)'],
 
 ['ocean-mint','海鹽薄荷','Ocean mint','hue-rotate(160deg) sepia(.18) saturate(.95) brightness(1.06) contrast(1.02)'],
 ['ink-noir','墨色低調','Ink noir','grayscale(.88) contrast(1.38) brightness(.9) sepia(.08)'],
 ['sakura','櫻花霧粉','Sakura mist','sepia(.16) hue-rotate(-28deg) saturate(1.12) brightness(1.12) contrast(.9)'],
 
 
 
 
 
 ['seoul-clean','韓系清透白皙','Seoul Clean Skin','brightness(1.1) contrast(.96) saturate(.92) hue-rotate(-4deg)'],
 
 
 ['emerald-cine','翡翠電影綠','Emerald Cinema','hue-rotate(18deg) saturate(1.14) contrast(1.18) brightness(.92)'],
 
 ['arctic-blue','極地冰川藍','Arctic Glacier','hue-rotate(172deg) saturate(1.08) brightness(1.06) contrast(1.05)'],
 
 
 ['matte-doc','霧面紀錄片','Matte Documentary','contrast(.84) saturate(.78) brightness(1.05) sepia(.14)'],
 ['nordic-grey','北歐冷灰極簡','Nordic Slate','saturate(.52) contrast(1.08) brightness(1.04) hue-rotate(185deg)'],
 
 
 
 
 
 
 
 
 
 
 
 
 
 
 
];
export const colorOf=p=>/^#[0-9a-f]{6}$/i.test(p.backgroundColor)?p.backgroundColor:'#0b0b12';
export const blurOf=p=>[8,18,36].includes(p.backgroundBlur)?p.backgroundBlur:0;
export const patterns={dusk:'linear-gradient(135deg,#232946,#b8a1c9)',sea:'linear-gradient(135deg,#083b49,#a4e4d3)',paper:'repeating-linear-gradient(45deg,#e4dfd4 0 6px,#f4efe6 6px 12px)'};
for(const [group,items] of Object.entries({pattern:patternCraftGradients,syntax:syntaxUIGradients}))items.forEach((css,i)=>{patterns[`${group}-${i+1}`]=css});
export const backdrop=p=>Object.hasOwn(patterns,p.backgroundPattern)?patterns[p.backgroundPattern]:colorOf(p);
export const userAsset=m=>!m.showcase&&!['talk','food'].includes(m.id)&&(!m.personalKind||m.personalKind==='media');
