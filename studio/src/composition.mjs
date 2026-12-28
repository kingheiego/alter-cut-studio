import { PACK_PICTURES } from './effect-registry.mjs';
import fs from 'node:fs/promises';
import fssync from 'node:fs';
import path from 'node:path';
import {canvasSize, clipSpeedOf, frames, effectiveFor, normalizeCaptionStyle, layerZ } from './model.mjs';
import {backdrop,blurOf} from './workspace-options.mjs';
import {clipStyle,placement} from './edit-geometry.mjs';
import {seamPlan,seamTween,atlasMarkup,validAtlas} from './visual-seam.mjs';
import {pictureFilters,pictureMotion} from './picture-fx.mjs';
import {isCameraMove,cameraTimeline} from './camera-moves.mjs';
import {seamOverlayMarkup} from './seam-library.mjs';
import {atlasMask,maskMarkup} from './atlas-masks.mjs';
import {overlapPlan,overlapMarkup,overlapScript} from './overlap-seams.mjs';
import {separatePasses} from './depth-scenes.mjs';
import {filmProgram} from './film-treatment.mjs';
import {personalRoot} from './personal-media.mjs';
import {nativeSources,nativeFrames} from './native-transition.mjs';
import {SYSTEM_FONT_FACES,EDITORIAL_FACES} from './stage.mjs';
import { withSpeech } from './v7/index.mjs';
import {typeCSS,typeFiles,usedTypes,fitFonts,facesIn} from './creative-fonts.mjs';
import {buildScreenKitScene,captionOnlyTweens,screenKitMediaIds,screenKitFileUrls} from './screen-kit-runtime.mjs';
import { renderDeviceMockup } from './mockup-atmosphere.mjs';
import { allCaptionStylesCss, buildCaptionStacksInnerHtml, buildLayerDomAndGsap, filterCssFor, filterLayerCssFor, toneId, escAttr, escHtml, buildLiveStageHtml, captionPlan, formatCueText, buildKeyframeGsapScript, kfEaseExpr } from './stage.mjs';
import { livePin, clipPlane, clipPlaneTweens } from './corner-pin.mjs';
import { layerBlend } from './ac-primitives.mjs';
import { toneMarkup, sweepCss, sweepTween, sweepEdge, sweepEdgeTween } from './filter-sweep.mjs';
import { stillName } from './still-import.mjs';
import { liveCutout, clipShade } from './cutout-clip.mjs';
import {activeSet,setMarkup} from './presenter-sets.mjs';
import {findSurface,fieldOf,customField, rigOf} from './surface-map.mjs';
// 透明片要用識讀透明嘅解碼器，再輸出都要保留透明
const ALPHA_IN = ['-c:v', 'libvpx-vp9'], ALPHA_OUT = ['-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '0', '-crf', '20', '-deadline', 'realtime', '-cpu-used', '6', '-row-mt', '1', '-auto-alt-ref', '0', '-metadata:s:v:0', 'alpha_mode=1'];
import { normalizeKeyframeTrack, baseValuesForClip, sampleKeyframes } from './keyframes.mjs';
import { normalizeSpeedCurve, sampleCurveRate } from './speed-curve.mjs';
import { normalizeVolumeCurve, buildFfmpegVolumeExpr } from './volume-curve.mjs';
import { buildColorAdjustCssFilter, renderColorAdjustOverlays } from './color-adjust.mjs';

export { buildLiveStageHtml };


// 原生組件（畫中畫、縮圖）用 /showcase-media/ 示範素材：匯出時複製入 media/ 並改寫路徑，
// 否則 HyperFrames 搵唔到來源（VIDEO_SOURCE_UNRENDERABLE）。
async function localizeShowcase(html, rootDir, outDir, prefix) {
  const refs = [...new Set([...html.matchAll(/\/showcase-media\/([\w.-]+\.(?:mp4|jpg|png|webm))/g)].map((m) => m[1]))];
  for (const f of refs) {
    await fs.copyFile(path.join(rootDir, 'public', 'showcase-media', f), path.join(outDir, 'media', 'sc-' + f)).catch(() => PACK_PICTURES.has(f) && fs.writeFile(path.join(outDir, 'media', 'sc-' + f), PACK_PICTURES.get(f)));
    html = html.split('/showcase-media/' + f).join(prefix + 'sc-' + f);
  }
  return html;
}
// v7 效果圖片位入面，用家上載嘅圖要跟埋去匯出夾；搵唔到就要出聲，唔可以靜靜漏咗張圖
async function localizeUploads(html, dataDir, outDir, prefix) {
  for (const f of new Set([...html.matchAll(/(?:data-pic="\d" href|class="prim-media-el" src)="\/screen-kit-files\/([\w-]{3,80}\.(?:png|jpe?g|webp))"/gi)].map((m) => m[1]))) {
    await fs.copyFile(path.join(dataDir, 'screen-kit-files', f), path.join(outDir, 'media', 'skf-' + f)).catch(() => { throw Error('效果內的圖片找不到，請重新選擇圖片'); });
    html = html.split('/screen-kit-files/' + f).join(prefix + 'skf-' + f);
  }
  return html;
}

function atempoFilter(rate) {
  let r = Math.max(0.1, Math.min(8, Number(rate) || 1));
  const chain = [];
  while (r > 2.0) { chain.push('atempo=2.0'); r /= 2.0; }
  while (r < 0.5) { chain.push('atempo=0.5'); r /= 0.5; }
  chain.push(`atempo=${r.toFixed(4)}`);
  return chain.join(',');
}

async function bakeRampedVideo(srcFile, start, end, sc, hasAudio, outFile, fps = 30, alpha = false) {
  const { execFile } = await import('node:child_process');
  const { promisify } = await import('node:util');
  const runFfmpeg = promisify(execFile);
  const segs = 12;
  const rawDur = Math.max(0.1, end - start);
  const pts = sc.points || [{ t: 0, rate: 1 }, { t: 1, rate: 1 }];
  const fc = [];
  for (let s = 0; s < segs; s++) {
    const t0 = start + (rawDur * s) / segs;
    const t1 = start + (rawDur * (s + 1)) / segs;
    const uMid = (s + 0.5) / segs;
    const rate = Math.max(0.1, Math.min(8, sampleCurveRate(pts, uMid)));
    fc.push(`[0:v]trim=start=${t0.toFixed(4)}:end=${t1.toFixed(4)},setpts=(PTS-STARTPTS)/${rate.toFixed(4)}[v${s}]`);
    if (hasAudio) {
      fc.push(`[0:a]atrim=start=${t0.toFixed(4)}:end=${t1.toFixed(4)},asetpts=PTS-STARTPTS,${atempoFilter(rate)}[a${s}]`);
    }
  }
  const vIn = Array.from({ length: segs }, (_, s) => `[v${s}]`).join('');
  if (hasAudio) {
    const aIn = Array.from({ length: segs }, (_, s) => `[a${s}]`).join('');
    fc.push(`${vIn}concat=n=${segs}:v=1:a=0[vout];${aIn}concat=n=${segs}:v=0:a=1[aout]`);
  } else {
    fc.push(`${vIn}concat=n=${segs}:v=1:a=0[vout]`);
  }
  const args = [
    '-nostdin', '-v', 'error', '-y', ...(alpha ? ALPHA_IN : []), '-i', srcFile,
    '-filter_complex', fc.join(';'),
    '-map', '[vout]', ...(hasAudio ? ['-map', '[aout]'] : ['-an']),
    '-r', String(fps || 30), ...(alpha ? ALPHA_OUT : ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p']),
    ...(hasAudio ? ['-c:a', alpha ? 'libopus' : 'aac'] : []), outFile,
  ];
  await runFfmpeg('ffmpeg', args, { timeout: 240000 });
}

async function bakeRampedAudio(srcFile, start, baseDur, sc, outFile) {
  const { execFile } = await import('node:child_process');
  const { promisify } = await import('node:util');
  const runFfmpeg = promisify(execFile);
  const segs = 12;
  const rawDur = Math.max(0.1, baseDur);
  const pts = sc.points || [{ t: 0, rate: 1 }, { t: 1, rate: 1 }];
  const fc = [];
  for (let s = 0; s < segs; s++) {
    const t0 = start + (rawDur * s) / segs;
    const t1 = start + (rawDur * (s + 1)) / segs;
    const rate = Math.max(0.1, Math.min(8, sampleCurveRate(pts, (s + 0.5) / segs)));
    fc.push(`[0:a]atrim=start=${t0.toFixed(4)}:end=${t1.toFixed(4)},asetpts=PTS-STARTPTS,${atempoFilter(rate)}[a${s}]`);
  }
  const aIn = Array.from({ length: segs }, (_, s) => `[a${s}]`).join('');
  fc.push(`${aIn}concat=n=${segs}:v=0:a=1[aout]`);
  await runFfmpeg('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-i', srcFile, '-filter_complex', fc.join(';'), '-map', '[aout]', '-c:a', 'pcm_s16le', outFile], { timeout: 120000 });
}

function voiceEqFilter(voiceEq) {
  if (voiceEq === 'clarity') return 'highpass=f=120,equalizer=f=3200:width_type=o:width=1.5:g=4.5';
  if (voiceEq === 'warm') return 'equalizer=f=180:width_type=o:width=1.6:g=3.5,equalizer=f=4500:width_type=o:width=1.8:g=-2';
  if (voiceEq === 'radio') return 'highpass=f=300,lowpass=f=3400,acompressor=threshold=-18dB:ratio=4';
  return '';
}

async function bakeVolumeAudio(srcFile, start, durSec, curve, gainDb, outFile, { isVideo = false, fadeIn = 0, fadeOut = 0, audioDenoise = false, voiceEq = 'none' } = {}) {
  const { execFile } = await import('node:child_process');
  const { promisify } = await import('node:util');
  const runFfmpeg = promisify(execFile);
  const baseGain = Math.pow(10, (Number(gainDb) || 0) / 20);
  const parts = [];
  if (audioDenoise) parts.push('afftdn=nf=-25');
  const eq = voiceEqFilter(voiceEq);
  if (eq) parts.push(eq);
  if (curve?.enabled || Math.abs(baseGain - 1) > 0.01) {
    const expr = buildFfmpegVolumeExpr(curve, durSec, baseGain);
    parts.push(`volume='${expr}':eval=frame`);
  }
  const fi = Math.max(0, Math.min(durSec * 0.48, Number(fadeIn) || 0));
  const fo = Math.max(0, Math.min(durSec * 0.48, Number(fadeOut) || 0));
  if (fi > 0.01) parts.push(`afade=t=in:st=0:d=${fi.toFixed(3)}`);
  if (fo > 0.01) parts.push(`afade=t=out:st=${Math.max(0, durSec - fo).toFixed(3)}:d=${fo.toFixed(3)}`);
  const volFilter = parts.join(',') || 'anull';
  if (isVideo) {
    const webm = outFile.endsWith('.webm');   // 透明片直接抄會由上一個完整格開始，畫面會遲；要重新編碼
    await runFfmpeg('ffmpeg', ['-nostdin', '-v', 'error', '-y', ...(webm ? ALPHA_IN : []), '-ss', String(Math.max(0, start)), '-t', String(Math.max(0.05, durSec)), '-i', srcFile, ...(webm ? ALPHA_OUT : ['-c:v', 'copy']), '-af', volFilter, '-c:a', outFile.endsWith('.webm') ? 'libopus' : 'aac', outFile], { timeout: 120000 });
  } else {
    await runFfmpeg('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-ss', String(Math.max(0, start)), '-t', String(Math.max(0.05, durSec)), '-i', srcFile, '-vn', '-af', volFilter, '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', outFile], { timeout: 120000 });
  }
}

export async function compileCompositionDirectory(p, assetsMap, audioCatalog = [], outDir, rootDir, dataDir=path.join(rootDir,'local-data'),packEntries=null) {
  await fs.mkdir(path.join(outDir, 'media'), { recursive: true });
  await fs.mkdir(path.join(outDir, 'scenes'), { recursive: true });
  let typeKeys=usedTypes(p);

  const [baseW, baseH] = canvasSize(p),FPS=p.fps||30;
  const scale=p.customCanvas?1:p.ultraHD&&['wide','tall'].includes(p.size)?4:p.fullHD?2:1;
  const w=baseW*scale,h=baseH*scale;
  const native=Math.max(w,h)>=3840?await nativeSources(rootDir):null;
  const originals=new Set();
  const clips = p.clips || [];
  if(clips.some(c=>c.id.startsWith('ugc-'))||(p.layers||[]).some(l=>l.props?.slotMedia?.some(id=>id.startsWith('ugc-'))))await fs.copyFile(path.join(rootDir,'public/showcase-media/credits.txt'),path.join(outDir,'media','credits.txt'));

  const mediaIds = [...new Set([
    ...clips.flatMap((c) => [c.id, c.compare].filter(Boolean)),
    ...(p.layers || []).flatMap((l) => [l.sourceMedia, l.props?.mediaId, l.props?.mockup?.mediaId, ...(l.props?.slotMedia || []), l.presetId === 'ac-prim-media' && l.props?.ac?.fields?.image && !/^(https?:|data:|blob:|\/)/.test(l.props.ac.fields.image) ? l.props.ac.fields.image : null].filter(Boolean)),
    ...screenKitMediaIds(p),
  ])];
  for (const u of screenKitFileUrls(p)) await fs.copyFile(path.join(dataDir, 'screen-kit-files', path.basename(u)), path.join(outDir, 'media', 'skf-' + path.basename(u))).catch(() => {});

  for (const id of mediaIds) {
    const asset = assetsMap.get(id);
    const item=packEntries?.get(id);
    if(native&&item?.kind==='seam'){
      const {src}=await native(item),target=path.join(outDir,'media',id+'.mp4');
      if(h>w){
        const {execFile}=await import('node:child_process'),{promisify}=await import('node:util');
        await promisify(execFile)('ffmpeg',['-nostdin','-v','error','-y','-i',src,'-vf','transpose=clock','-an','-c:v','libx264','-preset','veryfast','-crf','16',target],{timeout:180000});
      }else await fs.copyFile(src,target);
      originals.add(id);continue;
    }
    if (asset?.file) {
      await fs.copyFile(asset.file, path.join(outDir, 'media', `${id}.mp4`)).catch(() => {});
      if (asset.still) await fs.copyFile(path.join(path.dirname(asset.file), stillName(id, asset.still)), path.join(outDir, 'media', stillName(id, asset.still))).catch(() => { throw Error(`圖片「${asset.name || id}」的原檔找不到，請重新加入`); });
    }
  }
  // 動畫引擎同編輯器用同一份已安裝版本：預覽同匯出一致，冇網絡都出到片
  await fs.copyFile(path.join(rootDir, 'node_modules', 'gsap', 'dist', 'gsap.min.js'), path.join(outDir, 'media', 'gsap.min.js'));
  await fs.copyFile(path.join(rootDir, 'public', 'assets', 'Inter.ttf'), path.join(outDir, 'media', 'Inter.ttf')).catch(() => {});
  await fs.copyFile(path.join(rootDir, 'public', 'assets', 'Lora.ttf'), path.join(outDir, 'media', 'Lora.ttf')).catch(() => {});
  await fs.copyFile(path.join(rootDir, 'public', 'assets', 'JetBrainsMono.ttf'), path.join(outDir, 'media', 'JetBrainsMono.ttf')).catch(() => {});
  // 原生組件或用咗風格字體時，連同內建字體一齊匯出（字體已精簡，全套約 9MB）。
  {
    const used = JSON.stringify(p.layers || []);
    const { STYLE_FONT_FILES } = await import('./stage.mjs');
    if (/"presetId":"ac-/.test(used) || STYLE_FONT_FILES.some(([n]) => used.includes(n))) {
      await fs.mkdir(path.join(outDir, 'media', 'fonts'), { recursive: true });
      for (const [, f] of STYLE_FONT_FILES) await fs.copyFile(path.join(rootDir, 'public', 'assets', 'fonts', f + '.woff2'), path.join(outDir, 'media', 'fonts', f + '.woff2')).catch(() => {});
    }
  }

  const needsPersonLayer = Boolean((p.layers || []).some((l) => !l.hidden && l.behindPerson)) ||
    clips.some((c) => Boolean(c.person));
  if (needsPersonLayer) {
    for (const c of clips) {
      if (c.person) {
        const srcWebm = path.join(dataDir, 'fxmedia', c.person);
        if (fssync.existsSync(srcWebm)) {
          await fs.copyFile(srcWebm, path.join(outDir, 'media', c.person)).catch(() => {});
        }
      }
    }
  }

  let cursorSec = 0;
  const videoTags = [];
  const gradeTweens=[];
  const personTags = [];
  const matteTweens=[];
  const slotSheets=new Map();
  async function spriteFramesHi(id,mIn,duration,rate,tw=640,th=360){
    const a=assetsMap.get(id);if(!a?.file)return null;
    const avail=Math.max(0.2,(Number(a.duration)||duration)-Math.max(0,Number(mIn)||0));
    const length=Math.min(avail,duration),key='hi-'+id+'-'+Number(mIn||0).toFixed(2)+'-'+rate+'-'+Math.ceil(length*rate)+'-'+tw+'x'+th;
    if(!slotSheets.has(key)){
      const {execFile}=await import('node:child_process'),{promisify}=await import('node:util'),prefix='prim-'+slotSheets.size+'-';
      await promisify(execFile)('ffmpeg',['-nostdin','-loglevel','error','-y','-ss',String(Math.max(0,Number(mIn)||0)),'-t',String(length),'-i',a.file,'-vf','fps='+rate+',scale='+tw+':'+th+':force_original_aspect_ratio=increase,crop='+tw+':'+th+',tile=2x2','-q:v','3','-start_number','0',path.join(outDir,'media',prefix+'%04d.jpg')],{timeout:180000});
      const sheets=(await fs.readdir(path.join(outDir,'media'))).filter(x=>x.startsWith(prefix)&&x.endsWith('.jpg')).sort();
      slotSheets.set(key,{frames:Math.max(1,Math.min(Math.round(length*rate),sheets.length*4)),sheets});
    }
    return slotSheets.get(key);
  }
  async function spriteFrames(id,duration,rate){
    const a=assetsMap.get(id);if(!a?.file)return null;
    const length=Math.min(a.duration,duration),key=`${id}-${rate}-${Math.ceil(length*rate)}`;
    if(!slotSheets.has(key)){
      const {execFile}=await import('node:child_process'),{promisify}=await import('node:util'),prefix=`slot-${slotSheets.size}-`;
      await promisify(execFile)('ffmpeg',['-nostdin','-loglevel','error','-y','-t',String(length),'-i',a.file,'-vf',`fps=${rate},scale=200:240:force_original_aspect_ratio=increase,crop=200:240,tile=4x4`,'-q:v','2','-start_number','0',path.join(outDir,'media',prefix+'%04d.jpg')],{timeout:180000});
      const sheets=(await fs.readdir(path.join(outDir,'media'))).filter(s=>s.startsWith(prefix)&&s.endsWith('.jpg')).sort();
      slotSheets.set(key,{frames:Math.max(1,Math.min(Math.round(length*rate),sheets.length*16)),sheets});
    }
    return slotSheets.get(key);
  }
  const entries=placement(p),{seams,holds}=seamPlan(entries,p),overlaps=overlapPlan(entries);
  const orderedEntries = [...entries].sort((a, b) => a.track - b.track || a.at - b.at || a.idx - b.idx);
  const ts = p.trackStates || {};
  const clipKfTweens = [];
  const resolveExportMockupBg = async (mk, clipId = '') => {
    const out = {};
    const place=fieldOf(mk);
    if(place){
      const file=customField(place)?path.basename(place):place+'.jpg';
      const dir=customField(place)?path.join(dataDir,'screen-kit-files'):path.join(rootDir,'public/showcase-media',place.startsWith('field-')?'atlas':'');
      await fs.copyFile(path.join(dir,file),path.join(outDir,'media',file));
      out.placeUrl=`media/${file}`;
    }
    if (mk?.screenBgMode === 'blur' && clipId) {
      const a = assetsMap.get(clipId);
      const blurName = `mkblur-${clipId}.jpg`;
      const dst = path.join(outDir, 'media', blurName);
      if (!fssync.existsSync(dst)) {
        const posterPath = path.join(dataDir, 'media', `${clipId}.jpg`);
        if (fssync.existsSync(posterPath)) {
          await fs.copyFile(posterPath, dst).catch(() => {});
        } else if (a?.file) {
          const { execFile } = await import('node:child_process');
          const { promisify } = await import('node:util');
          await promisify(execFile)('ffmpeg', ['-nostdin', '-loglevel', 'error', '-y', '-i', a.file, '-frames:v', '1', '-q:v', '4', dst], { timeout: 20000 }).catch(() => {});
        }
      }
      if (fssync.existsSync(dst)) out.blurPosterUrl = `media/${blurName}`;
    }
    const rawBg = typeof mk?.screenBgImage === 'string' ? mk.screenBgImage.trim() : '';
    if (rawBg) {
      let srcPath = '';
      let ext = '.jpg';
      if (rawBg.startsWith('/screen-kit-files/')) {
        srcPath = path.join(dataDir, 'screen-kit-files', path.basename(rawBg));
        ext = path.extname(srcPath) || '.jpg';
      } else if (rawBg.startsWith('/showcase-media/')) {
        srcPath = path.join(rootDir, 'public', 'showcase-media', path.basename(rawBg));
        ext = path.extname(srcPath) || '.jpg';
      } else if (/^\/media\/([a-f0-9-]{36})\.jpg$/i.test(rawBg)) {
        const mId = RegExp.$1;
        srcPath = path.join(dataDir, 'media', `${mId}.jpg`);
      } else if (assetsMap.has(rawBg)) {
        const posterPath = path.join(dataDir, 'media', `${rawBg}.jpg`);
        srcPath = fssync.existsSync(posterPath) ? posterPath : '';
      }
      if (srcPath && fssync.existsSync(srcPath)) {
        const bgName = `mkbg-${path.basename(srcPath).replace(/[^a-zA-Z0-9._-]/g, '_')}`;
        const dst = path.join(outDir, 'media', bgName);
        await fs.copyFile(srcPath, dst).catch(() => {});
        out.bgImageUrl = `media/${bgName}`;
      }
    }
    return out;
  };

  for (const {clip:c,idx:i,at,track,duration:entryDur} of orderedEntries) {
    const vHidden = Boolean(c.hidden || ts[`V${track}`]?.hidden);
    const spd = clipSpeedOf(c, p);
    const durSec = Number((entryDur || (frames(c, spd, FPS) / FPS)).toFixed(3));
    const eff = effectiveFor(c, p);
    const treatment=filmProgram(c.filter,i,durSec),base=filterCssFor(c,eff);
    const adjCss = buildColorAdjustCssFilter(c.adjust, base === 'none' ? '' : base, `clip_adj_${i}-sharp`, w);
    const adjOverlays = renderColorAdjustOverlays(`clip_adj_${i}`, c.adjust);
    const gradeCss=[adjCss === 'none' ? '' : adjCss, treatment.extra].filter(Boolean).join(' ');
    gradeTweens.push(treatment.motion.replaceAll('AT',String(at)));
    const blendMode = ['normal', 'screen', 'multiply', 'overlay', 'lighten'].includes(c.blendMode) ? c.blendMode : (c.blend === 'screen' ? 'screen' : 'normal');
    const clipBr = Number(c.borderRadius) > 0 ? `;border-radius:${Math.min(200, Number(c.borderRadius))}px;overflow:hidden` : '';
    const clipOp = Number.isFinite(Number(c.opacity)) ? Math.max(0, Math.min(1, Number(c.opacity))) : 1;
    const clipKf = c.keyframes?.enabled ? normalizeKeyframeTrack(c.keyframes, baseValuesForClip(c), durSec) : null;
    // 四角拉伸：畫面、停格同人像遮罩用同一個平面
    const cPin = livePin(c), pinIds = [`clip-${i}`];
    const hasVideoKf = Boolean(clipKf?.enabled && clipKf.points?.length && !c.mockup);
    const a=assetsMap.get(c.id),cut=liveCutout(c),ext=cut?'webm':'mp4',clipFile=cut?path.join(dataDir,'fxmedia',cut.file):a?.file;
    if(cut){if(!fssync.existsSync(clipFile))throw Error('已移除背景的影片找不到，請重新移除背景');await fs.copyFile(clipFile,path.join(outDir,'media',cut.file));}
    const filterCss=[gradeCss,clipShade(c,w,Boolean(cut)||a?.still==='png')].filter(Boolean).join(' ')||'none', picture=cut?.file.endsWith('.png')?cut.file:!cut&&a?.still?stillName(c.id,a.still):'', isStill=Boolean(a?.still);
    const styleClip = hasVideoKf
      ? { ...c, panX: 0, panY: 0, zoom: 1, scaleX: 1, scaleY: 1, rotate: 0, flipH: false, flipV: false }
      : c;
    const css=clipStyle(styleClip,originals.has(c.id)?(h>w?9/16:16/9):a?.width/a?.height,w/h)+clipBr+`;opacity:${clipOp}`;
    const silent = c.detached || (c.muted ?? p.muted) || ts[`V${track}`]?.muted || ts[`A${c.audioTrack || track}`]?.muted || !a?.audio;
    const muteAttr = silent ? ' muted' : ' data-has-audio="true"';
    const clipIn=cut?Math.max(0,c.start-cut.from):Number(c.start)||0,clipOut=clipIn+(Number(c.end)-Number(c.start)),firstMedia=cut?cut.file:c.id+'.mp4';
    let mediaName=firstMedia,mediaStart=cut?clipIn:c.start,rate=spd;
    const normSc = c.speedCurve?.enabled ? normalizeSpeedCurve(c.speedCurve) : null;
    if (normSc?.enabled && a?.file && !isStill) {
      const rampFile = `ramp-${i}.${ext}`;
      try {
        await bakeRampedVideo(clipFile, clipIn, cut ? clipOut : Number(c.end) || a.duration, normSc, !silent, path.join(outDir, 'media', rampFile), FPS, Boolean(cut));
        mediaName = rampFile;
        mediaStart = 0;
        rate = 1;
      } catch {}
    } else if(c.filter==='posterize-time'&&a?.file&&!isStill){
      const {execFile}=await import('node:child_process'),{promisify}=await import('node:util');
      mediaName=`held12-${i}.${ext}`;mediaStart=0;rate=1;
      const audioArgs=silent?['-an']:['-af',atempoFilter(spd),'-c:a',cut?'libopus':'aac'];
      await promisify(execFile)('ffmpeg',['-nostdin','-y','-v','error',...(cut?ALPHA_IN:[]),'-ss',String(clipIn),'-t',String(c.end-c.start),'-i',clipFile,'-vf',`setpts=PTS/${spd},fps=12`,...(cut?ALPHA_OUT:['-c:v','libx264','-pix_fmt','yuv420p']),...audioArgs,path.join(outDir,'media',mediaName)]);
    }
    const clipVolCurve = c.volumeCurve?.enabled ? normalizeVolumeCurve(c.volumeCurve) : null;
    const clipGainDb = Number(c.gainDb || 0);
    const clipFadeIn = Number(c.fadeIn || 0);
    const clipFadeOut = Number(c.fadeOut || 0);
    const clipDenoise = Boolean(c.audioDenoise);
    const clipVoiceEq = c.voiceEq || 'none';
    if (!silent && a?.file && (clipVolCurve?.enabled || clipGainDb !== 0 || clipFadeIn > 0.01 || clipFadeOut > 0.01 || clipDenoise || clipVoiceEq !== 'none')) {
      const volInFile = mediaName !== firstMedia ? path.join(outDir, 'media', mediaName) : clipFile;
      const volOutFile = `vol-v${i + 1}.${ext}`;
      const sliceDur = Math.max(0.05, mediaName !== firstMedia ? durSec : (Number(c.end) - Number(c.start)));
      try {
        await bakeVolumeAudio(volInFile, mediaStart, sliceDur, clipVolCurve, clipGainDb, path.join(outDir, 'media', volOutFile), {
          isVideo: true,
          fadeIn: clipFadeIn * Math.max(0.1, rate),
          fadeOut: clipFadeOut * Math.max(0.1, rate),
          audioDenoise: clipDenoise,
          voiceEq: clipVoiceEq,
        });
        mediaName = volOutFile;
        mediaStart = 0;
      } catch {}
    }
    if (clipKf?.enabled && clipKf.points?.length) {
      const kfSel = c.mockup ? rigOf(`clip_mk_${i}`, c.mockup) : `#clip-v${i + 1}`;
      clipKfTweens.push(buildKeyframeGsapScript(kfSel, clipKf, durSec, at, c.mockup ? '' : kfSel, hasVideoKf ? { centeredVideo: true, flipH: Boolean(c.flipH), flipV: Boolean(c.flipV) } : {}));
    }
    if (c.mockup) {
      const mkScId = `clip_mk_${i}`;
      const flipCss = `${c.flipH ? 'scaleX(-1)' : ''}${c.flipV ? ' scaleY(-1)' : ''}`.trim();
      const screenEl = picture
        ? `<img id="clip-v${i + 1}" class="clip" alt="" src="media/${escAttr(picture)}" data-track-index="${track}" data-start="${at}" data-duration="${durSec}" style="width:100%;height:100%;display:block;filter:${escAttr(filterCss)};opacity:${clipOp};${flipCss ? `transform:${flipCss};` : ''}">`
        : `<video id="clip-v${i + 1}" class="clip" src="media/${escAttr(mediaName)}" data-track-index="${track}" data-start="${at}" data-duration="${durSec}" data-media-start="${mediaStart}" data-playback-rate="${rate}"${muteAttr} playsinline style="width:100%;height:100%;display:block;filter:${escAttr(filterCss)};opacity:${clipOp};${flipCss ? `transform:${flipCss};` : ''}"></video>`;
      const screenVid = `${screenEl}${adjOverlays.svg}${adjOverlays.overlay ? `<div id="adj-window-${i}" class="clip" data-start="${at}" data-duration="${durSec}" style="position:absolute;inset:0;pointer-events:none;">${adjOverlays.overlay}</div>` : ''}`;
      const srcRatio = originals.has(c.id) ? (h > w ? 9 / 16 : 16 / 9) : (a?.width && a?.height ? a.width / a.height : undefined);
      const mkExtra = await resolveExportMockupBg(c.mockup, c.id);
      const plate=findSurface(c.mockup.surface);
      if(plate){
        const file=plate.scene?plate.id+'.webp':`surface-${plate.id}.jpg`;
        await fs.copyFile(path.join(rootDir,'public/showcase-media',plate.scene?'atlas':'',file),path.join(outDir,'media',file));
      }
      const mkRes = renderDeviceMockup(mkScId, { presetId: c.mockup.presetId }, { mockup: c.mockup }, (id) => `media/${id}.mp4`, escAttr, escHtml, durSec, 1, p.look !== 'clean', { videoHtml: screenVid, sourceRatio: srcRatio, canvasAspect: w / h,viewport:[w,h],exporting:true,at,duration:durSec, ...mkExtra });
      const bgHtml = c.mockup.bgMode === 'blur'
        ? `<video id="clip-v${i + 1}-bg" class="clip" src="media/${escAttr(cut?c.id+'.mp4':mediaName)}" data-track-index="${track}" data-start="${at}" data-duration="${durSec}" data-media-start="${cut?c.start:mediaStart}" data-playback-rate="${rate}" muted playsinline style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scale(1.18);filter:blur(26px) brightness(0.42);"></video>`
        : c.mockup.bgMode === 'solid'
          ? `<div id="clip-v${i + 1}-bg" class="clip" data-start="${at}" data-duration="${durSec}" style="position:absolute;inset:0;background:${backdrop(p)};"></div>`
          : '';
      videoTags.push(`    <div id="seam-${i}" style="position:absolute;inset:0;z-index:${track};pointer-events:none;mix-blend-mode:${blendMode};${vHidden?'visibility:hidden':''}">${bgHtml}<style>${mkRes.css}</style>${clipPlane(`clip-${i}`, cPin, w, h, mkRes.html)}</div>`);
      gradeTweens.push(`tl.add((function(){var tl=gsap.timeline();${mkRes.gsapScript}return tl;})(),${at});`);
    } else {
      const adjOvl = adjOverlays.overlay ? `<div id="adj-window-${i}" class="clip" data-start="${at}" data-duration="${durSec}" style="position:absolute;inset:0;pointer-events:none;">${adjOverlays.overlay}</div>` : '';
      const trOvl = treatment.overlay ? `<div id="grade-window-${i}" class="clip" data-start="${at}" data-duration="${durSec}" style="position:absolute;inset:0;pointer-events:none;">${treatment.overlay}</div>` : '';
      const bg=vHidden?'':setMarkup(c,i,at,durSec+(holds.get(i)||0),true);
      if(bg){
        const name=activeSet(c)+'.jpg';
        await fs.copyFile(path.join(rootDir,'public/showcase-media',name.startsWith('field-')?'atlas':'',name),path.join(outDir,'media',name));
      }
      videoTags.push(
        `    <div id="seam-${i}" style="position:absolute;inset:0;z-index:${track};pointer-events:none;mix-blend-mode:${blendMode};${vHidden?'visibility:hidden':''}">${bg}<div id="cam-${i}" style="position:absolute;inset:0">${clipPlane(`clip-${i}`, cPin, w, h, picture ? `<img id="clip-v${i + 1}" class="clip" alt="" src="media/${escAttr(picture)}" data-track-index="${track}" data-start="${at}" data-duration="${durSec}" style="position:absolute;${css};filter:${escAttr(filterCss)};">` : `<video id="clip-v${i + 1}" class="clip" src="media/${escAttr(mediaName)}" data-track-index="${track}" data-start="${at}" data-duration="${durSec}" data-media-start="${mediaStart}" data-playback-rate="${rate}"${muteAttr} playsinline style="position:absolute;${css};filter:${escAttr(filterCss)};"></video>`)}</div>${adjOverlays.svg}${adjOvl}${treatment.svg}${trOvl}</div>`
      );
    }
    if(blurOf(p)&&!vHidden&&!cut&&!(a?.alpha||a?.still==='png'))videoTags.push(`<video id="bg-${i}" class="clip" src="media/${escAttr(c.id)}.mp4" data-track-index="0" data-start="${at}" data-duration="${durSec}" data-media-start="${c.start}" data-playback-rate="${spd}" muted style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scale(1.14);filter:blur(${blurOf(p)}px);z-index:0"></video>`);
    const seam=seams.get(i);
    const veil=atlasMask(seam?.id);
    if(!vHidden&&veil&&!seam.reveal){
      const name=veil.id+'.png';
      await fs.copyFile(path.join(rootDir,'public/showcase-media/atlas',name),path.join(outDir,'media',name));
      videoTags.splice(-1,0,maskMarkup(i,veil,track,true,c.veilInk));
    }
    if(!vHidden&&native&&seam?.reveal){
      const item=packEntries?.get(c.packSeam.id);
      if(!item?.reveal||JSON.stringify(item.reveal)!==JSON.stringify(seam.reveal))throw Error('請重新連接原轉場素材包');
      seam.native=await nativeFrames(await native(item),seam,path.join(outDir,'media'),i,h>w,!validAtlas(seam.reveal));
      if(!seam.native.maskOnly)videoTags.push(`<div id="atlas-${i}" style="position:absolute;inset:0;z-index:${track};pointer-events:none;visibility:hidden;background-size:100% 100%;background-repeat:no-repeat"></div>`);
    }else if(!vHidden&&validAtlas(seam?.reveal)){
      const item=packEntries?.get(seam.id);
      if(item?.kind!=='atlas'||JSON.stringify(item.reveal)!==JSON.stringify(seam.reveal))throw Error('請重新連接原轉場素材包：'+c.packSeam.label);
      await fs.copyFile(item.files.asset,path.join(outDir,'media',seam.id+'.webp'));
      if(seam.reveal.masked)await fs.copyFile(item.files.mask,path.join(outDir,'media',seam.id+'-mask.webp'));
      videoTags.push(atlasMarkup(i,seam,track,true));
    }
    if(!vHidden&&overlaps.has(i)){const lapSkin=overlaps.get(i).skin;if(lapSkin)await fs.copyFile(path.join(dataDir,'screen-kit-files',path.basename(lapSkin)),path.join(outDir,'media','skf-'+path.basename(lapSkin))).catch(()=>{throw Error('字面紋理圖找不到，請重新選擇圖片');});const lap=overlapMarkup(i,overlaps.get(i),track,w,h,lapSkin?'media/skf-'+path.basename(lapSkin):'');videoTags.splice(-1,0,lap.under);videoTags.push(lap.over);clipKfTweens.push(overlapScript(i,overlaps.get(i),w,h));}
    if(!vHidden&&seam)videoTags.push(seamOverlayMarkup(i,seam,track));
    if(holds.has(i)&&!vHidden){
      const still=picture||`hold-${i}.${cut?'png':'jpg'}`;
      const {execFile}=await import('node:child_process');const {promisify}=await import('node:util');
      if(!picture)await promisify(execFile)('ffmpeg',['-loglevel','error','-y',...(cut?ALPHA_IN:[]),'-ss',String(Math.max(0,(cut?clipOut:c.end)-.08)),'-i',clipFile,'-frames:v','1',path.join(outDir,'media',still)]);
      const holdDur = holds.get(i);
      const endKf = clipKf?.enabled && clipKf.points?.length ? sampleKeyframes(clipKf, durSec, baseValuesForClip(c)) : null;
      if (c.mockup) {
        const mkHoldId = `clip_mk_hold_${i}`;
        const flipCss = `${c.flipH ? 'scaleX(-1)' : ''}${c.flipV ? ' scaleY(-1)' : ''}`.trim();
        const holdImg = `<img class="clip" id="hold-${i}" alt="" src="media/${escAttr(still)}" data-track-index="${track}" data-start="${at + durSec}" data-duration="${holdDur}" style="width:100%;height:100%;display:block;filter:${escAttr(filterCss)};opacity:${clipOp};${flipCss ? `transform:${flipCss};` : ''}">`;
        const srcRatio = originals.has(c.id) ? (h > w ? 9 / 16 : 16 / 9) : (a?.width && a?.height ? a.width / a.height : undefined);
        const mkExtra = await resolveExportMockupBg(c.mockup, c.id);
        const mkHoldRes = renderDeviceMockup(mkHoldId, { presetId: c.mockup.presetId }, { mockup: c.mockup }, (id) => `media/${id}.mp4`, escAttr, escHtml, durSec, 1, p.look !== 'clean', { videoHtml: holdImg, sourceRatio: srcRatio, canvasAspect: w / h,viewport:[w,h],exporting:true,at:at+durSec,duration:holdDur, ...mkExtra });
        const holdBg = c.mockup.bgMode === 'blur'
          ? `<img class="clip" alt="" src="media/${escAttr(still)}" data-track-index="${track}" data-start="${at + durSec}" data-duration="${holdDur}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scale(1.18);filter:blur(26px) brightness(0.42);">`
          : c.mockup.bgMode === 'solid'
            ? `<div class="clip" data-start="${at + durSec}" data-duration="${holdDur}" style="position:absolute;inset:0;background:${backdrop(p)};"></div>`
            : '';
        videoTags.push(`<div id="hout-${i}" style="position:absolute;inset:0;z-index:${track};pointer-events:none;mix-blend-mode:${blendMode}"><div id="hcam-${i}" style="position:absolute;inset:0">${holdBg}<style>${mkHoldRes.css}</style>${clipPlane(`hold-${i}`, cPin, w, h, mkHoldRes.html)}</div></div>`);
        gradeTweens.push(`tl.add((function(){var tl=gsap.timeline();${mkHoldRes.gsapScript}tl.progress(1);return tl;})(),${at + durSec});`);
        if (endKf) {
          clipKfTweens.push(buildKeyframeGsapScript(`#${mkHoldId}-wrap`, { enabled: true, points: [{ ...endKf, t: 0 }] }, holdDur, 0, '', {}));
        }
      } else {
        videoTags.push(`<div id="hout-${i}" style="position:absolute;inset:0;z-index:${track};pointer-events:none;mix-blend-mode:${blendMode}"><div id="hcam-${i}" style="position:absolute;inset:0">${clipPlane(`hold-${i}`, cPin, w, h, `<img class="clip" id="hold-${i}" src="media/${still}" data-start="${at+durSec}" data-duration="${holdDur}" style="position:absolute;${css};z-index:${track};filter:${escAttr(filterCss)}">`)}</div></div>`);
        if (endKf) {
          clipKfTweens.push(buildKeyframeGsapScript(`#hold-${i}`, { enabled: true, points: [{ ...endKf, t: 0 }] }, holdDur, 0, `#hold-${i}`, { centeredVideo: true, flipH: Boolean(c.flipH), flipV: Boolean(c.flipV) }));
        }
      }
      pinIds.push(`hold-${i}`);
    }
    if (!vHidden && needsPersonLayer && c.person && fssync.existsSync(path.join(outDir, 'media', c.person))) {
      // The video renderer may flatten VP9 alpha or restack a sub-composition
      // above a video track. Decode the *real* alpha to DOM sprites and drive
      // them from the same seekable composition clock as the graphics.
      const {execFile}=await import('node:child_process'),{promisify}=await import('node:util');
      const matteFps=Math.min(30,FPS),prefix=`matte-${i}-`,cache=path.join(outDir,'media',prefix+'%04d.png');
      await promisify(execFile)('ffmpeg',['-nostdin','-v','error','-y','-c:v','libvpx-vp9','-i',path.join(outDir,'media',c.person),'-vf',`setpts=PTS/${spd},fps=${matteFps},format=rgba,tile=4x4`,'-start_number','0',cache],{timeout:240000});
      const sheets=(await fs.readdir(path.join(outDir,'media'))).filter(s=>s.startsWith(prefix)&&s.endsWith('.png')).sort();
      if((p.layers||[]).some(l=>l.presetId==='A051'&&l.behindPerson))await promisify(execFile)('ffmpeg',['-nostdin','-v','error','-y','-c:v','libvpx-vp9','-i',path.join(outDir,'media',c.person),'-frames:v','1','-pix_fmt','rgba',path.join(outDir,'media',c.person+'.png')]);
      const windows=(p.layers||[]).filter(l=>l.behindPerson&&!l.hidden).map(l=>[l.start,l.start+l.duration]);
      const [planeOpen, planeClose] = clipPlane(`pclip-${i}`, cPin && { ...cPin, shadow: undefined }, w, h, '\u0001').split('\u0001');
      if (cPin) pinIds.push(`pclip-${i}`);
      personTags.push(`<div id="pcam-${i}" style="position:absolute;inset:0;z-index:30;pointer-events:none">${planeOpen}`);
      for(let s=0;s<sheets.length;s++){
        const sel=`#cutout-${i}-${s}`;
        personTags.push(`<div id="${sel.slice(1)}" class="p-kf-${i}" style="position:absolute;${css};z-index:30;pointer-events:none;visibility:hidden;background-image:url('media/${sheets[s]}');background-size:400% 400%;background-repeat:no-repeat"></div>`);
        for(let k=0;k<16;k++){
          const t=at+(s*16+k)/matteFps;if(t>=at+durSec)break;
          const shown=windows.some(([a,b])=>t>=a&&t<b)&&!entries.some(e=>e.track>track&&!e.clip.hidden&&t>=e.at&&t<e.at+e.duration);
          matteTweens.push(`tl.set('${sel}',{visibility:'${shown?'visible':'hidden'}',backgroundPosition:'${(k%4)*100/3}% ${Math.floor(k/4)*100/3}%'},${t});`);
        }
        matteTweens.push(`tl.set('${sel}',{visibility:'hidden'},${Math.min(at+durSec,at+(s+1)*16/matteFps)});`);
      }
      if (clipKf?.enabled && clipKf.points?.length) {
        clipKfTweens.push(buildKeyframeGsapScript(`.p-kf-${i}`, clipKf, durSec, at, `.p-kf-${i}`, hasVideoKf ? { centeredVideo: true, flipH: Boolean(c.flipH), flipV: Boolean(c.flipV) } : {}));
      }
      personTags.push(`${planeClose || ''}</div>`);
    }
    if (cPin) clipKfTweens.push(clipPlaneTweens(pinIds, cPin, clipKf, at, w, h, kfEaseExpr));
    cursorSec=Math.max(cursorSec,at+durSec);
  }

  const graphicsHosts = [];
  const audioTags = [];
  const audioById = Object.fromEntries(audioCatalog.map((a) => [a.id, a]));
  const layers = Array.isArray(p.layers) ? p.layers : [];
  let maxLayerEnd = 0;

  for (let idx = 0; idx < layers.length; idx++) {
    const l = layers[idx];
    const trkState = ts[l.track || 'FX'] || {};
    if (l.hidden || (l.kind !== 'sfx' && trkState.hidden)) continue;
    const start = Math.max(0, Number(l.start) || 0);
    const dur = Math.max(0.2, Number(l.duration) || 3);
    if(l.kind!=='sfx') gradeTweens.push(isCameraMove(l.presetId)?cameraTimeline(l,entries,w/h,holds):pictureMotion(l,entries));
    maxLayerEnd = Math.max(maxLayerEnd, start + dur);

    if (l.kind === 'sfx') {
      if(l.muted || trkState.muted || trkState.hidden)continue;
      if(l.sourceMedia && assetsMap.has(l.sourceMedia)){
        const smCurve = l.speedCurve?.enabled ? normalizeSpeedCurve(l.speedCurve) : null;
        const smRate = Math.max(0.1, Math.min(8, Number(l.sourceRate || 1)));
        const smBaseDur = Math.max(0.1, Number(l.baseDuration) || dur * smRate);
        let smSrc = `media/${escAttr(l.sourceMedia)}.mp4`, smIn = Number(l.sourceIn) || 0, smOutRate = smRate;
        const smFile = assetsMap.get(l.sourceMedia)?.file;
        if (smCurve?.enabled && smFile) {
          const rampName = `ramp-src-a${idx}.wav`;
          try {
            await bakeRampedAudio(smFile, smIn, smBaseDur, smCurve, path.join(outDir, 'media', rampName));
            smSrc = `media/${rampName}`;
            smIn = 0;
            smOutRate = 1;
          } catch {}
        }
        const smVolCurve = l.volumeCurve?.enabled ? normalizeVolumeCurve(l.volumeCurve) : null;
        const smFadeIn = Number(l.fadeIn || 0);
        const smFadeOut = Number(l.fadeOut || 0);
        const smDenoise = Boolean(l.audioDenoise);
        const smVoiceEq = l.voiceEq || 'none';
        const smDb = Number(l.gainDb || 0);
        let smVolAttr = Math.pow(10, smDb / 20);
        if (smFile && (smVolCurve?.enabled || smFadeIn > 0.01 || smFadeOut > 0.01 || smDenoise || smVoiceEq !== 'none')) {
          const volName = `vol-src-a${idx}.wav`;
          const srcForVol = smSrc.startsWith('media/ramp-') ? path.join(outDir, smSrc) : smFile;
          const srcStart = smSrc.startsWith('media/ramp-') ? 0 : smIn;
          try {
            await bakeVolumeAudio(srcForVol, srcStart, dur * smOutRate, smVolCurve, smDb, path.join(outDir, 'media', volName), {
              fadeIn: smFadeIn * smOutRate,
              fadeOut: smFadeOut * smOutRate,
              audioDenoise: smDenoise,
              voiceEq: smVoiceEq,
            });
            smSrc = `media/${volName}`;
            smIn = 0;
            smVolAttr = 1.0;
          } catch {}
        }
        audioTags.push(`<audio id="source-a${idx}" class="clip" src="${smSrc}" data-start="${start}" data-duration="${dur}" data-media-start="${smIn}" data-playback-rate="${smOutRate}" data-volume="${smVolAttr}"></audio>`);continue;
      }
      const catItem = audioById[l.presetId];
      let srcFile = null;
      if(/^pack-[a-f0-9]{28}$/.test(l.presetId)||catItem?.source==='extra-pack'){
        if(!packEntries){const {createPackShelf}=await import('./extra-packs.mjs');const shelf=createPackShelf(dataDir);await shelf.restart();packEntries=shelf.entries}
        srcFile=packEntries.get(l.presetId)?.files.asset;if(!srcFile||!fssync.existsSync(srcFile))throw Error('素材包音效未連接');
      }
      if(catItem?.source==='personal')srcFile=path.join(personalRoot,catItem.file);
      if (catItem?.url?.startsWith('/sfx-kit/')) srcFile = path.join(rootDir, 'public', catItem.url.slice(1));
      else if (catItem?.url?.startsWith('/assets/')) srcFile = path.join(rootDir, 'public', catItem.url.slice(1));
      else if (catItem?.url?.startsWith('/audio-custom/')) srcFile = path.join(dataDir, 'audio', decodeURIComponent(catItem.url.replace('/audio-custom/', '')));
      else if (l.audioUrl?.startsWith('/sfx-kit/')) srcFile = path.join(rootDir, 'public', l.audioUrl.slice(1));
      else if (l.audioUrl?.startsWith('/audio-custom/')) srcFile = path.join(dataDir, 'audio', decodeURIComponent(l.audioUrl.replace('/audio-custom/', '')));
      if (!srcFile || !fssync.existsSync(srcFile)) srcFile = path.join(rootDir, 'public', 'assets', 'whoosh.wav');

      const sfxCurve = l.speedCurve?.enabled ? normalizeSpeedCurve(l.speedCurve) : null;
      const sfxVolCurve = l.volumeCurve?.enabled ? normalizeVolumeCurve(l.volumeCurve) : null;
      const sfxRate = Math.max(0.1, Math.min(8, Number(l.sourceRate || 1)));
      const sfxBaseDur = Math.max(0.1, Number(l.baseDuration) || dur * sfxRate);
      let outName = `audio_${idx + 1}_${path.basename(srcFile).replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      let audStart = Number(l.sourceIn) || 0;
      let audRate = sfxRate;
      const db = Number(l.gainDb ?? 0);
      let dataVol = Math.max(0, Math.min(2, Math.pow(10, db / 20))).toFixed(2);
      if (sfxCurve?.enabled) {
        const rampName = `ramp-sfx-${idx + 1}.wav`;
        try {
          await bakeRampedAudio(srcFile, audStart, sfxBaseDur, sfxCurve, path.join(outDir, 'media', rampName));
          outName = rampName;
          audStart = 0;
          audRate = 1;
        } catch {
          await fs.copyFile(srcFile, path.join(outDir, 'media', outName)).catch(() => {});
        }
      } else {
        await fs.copyFile(srcFile, path.join(outDir, 'media', outName)).catch(() => {});
      }
      const sfxFadeIn = Number(l.fadeIn || 0);
      const sfxFadeOut = Number(l.fadeOut || 0);
      const sfxDenoise = Boolean(l.audioDenoise);
      const sfxVoiceEq = l.voiceEq || 'none';
      if (sfxVolCurve?.enabled || sfxFadeIn > 0.02 || sfxFadeOut > 0.02 || sfxDenoise || sfxVoiceEq !== 'none') {
        const volName = `vol-sfx-${idx + 1}.wav`;
        const srcForVol = outName.startsWith('ramp-') ? path.join(outDir, 'media', outName) : srcFile;
        const srcStart = outName.startsWith('ramp-') ? 0 : audStart;
        try {
          await bakeVolumeAudio(srcForVol, srcStart, dur * audRate, sfxVolCurve, db, path.join(outDir, 'media', volName), {
            fadeIn: sfxFadeIn * audRate,
            fadeOut: sfxFadeOut * audRate,
            audioDenoise: sfxDenoise,
            voiceEq: sfxVoiceEq,
          });
          outName = volName;
          audStart = 0;
          dataVol = '1.00';
        } catch {}
      }
      audioTags.push(
        `    <audio id="audio-sfx-${idx + 1}" class="clip" src="media/${escAttr(outName)}" data-start="${start.toFixed(3)}" data-duration="${dur.toFixed(3)}"${audStart ? ` data-media-start="${audStart}"` : ''}${audRate !== 1 ? ` data-playback-rate="${audRate}"` : ''} data-volume="${dataVol}"></audio>`
      );
      continue;
    }

    if (l.kind === 'filter') {
      const fCss = filterLayerCssFor(l, w);
      const op = Number.isFinite(Number(l.opacity)) ? Math.max(0, Math.min(1, Number(l.opacity))) : 1;
      const fid = `filter_layer_${idx + 1}`;
      graphicsHosts.push(`${toneMarkup(l.props?.tone, toneId(l))}<div id="${fid}" class="ac-filter-window" style="position:absolute;inset:0;width:100%;height:100%;z-index:24;pointer-events:none;visibility:hidden;${fCss ? `backdrop-filter:${escAttr(fCss)};-webkit-backdrop-filter:${escAttr(fCss)};` : ''}opacity:${op.toFixed(2)};${sweepCss(l.props?.sweep)}"></div>${sweepEdge(l.props?.sweep, fid, '', 'z-index:24;')}`);
      matteTweens.push(sweepTween(`#${fid}`, l.props?.sweep, start, dur) + sweepEdgeTween(`[data-sweep-edge="${fid}"]`, l.props?.sweep, start, dur));
      matteTweens.push(`tl.set('#${fid}',{visibility:'visible'},${start});tl.set('#${fid}',{visibility:'hidden'},${start + dur});`);
      continue;
    }

    const splitOrbit = l.behindPerson && separatePasses(l.presetId);
    if (splitOrbit) {
      for (const pass of ['rear', 'front']) {
        const scId = `layer_${idx + 1}_${pass}`;
        const scFile = `scenes/${scId}.html`;
        const activeClip=entries.filter(e=>start>=e.at&&start<e.at+e.duration).sort((a,b)=>b.track-a.track)[0]?.clip;
        // Inline the depth passes. Only the root is a composition boundary:
        // a nested data-composition-id lets the renderer independently seek
        // each pass and reorder it above the foreground mask.
        let subHtml = buildLayerDomAndGsap(scId, l, (id) => `media/${id}.mp4`, false, pass,activeClip?.person?'media/'+activeClip.person+'.png':'',p.captionStyle?.font,false,w/h,[w,h]).replace(` data-composition-id="${scId}"`,'');
        // HyperFrames extracts every video as a separate media track. In an
        // orbit an extracted slot can wrongly paint over the person's face.
        // Keep slot pixels inside their animated DOM parents as timed sprites.
        let slot=0;const matches=[...subHtml.matchAll(/<video src="media\/([\w-]+)\.mp4" muted playsinline loop preload="auto"[^>]*><\/video>/g)],rate=Math.min(24,FPS);
        for(const [tag,id] of matches){
          const seq=await spriteFrames(id,dur,rate);if(!seq)continue;
          const sid=`${scId}-pixels-${slot++}`;
          subHtml=subHtml.replace(tag,`<i id="${sid}" style="display:block;width:100%;height:100%;background-image:url('media/${seq.sheets[0]}');background-size:400% 400%;background-repeat:no-repeat"></i>`);
          for(let k=0;k<Math.ceil(dur*rate);k++){const f=k%seq.frames;
            matteTweens.push(`tl.set('#${sid}',{${!k||f%16===0?`backgroundImage:"url('media/${seq.sheets[Math.floor(f/16)]}')",`:''}backgroundPosition:'${(f%4)*100/3}% ${Math.floor(f%16/4)*100/3}%'},${start+k/rate});`);
          }
        }
        subHtml = await localizeShowcase(subHtml, rootDir, outDir, 'media/');
        await fs.writeFile(path.join(outDir, scFile), subHtml);
        const zIdx = pass === 'rear' ? 29 : 31;
        graphicsHosts.push(`<div id="host-${scId}" style="position:absolute;inset:0;z-index:${zIdx};visibility:hidden;pointer-events:none">${subHtml.replace(/^<template>|<\/template>\s*$/g,'')}</div>`);
        matteTweens.push(`tl.set('#host-${scId}',{visibility:'visible'},${start});tl.add(window.__timelines['${scId}'].paused(false),${start});tl.set('#host-${scId}',{visibility:'hidden'},${start+dur});`);
      }
    } else {
      const scId = `layer_${idx + 1}`;
      const scFile = `scenes/${scId}.html`;
      const mkMedia = l.props?.mockup?.mediaId || l.props?.slotMedia?.[0];
      const sameClipUnder = Boolean(l.props?.mockup && mkMedia && entries.some((e) => e.at < start + dur && e.at + e.duration > start && !e.clip.hidden && e.clip.id === mkMedia));
      const layerForExport = l.props?.mockup ? { ...l, props: { ...l.props, mockup: { ...l.props.mockup, ...((await resolveExportMockupBg(l.props.mockup, mkMedia)).bgImageUrl ? { screenBgImage: (await resolveExportMockupBg(l.props.mockup, mkMedia)).bgImageUrl } : {}) } } } : l;
      let subHtml = await localizeShowcase(buildLayerDomAndGsap(scId, withSpeech(p, layerForExport), (id) => `media/${id}.mp4`, false, 'all','',p.captionStyle?.font, sameClipUnder && l.props.mockup.hideBackdrop !== false,w/h,[w,h]), rootDir, outDir, 'media/');
      subHtml = await localizeUploads(subHtml, dataDir, outDir, 'media/');
      const zIdx = layerZ(l);
      if (l.presetId === 'ac-prim-media') {
        const mMatch = subHtml.match(/<video[^>]*src="media\/([\w-]+)\.mp4"[^>]*data-media-start="([\d.]+)"[^>]*><\/video>/);
        if (mMatch) {
          const [, mid, mStart] = mMatch;
          const rate = Math.min(24, FPS);
          const seq = await spriteFramesHi(mid, Number(mStart) || 0, dur, rate, Math.min(960, Math.round(w * 0.55)), Math.min(540, Math.round(h * 0.55)));
          if (seq) {
            const sid = `${scId}-prim-px`;
            subHtml = subHtml.replace(mMatch[0], `<i id="${sid}" class="prim-media-el" style="display:block;width:100%;height:100%;background-image:url('media/${seq.sheets[0]}');background-size:200% 200%;background-repeat:no-repeat;background-position:0% 0%;"></i>`);
            let extraTw = '';
            for (let k = 0; k < Math.ceil(dur * rate); k++) {
              const fk = k % seq.frames;
              const px = fk % 2 === 0 ? '0%' : '100%';
              const py = Math.floor((fk % 4) / 2) === 0 ? '0%' : '100%';
              const imgSet = !k || fk % 4 === 0 ? `backgroundImage:"url('media/${seq.sheets[Math.floor(fk / 4)]}')",` : '';
              extraTw += `tl.set('#${sid}',{${imgSet}backgroundPosition:'${px} ${py}'},${(k / rate).toFixed(4)});`;
            }
            subHtml = subHtml.replace('window.__timelines[', extraTw + 'window.__timelines[');
          }
        }
        const inlineHtml = subHtml.replace(` data-composition-id="${scId}"`, '').replace(/^<template>|<\/template>\s*$/g, '');
        await fs.writeFile(path.join(outDir, scFile), subHtml);
        graphicsHosts.push(`<div id="host-${scId}" style="position:absolute;inset:0;width:100%;height:100%;z-index:${zIdx};${layerBlend(l)}visibility:hidden;pointer-events:none">${inlineHtml}</div>`);
        matteTweens.push(`tl.set('#host-${scId}',{visibility:'visible'},${start.toFixed(3)});tl.add(window.__timelines['${scId}'].paused(false),${start.toFixed(3)});tl.set('#host-${scId}',{visibility:'hidden'},${(start+dur).toFixed(3)});`);
        continue;
      }
      await fs.writeFile(path.join(outDir, scFile), subHtml);
      graphicsHosts.push(
        `    <div id="host-${scId}" class="clip" data-composition-src="${scFile}" data-composition-id="${scId}" data-start="${start.toFixed(3)}" data-duration="${dur.toFixed(3)}" data-track-kind="graphics" data-track-index="${zIdx}" data-effect-code="${escAttr(l.presetId || l.kind)}" style="position:absolute;inset:0;width:100%;height:100%;z-index:${zIdx};${layerBlend(l)}pointer-events:none;"></div>`
      );
    }
  }

  const totalDuration = Number(Math.max(1,cursorSec,maxLayerEnd,...(p.captionCues||[]).map(c=>c.end)).toFixed(3));
  const cues=captionPlan(p,totalDuration);
  const capStyle = normalizeCaptionStyle(p.captionStyle);
  const skScene=buildScreenKitScene(p,{w,h,mode:'export',resolve:(id)=>`media/${id}.mp4`,fileUrl:(u)=>'media/skf-'+path.basename(u),totalDur:totalDuration,cues,info:(id)=>{const a=assetsMap.get(id);return a?{ratio:a.width/a.height,duration:a.duration}:null}});
  const captionHost = `<div id="ac-cue-stacks-host">${buildCaptionStacksInnerHtml(p, totalDuration, true)}</div>`;
  const allExportCues = (() => {
    const raw = captionPlan(p, totalDuration);
    const byTrack = new Map();
    for (const c of raw) {
      const tid = c.track || 'T';
      if (!byTrack.has(tid)) byTrack.set(tid, []);
      byTrack.get(tid).push(c);
    }
    const ordered = [];
    for (const tr of (p.captionTracks?.length ? p.captionTracks : [{ id: 'T' }])) {
      if (byTrack.has(tr.id)) ordered.push(...byTrack.get(tr.id));
    }
    for (const [tid, list] of byTrack.entries()) {
      if (!(p.captionTracks || []).some((t) => t.id === tid) && tid !== 'T') ordered.push(...list);
    }
    return ordered.length ? ordered : raw;
  })();

  const capCss=fitFonts(allCaptionStylesCss(w,h,p),cues.map(c=>c.text||'').join(''));
  const sceneCode=(await Promise.all((await fs.readdir(path.join(outDir,'scenes'))).map(f=>fs.readFile(path.join(outDir,'scenes',f),'utf8')))).join('');
  typeKeys=[...new Set([...typeKeys,...facesIn(sceneCode),...facesIn(graphicsHosts.join('')),...facesIn(capCss)])];
  for(const file of typeFiles(typeKeys))await fs.copyFile(path.join(rootDir,'public/type',file),path.join(outDir,'media',file));

  const indexHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escHtml(p.name || 'Alter Cut Composition')}</title>
  <style>
    ${SYSTEM_FONT_FACES}${EDITORIAL_FACES}${typeCSS('media/',typeKeys)}
    @font-face { font-family: 'AlterInter'; src: url('media/Inter.ttf') format('truetype'); }
    @font-face { font-family: 'AlterLora'; src: url('media/Lora.ttf') format('truetype'); }
    @font-face { font-family: 'AlterMono'; src: url('media/JetBrainsMono.ttf') format('truetype'); }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; height: 100%; background: #0b0b12; overflow: hidden; }
    ${clips.map((c,i)=>(c.hidden||ts[`V${c.track||1}`]?.hidden)?`#seam-${i}{visibility:hidden}`:'').join('')}
    ${capCss}
  </style>
  <script>window.__timelines = window.__timelines || {};</script>
  <script src="media/gsap.min.js"></script>
</head>
<body>
  <div id="root" data-composition-id="altercut-main" data-width="${w}" data-height="${h}" data-duration="${totalDuration}" data-fps="${FPS}" style="position:relative;width:100%;height:100%;overflow:hidden;background:${backdrop(p)};">
${pictureFilters}${skScene?skScene.html(videoTags):videoTags.join('\n')}
${graphicsHosts.join('\n')}
${personTags.join('\n')}
${skScene?skScene.overlay:''}
${captionHost}
${audioTags.join('\n')}
    <script>
      (function () {
        window.__timelines = window.__timelines || {};
        var tl = gsap.timeline({ paused: true });
        tl.to({}, { duration: ${totalDuration} });
        ${gradeTweens.join('\n')}
        ${clipKfTweens.join('\n')}
        ${matteTweens.join('\n')}
        ${skScene?skScene.tweens:captionOnlyTweens(p,cues)}
        ${allExportCues.map((c,i)=>`tl.set('#caption-${i}',{display:'block'},${Number(c.start)});tl.set('#caption-${i}',{display:'none'},${Number(c.end)});`).join('\n')}
        ${[...seams].map(([i,s])=>seamTween('#seam-'+i,s,s.at,true)).join('\n')}
        window.__timelines['altercut-main'] = tl;
      })();
    </script>
  </div>
</body>
</html>
`;

  await fs.writeFile(path.join(outDir, 'index.html'), indexHtml);
  await fs.writeFile(
    path.join(outDir, 'hyperframes.json'),
    JSON.stringify({ name: p.name || 'altercut-v5', width: w, height: h, fps: FPS, duration: totalDuration, entry: 'index.html', engine: 'hyperframes-v5' }, null, 2)
  );
  return { outDir, width: w, height: h, duration: totalDuration, clips: clips.length, layers: layers.length };
}
