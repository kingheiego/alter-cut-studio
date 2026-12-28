function clampScrubValue({value,min,max}) {
  if(min!=null && max!=null)return Math.min(max,Math.max(min,value));
  if(min!=null)return Math.max(min,value);
  if(max!=null)return Math.min(max,value);
  return value;
}
function getActiveRange({value,direction,ranges}){
  return ranges.find(range=>direction>0?value>=range.from&&value<range.to:value>range.from&&value<=range.to);
}
export function scrubAcrossRanges({startValue,pixelDelta,ranges,min,max}){
  let currentValue=clampScrubValue({value:startValue,min,max}),remainingPixels=pixelDelta;
  while(remainingPixels!==0){
    const direction=Math.sign(remainingPixels),range=getActiveRange({value:currentValue,direction,ranges});
    if(!range)break;
    const boundary=direction>0?range.to:range.from,pixelsToBoundary=Math.abs(boundary-currentValue)*range.pixelsPerUnit;
    if(Math.abs(remainingPixels)<=pixelsToBoundary){currentValue+=remainingPixels/range.pixelsPerUnit;break;}
    currentValue=boundary;remainingPixels-=direction*pixelsToBoundary;
  }
  return clampScrubValue({value:currentValue,min,max});
}
