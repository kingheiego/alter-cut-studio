import {captionStack,creativeStack,typeLabels} from './creative-fonts.mjs';
// Portable graphic layers. No personal artwork or library paths are bundled.
export const templates={
 'kit-title':['輕字開場',[],3],
 'kit-script':['手寫短線',[],3],
 'kit-ring':['手繪圈選',[],3],
 'kit-letters':['剪字拼貼',[],3],
 'kit-arc':['弧形手記',[],4],
 'kit-stickers':['星芒與塗鴉',[],3],
 'kit-paper':['剪貼相簿',['主圖','第二張','第三張'],5],
 'kit-cutout':['白邊剪影',['透明主體'],4],
 'kit-window':['素材取景框',['素材'],4],
 'kit-compare':['上下同步',['上格','下格'],6],
 'kit-prompt':['完整提示詞',['示範影片','輸入圖一','輸入圖二'],10],
 'kit-step':['步驟膠囊',[],3],
 'kit-tag':['小標籤',[],3],
 'kit-logo':['標誌',[],5],
 'kit-background':['背景材質',[],6]
};
export const isBrand=id=>Object.hasOwn(templates,id);
export const imageOK=s=>typeof s==='string'&&s.length<700000&&/^data:image\/(?:png|webp|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(s);
export const kitFonts={sans:'黑體',serif:'明體',...typeLabels};
export const tones=['底色','主字','副字','重點','紙邊'];
export const colors=['#202027','#fffdf8','#d2cfca','#ffcc69','#fff8e6'];
export const colorList=v=>colors.map((c,i)=>/^#[a-f0-9]{6}$/i.test(v?.[i])?v[i]:c);
export function cleanDesign(id,d={}){
 d=d||{};
 const cut=(k,def='',n=90)=>String(d[k]??def).slice(0,n);
 const num=(k,l,h,def)=>Number.isFinite(d[k])?Math.min(h,Math.max(l,d[k])):def;
 return {title:cut('title',templates[id][0]),sub:cut('sub'),body:cut('body','',4000),
   top:cut('top','改動後'),bottom:cut('bottom','原片'),badge:cut('badge','01'),
   left:cut('left','輸入圖'),right:cut('right','完整提示詞'),
   colors:colorList(d.colors),font:Object.hasOwn(kitFonts,d.font)?d.font:'sans',
   ...(d.followCaption===true?{followCaption:true}:{}),
   size:num('size',2,18,6),bodySize:num('bodySize',1.4,7,3.3),weight:num('weight',300,950,650),
   line:num('line',0,20,0),radius:num('radius',0,50,0),tilt:num('tilt',-18,18,0),height:num('height',10,72,33),
   frame:num('frame',0,20,6),travel:num('travel',0,500,100),grain:num('grain',0,100,12),
   width:num('width',10,100,91),windowH:num('windowH',10,100,52),focus:num('focus',0,100,50),
   ...(id==='kit-logo'?{
     logoWidth:num('logoWidth',8,55,d.matte?18:24),
     logoTone:['original','white','ink','accent'].includes(d.logoTone)?d.logoTone:'original',
     logoBase:['clear','paper','legacy'].includes(d.logoBase)?d.logoBase:(d.matte?'legacy':'clear')
   }:{}),
   texture:['plain','dots','grid','fibre','print'].includes(d.texture)?d.texture:'plain',
   image:imageOK(d.image)?d.image:'',pictures:Array.isArray(d.pictures)?d.pictures.slice(0,3).map(x=>imageOK(x)?x:''):[],
   transparent:!!d.transparent,matte:!!d.matte,fit:d.fit==='contain'?'contain':'cover'};
}
export function kitLayer(id,design={}){
 const [label,,duration]=templates[id];
 return {kind:'mofast',presetId:id,label,duration,x:0,y:0,props:{design:cleanDesign(id,design),outDur:0,inDur:.25}};
}
export function kitScene(sc,layer,slot,escape,dur,captionFont){
 const id=layer.presetId, d=cleanDesign(id,layer.props?.design);
 const [bg,ink,sub,accent,edge]=d.colors;
 const contrast=c=>(parseInt(c.slice(1,3),16)*.299+parseInt(c.slice(3,5),16)*.587+parseInt(c.slice(5),16)*.114)>148?'#201f24':'#fffaf1';
 const R=`#${sc} .kit`, font=d.followCaption?captionStack(captionFont):creativeStack(d.font)||(d.font==='serif'?'"Songti TC",serif':'CutGothic,"Noto Sans TC",sans-serif');
 const layout=['kit-prompt','kit-compare','kit-background'].includes(id);
 const box=(i,style='')=>{
  const img=d.pictures[i];
  const def=templates[id][1][i];
  if(img)return `<div class="piece" style="${style}"><img src="${img}" alt=""></div>`;
  if(!layer.props?.slotMedia?.[i])return `<div class="piece blank" style="${style}">${escape(def)}</div>`;
  return slot(i,3,style,'piece');
 };
 const text=escape(d.title),cap=escape(d.sub);
 const texture={plain:'none',dots:`radial-gradient(${ink} 0.75px,transparent 1px)`,grid:`linear-gradient(${ink} 1px,transparent 1px),linear-gradient(90deg,${ink} 1px,transparent 1px)`,print:`repeating-linear-gradient(115deg,${ink} 0 1px,transparent 1px 6px)`,fibre:`url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><filter id="g"><feTurbulence baseFrequency=".65" numOctaves="3" stitchTiles="stitch"/></filter><rect width="100%" height="100%" filter="url(#g)"/></svg>')}")`}[d.texture];
 const css=`${R}{position:absolute;inset:0;container-type:size;overflow:hidden;color:${ink};opacity:${layer.opacity??1};font-family:${font};background:${layout&&!d.transparent?bg:'transparent'};line-height:1.22;text-align:center;isolation:isolate}
 ${R} *{box-sizing:border-box} ${R} .grain{position:absolute;inset:0;z-index:-1;background-image:${texture};background-size:${d.texture==='fibre'?160:d.texture==='grid'?26:7}px ${d.texture==='fibre'?160:d.texture==='grid'?26:7}px;opacity:${d.grain/100}}
 ${R} .txt{font-size:${d.size}cqmin;font-weight:${d.weight};overflow-wrap:anywhere;white-space:pre-wrap;text-shadow:0 .15em .45em #10101030}
 ${R} .heading{position:absolute;left:6%;width:88%;top:50%;transform:translateY(-50%) rotate(${d.tilt}deg)}
 ${R} .minor,${R} .roll,${R} .pill{font-family:CutGothic,"PingFang TC",sans-serif}
 ${R} .minor{font-size:${d.bodySize}cqmin;color:${sub};white-space:pre-wrap;overflow-wrap:anywhere}
 ${R} .piece{position:absolute;overflow:hidden;border:${d.line}px solid ${edge};border-radius:${d.radius}cqmin}
 ${R} .piece img,${R} .piece video{display:block;width:100%;height:100%;object-fit:${d.fit}!important}
 ${R} .blank{background:color-mix(in srgb,${ink} 10%,transparent);display:grid;place-items:center;color:${sub};font-size:3cqmin;outline:1px dashed ${sub};outline-offset:-1px}
 ${R} .pill{border-radius:999px;background:${bg}dc;color:${ink};display:inline-flex;align-items:center;justify-content:center;line-height:1.2;padding:.31em .78em;font-size:${d.bodySize}cqmin;border:${d.line}px solid ${edge}}
 ${R} .free{display:inline-block;position:relative;max-width:100%}
 ${R} .free .pill{font-family:inherit}
 ${R} .pen{position:absolute;left:-4%;top:-18%;width:108%;height:145%;overflow:visible}
 ${R} .slip{display:inline-block;background:${edge};color:${contrast(edge)};line-height:1.16;padding:.06em .09em;margin:0 .01em;box-shadow:0 .06em .12em #0002;clip-path:polygon(1% 4%,97% 0,100% 96%,3% 100%)}
 ${R} .note{position:absolute;left:4%;width:92%;top:8%;transform:translateY(-50%)}
 ${R} .scroll{position:absolute;overflow:hidden;text-align:left;left:36%;width:59%;bottom:5%;height:${Math.min(40,77-d.height)}%;mask-image:linear-gradient(transparent,#000 4%,#000 96%,transparent)}
 ${R} .roll{color:${sub};font-size:${d.bodySize}cqmin;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere;padding:2cqmin 0}
 ${R} .arc{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
 ${R} .arc text{fill:${ink};font-weight:${d.weight};font-size:${d.size*8}px}
 ${R} .frame{position:absolute;filter:drop-shadow(0 1.2cqmin 1cqmin #0003);padding:${d.frame*.23}cqmin;background:${edge};border-radius:${d.radius}cqmin}
 ${R} .frame .piece{position:relative;width:100%;height:100%}
 ${R} .cut{position:absolute;inset:8% 10%;filter:${[[1,0],[-1,0],[0,1],[0,-1]].map(([x,y])=>`drop-shadow(${x*d.frame*.1}cqmin ${y*d.frame*.1}cqmin 0 ${edge})`).join(' ')}}
 ${R} .cut .piece{inset:0;border:none} ${R} .cut img{object-fit:contain!important}
 ${R} .logo{position:absolute;width:${d.logoWidth??18}%;left:4%;top:4%;max-height:22%;object-fit:contain}
 ${R} .logo img{display:block;width:100%;max-height:22cqh;object-fit:contain}
 ${R} .logo .tint{position:absolute;inset:0;mask-size:contain;mask-repeat:no-repeat;mask-position:center}
 ${R} .paper-corner{position:absolute;left:0;top:0;width:${(d.logoWidth??18)+10}%;height:8.6%;background:#fffcf5;clip-path:polygon(0 0,100% 0,98% 13%,96% 31%,97% 39%,94% 51%,92% 75%,89% 82%,73% 83%,69% 86%,55% 84%,23% 97%,15% 94%,0 100%)}
 ${R} .mat{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2}`;
 let body='',gsapScript='';
 const tween=(sel,from,to,time=0)=>`tl.fromTo('${R} ${sel}',{${from}},{${to}},${time});`;
 const title=`<div class="txt">${text}</div>`;
 if(layout)body+=`${d.image?`<img class="mat" src="${d.image}" alt="">`:''}<div class="grain"></div>`;
 if(id==='kit-logo'){
  if(d.image){
   const tint={white:'#fffdf6',ink:'#222125',accent}[d.logoTone];
   if(d.logoBase==='paper')body+='<div class="paper-corner"></div>';
   if(d.logoBase==='legacy'&&!tint)body+=`<img class="logo" style="background:#fff;padding:.65cqmin 1.2cqmin;border-radius:999px" src="${d.image}" alt="">`;
   else body+=`<div class="logo"><img src="${d.image}" alt="" ${tint?'style="visibility:hidden"':''}>${tint?`<span class="tint" style="background:${tint};mask-image:url('${d.image}')"></span>`:''}</div>`;
  }
 }else if(id==='kit-compare'){
  const h=Math.min(d.height,43);
  body+=`<div class="note" style="top:${(50-h)/2}%">${title}</div>`;
  for(let i=0;i<2;i++){
   const y=50-h+i*h;
   body+=box(i,`left:2%;width:96%;height:${h}%;top:${y}%`)+`<span class="pill" style="position:absolute;top:${y+1}%;left:4%">${escape(i?d.bottom:d.top)}</span>`;
  }
  body+=`<div class="minor" style="position:absolute;bottom:3%;width:100%">${cap}</div>`;
  gsapScript=tween('.pill','opacity:0','opacity:1,duration:.18',Math.min(.45,dur*.2));
 }else if(id==='kit-prompt'){
  const h=Math.min(52,d.height),y=h+20;
  body+=`<div class="note">${title}${cap?`<span class="pill">${cap}</span>`:''}</div>`+box(0,`left:0;top:15%;width:100%;height:${h}%`);
  const height=(95-y)/2;
  for(let i=1;i<3;i++)body+=box(i,`left:4%;width:28%;height:${height-.6}%;top:${y+(i-1)*height}%`);
  body+=`<div class="minor" style="position:absolute;left:4%;top:${y-4}%;width:28%">${escape(d.left)}</div><div class="minor" style="position:absolute;left:36%;top:${y-4}%">${escape(d.right)}</div><div class="scroll" style="height:${95-y}%"><div class="roll">${escape(d.body)}</div></div>`;
  gsapScript=`const ro=document.querySelector('${R} .roll');if(ro)tl.fromTo(ro,{y:0},{y:()=>-Math.max(0,ro.scrollHeight-ro.parentElement.clientHeight)*${d.travel/100},ease:'none',duration:${dur*.9}},${dur*.04});`;
 }else if(id==='kit-paper'){
  for(const [i,[x,y,angle]] of [[9,14,-7],[47,34,6],[14,55,-3]].entries()){
   body+=`<div class="frame" style="left:${x}%;top:${y}%;width:40%;height:31%;transform:rotate(${angle+d.tilt}deg)">${box(i)}</div>`;
  }
  body+=`<div class="note">${title}</div>`;
  gsapScript=tween('.frame','scale:.86,opacity:0,y:14',`scale:1,opacity:1,y:0,duration:.28,stagger:${Math.min(.44,dur/5)},ease:'back.out(1.35)'`);
 }else if(id==='kit-window'){
  body+=`<div style="position:absolute;width:${d.width}%;height:${d.windowH}%;left:${(100-d.width)/2}%;top:${(100-d.windowH)/2}%;transform:rotate(${d.tilt}deg)">${box(0,'inset:0')}</div><style>${R} .piece>*{object-position:50% ${d.focus}%}</style>`;
 }else if(id==='kit-cutout'){
  body+=`<div class="cut">${box(0)}</div><div class="note">${title}</div>`;
 }else if(id==='kit-arc'){
  body+=`<svg class="arc" viewBox="0 0 1000 1000"><defs><path id="${sc}-path" d="M 105 610 C 86 16 914 16 895 610"/></defs><text><textPath href="#${sc}-path" text-anchor="middle" startOffset="50%">${text}</textPath></text></svg>`;
  gsapScript=tween('text','opacity:0,y:12','opacity:1,y:0,duration:.35');
 }else if(id!=='kit-background'){
  const letters=Array.from(d.title).map((c,i)=>`<span class="slip" style="transform:rotate(${[-5,2,-2,5][i%4]}deg);${i%3===1?`background:${accent};color:${contrast(accent)}`:''}">${escape(c)}</span>`).join('');
  const pen=id==='kit-script'||id==='kit-ring';
  const line=pen?`<svg class="pen" viewBox="0 0 300 100" preserveAspectRatio="none"><path pathLength="1" d="${id==='kit-script'?'M9 87 Q130 70 292 86 Q200 85 97 94':'M230 8 C-78 -20 -55 114 155 92 C344 90 354 -5 104 5'}" fill="none" stroke="${accent}" stroke-width="${d.line||3}" stroke-linecap="round" stroke-dasharray="1"/></svg>`:'';
  const stars=id==='kit-stickers'?`<svg class="pen" viewBox="0 0 300 100" preserveAspectRatio="none" fill="none" stroke="${accent}" stroke-width="3" stroke-linecap="round"><path d="M-23 8L-11 22M-37 36L-17 40M-25 66L-9 58M311 19L316 3L321 19L337 25L321 30L316 49L311 30L295 25Z"/></svg>`:'';
  body+=`<div class="heading"><div class="free txt">${id==='kit-step'?`<span class="pill">${escape(d.badge)}</span>　`:''}${id==='kit-tag'?`<span class="pill">${text}</span>`:id==='kit-letters'?letters:text}${line}${stars}</div><div class="minor">${cap}</div></div>`;
  if(id==='kit-script')gsapScript=tween('.free','opacity:.1,y:12','opacity:1,y:0,duration:.3,ease:"power2.out"')+tween('.pen','clipPath:"inset(0 100% 0 0)"','clipPath:"inset(0 0% 0 0)",duration:.34,ease:"power1.out"',.48);
  else if(pen)gsapScript=tween('path','strokeDashoffset:1',`strokeDashoffset:0,duration:${Math.min(.65,dur*.5)},ease:'steps(8)'`,.1);
  else if(id==='kit-letters')gsapScript=tween('.slip','scale:.65,opacity:0,y:8',`scale:1,opacity:1,y:0,stagger:${Math.min(.075,dur*.45/(d.title.length||1))},duration:.28,ease:'back.out(1.5)'`);
  else gsapScript=tween('.free','scale:1.07,opacity:.1','scale:1,opacity:1,duration:.22');
 }
 return {html:`<div class="kit">${body}</div>`,css,gsapScript};
}
