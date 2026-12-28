import {placement} from './edit-geometry.mjs';
import {filterIds,choices,normalizeLayers,lengthOf,FPS} from './model.mjs';
export function makeComparison(p,input,assets){
 const {axis,variants:v}=input,axes=['grade','transition','motion','music','sound','pacing','patch'];
 // 'patch': each version is a full edit proposal ({layers, captionCues, clips, ...}) normalised by the server,
 // so the AI can offer 2–3 different ways to do any change and the owner picks one on the same canvas.
 if(axis==='patch'){
   if(!Array.isArray(v)||v.length<2||v.length>4)throw Error('range');
   if(typeof assets?.normalize!=='function')throw Error('recipe');
   const total=lengthOf(p)/(p.fps||FPS);
   const cases=v.map((option,i)=>{
     const why=String(option.why||'').trim(),watch=String(option.watch||'').trim();
     const patch=option.patch&&typeof option.patch==='object'&&!Array.isArray(option.patch)?option.patch:null;
     if(!why||!watch||!patch)throw Error('recipe');
     const allowed=['layers','captionCues','captionTracks','captionStyle','clips','rhythmMarkers','beatMarkers','look','transition','syncSubtitleTracks'];
     const clean=Object.fromEntries(Object.entries(patch).filter(([k])=>allowed.includes(k)));
     if(!Object.keys(clean).length)throw Error('recipe');
     return {key:String.fromCharCode(65+i),name:String(option.name||`版本 ${i+1}`).slice(0,100),why:why.slice(0,400),watch:watch.slice(0,300),value:`patch-${i}`,p:assets.normalize({...structuredClone(p),...clean})};
   });
   const start=Number.isFinite(input.start)?Math.max(0,input.start):0,end=Number.isFinite(input.end)?Math.min(total+60,input.end):total;
   return {axis,start,end:Math.max(end,start+0.1),variants:cases,chosen:'',notes:{},goal:String(input.goal||'').slice(0,300),stamp:Date.now()};
 }
 if(!axes.includes(axis)||!Array.isArray(v)||v.length<2||v.length>8||v.length>4&&input.confirmMore!==true)throw Error('range');
 const total=lengthOf(p)/(p.fps||FPS),start=input.start??0,end=input.end??total;
 if(!Number.isFinite(start)||!Number.isFinite(end)||start<0||end>total+.001||end<=start)throw Error('range');
 const uniq=new Set(),cases=v.map((option,i)=>{
   const value=option.value,why=String(option.why||'').trim(),watch=String(option.watch||'').trim();
   if(!why||!watch||uniq.has(value))throw Error('recipe');uniq.add(value);
   const next=structuredClone(p),scope=end-start;
   if(['music','sound','motion'].includes(axis)){
     let a;
     if(axis==='motion'){const m=assets.effects.find(e=>e.id===value);if(!m)throw Error('recipe');a={kind:'mofast',track:'FX',presetId:value,label:m.labels?.[0]||m.name};}
     else{const m=assets.audio.find(e=>e.id===value);if(!m||(axis==='music')!==(m.category==='music'))throw Error('recipe');a={kind:'sfx',track:'A1',presetId:value,label:m.names?.[0]||m.name,audioUrl:m.url,duration:Math.min(scope,m.duration)};}
     const dur=a.duration||scope,parts=[];
     for(let offset=0;offset<scope-1e-6;offset+=dur){parts.push({id:`compare-${i}-${parts.length}`,start:start+offset,...a,duration:Math.min(dur,scope-offset)});if(axis!=='music')break;}
     next.layers=[...(p.layers||[]),...normalizeLayers(parts)];
   }else{
     if(axis==='grade'&&!filterIds.includes(value)||axis==='transition'&&!choices.transition.includes(value)||axis==='pacing'&&!choices.speed.includes(value))throw Error('recipe');
     let changed=0;
     next.clips=placement(p).flatMap(({clip,at,duration,rate,track})=>{
       if(at+duration<=start||at>=end)return [{...clip,at,track}];
       if(axis==='transition'){if(at<start||at===0)return [{...clip,at,track}];changed++;return [{...clip,at,track,transition:value}];}
       if(axis==='pacing'&&(start!==0||end<total-.001||p.clips.some(c=>(c.track||1)>1)||p.layers?.length))throw Error('range');
       if(axis==='pacing'){changed++;const n={...clip,clipSpeed:value};delete n.at;return [n];}
       const edges=[at,...[start,end].filter(t=>t>at&&t<at+duration),at+duration];
       return edges.slice(0,-1).map((t,j)=>{const inside=t>=start&&t<end;if(inside)changed++;return {...clip,uid:`${clip.uid||'clip'}-${i}-${j}`,track,at:t,start:clip.start+(t-at)*rate,end:j===edges.length-2?clip.end:clip.start+(edges[j+1]-at)*rate,...(inside?{filter:value}:{})};});
     });if(!changed)throw Error('range');
   }
   return {key:String.fromCharCode(65+i),name:String(option.name||value).slice(0,100),why:why.slice(0,400),watch:watch.slice(0,300),value,p:next};
 });
 return {axis,start,end,variants:cases,chosen:'',notes:{},goal:String(input.goal||'').slice(0,300),stamp:Date.now()};
}
