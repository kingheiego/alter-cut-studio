import {isV7,v7Scene,V7_USES} from './v7/index.mjs';
import {depthMode} from './depth-scenes.mjs';
import {categoryName,groups as SOUND_WORDS} from './audio-names.mjs';
import {prepare,scoreItem} from './search.mjs';
import {styleFamily,familyName,familyFirst,HIDDEN} from './effect-families.mjs';
export {familyName,familyFirst,HIDDEN};

export const packTitles={
 'alter-cut-film-lab':'菲林紋理與片框','alter-cut-colour-lab':'電影調色','alter-cut-colour-lab-v2':'復古調色',
 'alter-cut-film-noise':'底片顆粒與噪紋','alter-cut-starter-lab':'類比訊號干擾',
 'alter-cut-title-studio':'標題與資訊設計','alter-cut-noir-titles':'電影片頭與片尾','alter-cut-text-presets':'文字入場動作',
 'alter-cut-liquid-alpha':'液體流動轉場','alter-cut-paper-alpha':'撕紙轉場','alter-cut-torn-alpha':'撕菲林轉場',
 'alter-cut-torn-film':'撕裂遮罩','alter-cut-neon-alpha':'霓虹訊號轉場','alter-cut-glitch-transitions':'數碼故障轉場',
 'alter-cut-light-swipe':'光線掃動轉場','alter-cut-sound-lab':'現場與擬音'
};
const film={'Film Burns':'菲林漏光','Dust and Scratches':'塵點與刮痕','Film Assets':'片頭紋理','Film Frames 16x9':'橫向片框','Film Frames 4x3':'經典片框','Film Frames Vertical 9x16':'直向片框','Film Grains':'菲林顆粒','Film Transitions':'菲林跳切','Noises':'流動噪紋','Analog Glitch':'類比干擾'};
const titles={
 '方框標題':['框線展開','broll-bridge','top-center',['晨霧紀錄','橋的另一端','清晨六時']],
 '筆刷標題':['筆刷掃入','girl-street-golden','bottom-left',['日落之前','街頭日記']],
 '標註指示':['折線引出','broll-earbuds','center',['充電盒','磨砂表面']],
 '說明卡片':['左上滑入','broll-serum','top-center',['柔光拍攝','從瓶身側面補光']],
 '清單條目':['側欄逐項展開','broll-kitchen','center',['切開番茄','拌入橄欖油','撒上羅勒','加少許檸檬汁']],
 '步驟清單':['由下向上疊入','broll-flatlay','bottom-center',['定下主題','畫出分鏡','安排拍攝','整理素材']],
 '下三分之一字幕條':['左下姓名條','girl-side-wide','bottom-left',['小晴','外景主持']],
 '下三分之一標誌條':['右下署名條','girl-side-wide-w','bottom-left',['林希','旅行攝影師']],
 '簡約標題':['上緣浮現','broll-cliffhouse','top-center',['海邊的家','建築散步']],
 'YouTube 互動':['下緣彈出','girl-talk-sofa','bottom-center',['午後訪談','下一集見','訂閱']],
 '預告片標題':['中線拉開','harbour','center',['序章','海岸線','潮起之前']],
 '演職人員表':['左側逐行揭示','race','bottom-left',['賽道紀錄','攝影　阿朗','剪接　小晴']],
 '默片場次字卡':['雙側開幕','broll-silk','center',['第二幕','黑夜將至','燈光熄滅之後']],
 '片尾致謝字幕':['片尾向上捲動','crowd','center',['全場完結','感謝每位球迷','下季再見']]
};
const unitNames={pop:'放大彈入',rotate:'旋轉落下',fade:'漸次浮現',slide:'橫向滑入'};
export function titleDirection(category,tpl){
 const unit=tpl.archetype.startsWith('text-');
 const [name,clip,anchor,texts]=unit?
  [category.slice(0,2)+unitNames[tpl.motion],({pop:'pitch',rotate:'race',fade:'harbour',slide:'broll-nightstreet'})[tpl.motion],
   ({pop:'bottom-center',rotate:'bottom-left',fade:'top-center',slide:'center'})[tpl.motion],
   ({pop:['全場沸騰','決勝一刻','最後一分鐘'],rotate:['引擎聲響起','賽道手記','第一圈'],fade:['海風輕輕吹','沿岸散步','黃昏時分'],slide:['雨夜  慢行','城市夜色','回家路上']})[tpl.motion]]:titles[category]||[];
 if(!name)return null;
 const layout=({'演職人員表':'credits','默片場次字卡':'curtain','片尾致謝字幕':'roll','下三分之一標誌條':'right','清單條目':'list','步驟清單':'steps','標註指示':'point','說明卡片':'note','預告片標題':'open'})[category]||'standard';
 const serif=tpl.archetype==='noir-cinema'||tpl.motion==='fade'||['simple-title','brush-title','description-card'].includes(tpl.archetype);
 return {name,clip,spec:{...tpl,anchor,layout,theme:'dark',fontStyle:serif?'serif':'sans',align:anchor==='bottom-left'?'left':'center',fields:tpl.fields.map((f,i)=>({...f,defaultText:texts[i]||''}))}};
}
export function packView(pack,x){
 const key=x.key,cat=x.category,n=x.name.split('｜')[0].trim();
 let group=({lut:'調色與濾鏡',title:'標題與字幕',seam:'剪接轉場',atlas:'剪接轉場',matte:'剪接轉場',overlay:'光影與質感'})[x.kind]||'圖形與裝置';
 const dir=x.template&&titleDirection(cat,x.template);
 let family=dir?.name||film[cat]||({'alter-cut-light-swipe':'掃光換鏡','alter-cut-glitch-transitions':'訊號錯位','alter-cut-torn-film':'撕裂遮罩','alter-cut-paper-alpha':'紙張撕開','alter-cut-torn-alpha':'菲林撕開','alter-cut-neon-alpha':'霓虹干擾'})[pack]||(/^(basic|liquid)-/.test(key)?cat:n.replace(/\s+\d+$/,''));
 if(x.kind==='title'&&/清單|說明|標註/.test(cat))group='圖解與教學';
 if(x.kind==='title'&&/互動/.test(cat))group='介面與互動';
 const choice=x.kind==='title'?({flat:'平面',gradient:'漸層',outline:'描邊',minimal:'簡約',split:'分色',editorial:'雜誌',badge:'徽章'})[x.template?.variant]||'基本':x.name.split('｜')[1]||'款式';
 return {group,family,choice,dir,packName:packTitles[pack]||'自訂素材'};
}
export const aliases={
 
 
 
 
 
};
export function zhLabel(label){
 return String(label||'').replace(/（支援Behind）|（真人）/g,'').replace(/3D/g,'立體').replace(/IG Reels|Reels/g,'短片').replace(/IG /g,'社交').replace(/App/g,'應用程式').replace(/Prompt/g,'提示詞').replace(/HUD/g,'取景').replace(/KPI/g,'指標').replace(/ROI/g,'回報率').replace(/RGB/g,'三色').replace(/VHS/g,'錄影帶').replace(/B-Roll/g,'補充鏡頭').replace(/Storyboard/g,'分鏡').replace(/YouTube/g,'頻道').replace(/LIVE DEMO/g,'示範').replace(/A\/B/g,'前後').replace(/AI/g,'智能').replace(/Q&A/g,'問答').replace(/1 MONTH/g,'一個月').replace(/YEAR/g,'年份').replace(/HK\$/g,'港元').replace(/16mm/g,'十六毫米').replace(/12fps/g,'每秒十二格').replace(/ [A-Za-z][A-Za-z ]*$/,'').trim();
}
export function effectFamily(id){
 if(isV7(id))return id;
 const styled=styleFamily(id);if(styled)return styled;
 if(depthMode(id)==='orbit'&&id!=='mf-reels-orbit')return '腰間環繞';
 if(['mf-reels-editors','mf-reels-poster','mf-reels-outline','mf-reels-gradword','A025','A064','A018'].includes(id))return '背後大字';
 return [].find(g=>g.includes(id))?.[0]||id;
}
export function visualGroup(id,kind,cat=''){
 if(isV7(id))return V7_USES[v7Scene(id).use][0];
 if(String(id||'').startsWith('tm-'))return '文字動效';
 if(String(id||'').startsWith('cam-'))return '電影運鏡';
 if(String(id||'').startsWith('cutout-'))return '去背人像';
 if(['A004','A028','A062','mf-marker-highlight'].includes(id))return '標題與字幕';
 if(['mf-reels-trust','ac-hook-year-pill'].includes(id))return '數據圖表';
 if(['mf-dynamic-list','mf-reels-cloud','mf-reels-steps','mf-connected-steps','A033','A035','A045','A060'].includes(id))return '圖解與教學';
 if(['A042','A043','A034','A015'].includes(id))return '拼貼與分屏';
 if(kind==='filter'||kind==='lut'||/grade-/.test(id))return '調色與濾鏡';
 if(['seam','transition','matte','atlas'].includes(kind)||/^(A002|A013|A024|A029|A031|A037|A044|A050|A053|A059|A063|mf-flicker)$/.test(id))return '剪接轉場';
 if(kind==='overlay'||id.startsWith('atmo-')||id==='A054')return '光影與質感';
 if(depthMode(id)||/person|人物/.test(id+cat))return '人物與景深';
 if(/ac-chart-|數據|排名|佔比|A011|A040|motivation/.test(id+cat))return '數據圖表';
 if(/ac-doc-|ac-story-|圖解|清單|教學|步驟|章節|A0(05|10|35|45|60)/.test(id+cat))return '圖解與教學';
 if(/mockup|ac-ui-|介面|對話|留言|互動|chat|comment|prompt|A0(09|12|23|26|38|61|65)/.test(id+cat))return '介面與互動';
 if(/拼貼|分屏|gallery|card-|tumble|toss|trail|A0(06|15|30|32|39|41|42|43|52|58)/.test(id+cat))return '拼貼與分屏';
 return '標題與字幕';
}
const audioDictionary={
 '氣流與轉場':'whooshes swipes swishes-and-zips reverse-whooshes risers-and-fallers appear-and-vanish bounce-spin-zoom shape-changes earshot-whoosh openverse transition-sfx',
 '介面與提示':'notification notifications interface ui-clicks keyboard mouse errors phone data digital glitch clock time tech-ui',
 '衝擊與節奏':'blaster cinematic impacts cinematic-hits booms-and-bass pops bubble balloons fireworks horns celebration commercial-luxury',
 '日常與道具':'book-drops camera-shots chains cloth coins doors leather markers package-drops paper pencils pens tear toilet zip writing-and-drawing mechanical foley everyday-props money earshot-shutter asmr-foley',
 '環境與自然':'fire water ice snow realistic-ambience cinema-ambience',
 '人聲與群眾':'characters-children characters-crowd characters-female characters-male human-eating',
 '音樂與短旋律':'music tones shimmers logo-stings'
};
const SOUND_GROUP_NAMES = {
  '氣流與轉場': ['氣流與轉場', 'Whooshes & Swipes', '휘익·전환', '風切り・切替'],
  '介面與提示': ['介面與提示', 'UI & Notifications', 'UI·알림', 'UI・通知'],
  '衝擊與節奏': ['衝擊與節奏', 'Impacts & Pops', '충격·팝', '衝撃・ポップ'],
  '日常與道具': ['日常與道具', 'Foley & Props', '생활·소품', '日常・小物'],
  '環境與自然': ['環境與自然', 'Nature & Ambience', '자연·환경음', '環境・自然音'],
  '人聲與群眾': ['人聲與群眾', 'Voices & Crowd', '목소리·군중', '声・群衆'],
  '音樂與短旋律': ['音樂與短旋律', 'Music & Stings', '음악·스팅', '音楽・ジングル'],
};
export function soundGroupLabel(group, lang = 0) {
  return SOUND_GROUP_NAMES[group]?.[lang] || group;
}
export function soundPackLabel(packName, lang = 0) {
  if (!lang) return packName;
  if (packName === '現場與擬音') return ['現場與擬音', 'Sound Lab Pack', '사운드 팩', '効果音パック'][lang];
  if (packName === '背景配樂') return ['背景配樂', 'Music Tracks', '배경 음악', 'BGM'][lang];
  if (packName === '剪輯常用聲音') return ['剪輯常用聲音', 'Built-in SFX', '기본 효과음', '内蔵効果音'][lang];
  if (packName === 'IG 音樂') return ['IG 音樂', 'IG music', 'IG 음악', 'IG 音楽'][lang];
  if (packName === '我的音訊') return ['我的音訊', 'My audio', '내 오디오', 'マイ音声'][lang];
  if (packName === '專屬音效庫') return ['專屬音效庫', 'Custom SFX Vault', '전용 효과음', '専用効果音'][lang];
  return packName;
}
export function soundView(item, lang=0){
 const cat=String(item.category).toLowerCase().replaceAll(' ','-');
 const group=Object.entries(audioDictionary).find(([,s])=>s.split(' ').includes(cat))?.[0]||'日常與道具';
 const source=item.source==='extra-pack'||item.packId==='alter-cut-sound-lab';
 if(item.source==='openai-sound'||item.vault){
  const localized=Array.isArray(item.names)&&item.names[lang]?item.names[lang]:(item.name||categoryName(cat,lang));
  const title=String(localized).replace(/\.(wav|mp3|ogg|m4a)$/i,'').trim()||categoryName(cat,lang);
  return {group:cat==='music'?'背景配樂':group,name:title,packName:soundPackLabel('專屬音效庫',lang)};
 }
 // 使用者自己匯入／Edits 下載嘅歌：歌名就係歌名，任何語言都照原名顯示，唔好改寫或者換成類別名。
 if(['edits','custom'].includes(item.source)&&!/^(earshot|openverse)/.test(String(item.id))&&!/^custom-(earshot|openverse)/.test(String(item.id))){
  const title=String(item.name||item.filename||'').replace(/\.(wav|mp3|ogg|m4a)$/i,'').replace(/[-_]+/g,' ').replace(/\s+(?=[a-z0-9]{5}$)(?=[a-z]*\d)[a-z0-9]{5}$/i,'').trim()||categoryName(cat,lang);
  return {group:item.source==='edits'?'背景配樂':group,name:item.artist?`${title} · ${item.artist}`:title,packName:soundPackLabel(item.source==='edits'?'IG 音樂':'我的音訊',lang)};
 }
 if (lang > 0) {
  const enName = item.names?.[lang] || item.names?.[1] || item.name || item.filename || categoryName(cat, lang);
  const packName = soundPackLabel(source?'現場與擬音':cat==='music'?'背景配樂':'剪輯常用聲音', lang);
  return {group, name:String(enName).replaceAll('_',' '), packName};
 }
 const label=source?item.name:item.names?.[0]||item.names?.['zh-Hant']||item.name;
 let name=String(label).replace(/\s*·?\s*\d+$/,'').replace(/ *[a-zA-Z]+[:：].*$/,'').replace(/Hello/ig,'你好').replace(/OK/g,'好').trim();
 if(!/[\u3400-\u9fff]/.test(name))name=({'earshot-whoosh':'轉場氣流','earshot-shutter':'快門','openverse':'深沉氣流'})[cat]||categoryName(cat,0);
 name=name.replace(/^[A-Za-z]+ · /,'').replace(/自訂音訊.*/,cat.includes('shutter')?'相機快門':'氣流掃過').replace(/\s+(?:I{1,3}|\d+)$/,'').replace(/空中巴士 A319/,'客機');
 return {group,name,packName:source?'現場與擬音':cat==='music'?'背景配樂':'剪輯常用聲音'};
}
export function visualPacks(packs){
 const byId=new Map();
 for(const p of packs){
  if(p.items.every(x=>x.kind==='sound'))continue;
  const prev=byId.get(p.id);
  if(!prev||prev.items.length<p.items.length)byId.set(p.id,p);
 }
 return Array.from(byId.values(),p=>{
  const items=p.items.filter(x=>x.kind!=='sound'&&(!x.family||x.hasPreview));
  const categories=cluster(items,x=>x.group||'其他效果').map(a=>({name:a[0].group||'其他效果',ready:a.length,expected:a.length}));
  return {...p,name:packTitles[p.id]||p.name,items,categories};
 }).filter(p=>p.items.length);
}
export function soundGroups(items,query='',group='',pack='',lang=0){
 const seen=new Set(),entries=[],pq=prepare(query);
 for(const x of items){
  const view=soundView(x,lang);
  if(group&&group!=='all'&&group!==view.group||pack&&pack!==view.packName)continue;
  let hit=0;
  if(pq){hit=scoreItem(pq,{title:view.name,text:[x.name,x.id,x.category,...(x.names||[]),...(SOUND_WORDS[x.category]||[]),...(x.tags||[]),view.group,view.packName].join(' ')});if(!hit)continue}
  const key=x.source==='extra-pack'?x.filename||x.id:x.id;
  if(seen.has(key))continue;
  seen.add(key);entries.push({...x,...view,hit});
 }
 if(pq)entries.sort((a,b)=>b.hit-a.hit);
 return cluster(entries,x=>[x.packName,x.group,x.name].join('/'));
}
export function cluster(items,getKey){
 const map=new Map();
 for(const x of items){
  const k=getKey(x);
  if(!map.has(k))map.set(k,[]);
  map.get(k).push(x);
 }
 return [...map.values()];
}
