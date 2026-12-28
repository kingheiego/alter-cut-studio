// Explicit offline inventory. Do not turn user-provided paths into HTML/CSS.
import {liveCutout} from './cutout-clip.mjs';
import {materials} from './material-sets.mjs';
import {atlasIndex,fieldName,fieldPath} from './atlas-labels.mjs';
export const sets=[["set-studio-lime","石灰光影","Limewash","석회벽","漆喰の光"],["set-tea-room","茶室","Tea room","다실","茶室"],["set-shopfront","店面","Storefront","가게 앞","店先"],["set-satin-night","緞面","Satin","새틴","サテン"],["set-desert-road","公路","Desert road","사막길","砂漠の道"],["set-dusk-window","暮色","Dusk","황혼","夕暮れ"],["set-mat-dusk","暮色金","Dusk gold","황금빛","夕映え"],["set-mat-fiber","手抄紙","Laid paper","수제 종이","手漉き紙"],["set-mat-flax","原色亞麻","Raw flax","아마포","亜麻"],["set-mat-fold","摺光","Folded light","접힌 빛","折り光"]];
export const groupOf=id=>Math.max(0,materials.findIndex(row=>row[0]===id)<0?4:materials.findIndex(row=>row[0]===id));
const ids=new Set(sets.map(([id])=>id));
export const validSet=id=>ids.has(id)?id:'';
export const activeSet=c=>!c.mockup&&liveCutout(c)?validSet(c.presenterSet):'';
export function portraitFrame(source,canvas,side,height=48){
  // Contain the full input, align the bottom of the actual image, not the box.
  const r=(source>0?source:canvas)/canvas;
  const h=Math.min(Math.max(20,Math.min(height,90)),99/r);
  const w=h*r;
  // Landscape source includes transparent margins. Keep the central subject in
  // frame while allowing empty pixels to extend beyond the portrait canvas.
  const anchor=side===0?0:Math.sign(side)*Math.min(27,Math.max(16,50-w/2));
  return {fit:'contain',panX:anchor,panY:(100-h)/2,zoom:h*Math.max(1,r)/100,scaleX:1,scaleY:1};
}
export function setMarkup(clip,i,at,duration,exporting=false){
  const id=activeSet(clip);
  if(!id||clip.hidden)return '';
  const attrs=exporting?`class="clip" data-duration="${duration}"`:`class="ac-grade-window" data-dur="${duration}"`;
  const src=exporting?`media/${id}.jpg`:fieldPath(id);
  const wash=/^(paper|ink)-(top|left)$/.test(clip.setWash)?`<div id="presenter-wash-${i}" ${attrs} data-start="${at}" style="position:absolute;inset:0;pointer-events:none;background:linear-gradient(to ${clip.setWash.endsWith('top')?'bottom':'right'},${clip.setWash.startsWith('paper')?'#fff7eacc,#fff7ea91':'#090c16b8,#090c168c'} 32%,transparent 68%)"></div>`:'';
  return `<img id="presenter-set-${i}" ${attrs} data-start="${at}" src="${src}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none">${wash}`;
}
