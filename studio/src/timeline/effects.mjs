export const isEffect=l=>!['sfx','caption'].includes(l.kind);
export const family=l=>l.kind==='filter'?'FL':'FX';

// 智能排軌：時間唔重疊嘅效果共用同一行，只有重疊先開新行。
// 畫面疊放次序只跟 layers 陣列次序（stage 依次輸出），同顯示行號無關，所以排軌唔會改變渲染結果。
const TRACK_RE=/^F[XL][1-9]\d{0,6}$/;
const span=l=>{const s=Math.max(0,Number(l.start)||0);return [s,s+Math.max(0.2,Number(l.duration)||3)];};
// 組件成員嗰行只留畀同一組件，避免散件同組件混埋。
const clash=(list,l)=>{const [a,b]=span(l);return list.some(o=>{if((o.componentId||'')!==(l.componentId||''))return true;const [c,d]=span(o);return a<d-1e-6&&b>c+1e-6;});};
const blockedTrack=(states,k)=>!!(states?.[k]?.locked||states?.[k]?.hidden);
// 固定唔郁：鎖定、手動指定、屬於組件、或者所在軌道被鎖／隱藏。
export const pinnedLayer=(l,states={})=>!!(l.locked||l.trackManual||l.componentId||blockedTrack(states,l.track));
function place(l,type,lanes,states){
  for(let n=1;n<1e6;n++){
    const k=type+n;
    if(blockedTrack(states,k))continue;
    const list=lanes.get(k)||[];
    if(!clash(list,l)){lanes.set(k,[...list,l]);return k;}
  }
}
export function independentTracks(layers=[],states={}){
  const lanes=new Map();
  // 第一輪：保留已有合法軌道（除非同一行時間重疊），記低佔用。
  const keys=layers.map(l=>{
    const k=l.track,type=family(l);
    if(!isEffect(l)||!TRACK_RE.test(k)||!k.startsWith(type))return null;
    const list=lanes.get(k)||[];
    if(clash(list,l)&&!pinnedLayer(l,states))return null;
    lanes.set(k,[...list,l]);
    return k;
  });
  // 第二輪：新加或撞位嘅效果，自動放入最低一條有空位嘅行。
  return layers.map((l,i)=>{
    if(!isEffect(l)||keys[i])return l;
    const type=family(l),legacy=states?.[l.track||type]||{};
    const track=place(l,type,lanes,states);
    return {...l,track,hidden:!!(legacy.hidden||l.hidden),locked:!!(legacy.locked||l.locked)};
  });
}

// 一鍵整理：鎖定／手動／組件／鎖住軌道嘅唔郁，其餘按疊放次序重新塞入最少行數。
// 回傳 {layers, before, after, moved}；只改 track，唔改時間、次序、屬性。
export function organizeTracks(raw=[],states={}){
  // 先補齊舊工程未編號嘅軌道，之後只計真正換咗行嘅圖層。
  const layers=independentTracks(raw,states);
  const fixed=layers.map(l=>isEffect(l)&&pinnedLayer(l,states)&&TRACK_RE.test(l.track||''));
  const lanes=new Map();
  layers.forEach((l,i)=>{if(fixed[i]){const list=lanes.get(l.track)||[];lanes.set(l.track,[...list,l]);}});
  const rowsOf=ls=>new Set(ls.filter(isEffect).map(l=>l.track)).size;
  let moved=0;
  const next=layers.map((l,i)=>{
    if(!isEffect(l)||fixed[i])return l;
    const track=place(l,family(l),lanes,states);
    if(track===l.track)return l;
    moved++;return {...l,track};
  });
  // 組件成員照舊共用自己嗰行；確保整理後仍然合法。
  const out=independentTracks(next,states);
  return {layers:out,before:rowsOf(layers),after:rowsOf(out),moved};
}

export function effectRows(layers,openId){
  const result=[],groups=new Map();
  for(const l of [...layers].reverse()){
    if(!isEffect(l))continue;
    if(!l.componentId||l.componentId===openId){
      const rk=l.componentId?'m:'+l.track:'t:'+l.track;
      let row=groups.get(rk);
      if(!row){row={key:l.track,members:[],...(l.componentId?{inGroup:l.componentId,groupName:l.componentName||''}:{})};result.push(row);groups.set(rk,row);}
      row.members.push(l);continue}
    const id=l.componentId;
    let row=groups.get(id);
    if(!row){
      row={key:`group:${id}`,componentId:id,name:l.componentName,members:[]};
      result.push(row);groups.set(id,row);
    }
    row.members.push(l);
  }
  // 組件放最上；之後 FX 行由大到小、FL 濾鏡行放最底，令行號一眼睇得明。
  const rank=r=>r.componentId?0:r.key.startsWith('FX')?1:2;
  return result.map((r,i)=>[r,i]).sort(([a,i],[b,j])=>rank(a)-rank(b)||(rank(a)?Number(b.key.slice(2))-Number(a.key.slice(2)):i-j)).map(([r])=>r);
}

export function setComponent(layers,ids,id,name){
  return layers.map(l=>{
    if(!ids.has(l.id)||!isEffect(l))return l;
    const {componentId,componentName,...rest}=l;
    return id?{...rest,componentId:id,componentName:name}:rest;
  });
}
