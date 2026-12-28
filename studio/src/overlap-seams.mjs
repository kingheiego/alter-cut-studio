// 疊軌轉場：下一鏡放喺上面條軌，同下面嗰鏡重疊。兩鏡全程真播，唔使定格，所以冇尾幀閃回。
// glyph＝穿過字腔（字係貼牆浮雕，最入面嘅窿係穿牆真開口，鏡頭推入去）；develop＝暗部先顯影（遮罩就係下一鏡自己嘅亮度）。
// 所有數值只由進度決定；舞台同匯出共用呢一份，倒帶、直接跳都一致。
const num=(v,a,b,d)=>v!==null&&v!==''&&Number.isFinite(Number(v))?Math.round(Math.min(b,Math.max(a,Number(v)))*100)/100:d;
const hex=(v,d)=>/^#[0-9a-f]{6}$/i.test(String(v||''))?String(v).toLowerCase():d;
const area=q=>{let a=0;for(let i=0,n=q.length/2;i<n;i++){const j=(i+1)%n;a+=q[i*2]*q[j*2+1]-q[i*2+1]*q[j*2];}return a/2;};
const inside=(q,x,y)=>{let k=false;for(let i=0,n=q.length/2,j=n-1;i<n;j=i++){const a=q[i*2+1],b=q[j*2+1];if((a>y)!==(b>y)&&x<(q[j*2]-q[i*2])*(y-a)/(b-a)+q[i*2])k=!k;}return k;};
const okLoop=q=>Array.isArray(q)&&q.length>=6&&q.length<=480&&q.length%2===0&&q.every(n=>Number.isFinite(n)&&n>=-60&&n<=160);
// 由字形輪廓搵：hole＝最入面嗰個窿。只有佢穿牆、見到下一鏡；其他窿見返牆身，所以內框有嘢黏住，唔會浮喺空中
export function glyphHoles(loops){
 const all=loops.map((q,i)=>({i,q,a:Math.abs(area(q)),d:loops.filter((p,j)=>j!==i&&inside(p,q[0],q[1])).length})),holes=all.filter(o=>o.d%2===1);
 if(!holes.length)return null;
 const hole=holes.filter(o=>o.d===1).sort((a,b)=>b.a-a.a)[0],eye=[hole,...holes.filter(o=>o!==hole&&inside(hole.q,o.q[0],o.q[1]))].sort((a,b)=>b.d-a.d||b.a-a.a)[0];
 const xs=eye.q.filter((_,i)=>!(i%2)),ys=eye.q.filter((_,i)=>i%2),cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2;
 let hw=(Math.max(...xs)-Math.min(...xs))/2,hh=(Math.max(...ys)-Math.min(...ys))/2;
 // 圓角窿都要成個畫面穿得過：縮到四隻角都喺窿入面
 for(let k=0;k<60&&![[1,1],[1,-1],[-1,1],[-1,-1]].every(([a,b])=>inside(eye.q,cx+a*hw*.99,cy+b*hh*.99));k++){hw*=.97;hh*=.97;}
 return {hole:eye.i,eye:[cx,cy,hw,hh]};
}
const SKIN=/^\/screen-kit-files\/img-[a-f0-9-]{12}\.(?:png|jpe?g|webp)$/i;
// 斜陽：牆上一塊四邊形光斑由 q0 行去 q1（畫布百分比，左上右上右下左下）。lit＝字面受光色，shade＝牆上投影嘅暗色
const quad=q=>Array.isArray(q)&&q.length===8&&q.every(n=>Number.isFinite(n)&&n>=-200&&n<=300)?q.map(n=>Math.round(n*100)/100):null;
function normalizeSun(v){
 const q0=quad(v?.q0),q1=quad(v?.q1);
 return q0&&q1?{q0,q1,from:num(v.from,0,60,0),dur:num(v.dur,.1,60,4),soft:num(v.soft,0,5,.4),lit:hex(v.lit,'#f0cf9a'),shade:hex(v.shade,'#6d7078')}:undefined;
}
export function normalizeOverlap(o){
 if(!o||typeof o!=='object')return undefined;
 if(o.type==='develop'){
  const c=Array.isArray(o.curve)&&o.curve.length>=3&&o.curve.length<=33&&o.curve.every((n,i,a)=>Number.isFinite(n)&&n>=0&&n<=1&&(!i||n>=a[i-1]))?o.curve.map(n=>Math.round(n*1000)/1000):undefined;
  return {type:'develop',dur:num(o.dur,.3,12,2.4),soft:num(o.soft,2,100,30),grain:num(o.grain,0,100,30),smooth:num(o.smooth,0,100,20),tone:num(o.tone,0,100,60),dusk:num(o.dusk,0,100,0),ease:o.ease==='linear'?'linear':'smooth',...(c?{curve:c}:{})};
 }
 if(o.type==='glyph'){
  if(!Array.isArray(o.loops)||o.loops.length<2||o.loops.length>14||!o.loops.every(okLoop)||!glyphHoles(o.loops))return undefined;
  return {type:'glyph',text:String(o.text||'').slice(0,4),font:/^[\w-]{1,40}$/.test(o.font||'')?o.font:'',loops:o.loops.map(q=>q.map(n=>Math.round(n*100)/100)),
   size:num(o.size,20,170,76),x:num(o.x,-20,120,50),y:num(o.y,-20,120,50),face:hex(o.face,'#f2dfba'),side:hex(o.side,'#a3602c'),dark:hex(o.dark,'#2a1c12'),depth:num(o.depth,0,40,6),wall:num(o.wall,0,40,8),light:num(o.light,-180,180,-50),slant:num(o.slant,0,3,1),
   enter:num(o.enter,0,3,0),hold:num(o.hold,0,20,1),push:num(o.push,.4,12,2.2),far:num(o.far,20,100,62),lookX:num(o.lookX,0,100,50),lookY:num(o.lookY,0,100,50),
   ...(normalizeSun(o.sun)?{sun:normalizeSun(o.sun)}:{}),...(SKIN.test(o.skin||'')?{skin:o.skin}:{})};
 }
 return undefined;
}
export const overlapLength=o=>o?.type==='glyph'?o.hold+o.push:o?.type==='develop'?o.dur:0;
// 由上一鏡（下面嗰條軌、開始嗰刻仲播緊）搵返落嚟
export function overlapPlan(entries){
 const out=new Map();
 for(const e of entries){
  const o=normalizeOverlap(e.clip.overlap);if(!o||e.clip.hidden)continue;
  const under=entries.filter(v=>v.track<e.track&&!v.clip.hidden&&v.at<=e.at+.001&&v.at+v.duration>e.at+.01);
  if(under.length)out.set(e.idx,{...o,at:e.at,under:under.map(v=>v.idx),short:Math.max(...under.map(v=>v.at+v.duration))<e.at+overlapLength(o)-.001});
 }
 return out;
}
// —— 穿過字腔：真透視。牆面 z=0，字凸出 h，牆厚 T；鏡頭沿住窿行，行到窿嘅後沿蓋過成個畫面為止。
// 呢個函數會原文寫入播放頁，所以唔可以用外面任何嘢。
export function glyphFrame(g,sec){
 var W=g.W,H=g.H,cx=W/2,cy=H/2,F=g.size*H/100,x0=g.x*W/100-F/2,y0=g.y*H/100-F/2,ex=x0+g.eye[0]*F/100,ey=y0+g.eye[1]*F/100,ew=g.eye[2]*F/100,eh=g.eye[3]*F/100,i,j,k;
 var S=Math.max(cx/ew,cy/eh)*1.06,T=g.wall/100,t=Math.min(1,Math.max(0,(sec-g.hold)/g.push)),born=g.enter?Math.min(1,Math.max(0,sec/g.enter)):1,b3=1-Math.pow(1-born,3);
 var p=.3*t*t+.7*t*t*(3-2*t),D=(1+T)*Math.exp(-Math.log((1+T)*S)*p),d=D-T,q=Math.min(1,p*1.5);q=q*q*(3-2*q);
 var Lx=(ex-cx)*q,Ly=(ey-cy)*q,h=g.depth/100*b3,near=1/60,s1=1/(d-Math.min(h,d-near)),s0=1/(d-Math.min(0,d-near)),sb=1/D;
 var r=function(n){return Math.round(n*10)/10},at=function(px,py,s){return [r(cx+(px-cx-Lx)*s),r(cy+(py-cy-Ly)*s)]};
 var line=function(v){return 'M'+v.map(function(n){return n.join(' ')}).join('L')+'Z'},box=function(v){var X=v.map(function(n){return n[0]}),Y=v.map(function(n){return n[1]});return [Math.min.apply(0,X),Math.min.apply(0,Y),Math.max.apply(0,X),Math.max.apply(0,Y)]};
 var la=g.light*Math.PI/180,lx=Math.cos(la),ly=Math.sin(la),reach=h*g.slant*1.39*H,front=[],base=[],sides=['','','',''],throat=['','','',''],rim='',lee='',L=g.loops;
 for(k=0;k<L.length;k++){var n=L[k].length/2,A=[],B=[],inner=k===g.hole,out=inner?throat:sides;for(i=0;i<n;i++){var X=x0+L[k][i*2]*F/100,Y=y0+L[k][i*2+1]*F/100;A.push(at(X,Y,s1));B.push(at(X,Y,inner?sb:s0));}
  front.push(A);base.push(B);
  for(i=0;i<n;i++){j=(i+1)%n;var dx=L[k][j*2]-L[k][i*2],dy=L[k][j*2+1]-L[k][i*2+1],m=Math.hypot(dx,dy)||1,f=(dy*lx-dx*ly)/m*g.turn[k],c=f>.55?3:f>.05?2:f>-.5?1:0;
   if(h>.0005||inner)out[c]+='M'+B[i].join(' ')+'L'+B[j].join(' ')+'L'+A[j].join(' ')+'L'+A[i].join(' ')+'Z';
   if(f>.2)rim+='M'+A[i].join(' ')+'L'+A[j].join(' ');else if(f<-.2)lee+='M'+A[i].join(' ')+'L'+A[j].join(' ');}}
 // 窿壁上嘅模板縫：每隔一段深度一圈，鏡頭行過就見到速度
 var E=L[g.hole],rings='';for(var z=-T+.016;z<Math.min(h,d-near);z+=.02){var R=[];for(i=0;i<E.length/2;i++)R.push(at(x0+E[i*2]*F/100,y0+E[i*2+1]*F/100,1/(d-z)));rings+=line(R);}
 // 下一鏡喺牆後面；開頭細，行到窿後沿啱啱返到原大
 var fa=g.far/100,Z=(fa*(1+T)-1/S)/(1-fa),sc=fa>=.999?1:(Z+1/S)/(Z+D),wx=(ex-cx-Lx)*sb,wy=(ey-cy-Ly)*sb,hb=box(base[g.hole]);
 if(Z<0&&fa<.999)sc=fa+(1-fa)*p;
 // 一定要蓋滿個窿：唔夠大就放大，偏咗就推返入去
 var hx0=Math.max(0,hb[0]-2),hy0=Math.max(0,hb[1]-2),hx1=Math.min(W,hb[2]+2),hy1=Math.min(H,hb[3]+2);sc=Math.min(1,Math.max(sc,(hx1-hx0)/W,(hy1-hy0)/H));
 var px=wx-(g.lookX/100*W-cx)*(1-q)*sc,py=wy-(g.lookY/100*H-cy)*(1-q)*sc,nl=Math.min(hx0,Math.max(hx1-W*sc,cx+px-cx*sc)),nt=Math.min(hy0,Math.max(hy1-H*sc,cy+py-cy*sc));px=nl-cx+cx*sc;py=nt-cy+cy*sc;
 var poly=function(v){return 'polygon('+v.map(function(n){return n[0]+'px '+n[1]+'px'}).join(',')+')'},beam=null;
 if(g.sun){var u=Math.min(1,Math.max(0,(sec+g.sun.from)/g.sun.dur)),w=[],fc=[];for(i=0;i<4;i++){var bx=(g.sun.q0[i*2]+(g.sun.q1[i*2]-g.sun.q0[i*2])*u)*W/100,by=(g.sun.q0[i*2+1]+(g.sun.q1[i*2+1]-g.sun.q0[i*2+1])*u)*H/100;w.push(at(bx,by,s0));fc.push(at(bx+lx*reach,by+ly*reach,s1));}beam=[line(w),line(fc)];}
 var ox=r(-lx*reach*s0),oy=r(-ly*reach*s0),sweep='';base.forEach(function(v,n){if(n===g.hole)return;for(var a=0;a<v.length;a++){var P0=v[a],P1=v[(a+1)%v.length],turnOf=(P1[0]-P0[0])*oy-(P1[1]-P0[1])*ox,Q=[P0,P1,[P1[0]+ox,P1[1]+oy],[P0[0]+ox,P0[1]+oy]];sweep+=line(turnOf<0?Q.reverse():Q);}});
 return {done:t>=1,p:p,flat:d>.92/S,look:[Lx,Ly],scale:s0,grain:'translate('+r(cx-(cx+Lx)*s1)+' '+r(cy-(cy+Ly)*s1)+') scale('+s1.toFixed(4)+')',wall:'translate('+r(cx-(cx+Lx)*s0)+'px,'+r(cy-(cy+Ly)*s0)+'px) scale('+s0.toFixed(5)+')',soft:Math.min(1.6,(s0-1)*.16)*W/1920*2,
  hole:poly(base[g.hole]),mouth:poly(front[g.hole].map(function(v){return [r((v[0]-cx-px)/sc+cx),r((v[1]-cy-py)/sc+cy)]})),eyeFront:line(front[g.hole]),next:'translate('+r(px)+'px,'+r(py)+'px) scale('+sc.toFixed(5)+')',nextBox:[cx+px-cx*sc,cy+py-cy*sc,W*sc,H*sc],holeBox:hb,
  face:front.map(line).join(''),sides:sides,throat:throat,rings:rings,rim:rim,lee:lee,beam:beam,foot:base.filter(function(_,n){return n!==g.hole}).map(line).join(''),cast:[ox,oy],sweep:sweep,s0:s0,s1:s1};
}
export function glyphSetup(o,W,H){
 const f=glyphHoles(o.loops);
 // 每條輪廓嘅法線方向：實心在邊一邊
 const turn=o.loops.map((q,i)=>{const depth=o.loops.filter((p,j)=>j!==i&&inside(p,q[0],q[1])).length;return Math.sign(area(q))*(depth%2?-1:1)||1;});
 return {W,H,loops:o.loops,turn,hole:f.hole,eye:f.eye,size:o.size,x:o.x,y:o.y,depth:o.depth,wall:o.wall,light:o.light,slant:o.slant,enter:o.enter,hold:o.hold,push:o.push,far:o.far,lookX:o.lookX,lookY:o.lookY,...(o.sun?{sun:o.sun}:{})};
}
// 漆喺牆上嘅字要跟牆郁：俾文字圖層用嘅關鍵影格（同牆身同一個變形）
export function wallKeyframes(o,W,H,{from=0,to,step=.08,at=0}={}){
 const g=glyphSetup(o,W,H),end=Math.min(to??o.hold+o.push,o.hold+o.push*.98),out=[];
 for(let t=Math.max(from,o.hold);t<=end+1e-6&&out.length<60;t+=step){const f=glyphFrame(g,t);if(f.scale>5.9)break;out.push({t:+(t-at).toFixed(2),x:+(-f.look[0]*f.scale/W*100).toFixed(1),y:+(-f.look[1]*f.scale/H*100).toFixed(1),scale:+f.scale.toFixed(2)});}
 return out;
}
const mix=(a,b,k)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-k)+parseInt(b.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('');
// 灰泥面：大片深淺加細砂眼，跟住字一齊放大，唔會喺畫面上滑
const PLASTER="data:image/svg+xml,"+encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='900' height='900'><filter id='a' x='0' y='0' width='100%' height='100%' color-interpolation-filters='sRGB'><feTurbulence type='fractalNoise' baseFrequency='.006 .009' numOctaves='5' seed='5' stitchTiles='stitch'/><feColorMatrix values='.26 0 0 0 .82 .26 0 0 0 .81 .26 0 0 0 .79 0 0 0 0 1'/></filter><filter id='b' x='0' y='0' width='100%' height='100%' color-interpolation-filters='sRGB'><feTurbulence type='fractalNoise' baseFrequency='.42' numOctaves='2' seed='8' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .3 0 0 0 0 .2 0 0 0 0 .1 3 0 0 0 -1.95'/></filter><rect width='900' height='900' filter='url(#a)'/><rect width='900' height='900' filter='url(#b)' opacity='.34'/></svg>");
const full='position:absolute;inset:0;width:100%;height:100%;overflow:hidden;pointer-events:none;';
export function overlapMarkup(i,o,track,W,H,skinUrl=''){
 if(!o)return {under:'',over:''};
 if(o.type==='develop'){
  const k=W/540,slope=100/o.soft,g=o.grain/100*.34;
  // 壓縮格仔會令遮罩出現硬邊方塊：亮度先柔化再擴一擴細位，最後先再柔一次。相紙未定影，所以中段顏色淡，完結先返足
  const blur=(o.smooth/100*8*k),pre=Math.max(1.6*k,blur*.6);
  return {under:`<svg width="0" height="0" style="position:absolute;pointer-events:none"><defs><filter id="dev-${i}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feColorMatrix in="SourceGraphic" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .2126 .7152 .0722 0 0" result="l"/><feGaussianBlur in="l" stdDeviation="${pre.toFixed(2)}" edgeMode="duplicate" result="l"/><feMorphology in="l" operator="dilate" radius="${(1.1*k).toFixed(2)}" result="l"/><feGaussianBlur in="l" stdDeviation="${Math.max(1.2*k,blur).toFixed(2)}" edgeMode="duplicate" result="l"/><feComponentTransfer in="l" result="r"><feFuncA type="table" tableValues="${(o.curve||[0,1]).join(' ')}"/></feComponentTransfer><feTurbulence type="fractalNoise" baseFrequency="${(.62/k).toFixed(4)}" numOctaves="2" seed="11"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0" result="n"/><feComposite in="r" in2="n" operator="arithmetic" k1="0" k2="${(1-g).toFixed(3)}" k3="${g.toFixed(3)}" k4="0"/><feComponentTransfer result="m"><feFuncA id="dev-ramp-${i}" type="linear" slope="${(-slope).toFixed(3)}" intercept="-9"/></feComponentTransfer><feColorMatrix id="dev-tone-${i}" in="SourceGraphic" type="saturate" values="1" result="c"/><feComposite in="c" in2="m" operator="in"/></filter></defs></svg>`,over:''};
 }
 const tone=[mix(o.side,o.dark,.78),mix(o.side,o.dark,.42),o.side,mix(o.side,o.face,.5)],sun=o.sun,px=W/1920*(W>H?1:1.78),n=v=>(v*px).toFixed(2),skin=skinUrl||(o.skin?o.skin:PLASTER),tile=(Math.max(W,H)*.52).toFixed(0);
 const mask=(id,blur)=>`<filter id="${id}-b" filterUnits="userSpaceOnUse" x="${-W}" y="${-H}" width="${W*3}" height="${H*3}"><feGaussianBlur stdDeviation="${blur}"/></filter><mask id="${id}" maskUnits="userSpaceOnUse" x="${-W}" y="${-H}" width="${W*3}" height="${H*3}"><path class="beam" fill="#fff" filter="url(#${id}-b)"/></mask>`,soft=((sun?.soft||0)*W/100).toFixed(2);
 return {
  under:`<svg id="gl-cast-${i}" viewBox="0 0 ${W} ${H}" style="${full}z-index:${track};visibility:hidden;mix-blend-mode:multiply"><defs>${sun?mask(`gl-mw-${i}`,soft):''}<filter id="gl-ao-${i}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${n(13)}"/></filter></defs><path class="ao" fill="none" stroke="${mix(o.dark,'#000000',.4)}" stroke-width="${n(20)}" stroke-linejoin="round" opacity=".62" filter="url(#gl-ao-${i})"/><g class="cast"${sun?` mask="url(#gl-mw-${i})"`:' opacity=".45"'}>${['evenodd','nonzero','evenodd'].map(r=>`<path fill="${sun?sun.shade:o.dark}" fill-rule="${r}"/>`).join('')}</g></svg>`,
  over:`<svg id="gl-${i}" viewBox="0 0 ${W} ${H}" style="${full}z-index:${track};visibility:hidden"><defs><clipPath id="gl-e-${i}"><path/></clipPath>${sun?mask(`gl-mf-${i}`,soft):''}<radialGradient id="gl-g-${i}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="10"><stop offset="0" stop-color="${mix(o.face,'#ffffff',.35)}" stop-opacity=".5"/><stop offset=".5" stop-color="${mix(o.face,'#ffffff',.15)}" stop-opacity=".16"/><stop offset="1" stop-color="${mix(o.dark,'#000000',.3)}" stop-opacity=".5"/></radialGradient><pattern id="gl-t-${i}" width="${tile}" height="${tile}" patternUnits="userSpaceOnUse"><image href="${skin}" width="${tile}" height="${tile}" preserveAspectRatio="none"/></pattern></defs>
   <g class="sides">${tone.map(c=>`<path fill="${c}" stroke="${c}" stroke-width="${n(1)}" stroke-linejoin="round"/>`).join('')}</g>${sun?`<g class="sunny" mask="url(#gl-mf-${i})"><path fill="${mix(sun.lit,o.side,.22)}"/></g>`:''}
   <g clip-path="url(#gl-e-${i})"><g class="throat">${tone.map(c=>`<path fill="${mix(c,o.dark,.18)}" stroke="${mix(c,o.dark,.18)}" stroke-width="${n(1)}" stroke-linejoin="round"/>`).join('')}</g><path class="veil" fill="url(#gl-t-${i})" style="mix-blend-mode:multiply"/><path class="glow" fill="url(#gl-g-${i})"/><path class="rings" fill="none" stroke="${mix(o.dark,'#000000',.3)}" stroke-opacity=".5" stroke-width="${n(2.2)}"/></g>
   <path class="face" fill="${o.face}" fill-rule="evenodd"/>${sun?`<g mask="url(#gl-mf-${i})"><path class="face" fill="${sun.lit}" fill-rule="evenodd"/></g>`:''}<path class="face" fill="url(#gl-t-${i})" fill-rule="evenodd" style="mix-blend-mode:multiply"/><path class="rim" fill="none" stroke="${mix(sun?sun.lit:o.face,'#ffffff',.45)}" stroke-opacity=".7" stroke-width="${n(2.4)}" stroke-linecap="round"/><path class="lee" fill="none" stroke="${o.dark}" stroke-opacity=".34" stroke-width="${n(2.4)}" stroke-linecap="round"/></svg>`};
}
export function overlapScript(i,o,W,H){
 if(!o)return '';
 // 遮罩要早過下一鏡第一格：59/30 秒四捨五入會遲咗，成幅畫面會閃一格
 const T=n=>Number(n).toFixed(4),on=T(Math.max(0,o.at-.005)),end=o.at+overlapLength(o);
 if(o.type==='develop'){
  const slope=100/o.soft,sel=`'#seam-${i}'`;
  return `tl.set(${sel},{filter:'url(#dev-${i})'},${on});tl.fromTo('#dev-ramp-${i}',{attr:{intercept:-0.02}},{attr:{intercept:${(slope+1.02).toFixed(3)}},duration:${T(o.dur)},ease:${o.ease==='linear'?"'none'":'function(t){return t*t*(3-2*t)*.55+t*.45}'},immediateRender:false},${T(o.at)});${o.tone?`tl.set('#dev-tone-${i}',{attr:{values:${(1-o.tone/100).toFixed(3)}}},${on});tl.fromTo('#dev-tone-${i}',{attr:{values:${(1-o.tone/100).toFixed(3)}}},{attr:{values:1},duration:${T(o.dur*.42)},ease:'sine.inOut',immediateRender:false},${T(o.at+o.dur*.58)});`:''}${o.dusk&&o.under?.length?`tl.fromTo('${o.under.map(k=>`#seam-${k}`).join(',')}',{filter:'brightness(1) saturate(1)'},{filter:'brightness(${(1-o.dusk*.009).toFixed(3)}) saturate(${(1-o.dusk*.006).toFixed(3)})',duration:${T(o.dur*.62)},ease:'sine.inOut',immediateRender:false},${T(o.at+o.dur*.24)});tl.set('${o.under.map(k=>`#seam-${k}`).join(',')}',{filter:'none'},${T(end+.01)});`:''}tl.set(${sel},{filter:'none'},${T(end)});`;
 }
 const walls=o.under.map(k=>`#seam-${k}`).join(',');
 return `(function(){var F=${glyphFrame.toString()},g=${JSON.stringify(glyphSetup(o,W,H))},q=function(s){return document.querySelector(s)},all=function(e,s){return e?Array.from(e.querySelectorAll(s)):[]},v=-1,
  B=q('#seam-${i}'),C=q('#cam-${i}'),A=Array.from(document.querySelectorAll(${JSON.stringify(walls)})),G=q('#gl-${i}'),K=q('#gl-cast-${i}'),R=q('#gl-g-${i}'),T=q('#gl-t-${i}'),
  face=all(G,'.face'),sides=all(G,'.sides path'),throat=all(G,'.throat path'),sunny=all(G,'.sunny path'),veil=all(G,'.veil,.glow'),cast=all(K,'.cast path'),beams=[all(K,'.beam')[0],all(G,'.beam')[0]],one=function(s){return G.querySelector(s)};
  function reset(){A.forEach(function(e){e.style.transform='none';e.style.filter='none';e.style.visibility=''});if(B)B.style.clipPath='none';if(C){C.style.transform='none';C.style.clipPath='none'}if(G)G.style.visibility='hidden';if(K)K.style.visibility='hidden'}
  function draw(sec){if(sec<0||sec>=g.hold+g.push-1e-4){reset();return}var f=F(g,sec),d=function(e,x){if(e)e.setAttribute('d',x||'M0 0')};
   A.forEach(function(e){e.style.transformOrigin='0 0';e.style.transform=f.wall;e.style.filter=f.soft>.08?'blur('+f.soft.toFixed(2)+'px)':'none';e.style.visibility=f.flat?'':'hidden'});
   B.style.clipPath=f.hole;C.style.transformOrigin='50% 50%';C.style.transform=f.next;C.style.clipPath=f.mouth;G.style.visibility='visible';K.style.visibility=f.flat?'visible':'hidden';
   for(var j=0;j<4;j++){d(sides[j],f.sides[j]);d(throat[j],f.throat[j])}sunny.forEach(function(e){d(e,f.sides[3]+f.sides[2])});face.forEach(function(e){d(e,f.face)});veil.forEach(function(e){d(e,f.throat.join(''))});d(one('.rings'),f.rings);d(one('.rim'),f.rim);d(one('.lee'),f.lee);d(one('clipPath path'),f.eyeFront);
   R.setAttribute('cx',(f.holeBox[0]+f.holeBox[2])/2);R.setAttribute('cy',(f.holeBox[1]+f.holeBox[3])/2);R.setAttribute('r',Math.max(f.holeBox[2]-f.holeBox[0],f.holeBox[3]-f.holeBox[1])*1.05);T.setAttribute('patternTransform',f.grain);
   if(f.beam)for(j=0;j<2;j++)d(beams[j],f.beam[j]);
   if(f.flat){d(K.querySelector('.ao'),f.foot);d(cast[0],f.foot);d(cast[1],f.sweep);d(cast[2],f.foot);cast[2].setAttribute('transform','translate('+f.cast.join(' ')+')')}}
  var o={};Object.defineProperty(o,'s',{enumerable:true,get:function(){return v},set:function(n){v=+n;draw(v)}});
  tl.set(o,{s:${o.at<=.005?0:-1}},0);tl.fromTo(o,{s:0},{s:${T(o.hold+o.push)},duration:${T(o.hold+o.push)},ease:'none',immediateRender:false},${on});})();`;
}
