// Both players render the same SVG channel separation and lens movement.
export const pictureFilters = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <filter id="ac-whip" x="-50%" width="200%"><feGaussianBlur stdDeviation="19 0.7" edgeMode="duplicate"/></filter>
  <filter id="ac-whip-y" y="-50%" height="200%"><feGaussianBlur stdDeviation="0.7 19" edgeMode="duplicate"/></filter>
  <filter id="ac-split" x="-10%" width="120%">
    <feColorMatrix in="SourceGraphic" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"/>
    <feOffset dx="8" result="red"/>
    <feColorMatrix in="SourceGraphic" values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0"/>
    <feOffset dx="-8" result="cyan"/>
    <feBlend in="red" in2="cyan" mode="screen"/>
  </filter>
</defs></svg>`;

export function pictureMotion(l,entries) {
  const t=Number(l.start)||0;
  const targets=entries.filter(e=>e.at<t+l.duration && e.at+e.duration>t).map(e=>`#seam-${e.idx}`).join(',');
  if (!targets) return '';
  const selector=JSON.stringify(targets);
  const set=(at,attrs)=>`tl.set(${selector},${JSON.stringify(attrs)},${t+at});`;
  const move=(at,duration,attrs,ease='power2.out')=>`tl.to(${selector},${JSON.stringify({...attrs,duration,ease})},${t+at});`;
  const len=Math.min(l.duration,1);
  const clean=at=>set(at,{filter:'none',scale:1,xPercent:0,yPercent:0,skewX:0});
  switch(l.presetId){
    case 'A053': {
      const d=Math.min(len,.22);
      return move(0,d*.45,{scale:1.55,xPercent:-18,skewX:-6},'power2.in')+
        set(d*.16,{filter:'url(#ac-whip)'})+set(d*.46,{xPercent:18})+
        move(d*.46,d*.54,{scale:1,xPercent:0,skewX:0})+set(d*.82,{filter:'none'});
    }
    case 'A059': {
      const d=Math.min(len,.38);
      return set(0,{filter:'url(#ac-split)',scale:1.2,yPercent:-8})+
        [2,-5,4,-2,1].map((x,i)=>set(i*d/7,{xPercent:x})).join('')+
        move(0,d*.57,{yPercent:8},'power4.in')+move(d*.57,d*.43,{yPercent:0,xPercent:0,scale:1})+clean(d);
    }
    case 'A031': return set(0,{filter:'invert(1) brightness(1.4) blur(2px)'})+
      move(.1*len,.6*len,{filter:'invert(0) brightness(1) blur(0px)'})+clean(.72*len);
    case 'A029': return move(0,len*.12,{filter:'brightness(4) saturate(0)'})+
      move(len*.12,len*.55,{filter:'brightness(1) saturate(1)'})+set(len*.7,{filter:'none'});
    case 'A050': return move(0,len*.25,{scale:1.7,filter:'brightness(4) blur(5px)'},'expo.in')+
      move(len*.25,len*.75,{scale:1,filter:'brightness(1) blur(0px)'})+clean(len);
    default: return '';
  }
}
