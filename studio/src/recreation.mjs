import {buildLayerDomAndGsap,filterCssFor} from './stage.mjs';
import {filmProgram} from './film-treatment.mjs';
import {seamFrames,seamDuration} from './visual-seam.mjs';
import {atlasMask,maskPrompt} from './atlas-masks.mjs';
import {depthMode,effectBehind} from './depth-scenes.mjs';
import {fieldsFor,mediaSlotSpec,mofastPresets,cleanFxLabels,igFilters,igTransitions} from './presets-taxonomy.mjs';
import {previewAspect} from './preview-direction.mjs';
import {isAcComponent,acPrompt} from './ac-components.mjs';

const grade={
 'deep-glow':'隔離亮部，模糊 7 px，再以濾色疊回原片。','bloom':'提取高光，模糊 12 px，濾色疊回；輪廓仍可辨。',
 halation:'提取偏紅的亮邊，模糊 7 px 再濾色疊回；不把整幅染紅。',
 'rgb-split':'紅通道右移 6 px，青通道左移 4 px，再濾色合成；中性平面不要整幅漂移。','digital-glitch':'先用橫向噪聲位移紅通道來源，再分離紅、青；應見不規則的切帶而非普通色偏。',
 'radial-blur':'參考實作是橫向較寬的 5×2 px 模糊再濾色合成，不是鏡頭變焦。','motion-trail':'同一幀副本向右 17 px、下 3 px，透明度 45%；不是跨幀時間殘影。',
 'light-sweep':'斜向窄光帶從一端掃過，濾色疊加，整段只掃一遍。','flash-blink':'在總時長的 20% 和 70% 各亮一次，0.1 秒升至 60% 白再用 0.1 秒回落。',
 'camera-wiggle':'放大至 106% 防露邊；按正弦緩動左右來回，十二段等時，不隨機抖動。',
 'posterize-time':'原速度及聲音不變；對每個輸出時間 t，只取 floor(12*t)/12 秒的原幀。','none':'保留原片，無新增處理。',
};
const personal={
 'local-0113367c26d31c6a':'以三條 RGB 曲線近似暖橄欖色底片。輸入中性灰 0／25／50／75／100% 時，輸出 RGB(0–255) 依次用 (26,22,13)、(68,71,43)、(121,104,67)、(165,147,104)、(193,193,145)，平滑插值。壓低藍色高光，黑位輕抬。這是色調近似；精確混色須原 33³ LUT。',
 'local-838b4a8332ded2f9':'做逐幀變化的明亮底噪底片，亮度覆蓋全幅，保留原輪廓透出；不要用單幀靜態噪點。',
 'local-80f182ae46787cf3':'在黑底產生稀疏塵點、纖細刮線，每數幀改變位置或消失；原片在大部分畫面仍清楚。',
 'local-e06308d7c499d0cb':'在黑底畫不對稱柔邊漏光，讓邊緣短促燃亮又熄滅，不做全幅硬切白；一個週期約 1 秒。',
 'local-083a86635d247cd7':'只在四周製造不規則的 4:3 片框邊緣痕跡，中央透明，不拉伸底片；邊緣可輕微跳動。',
 'local-486af05bb3302902':'沿直幅邊緣排膠片齒孔、微塵和垂直磨痕；中央保留原色，齒孔沿片邊移動，不覆蓋人臉。',
 'local-f48bd3404c02c9b6':'做一條由畫面邊緣通過的明亮底片灼光帶；A/B 在中心硬切，白光包住剪接點，再退回乾淨 B。',
 'local-16de34300ec74315':'做密集冷藍／青紫掃描線，局部橫帶錯位並夾雜較亮輪廓，紋理沿時間跳動，不使整個鏡頭移位。',
 'local-c4e84a7c9209776e':'用較稀疏的短橫向類比干擾脈衝，在正常畫面上短暫顯現後退回；不要全段填滿重噪點。',
 'local-8c5368a4cc557621':'用移動的撕紙狀不規則邊界製作灰階遮罩 M：黑保留 A，白顯示 B，灰只用於破邊；輸出=(1−M)A+MB。約 0.46 秒由全黑走到全白；不可改用濾色或整幅溶接。'
};
const norm=s=>s.trim().replace(/[ \t]+/g,' ').replace(/\n\s*\n/g,'\n');
export function portablePrompt(item){
 if(item.kind==='transition'&&atlasMask(item.presetId))return maskPrompt(atlasMask(item.presetId));
 if(isAcComponent(item.presetId))return acPrompt(item,(l)=>buildLayerDomAndGsap('element',{...l,id:'element'},()=>'',true));
 const {kind,presetId:id}=item,meta=mofastPresets.find(x=>x.id===id),display=cleanFxLabels[id]?.[0]||meta?.labels[0]||[...igFilters,...igTransitions].find(x=>x.id===id)?.labels[0]||item.label;
 const dur=meta?.dur||item.duration||3.2,asp=previewAspect(kind+'-'+id),parts=[`用我自己的素材重做「${display}」。參考畫幅 ${asp.replace('/',':')}；保留交付工程畫幅、字幕和音軌。只改指定片段，以下數值相對該段起點。`];
 if(kind==='transition'){
  const f=seamFrames(id);parts.push(f?`同軌相接的 A 和 B，剪點是 t=0。把 A 尾幀保留作底，在上層按下列參數顯示正在播放的 B。時長 D=min(${seamDuration} 秒,A 長,B 長)。B 由 ${JSON.stringify(f[0])} 到 ${JSON.stringify(f[1])}，${id==='whip-push'?'先快後慢（power2.out）':'線性插值'}。xPercent 以 B 的寬度計。`:'在相鄰兩幀之間由 A 切去 B，過渡長度 0；不凍結、不疊化。',`驗收：播放剪點前一幀、${f?'交接中點及結束後一幀':'剪點後第一幀'}，兩端分別是完整 A、B，聲音不因視覺效果中斷。`);
 }else if(kind==='filter'){
  const f=filmProgram(id,0,dur);parts.push(`只處理片段的像素，不改裁切或音訊。${grade[id]||'按以下次序疊色及繪製紋理，數值不隨鏡頭內容自動漂移。'}\n基礎色序（CSS 或等價節點）：${filterCssFor({filter:id},{look:'clean'})||'none'}。`);
  if(f.svg||f.overlay||f.motion)parts.push(`精確合成：${[f.svg, f.extra&&'把 '+f.extra+' 接在色序之後。',f.overlay,f.motion&&`AT=0，tl 為秒制時間線：${f.motion}`].filter(Boolean).join('\n')}`);
  parts.push('驗收：在動作／高反差邊緣對照原片與處理片的起、中、末幀；交付只留處理片。');
 }else if(kind==='personal'){
  if(!personal[id])throw Error(`Missing independently described texture: ${id}`);
  parts.push(personal[id],item.treatment==='lut'?'以原色、灰階、膚色各核對一次。':id==='local-8c5368a4cc557621'?'時序參考：1 秒前純 A，1 秒開始撕開，1.46 秒後純 B。':`先將獨立紋理等比填滿畫布、按原速循環。濾色公式 S=1−(1−底色)(1−紋理)，輸出為底色到 S 的 ${/frame|perfs/i.test(display)?38:82}% 混合。${item.treatment==='seam'?'只在切點前 0.25 至後 0.20 秒啟用。':'底片與音軌連續。'}`,
   '驗收：起、中、末三幀對照；沒有原始紋理／LUT 只能重建相近外觀，不承諾每個塵點或色值相同。');
 }else{
  const mode=depthMode(id),slots=mediaSlotSpec[id]?.defaultCount||0,items=fieldsFor(id,display,item.props?.items);
  parts.push(`時長 ${dur} 秒。${meta?.desc?.[0]||display}。${slots?'準備 '+slots+' 個可替換素材槽，等比裁切，不用示範人物。':''}${items.length?'可替換文字依次為：'+items.join('／')+'。':''}`);
  if(mode||effectBehind(id,meta))parts.push('用直幅街拍中遠景，頭頂留白，至少拍至大腿，左右留空。先鋪完整原片，再放後景，再疊同幀、同大小、同裁切的真人 alpha，最上層才是前景。頭髮與肩線要跟隨動作；近鏡改用側欄，不繞頭。');
  if(mode==='title')parts.push('後景字放於畫高 8–30%，讓頭頂略遮字底，字形兩側可讀。');
  if(mode==='orbit'){
   const pill=id==='mf-reels-orbit',tunnel=id==='mf-media-tunnel',burst=id==='mf-media-orbit-burst';
   const shape=({})[id]||`x=50+(${tunnel?'36+4q':burst?'36*(0.6+0.4*min(1,5u))':pill?'33':'36'})c，y=${tunnel?'64+12z−6c':'64+8z+3c'}；縮放=${pill?'0.65':'0.58'}+${tunnel?'0.68':'0.48'}q，旋轉=${tunnel?12:4}c 度`;
   parts.push(`以腰間為中心；x、y 為畫布百分比。N=${pill?3:Math.max(3,slots||6)}，第 i 個元素從 i=0 起，u=t/${dur}，a=2π(u+i/N)${tunnel?'+0.35':''}，z=sin(a)，c=cos(a)，q=(1+z)/2。${shape}。z<0 在人物後，z≥0 在人物前；同側按 z 由小到大畫，線性走完一圈。`,
    '驗收：跟著同一卡片，在 a=π/2 時較大、在身前，在 a=3π/2 時較小、被肩或軀幹遮住；首尾位置相接，眼口可辨。');
  }else{
   const exampleSlots=Math.max(slots,mode==='title'&&id==='A055'?1:0);
   for(const pass of mode?['rear','front']:['all']){
    const sc='fx'+pass,raw=buildLayerDomAndGsap(sc,{...item,label:display,duration:dur,props:{items,theme:'dark',slotMedia:Array.from({length:exampleSlots},(_,i)=>`SLOT_${i+1}`)}},s=>s,true,pass,'PERSON_ALPHA');
    const css=raw.match(/<style>([\s\S]*?)<\/style>/)[1].replace(/@font-face\s*\{[^}]*\}/g,'').replaceAll('AlterInter','system-ui');
    const html=raw.split('</style>')[1].split('<script>')[0].trim(),motion=raw.split('var tl = gsap.timeline({ paused: true });')[1].split('window.__timelines')[0].trim();
    parts.push(`實作參照（${pass==='rear'?'後景':pass==='front'?'前景':'效果層'}；外框為滿幅相對定位容器，SLOT_n 代換為自己的媒體，PERSON_ALPHA 代換為去背人物）。其他剪片工具用相同的尺寸、錨點和關鍵幀，不需要讀取外部程式碼：\n版式 CSS：${norm(css)}\n圖層結構：${norm(html)}\n秒制關鍵幀（tl 為 GSAP 時間線，fromTo 的最後一項為開始秒數）：${motion||'靜態，不加動作。'}`);
   }
   parts.push(`驗收：重播起點、首個動作中點、穩定幀；核對入場方向、先後、層次及字框。${mode?'後景經過頭肩時部分消失，前景小標仍完整。':''}不要額外加示範片文字或商標。`);
  }
 }
 return parts.join('\n\n');
}
