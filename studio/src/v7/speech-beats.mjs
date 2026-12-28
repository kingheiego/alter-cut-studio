// Replacement captions. Materialise the result as independent editable cues, not a wipe.
export function beats(input,{count=1,step=1,start=0,mode='speech'}={}){
 if(![1,2,3].includes(count)||!(step>0&&Number.isFinite(step))||!Number.isFinite(start)||!['speech','fixed'].includes(mode))throw Error('bad timing options')
 const split=s=>String(s).normalize('NFC').match(/\d+(?:[.,:]\d+)*(?:%|mm|cm|kg|px)?|[\p{Script=Latin}\p{M}]+(?:['’-][\p{Script=Latin}\p{M}]+)*|[^\s]\p{M}*/gu)||[]
 let words=[]
 if(mode==='fixed'){
   for(const s of split(input)){
     if(/^[\p{P}]+$/u.test(s)&&words.length)words.at(-1).text+=s
     else words.push({text:s})
   }
 }else {
   if(!Array.isArray(input))throw Error('word timestamps required')
   for(const {text,start,end} of input){
     if(!String(text||'').trim()||!Number.isFinite(start)||!Number.isFinite(end)||start<0||end<=start||start<(words.at(-1)?.end??0))throw Error('invalid word or overlap')
     words.push({text:text.trim(),start,end})
   }
 }
 const out=[]
 for(let i=0;i<words.length;){
   const group=[words[i++]]
   while(i<words.length&&group.length<count&&!(mode==='speech'&&words[i].start-group.at(-1).end>.25)&&!/[。！？.!?]$/u.test(group.at(-1).text))group.push(words[i++])
   const text=group.reduce((a,b)=>a+(/[a-z0-9.,!?]$/i.test(a)&&/^[a-z0-9]/i.test(b.text)?' ':'')+b.text,'')
   const time=start+out.length*step
   out.push({id:'beat-'+out.length,track:'T',text,start:mode==='fixed'?time:group[0].start,end:mode==='fixed'?time+step:group.at(-1).end})
 }
 return out
}
