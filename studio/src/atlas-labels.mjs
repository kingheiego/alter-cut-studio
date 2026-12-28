import atlas from './atlas-stock.json' with {type:'json'};
export const shellGroups=[
 ['手持','Handheld','휴대용','携帯'],['電腦','Computer','컴퓨터','パソコン'],['映像管','CRT','브라운관','ブラウン管'],['電視','TV','TV','テレビ'],['站內','Station','역내','駅構内'],['街站','Kiosk','정류장','街頭'],['公眾展示','Displays','전시','展示'],['店頭','Retail','매장','店頭'],['展框','Frames','액자','額縁'],['印製','Print','인쇄','印刷']
]
export const fieldGroups=[
 ['光暈','Glow','빛','光'],['紙藝','Paper','종이','紙'],['織物','Fabric','직물','織物'],['造型','Form','조형','造形'],['室內','Interior','실내','室内'],['建築','Space','건축','建築'],['自然','Nature','자연','自然'],['光學','Optics','광학','光学'],['交通','Transit','교통','交通'],['展廳','Gallery','전시관','展示']
]
const scenes=[
 ['大阪月台','Osaka platform','오사카 승강장','大阪ホーム'],['紐約鋼柱','New York steel','뉴욕 철골','NY 鉄柱'],['香港藍磚','Hong Kong blue','홍콩 블루','香港ブルー'],['香港夜站','Hong Kong nights','홍콩 밤','香港の夜'],
 ['東京地下鐵','Tokyo subway','도쿄 지하철','東京地下鉄'],['紐約白磚','New York tile','뉴욕 타일','NY タイル'],['香港紅磚','Hong Kong red','홍콩 레드','香港レッド'],['香港巴士站','HK bus stop','홍콩 버스 정류장','香港バス停'],
 ['胡桃木','Walnut','호두나무','ウォルナット'],['水磨石','Terrazzo','테라조','テラゾー'],['深紫酒吧','Wine bar','와인 바','ワインバー'],['巴黎寓所','Paris flat','파리 아파트','パリの部屋'],
 ['商場中庭','Atrium','아트리움','吹き抜け'],['首爾商場','Seoul mall','서울 쇼핑몰','ソウルモール'],['水泥展廳','Concrete','콘크리트','コンクリート'],['雲石大堂','Marble hall','대리석 홀','大理石ロビー']
]
export const fieldName=f=>scenes[+f.id.slice(6)-8]||fieldGroups[f.g].map(s=>s+' '+String(f.num%10+1).padStart(2,'0'))
export const fieldPath=id=>`/showcase-media/${id.startsWith('field-')?'atlas/':''}${id}.jpg`
export const sceneChoices=atlas.fields.filter(r=>r.g>=8||r.g===5)
export const shellTitle=(s,l)=>shellGroups[s.g][l]+' '+String(s.num%10+1).padStart(2,'0')
export const atlasIndex=atlas
