import {chapterProblems} from './applied.js';
import {scenarios} from './transfer.js';
import {feedback} from './feedback.js';
import {lessons,chapters,code} from './course.js';
import {exercises} from './assessments.js';

import {introVariants} from './levels-intro.js';
import {mechanicsVariants} from './levels-mechanics.js';
import {thermalVariants} from './levels-thermal.js';
import {electricVariants} from './levels-electric.js';

const variantData={...introVariants,...mechanicsVariants,...thermalVariants,...electricVariants};
export const drills = lessons.map(l=>variantData[l.id].map(([question,right,wrong,reason],i)=>({
  source:l.id,key:l.code+'L'+(i+1),level:i+1,question,right,wrong,reason
})));
export function lessonProgress(state,id) {
  return drills[id-1].filter(q=>state.answers[q.key]?.correct).length;
}
export const exams = chapters.map(c => c.lessons.map(l=>({
  source:l.id,key:l.code,question:l.check,right:l.right,wrong:l.wrong,
  reason:feedback[l.id-1]
})));
const tasks = [...exercises.flat(), ...drills.flat(), ...exams.flat()];
export const questions = new Map(tasks.map(q=>[q.key,q]));
export const extras = [...chapterProblems,...scenarios.flatMap(s=>s.tasks)];
export const extraErrors = state=>extras.filter(q=>state.answers[q.key]?.correct===false);
export const storageKey = 'learning-mate.physics.20261231.v1';

export function readState(raw) {
  let data;
  try { data=JSON.parse(raw); } catch { data=null; }
  const answers={};
  // Never render arbitrary text from browser storage.
  for(const {key} of [...tasks,...extras]) {
    const row=data?.answers?.[key];
    if (row && typeof row.correct==='boolean' && Number.isSafeInteger(row.errors) && row.errors>=0) {
      answers[key]={correct:row.correct,errors:row.errors};
    }
  }
  return {answers,last:lessons[data?.last-1]?.id??1};
}
export function record(state,key,answer) {
  const q=questions.get(key);
  if(!q || ![q.right,q.wrong].includes(answer)) throw new RangeError('未知答案');
  return mark(state,key,q.right===answer);
}
export function mark(state,key,correct){
  if(typeof correct!=='boolean'||(!questions.has(key)&&!extras.some(q=>q.key===key))) throw new RangeError('未知题目');
  state.answers[key]={ correct, errors:(state.answers[key]?.errors||0) + (correct?0:1) };
  return correct;
}
export function chapterProgress(state,index) {
  const solved = list=>list.filter(q=>state.answers[q.key]?.correct).length;
  const levels=solved(exercises[index].slice(1)), exam=solved(exams[index]);
  return {levels,exam,passed:levels===5&&exam===exams[index].length};
}
export function mistakes(state) {
  return tasks.filter(q=>state.answers[q.key]?.correct===false);
}
export function parseRoute(hash,last) {
  const match=/^#EPP(\d{3})(?:\/(practice|unit|exam|mistakes|notes|heat|water|light))?$/.exec(hash);
  const current=lessons[Number(match?.[1])-1] || lessons[last-1] || lessons[0];
  return {current,mode:match?.[2]||'lab'};
}
export function link(id,mode='lab') {
  return '#'+code(id)+(mode==='lab'?'':'/'+mode);
}
