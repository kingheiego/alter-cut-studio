import {seamProgram,seamLength,programTween} from './seam-library.mjs';
import {atlasMask,maskTween} from './atlas-masks.mjs';
export const seamDuration=.45;
export function validAtlas(r){
 return r?.type==='atlas/1' && Number.isInteger(r.fps) && r.fps>=1 && r.fps<=60 &&
   Number.isInteger(r.count) && r.count>=2 && r.count<=160 &&
   Number.isInteger(r.pivot) && r.pivot>=0 && r.pivot<r.count &&
   typeof r.masked==='boolean' && (!r.masked || r.pivot===0);
}
export function cleanReveal(r){
 if(validAtlas(r))return {type:r.type,fps:r.fps,count:r.count,pivot:r.pivot,masked:r.masked};
 if(validReveal(r))return {type:r.type,fps:r.fps,frames:r.frames};
 throw Error('轉場遮罩資料不符');
}
// Sampled alpha boundary, top to bottom. Hex bytes keep the recipe portable:
// projects reopen without the NAS and never interpolate user text into CSS.
export function validReveal(r){
 return r?.type==='top-edge/1'&&Number.isInteger(r.fps)&&r.fps>=1&&r.fps<=60&&Array.isArray(r.frames)&&r.frames.length>=2&&r.frames.length<=60&&r.frames.every(s=>typeof s==='string'&&s.length>=4&&s.length<=258&&s.length%2===0&&s.length===r.frames[0].length&&/^[a-f0-9]+$/.test(s));
}
export function validPackSeam(s){return typeof s?.id==='string'&&/^pack-[a-f0-9]{28}$/.test(s.id)&&(validReveal(s.reveal)||validAtlas(s.reveal))}
export function seamFrames(id){
 return ({
  'cross-fade':[{opacity:0},{opacity:1}],
  'whip-push':[{xPercent:100},{xPercent:0}],
  'zoom-through':[{scale:1.32,opacity:0},{scale:1,opacity:1}],
  'flash-cut':[{filter:'brightness(5) contrast(.45)'},{filter:'brightness(1) contrast(1)'}],
  'iris-wipe':[{clipPath:'circle(0% at 50% 50%)'},{clipPath:'circle(75% at 50% 50%)'}],
  'dip-black':[{filter:'brightness(0)'},{filter:'brightness(1)'}],
  // 2026-12-13 原創轉場（全部用 clip-path／濾鏡關鍵幀，冇任何外部素材）
  'paper-tear':[{clipPath:'polygon(0 0,8% 0,14% 6%,22% 1%,31% 8%,40% 2%,49% 9%,58% 3%,67% 10%,76% 4%,85% 11%,93% 5%,100% 9%,100% 0,100% 0,0 0)'},{clipPath:'polygon(0 0,8% 0,14% 6%,22% 1%,31% 8%,40% 2%,49% 9%,58% 3%,67% 10%,76% 4%,85% 11%,93% 5%,100% 9%,100% 104%,100% 104%,0 104%)'}],
  'tape-pull':[{clipPath:'inset(0 100% 0 0 round 0)',filter:'brightness(1.12)'},{clipPath:'inset(0 0% 0 0 round 0)',filter:'brightness(1)'}],
  'scribble-wipe':[{clipPath:'polygon(0 0,0 0,0 0,0 0,0 0,0 0)'},{clipPath:'polygon(0 0,140% 0,0 140%,0 0,0 0,0 0)'}],
  'blinds':[{clipPath:'polygon(0 0,100% 0,100% 0,0 0,0 20%,100% 20%,100% 20%,0 20%,0 40%,100% 40%,100% 40%,0 40%,0 60%,100% 60%,100% 60%,0 60%,0 80%,100% 80%,100% 80%,0 80%)'},{clipPath:'polygon(0 0,100% 0,100% 20%,0 20%,0 20%,100% 20%,100% 40%,0 40%,0 40%,100% 40%,100% 60%,0 60%,0 60%,100% 60%,100% 80%,0 80%,0 80%,100% 80%,100% 100%,0 100%)'}],
  'diagonal-slice':[{clipPath:'polygon(0 0,0 0,0 0,0 0)'},{clipPath:'polygon(0 0,200% 0,0 200%,0 0)'}],
  'split-open':[{clipPath:'inset(0 50% 0 50%)'},{clipPath:'inset(0 0% 0 0%)'}],
  'heart-iris':[{clipPath:'polygon(50% 98%,50% 98%,50% 98%,50% 98%,50% 98%,50% 98%,50% 98%,50% 98%)',scale:1.08},{clipPath:'polygon(50% 140%,-30% 50%,-20% -10%,25% -30%,50% 5%,75% -30%,120% -10%,130% 50%)',scale:1}],
  'spin-zoom':[{rotation:-12,scale:1.6,opacity:0,filter:'blur(8px)'},{rotation:0,scale:1,opacity:1,filter:'blur(0px)'}],
  'squash-pop':[{scaleX:1.35,scaleY:.2,opacity:0},{scaleX:1,scaleY:1,opacity:1}],
  'light-leak':[{filter:'brightness(2.4) sepia(.8) saturate(2.2) hue-rotate(-18deg)',opacity:.4},{filter:'brightness(1) sepia(0) saturate(1) hue-rotate(0deg)',opacity:1}],
  'pixel-dissolve':[{filter:'blur(14px) contrast(3) saturate(2)',opacity:.2},{filter:'blur(0px) contrast(1) saturate(1)',opacity:1}],
  'slide-up':[{yPercent:100},{yPercent:0}],
  'glitch-cut':[{clipPath:'polygon(0 0,100% 0,100% 10%,0 10%,0 40%,100% 40%,100% 52%,0 52%,0 80%,100% 80%,100% 90%,0 90%)',xPercent:6},{clipPath:'polygon(0 0,100% 0,100% 32%,0 32%,0 32%,100% 32%,100% 67%,0 67%,0 67%,100% 67%,100% 100%,0 100%)',xPercent:0}]
 })[id]||null;
}
export function seamPlan(entries,p){
 const seams=new Map(),holds=new Map();
 for(const e of entries){
  const prev=entries.find(v=>v.idx!==e.idx&&v.track===e.track&&Math.abs(v.at+v.duration-e.at)<.04);
  const id=e.clip.transition||p.transition;
  const reveal=validPackSeam(e.clip.packSeam)?e.clip.packSeam.reveal:null;
  const matte=atlasMask(id);
  if(!prev||prev.clip.hidden||e.clip.hidden||(!reveal&&!matte&&!seamProgram(id)))continue;
  const reqDur=Number.isFinite(Number(e.clip.transitionDuration))?Math.max(.15,Math.min(2,Number(e.clip.transitionDuration))):null;
  if(validAtlas(reveal)){
   const {count,pivot,fps,masked}=reveal;
   // The peak of an alpha wipe belongs on the cut, not at the start of B.
   const baseStep=reqDur?(reqDur/count):(1/fps);
   const step=Math.min(baseStep,prev.duration/(pivot||count),e.duration/(count-pivot));
   const duration=count*step;
   seams.set(e.idx,{id:e.clip.packSeam.id,reveal,at:e.at-pivot*step,duration,previous:prev.idx,cutAt:e.at});
   if(masked)holds.set(prev.idx,duration);
   continue;
  }
  const duration=Math.min(reqDur??(reveal?reveal.frames.length/reveal.fps:matte?.d??seamLength(id)),e.duration*.9,prev.duration*.9);
  seams.set(e.idx,{id,at:e.at,duration,previous:prev.idx,reveal,cutAt:e.at,track:e.track});holds.set(prev.idx,duration);
 }
 return {seams,holds};
}
export function atlasMarkup(i,seam,track,exporting=false){
 if(!validAtlas(seam?.reveal))return '';
 const src=exporting?`media/${seam.id}.webp`:`/extra/${seam.id}/asset`;
 return `<div id="atlas-${i}" style="position:absolute;inset:0;pointer-events:none;visibility:hidden;z-index:${track};background-image:url('${src}');background-size:800% ${Math.ceil(seam.reveal.count/8)*100}%;background-repeat:no-repeat"></div>`;
}
export function seamTween(selector,seam,at,exporting=false){
 if(!seam.reveal&&atlasMask(seam.id))return maskTween(Number(selector.replace(/\D+/g,'')),at,seam.duration);
 if(exporting&&seam.native){
  const {prefix,count,maskOnly}=seam.native,mask=maskOnly||seam.reveal.masked;
  const art=selector.replace('#seam-','#atlas-'),end=seam.at+seam.duration;
  let code='';
  for(let k=0;k<count;k++){
   const t=seam.at+k*seam.duration/count,n=String(k).padStart(3,'0');
   if(!maskOnly)code+=`tl.set('${art}',{visibility:"visible",backgroundImage:"url('media/${prefix}${n}.png')"},${t});`;
   if(mask)code+=`tl.set('${selector}',{maskSize:"100% 100%",maskRepeat:"no-repeat",maskImage:"url('media/${prefix}m-${n}.png')"},${t});`;
  }
  if(mask)code+=`tl.set('${selector}',{maskImage:"none"},${end});`;
  if(!maskOnly)code+=`tl.set('${art}',{visibility:"hidden"},${end});`;
  return code;
 }
 if(validAtlas(seam.reveal)){
  const {count,masked}=seam.reveal,rows=Math.ceil(count/8);
  const target=JSON.stringify(selector),art=JSON.stringify(selector.replace('#seam-','#atlas-'));
  const mask=exporting?`media/${seam.id}-mask.webp`:`/extra/${seam.id}/mask`;
  const start=seam.at,end=start+seam.duration;
  let script=`tl.set(${art},{visibility:"visible"},${start});`;
  if(masked)script+=`tl.set(${target},{maskImage:"url('${mask}')",maskSize:"800% ${rows*100}%",maskRepeat:"no-repeat"},${start});`;
  for(let i=0;i<count;i++){
   const time=start+seam.duration*i/count;
   const pos=`${i%8*100/7}% ${Math.floor(i/8)*100/Math.max(1,rows-1)}%`;
   script+=`tl.set(${art},{backgroundPosition:"${pos}"},${time});`;
   if(masked)script+=`tl.set(${target},{maskPosition:"${pos}"},${time});`;
  }
  if(masked)script+=`tl.set(${target},{maskImage:"none"},${end});`;
  return script+`tl.set(${art},{visibility:"hidden"},${end});`;
 }
 if(seam.reveal){
  const {frames}=seam.reveal,n=frames.length,target=JSON.stringify(selector);
  const steps=frames.map((s,i)=>{
   const ys=s.match(/../g).map(h=>(parseInt(h,16)*100/255).toFixed(3)+'%');
   const points=ys.map((y,j)=>(j*100/(ys.length-1)).toFixed(3)+'% '+y).reverse();
   return `tl.set(${target},{clipPath:"polygon(0% 0%,100% 0%,${points.join(',')})"},${at+i*seam.duration/n});`;
  });
  return steps.join('')+`tl.set(${target},{clipPath:"none"},${at+seam.duration});`;
 }
 if(seamProgram(seam.id))return programTween(Number(selector.replace(/\D+/g,'')),seam,at,exporting);
 const [from,to]=seamFrames(seam.id);
 return `tl.fromTo(${JSON.stringify(selector)},${JSON.stringify(from)},${JSON.stringify({...to,duration:seam.duration,immediateRender:false,ease:({'whip-push':'power2.out','spin-zoom':'expo.out','squash-pop':'back.out(1.8)','slide-up':'power3.out','tape-pull':'power2.inOut','split-open':'power3.inOut','heart-iris':'power2.out'})[seam.id]||'none'})},${at});`;
}
