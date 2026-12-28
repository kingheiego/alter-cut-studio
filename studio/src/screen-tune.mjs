// 映像管轉台：畫面先上下滾動、夾住雪花，再停定。全部喺螢幕平面入面做，跟機身透視同弧邊，唔會溢出。
// tune = { in 入場秒數, out 離場秒數, nudge 半途撥一撥但冇轉過去嘅時刻（0＝冇）, snow 雪花濃度 }
const n=(v,a,b,d)=>Number.isFinite(Number(v))&&v!==null&&v!==''?Math.round(Math.min(b,Math.max(a,Number(v)))*100)/100:d;
export function normalizeTune(t){
 if(!t||typeof t!=='object')return undefined;
 const out={in:n(t.in,0,1.5,0),out:n(t.out,0,1,0),nudge:n(t.nudge,0,60,0),snow:Math.round(n(t.snow,0,100,85))};
 return out.in||out.out||out.nudge?out:undefined;
}
// 雪花係一張固定點陣圖（16 級灰藍，種子寫死）。即時計嘅向量雜訊會因為瀏覽器用唔同解像度畫而變粒，倒帶就唔一致
let snowUrl='';
export function snowPng(w=200,h=300){
 const crcOf=b=>{let c=~0;for(const v of b){c^=v;for(let k=0;k<8;k++)c=c&1?(c>>>1)^0xedb88320:c>>>1;}return ~c>>>0;},be=n=>[n>>>24&255,n>>>16&255,n>>>8&255,n&255];
 const chunk=(t,d)=>{const x=[...t].map(c=>c.charCodeAt(0)).concat(d);return [...be(d.length),...x,...be(crcOf(x))];};
 let seed=7;const rnd=()=>(seed=(Math.imul(seed,1103515245)+12345)&0x7fffffff)/0x7fffffff,raw=[];
 for(let y=0;y<h;y++){raw.push(0);const r=Array.from({length:w},rnd),v=r.map((n,x)=>Math.max(0,Math.min(15,Math.round((.5+((n+r[(x+1)%w])/2-.5)*1.75)*15))));for(let x=0;x<w;x+=2)raw.push(v[x]<<4|v[x+1]);}
 const z=[0x78,1];for(let i=0;i<raw.length;i+=65535){const n=Math.min(65535,raw.length-i);z.push(i+n>=raw.length?1:0,n&255,n>>8,~n&255,~n>>8&255,...raw.slice(i,i+n));}
 let A=1,B=0;for(const v of raw){A=(A+v)%65521;B=(B+A)%65521;}z.push(...be((B<<16|A)>>>0));
 const pal=Array.from({length:16},(_,i)=>[24+i*14,25+i*14,32+i*14.4].map(n=>Math.min(255,Math.round(n)))).flat();
 const out=[137,80,78,71,13,10,26,10,...chunk('IHDR',[...be(w),...be(h),4,3,0,0,0]),...chunk('PLTE',pal),...chunk('IDAT',z),...chunk('IEND',[])];
 let t='';for(const v of out)t+=String.fromCharCode(v);return 'data:image/png;base64,'+btoa(t);
}
// 入場第一格嘅樣：直接寫落標記。時間軸喺自己嘅零秒未必會套用設定，靠佢就會閃一格乾淨畫面
const firstIn=t=>t?.in?frameOf('in',0,0):null;
export const tuneStart=(id,t)=>{if(!t)return '';const f=firstIn(t);snowUrl||=snowPng();return `#${id}-bed,#${id}-snow{background-image:url(${snowUrl});background-size:62% 62%}`+(f?`#${id}-media-inner{transform:translate(0,${f.roll.toFixed(2)}%) skewX(${f.skew.toFixed(2)}deg)}`:'');};
// bed 墊喺影片後面：畫面滾開嗰截見到雪花，唔會露出一片死黑
export const tuneMarkup=(id,t)=>{if(!t)return '';const f=firstIn(t),k=t.snow/100;
 return `<div id="${id}-bed" style="position:absolute;inset:0;z-index:0;opacity:${f?bedOf(k):0}"></div><div id="${id}-snow" style="position:absolute;inset:0;z-index:2;opacity:${f?(f.snow*k).toFixed(3):0}"></div><div id="${id}-bar" style="position:absolute;left:0;right:0;top:${f?f.bar.toFixed(1):-34}%;height:30%;z-index:3;opacity:${f?1:0};background:linear-gradient(#0a0b0c00,#0a0b0cf2 24%,#0a0b0c 76%,#0a0b0c00)"></div>`;};
const bedOf=k=>(.72*Math.max(k,.35)).toFixed(3);
// p＝段落進度，i＝第幾格。入場由雪花最濃、畫面滾緊開始，越後越慢；離場越滾越快、雪花越嚟越濃
function frameOf(kind,p,i){
 const q=kind==='in'?1-p:kind==='out'?p:Math.sin(Math.PI*p)*.42;
 const roll=kind==='nudge'?-q*26:kind==='in'?((q**1.7)*178)%105:-((q**1.5)*105);
 const snow=kind==='in'?Math.min(1,q*q*2.1):kind==='out'?q**.8:q*.9;
 return {q,roll,snow,skew:q*q*(i%2?-5:4),bar:((roll%105)+105)%105-32,jump:(i*37+(kind==='in'?11:29))%100};
}
// 每格位置只由進度決定，倒帶同直接跳去中間都一樣
export function tuneScript(id,t,duration){
 if(!t)return '';
 const k=t.snow/100,runs=[];
 if(t.in)runs.push([0,Math.min(t.in,duration*.6),'in']);
 if(t.out)runs.push([Math.max(0,duration-t.out),Math.min(t.out,duration*.4),'out']);
 if(t.nudge&&t.nudge<duration-.3)runs.push([t.nudge,.34,'nudge']);
 let js='';
 for(const [at,len,kind] of runs){
  const count=Math.max(3,Math.ceil(len*30-.01));
  for(let i=0;i<=count;i++){
   const {q,roll,snow,skew,bar,jump}=frameOf(kind,Math.min(1,i/30/len),i);
   // 早 2 毫秒：四捨五入遲咗，嗰格就會重複上一格
   const T=Math.max(0,at+Math.min(i/30,len-.001)-.002).toFixed(3);
   js+=`tl.set('#${id}-media-inner',{yPercent:${roll.toFixed(2)},y:0,skewX:${skew.toFixed(2)}},${T});tl.set('#${id}-snow',{opacity:${(snow*k).toFixed(3)},backgroundPosition:'${jump}% ${(jump*61)%100}%'},${T});tl.set('#${id}-bed',{opacity:${bedOf(k)},backgroundPosition:'${(jump*43)%100}% ${(jump*17)%100}%'},${T});tl.set('#${id}-bar',{opacity:${Math.min(1,q*2.2).toFixed(3)},top:'${bar.toFixed(1)}%'},${T});`;
  }
  if(kind!=='out')js+=`tl.set('#${id}-media-inner',{yPercent:0,y:0,skewX:0},${(at+len).toFixed(3)});tl.set('#${id}-snow,#${id}-bar,#${id}-bed',{opacity:0},${(at+len).toFixed(3)});`;
 }
 return js;
}
