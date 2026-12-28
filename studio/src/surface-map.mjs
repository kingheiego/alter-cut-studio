import inventory from './surfaces.json' with {type:'json'};
import atlas from './atlas-stock.json' with {type:'json'};
import {validSet} from './presenter-sets.mjs';
import {pinCss,quadOk} from './corner-pin.mjs';
import {tubeClip} from './tube-outlines.mjs';
import {normalizeTune,tuneMarkup,tuneScript,tuneStart} from './screen-tune.mjs';
export const surfaces=inventory;
// 有獨立背景嘅裝置，動畫只郁機身嗰層；其他外框沿用整個容器
export const rigOf=(scId,mk)=>`#${scId}-${findSurface(mk?.surface)?'rig':'wrap'}`;
export const findSurface=id=>surfaces.find(x=>x.id===id)||atlas.stock.find(x=>x.id===id);
const bound=(x,a=40)=>Number.isFinite(+x)?Math.max(-a,Math.min(a,+x)):0;
export const customField=v=>typeof v==='string'&&/^\/screen-kit-files\/img-[a-f0-9-]{12}\.(?:png|jpe?g|webp)$/i.test(v)?v:'';
export function fieldOf(mk){
 const plate=findSurface(mk?.surface);
 return plate?.scene?(customField(mk.place)||validSet(mk.place)||plate.scene):'';
}
export function surfaceOptions(raw){
 const plate=findSurface(raw?.surface);
 if(!plate)return {};
 const q=raw.surfaceQuad;
 return {surface:plate.id, surfaceMode:['blue','green'].includes(raw.surfaceMode)?raw.surfaceMode:'insert',
   ...(plate.scene?{place:fieldOf(raw),shellX:bound(raw.shellX),shellY:bound(raw.shellY),shellSpin:bound(raw.shellSpin,30),
    shellTint:/^#[0-9a-f]{6}$/i.test(raw.shellTint)?raw.shellTint:'',shellWidth:Math.min(180,Math.max(50,bound(raw.shellWidth,180)||100))}:{}),
   ...(normalizeTune(raw.tune)?{tune:normalizeTune(raw.tune)}:{}),
   ...(quadOk(q,1)&&q.every(n=>Number.isFinite(n)&&n>=0&&n<=100)?{surfaceQuad:[...q]}:{})};
}
export function surfaceRender(scId,mk,opts,inner){
 const plate=findSurface(mk.surface);
 if(!plate||!opts?.viewport)return null;
 const [W,H]=opts.viewport,ratio=plate.w/plate.h;
 const data=surfaceOptions(mk),layered=!!plate.scene
 const width=Math.min(W,H*ratio),height=width/ratio;
 const {surfaceQuad:q=plate.q,surfaceMode}=data;
 const dist=(i,j)=>Math.hypot((q[i]-q[j])*width/100,(q[i+1]-q[j+1])*height/100);
 const sw=(dist(0,2)+dist(4,6))/2,sh=(dist(0,6)+dist(2,4))/2;
 const transform=pinCss({src:[0,0,100*sw/width,100*sh/height],q},width,height);
 const base=opts.exporting?'media/':'/showcase-media/';
 const photo=layered?`${base}${opts.exporting?'':'atlas/'}${plate.id}.webp`:`${base}surface-${plate.id}.jpg`;
 const place=layered?(customField(data.place)?(opts.exporting?opts.placeUrl:data.place):`${base}${!opts.exporting&&data.place.startsWith('field-')?'atlas/':''}${data.place}.jpg`):photo;
 const key=surfaceMode==='green'?'#00ff00':surfaceMode==='blue'?'#0000ff':null;
 const radius=layered?(plate.g===2?'9% / 12%':plate.g===0?'5% / 3%':'0'):plate.g===2&&['woodtv','redtv','cubetv'].includes(plate.id)?'9% / 12%':/phone/.test(plate.id)?(plate.id==='deskphone'?'13.8% / 6.2%':'11% / 6%'):'0';
 const print=layered?plate.print:plate.g===5;
 const tube=tubeClip(plate.id,Boolean(data.surfaceQuad));
 const gloss=key||print?'':`<div style="position:absolute;inset:0;pointer-events:none;background:linear-gradient(115deg,#fff2,transparent 41%,transparent 77%,#fff1);opacity:${Math.min(1,Math.max(0,(mk.glare??30)/100))}"></div>`;
 const scale=Math.max(.5,Math.min(1.25,(mk.scale||100)/100));
 const attrs=opts.exporting?`class="clip" data-start="${opts.at}" data-duration="${opts.duration}"`:'';
 const shift=layered?`translate(${W*data.shellX/100}px,${H*data.shellY/100}px) rotate(${data.shellSpin}deg) scaleX(${data.shellWidth/100})`:'';
 const tint=layered&&data.shellTint?`<div style="position:absolute;inset:0;mask:url('${photo}') center/100% 100%;mix-blend-mode:color;background:${data.shellTint}"></div>`:'';
 const html=`<div ${attrs} id="${scId}-wrap" style="position:absolute;inset:0;overflow:hidden;background:#19191a">
  <div style="position:absolute;inset:0;background:url('${place}') center/cover;${layered?'':'filter:blur(28px) brightness(.63);transform:scale(1.18)'}"></div>
  <div id="${scId}-rig" style="position:absolute;inset:0"><div id="${scId}-shell" style="position:absolute;left:${(W-width)/2}px;top:${(H-height)/2}px;width:${width}px;height:${height}px;isolation:isolate;transform:${shift} scale(${scale});background:url('${photo}') center/100% 100% no-repeat;${layered?'filter:drop-shadow(0 '+height*.012+'px '+height*.016+'px #180f0c4d)':''}">${tint}
   <div id="${scId}-plane" style="position:absolute;left:0;top:0;width:${sw}px;height:${sh}px;transform-origin:0 0;transform:${transform};overflow:hidden;${tube?`clip-path:${tube}`:`border-radius:${radius}`};background:${key||'#161717'};${print&&!key?'mix-blend-mode:'+(plate.id==='navy'||plate.light?'screen':'multiply')+';':''}">
    <div style="position:absolute;inset:0;opacity:${key?0:1}">${inner}${tuneMarkup(scId,data.tune)}</div>${gloss}
   </div>
  </div></div></div>`;
 const css=`#${scId}-media-inner>video,#${scId}-media-inner>img{width:100%!important;height:100%!important;object-fit:${mk.screenFit==='cover'?'cover':'contain'}!important;display:block}${tuneStart(scId,data.tune)}`;
 const half=Math.max(.05,Number(opts.duration||3.2)/2);
 const gsapScript=tuneScript(scId,data.tune,Number(opts.duration||3.2))+(mk.camera==='zoom-push'
   ?`tl.fromTo('#${scId}-shell',{scaleX:${scale*(layered?data.shellWidth/100:1)},scaleY:${scale}},{scaleX:${scale*(layered?data.shellWidth/100:1)*1.055},scaleY:${scale*1.055},duration:${half},repeat:1,yoyo:true,ease:'sine.inOut'},0);`:'');
 return {html,css,gsapScript};
}
