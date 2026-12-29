import inventory from './free-inventory.json' with {type:'json'};
import speech from './free-speech.json' with {type:'json'};
import {displayOrder} from './display-order.mjs';
import {followsSpeech} from './v7/index.mjs';
import {FREE} from './releases.mjs';
import {DEVICE_PRESETS, ATMO_PRESETS} from './mockup-atmosphere.mjs';

export const freeGroups = {
  all:['全部','All','전체','すべて'],
  talk:['口播字幕','Captions','말자막','トーク字幕'],
  motion:['排字動態','Type & motion','타이포·모션','文字とモーション'],
  transition:['轉場','Transitions','전환','トランジション'],
  scene:['場景與背景','Scenes & backgrounds','장면·배경','シーンと背景'],
  look:['濾鏡','Filters','필터','フィルター'],
};
export function freeCategory({id,kind}) {
  if(kind==='speaker'||(kind==='v7'&&followsSpeech({presetId:id})))return 'talk';
  if(kind==='transition'||kind==='mask')return 'transition';
  if(kind==='frame'||kind==='back'||/^(mockup|cutout)-/.test(id))return 'scene';
  return kind==='look'?'look':'motion';
}
// Stable IDs, not engine families or positions. Keep the legacy --no-v7 build honest.
export const freeLibrary=displayOrder(inventory.filter(x=>x.kind!=='v7'||FREE.includes(x.id))).map(x=>({
  ...x,category:freeCategory(x),source:['speaker','back','frame','mask','look'].includes(x.kind)||/^(mockup|atmo)-/.test(x.id)||['ac-person-lower-third','ac-ui-price-tag'].includes(x.id)
    ?'builtin-'+x.id:({transition:'transition',look:'filter'}[x.kind]||'mofast')+'-'+x.id
}));
export const freeById=new Map(freeLibrary.map(x=>[x.id,x]));
export const freeCounts=Object.fromEntries(Object.keys(freeGroups).map(k=>[k,k==='all'?freeLibrary.length:freeLibrary.filter(x=>x.category===k).length]));
export function freePayload(row,lang,existing){
  const {id,kind,labels,category,source}=row;
  const label=labels[lang]||labels[0];
  const info={label,presetId:id,code:id,searchText:[...labels,...freeGroups[category],existing?.searchText||''].join(' '),group:category,source};
  if(existing)return {...existing,...info};
  const device=DEVICE_PRESETS.find(d=>d.id===id);
  if(device)return {...info,kind:'mofast',duration:3.5,props:{mockup:{device:device.device,finish:'titanium',camera:'float-tilt',glare:35,shadow:55,url:'altercut.studio'}}};
  const a=ATMO_PRESETS.find(v=>v.id===id);
  if(a)return {...info,kind:'mofast',duration:4,props:{atmosphere:{kind:a.kind,density:26,speed:1,color:a.color}}};
  return {...info,kind:({look:'filter',mask:'transition',classic:'mofast',v7:'mofast'})[kind]||kind};
}

// One insertion, one undo. Cues determine the words and their absolute times;
// without captions the original editable typography is inserted as a sample.
export function speechLayers(id,project,at=0,makeId=()=>crypto.randomUUID()){
  const template=speech[id];
  if(!Array.isArray(template))throw Error('Unknown speech layout');
  const cues=(project.captionCues||[]).filter(c=>(c.track||'T')==='T'&&c.end>at&&c.end>c.start&&String(c.text||'').trim());
  const layers=structuredClone(template);
  if(!cues.length)return layers.map(l=>({...l,id:makeId(),start:at+l.start}));
  const beats=[...new Set(layers.map(l=>l.start))].sort((a,b)=>a-b);
  return cues.flatMap((cue,i)=>{
    const start=Math.max(at,cue.start),duration=cue.end-start;
    const group=layers.filter(l=>l.start===beats[i%beats.length]);
    const words=String(cue.text).trim().split(/(\s+)/u);
    const parts=words.length>1?words:Array.from(cue.text);
    const n=Math.min(parts.length,group.length);
    return group.slice(0,n).map((sample,j)=>{
      const layer=structuredClone(sample);
      const text=parts.slice(Math.floor(j*parts.length/n),Math.floor((j+1)*parts.length/n)).join('');
      layer.props.ac.fields.title=text;
      layer.props.ac.fields.animDelay=Math.min(duration/3,Number(layer.props.ac.fields.animDelay)||0);
      return {...layer,id:makeId(),start,duration,label:text};
    }).filter(l=>l.label.trim());
  });
}

export function frameSettings(id){
  const row=freeById.get(id);
  if(row?.kind!=='frame')throw Error('Unknown frame');
  return {surface:id,device:'macbook',presetId:'mockup-macbook',camera:'zoom-push',scale:94,
    bgMode:'transparent',surfaceMode:'insert',place:'set-satin-night',screenFit:'cover',screenBgMode:'color',screenBgColor:'#141415'};
}
