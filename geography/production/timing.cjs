'use strict'
// Times are integer milliseconds from the decoded voice track. Endpoints are exclusive.
const FPS=30
const frames=ms=>Math.ceil(ms*FPS/1000)
const at=(entries,ms)=>entries.find(c=>ms>=c.start&&ms<c.end)
function frameState(lesson,frame) {
  const ms=frame*1000/FPS
  const scene=at(lesson.scenes,ms)
  const span=lesson.quiz
  const visible=ms>=span.start && ms<span.end
  const reveal=visible && ms>=span.answerAt
  const remaining=visible && ms>=span.pauseAt && !reveal?Math.ceil((span.answerAt-ms)/1000):null
  return {scene,caption:at(lesson.cues,ms)?.text??'',visible,reveal,remaining,
    elapsed:ms,progress:Math.min(1,frame/Math.max(1,frames(lesson.ms)-1))}
}
module.exports={FPS,frames,frameState}
