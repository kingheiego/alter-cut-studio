import { acMeta } from './ac-components.mjs';
import { brollFootageMeta, girlFootageMeta } from './presets-taxonomy.mjs';
// Each study uses the same editable fields as the editor, not a flattened animation.
const footage=[...brollFootageMeta,...girlFootageMeta];
function study(id,name,clip,effect,tags,brief,fields,rows,options={}) {
  const presetId='ac-'+effect, meta=acMeta(presetId), shot=footage.find(x=>x.id===clip);
  const ac={pip:'none',fields,...options};
  if(rows)ac.rows=rows.map(([label,value='',value2])=>({label,value,...(value2===undefined?{}:{value2})}));
  const wide=shot.aspect==='16:9';
  const prompt=`${name}｜${shot.aspect}，${meta.dur} 秒。素材：${shot.labels[0]}。${brief}\n套用 ${presetId}。${Object.values(fields).filter(x=>!String(x).startsWith('/')).join(' · ')}\n${(rows||[]).map(x=>x.join(' → ')).join('；')}\n按示範順序入場，最後停留讀字。數字與文案只作示範，請換成已核實資料。`;
  return {id,name,clip,presetId,wide,tags:tags.split(' '),prompt,seconds:meta.dur,layer:{presetId,kind:'mofast',label:name,props:{ac}}};
}
export const studies=[
 
 
 
 
 
 
 
 study('ratio','橫直版本比較','girl-side-wide','doc-versus','講解 比較 構圖','講者留左，右邊比較兩種取景；依次展示場景、人物與字幕。',{title:'同一段訪問',leftTitle:'橫幅 16:9',rightTitle:'直幅 9:16',winner:'right'},[['交代環境','突出人物'],['保留雙人','跟隨講者'],['長句單行','短句兩行']],{dock:'right',width:54}),
 
 study('delivery','交片進度通知','girl-device-phone','ui-notify-stack','手機 介面 通知','在滑手機時彈出交片通知；由初剪、調色到交片。',{timeLabel:'剛剛'},[['剪接室','初剪版本已送達'],['調色師','暖色版本已確認'],['製片','可以交片了']],{dock:'bottom'}),
 
 
 study('travel','海岸旅程分章','broll-cliffhouse-v','story-chapter-card','旅行 章節 建築','章節卡逐項點亮旅程，突出第二章「看日落」後接海邊外景。',{title:'沿着海岸走',current:'2',highlight:'看日落'},[['出發','穿過小鎮'],['看日落','到達海邊玻璃屋'],['入夜','回到港口']],{dock:'top'}),
 
 study('budget','拍攝預算分配','broll-flatlay','chart-donut-share','製作 數據 佔比','在桌面留白處逐一分配圓環，總額為百分之一百。',{title:'外景日的預算',subtitle:'比例示例',centerLabel:'主要支出'},[['場地','40'],['器材','30'],['交通','20'],['餐飲','10']],{dock:'bottom'}),
 
 
 
];
