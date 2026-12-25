export function snapToNearestPoint({targetTime,snapPoints,pixelsPerSecond,snapThreshold=10}){
  const thresholdInSeconds=snapThreshold/pixelsPerSecond;
  let closestSnapPoint=null,closestDistance=Infinity;
  for(const snapPoint of snapPoints){
    const distance=Math.abs(targetTime-snapPoint.time);
    if(distance<thresholdInSeconds && distance<closestDistance){
      closestDistance=distance;
      closestSnapPoint=snapPoint;
    }
  }
  return {snappedTime:closestSnapPoint?closestSnapPoint.time:targetTime,snapPoint:closestSnapPoint,snapDistance:closestDistance};
}
