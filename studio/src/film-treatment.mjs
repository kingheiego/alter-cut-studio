// Absolute-time filter programs shared by the live stage and encoded composition.
const overlays={
 'light-sweep':'linear-gradient(115deg,transparent 37%,#fff9d57a 47%,#fff9d5b0 50%,transparent 62%)',
 'vhs-tape':'repeating-linear-gradient(0deg,#04243c55 0 2px,transparent 2px 5px)',
 'film-stock':'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'96\' height=\'96\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'.8\' numOctaves=\'3\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Cpath fill=\'%23888\' filter=\'url(%23n)\' opacity=\'.36\' d=\'M0 0h96v96H0z\'/%3E%3C/svg%3E")',
 halftone:'radial-gradient(circle,#231625aa 0 1px,transparent 1.8px)',
 vignette:'radial-gradient(ellipse at center,transparent 25%,#09091455 67%,#000e 100%)',
 'flash-blink':'#fff',
 // 2026-12-13 原創質感疊層（全部程序化：CSS 漸層＋SVG 噪點，唔用任何外部片段）
 'paper-grain':'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'160\' height=\'160\'%3E%3Cfilter id=\'p\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'.035 .9\' numOctaves=\'2\' seed=\'7\'/%3E%3CfeColorMatrix values=\'0 0 0 0 .55 0 0 0 0 .45 0 0 0 0 .32 0 0 0 .5 0\'/%3E%3C/filter%3E%3Crect width=\'160\' height=\'160\' filter=\'url(%23p)\'/%3E%3C/svg%3E")',
 'warm-leak':'radial-gradient(70% 90% at 100% 5%,#ff8a3dcc,transparent 62%),radial-gradient(55% 70% at 0% 100%,#ff3d6e99,transparent 66%)',
 'scan-lines':'repeating-linear-gradient(0deg,#0000 0 3px,#0000002e 3px 4px)',
 'dot-screen':'radial-gradient(circle,#00000060 0 1.1px,transparent 1.7px)',
 'dream-haze':'radial-gradient(ellipse at 50% 45%,transparent 30%,#ffffff40 85%,#ffffff70 100%)'
};
export function filmProgram(id,index,duration){
 const k='grade-'+index,sel='#'+k,tag=(body)=>`<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs><filter id="${k}-svg" x="-12%" y="-12%" width="124%" height="124%" color-interpolation-filters="sRGB">${body}</filter></defs></svg>`;
 let svg='',extra='',motion='',overlay='';
 if(['deep-glow','bloom','halation'].includes(id)){
  const red=id==='halation';
  svg=tag(`<feColorMatrix values="${red?'1.8 0 0 0 -.55  .2 .2 0 0 0  0 0 .1 0 0':'1.6 0 0 0 -.52  0 1.6 0 0 -.52  0 0 1.6 0 -.52'}  0 0 0 1 0"/><feGaussianBlur stdDeviation="${id==='bloom'?12:7}"/><feBlend in2="SourceGraphic" mode="screen"/>`);extra=`url(#${k}-svg)`;
 }else if(id==='rgb-split'||id==='digital-glitch'){
  const glitch=id==='digital-glitch';svg=tag(`${glitch?'<feTurbulence type="turbulence" baseFrequency=".001 .048" numOctaves="1" seed="13" result="noise"/><feDisplacementMap in="SourceGraphic" in2="noise" scale="27" result="warped"/>':''}<feOffset in="${glitch?'warped':'SourceGraphic'}" dx="6"/><feColorMatrix values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="red"/><feOffset in="SourceGraphic" dx="-4"/><feColorMatrix values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0"/><feBlend in2="red" mode="screen"/>`);extra=`url(#${k}-svg)`;
 }else if(id==='radial-blur'||id==='motion-trail'){
  svg=tag(id==='radial-blur'?'<feGaussianBlur stdDeviation="5 2" result="blur"/><feBlend in="SourceGraphic" in2="blur" mode="screen"/>':'<feOffset dx="17" dy="3"/><feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 .45 0"/><feComposite in2="SourceGraphic" operator="over"/>');extra=`url(#${k}-svg)`;
 }
 if(overlays[id])overlay=`<i id="${k}" style="pointer-events:none;position:absolute;inset:0;z-index:2;background:${overlays[id].replaceAll('"','&quot;')};${id==='halftone'?'background-size:5px 5px;mix-blend-mode:multiply':id==='light-sweep'?'background-size:260% 100%;mix-blend-mode:screen':id==='flash-blink'?'opacity:0':id==='paper-grain'?'mix-blend-mode:multiply;opacity:.9':id==='warm-leak'?'mix-blend-mode:screen':id==='scan-lines'?'mix-blend-mode:multiply':id==='dot-screen'?'background-size:4px 4px;mix-blend-mode:multiply':id==='dream-haze'?'mix-blend-mode:screen':''}"></i>`;
 if(id==='light-sweep')motion=`tl.fromTo('${sel}',{backgroundPosition:'100% 50%'},{backgroundPosition:'0% 50%',duration:${duration},ease:'none',immediateRender:false},AT);`;
 if(id==='warm-leak')motion=`tl.fromTo('${sel}',{opacity:.35,backgroundPosition:'0% 0%'},{opacity:.95,duration:${duration}/2,yoyo:true,repeat:1,ease:'sine.inOut',immediateRender:false},AT);`;
 if(id==='scan-lines')motion=`tl.fromTo('${sel}',{backgroundPositionY:'0px'},{backgroundPositionY:'40px',duration:${duration},ease:'none',immediateRender:false},AT);`;
 if(id==='flash-blink')motion=`for(let j=0;j<2;j++){tl.fromTo('${sel}',{opacity:0},{opacity:.6,duration:.1,yoyo:true,repeat:1,immediateRender:false},AT+${duration}*(.2+j*.5));}`;
 if(id==='camera-wiggle')motion=`tl.fromTo('#seam-${index}',{xPercent:-1.6,yPercent:.6,scale:1.06},{xPercent:1.6,yPercent:-.6,scale:1.06,duration:${duration/12},yoyo:true,repeat:11,ease:'sine.inOut',immediateRender:false},AT);`;
 return {svg,extra,overlay,motion};
}
