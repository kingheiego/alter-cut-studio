function wouldElementOverlap({
  elements,
  startTime,
  endTime,
  excludeElementId
}) {
  return elements.some((element) => {
    if (excludeElementId && element.id === excludeElementId) {
      return false;
    }
    const elementEnd = element.startTime + element.duration;
    return startTime < elementEnd && endTime > element.startTime;
  });
}
function canPlaceTimeSpansOnTrack({
  track,
  timeSpans
}) {
  return timeSpans.every(({ startTime, duration, excludeElementId }) => {
    return !wouldElementOverlap({
      elements: track.elements,
      startTime,
      endTime: startTime + duration,
      excludeElementId
    });
  });
}
export {
  canPlaceTimeSpansOnTrack
};
