import {followsSpeech,v7Scene,V7_EDIT} from './v7/index.mjs';
import {styleBrief} from './reference-style.mjs';
import {addPrompt} from './lines-prompt.mjs';
import {uiLang} from './ui/tr.mjs';
import {buildLayerDomAndGsap,filterCssFor} from './stage.mjs';
import {depthMode} from './depth-scenes.mjs';
import {portablePrompt} from './recreation.mjs';
import {isAcComponent,acPrompt} from './ac-components.mjs';
import {fieldsFor,mediaSlotSpec,mofastPresets,cleanFxLabels} from './presets-taxonomy.mjs';
export const transitionBrief={
 cut:'在剪接點直接由 A 換成 B，不疊影、不淡化。',
 'cross-fade':'保留 A 最後一格作底，將 B 從完全透明平滑疊至不透明；兩端不得出現黑格。',
 'whip-push':'A 保持在底，B 從畫面右側快速向左覆蓋；由快至慢，收尾準確對齊畫布。',
 'zoom-through':'用 A 的最後一格襯底；B 以 132% 大小、低透明度開始，迅速退回原比例並變清晰。',
 'flash-cut':'剪接點先出現高光閃白，再將白色逐漸淡走，露出穩定的 B 畫面。',
 'iris-wipe':'由 B 中央開始，將圓形遮罩從一點擴大至蓋住四角；圓外仍看見 A。',
 'dip-black':'在剪接點切至黑場，接著由黑底淡入 B，不改變原本取景。',
 'glitch-cut':'將 B 切成短促的橫向條帶，交替錯位，再合回完整的 B 畫面。'
};
const esc=s=>String(s??'').replace(/<[^>]*>/g,' ').trim();
export function promptFor(item,lang=typeof document==='undefined'?0:uiLang()){
 if(['media','sfx'].includes(item.kind))return literalBrief(item);
 const id=item.presetId||item.id, scene=v7Scene(id);
 const follow=followsSpeech({presetId:id});
 const names=(scene?.fields||[]).map(f=>f.label?.[lang]||f.label?.[0]).filter(Boolean);
 const parts=(V7_EDIT[id]?.parts||[]).map(p=>p[2]?.[lang]||p[2]?.[0]).filter(Boolean);
 const cue=follow ? 'altercut_set_text_lines · altercut_auto_captions' :
   names.length ? `${['可參考的層次（按內容取捨）','Optional visual roles','참고할 레이어','参照できる要素'][lang]}: ${[...new Set([...names,...parts])].join(' / ')}` : '';
 const source=item.studyId?`ID: ${id}`:'';
 return styleBrief({...item,follow,label:scene?.names[lang]||item.label},lang,[cue,source].filter(Boolean).join('\n'));
}

// Exact technical briefs are not used by reference buttons or queued style requests.
export function literalBrief(item){
 const special={
  
  
  
  
  
  
  
  
  
 }[item.presetId];
 if(followsSpeech({presetId:item.presetId}))return addPrompt({presetId:item.presetId,lang:typeof document==='undefined'?0:uiLang(),pid:typeof location==='undefined'?'':new URLSearchParams(location.search).get('project')||''});
 if(special)return `以我的影片套用「${item.label}」：${special} 文字可修改，保留對白。`;
 if(item.studyPrompt)return item.studyPrompt;
 if(depthMode(item.presetId))return portablePrompt(item);
 if(isAcComponent(item.presetId))return acPrompt(item,(l)=>buildLayerDomAndGsap('element',{...l,id:'element'},()=>'',true));
 if(['mofast','filter','transition','personal','fx'].includes(item.kind)&&!(item.kind==='fx'&&/^A0(?:0[1-9]|[1-4]\d)$/.test(item.presetId)))return portablePrompt(item);
 const {kind,presetId:id,label,duration=3.2}=item;
 if(depthMode(id)==='orbit')return `用輪廓清楚、頭頂有留白的半身人物鏡頭製作「${label}」。保留完整底片，逐幀分離同一位置的人物（真實 alpha）。${id==='mf-reels-orbit'?'讓三枚文字膠囊':'將可替換的媒體卡片'}繞人物軀幹旋轉一圈；依角度決定深度，遠側縮小、放在人物遮罩之後，近側放大、回到身前。${id==='mf-media-tunnel'?'將斜軸環道拉出縱深，形成隧道穿梭。':''}不要把卡片固定分成前後兩組。背景與人物同步；在同一張卡轉到後方和前方時各檢一幀，確認有遮擋而不遮眼口。`;
 if(depthMode(id)==='title')return `以直幅半身人物鏡頭製作「${label}」。用相同裁切及時序的真人 alpha，先畫底片、再畫後景、再疊回人物，最後加入獨立的前景小標。${id==='A001'?'在肩頸後方展開多色時間軌，播放頭橫向掃過。':id==='A051'?'從人物輪廓取白色定格剪影，偏移、描邊、彈出成印章。':id==='A055'?'留出獨立的前景 B-roll 小窗。':id==='mf-reels-target'?'讓寬版粗體穿過人物後方，另把斜向手寫字放在側邊的空位。':'用跨越人物輪廓的寬大標題；使左右字形仍然可辨，不把完整文字藏在臉後。'} 展示代表幀時既要看得到效果，也看得到眼口；不以未去背的人像或普通疊字代替。`;
 if(id==='posterize-time')return '用動作連續的人物片段示範 12 fps 定格抽幀：每秒只更新十二次畫面，其餘幀重複上一張，保留原來片長和音訊速度。用相鄰幀核對停格與跳動，勿用單純改色代替。';
 if(kind==='personal')return `在我的影片上套用「${label}」。${item.treatment==='lut'?'保留構圖和動作，在整個鏡頭一致地套用此調色；以未調色畫面比較膚色與高光。':item.treatment==='seam'?'把過場紋理放在兩鏡交接處，用濾色混合讓亮部顯現；結束後完整顯示第二鏡。':'將此紋理放在原片上方，用濾色混合疊加，保留原片取景和時序。'} 只交付合成後的成片。`;
 if(kind==='filter')return `為同一段實拍影片製作「${label}」調色版本。鎖定鏡頭、曝光基準、人物位置和播放速度，所有像素使用同一套處理。\n\n處理次序與強度：${filterCssFor({filter:id},{look:'clean'})}。\n\n以未處理畫面作左方參考、處理後畫面作右方比較；輸出時只保留處理後的畫面。不要加字幕、示例水印或轉場。`;
 if(kind==='transition')return `用兩個不同鏡頭製作「${label}」。先讓觀眾看清 A，再於剪接點進入 B。\n\n${transitionBrief[id]}${id==='cut'?'':' 交接長度約 0.45 秒；片段較短時跟隨素材長度縮短。'}\n\n完成後只顯示 B；保留兩段的畫幅、取景及剪接點，不加入標題、第三個鏡頭或額外音效。`;
 if(kind==='media')return `拍攝可剪成短片的「${label}」素材，長約 ${Number(duration).toFixed(1)} 秒。${item.brief||'以手持或固定手機記錄一個主體和一個清楚可見的動作；前後保留可剪接的停頓，不虛構人物身份。'} 保留自然光、實物比例及環境細節，不疊示範文字、品牌標籤或特效。`;
 if(kind==='sfx')return `製作「${label}」${item.music?'背景音樂':'音效'}，長約 ${Number(duration).toFixed(2)} 秒。${item.brief||''} ${item.music?'建立可循環的節奏，為對白預留空間。':'開頭同畫面動作對齊，保留收音尾段，不夾雜人聲或背景音樂。'}`;
 const meta=mofastPresets.find(e=>e.id===id),slots=mediaSlotSpec[id]?.defaultCount||0;
 const txt=fieldsFor(id,cleanFxLabels[id]?.[0]||meta?.labels[0]||label,item.props?.items);
 const raw=buildLayerDomAndGsap('element',{...item,id:'element',label,props:{...item.props,items:txt}},()=>'',true);
 const css=raw.match(/<style>([\s\S]*?)<\/style>/)?.[1]?.replace(/@font-face\s*\{[^}]*\}/g,'').replaceAll('#element','物件').replaceAll('AlterInter','無襯線').trim();
 const animation=raw.match(/var tl = gsap\.timeline\(\{ paused: true \}\);([\s\S]*?)window\.__timelines/)?.[1]?.trim();
 const numbers=[...new Set([...String(animation).matchAll(/["']?duration["']?\s*:\s*([\d.]+)/g)].map(x=>x[1]))];
 const tone=[...new Set(css?.match(/#[\da-fA-F]{6}\b/g)||[])].slice(0,5);
 const motion=slots?(/orbit|circular|tunnel/.test(id)?'依序由畫面中心放大，沿橢圓向外散開；前後排錯開大小，運動保持連續。':/fan|stack|scatter|trail|toss|tumble/.test(id)?'素材由下方逐張浮起，沿中心左右錯開旋轉角度，形成有景深的扇形。':'素材排成多格，依序由稍下位置上移、放大並淡入，保留格距。')
 :/clipPath/.test(animation)?'用遮罩逐步揭示內容，起步只顯示一小部分，收尾露出完整主體。'
 :/rotation/.test(animation)?'分段旋轉入鏡，最後停穩至正面。'
 :/scaleX/.test(animation)?'進度線以左端為軸向右延伸，數值和主文字在進度線上方出現。'
 :/step-row|\.row/.test(raw)?'由第一行起逐項錯開入場，保留行間留白；每行短暫停留，方便閱讀。'
 :/xPercent|yPercent/.test(animation)?'把畫面分為色塊或條帶，由畫框外錯開時間入場，再依序離場。'
 :'主元素由較低位置淡入，先顯示小標或識別元素，再揭示重點；保持最後一幀可讀。';
 const layout=/width:7[468]%/.test(css)?'主體約佔畫布四分之三寬。':/top:14%/.test(css)?'主標放在頂部以下約 14%，副標另起一行。':/inset:0/.test(css)?'以全幅畫布為定位參照，保留邊緣與主體之間的空間。':'把主要內容放在視覺中心。';
 const body=meta?.desc?.[0]||item.direction||`以「${label}」為視覺主題，跟隨下列實際舞台版式與動畫參數。`;
 const detailed=({
  
  
  
  
 })[id];
 return [`製作一段長 ${duration} 秒的「${cleanFxLabels[id]?.[0]||meta?.labels?.[0]||label}」可編輯動態圖層。${esc(body)}`,
 slots?`準備 ${slots} 個可替換素材槽，依順序排放，保留素材比例；留空時使用紫灰色抽象卡片。`:txt.length?`文字按閱讀次序分為 ${txt.length} 個獨立欄位：${txt.map((s,i)=>`${i+1}.「${s}」`).join('；')}。不要把同一句重複填進不同欄位。`:'此效果不需要文字；不要額外加標題。',
 `合成：${item.behindPerson?'主體遮罩在前、指定圖層在後。':'疊在原片上方，保留原片。'}${meta?.accent?' 主色 '+meta.accent+'。':''} 只看效果時移走底片，圖層位置及時間不變。`,
 `版面：${layout}${tone.length?' 配色參考：'+tone.join('、')+'。':''}`,
 `動作：${detailed||motion}${!detailed&&numbers.length?' 各段可使用 '+numbers.join('、')+' 秒的時長。':''} 不加入額外標誌或不相關的鏡頭。`].join('\n\n');
}
