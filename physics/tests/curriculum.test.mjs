import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {lessons,chapters,code,batchCode} from '../course.js';
import {exercises} from '../assessments.js';
import {readState,parseRoute,link,chapterProgress,record,mistakes,questions,exams,drills,lessonProgress} from '../training.js';
import {investigations,melting} from '../investigations.js';
import {labKit} from '../electricity.js';

test('92 printed sections plus 3 labelled reviews, no invented seventh-grade volume',()=>{
  assert.deepEqual([0,1,2,3].map(k=>lessons.filter(l=>l.book===k).length),[28,24,40,3]);
  assert.deepEqual(chapters.map(c=>c.lessons.length),[4,5,5,5,5,4,3,4,5,4,4,4,3,4,5,5,4,4,3,6,3,3,3]);
  assert.equal(new Set(lessons.map(l=>l.title)).size,95);
  for(const l of lessons) {
    assert.ok(l.question.endsWith('？') && l.lesson && l.boundary && l.materials && l.example && l.solution,l.code);
    assert.ok(l.prereqs.every(id=>Number.isInteger(id)&&id>0&&id<l.id),l.code);
    if(l.id!==1) assert.ok(l.prereqs.length>0);
    assert.ok(l.book!==3 || l.locator.startsWith('原创跨册实践'));
  }
  const tags=new Set(lessons.flatMap(l=>l.standard.split(' ')));
  assert.equal(tags.size,89);
  const counts=[[4,4,4],[3,9,6,6],[3,4,3,7,3,3],[9,12],[3,3,3]];
  counts.forEach((theme,t)=>theme.forEach((total,s)=>{
    for(let i=1;i<=total;i++) assert.ok(tags.has([t+1,s+1,i].join('.')));
  }));
});

test('each five-lesson brief has the intended handoff and a real next lesson, including cross-volume transitions',()=>{
  for(let i=1;i<=19;i++){
    const name=batchCode(i);
    const text=readFileSync(new URL('../batches/'+name+'.md',import.meta.url),'utf8');
    assert.deepEqual([...text.matchAll(/^## (EPP\d+)　(.+)$/gm)].map(m=>[m[1],m[2]]),
      lessons.slice((i-1)*5,i*5).map(l=>[l.code,l.title]));
    assert.equal(text.match(/^\*\*核心疑问\*\*/gm).length,5);
    assert.match(text,/@oral-script-anti-hedge/);
    assert.match(text,/Gemini TTS/);
    for(let j=(i-1)*5+1;j<=i*5;j++){
      const block=text.split('## '+code(j)+'　')[1].split('\n## ')[0];
      if(j<95) assert.ok(block.includes(code(j+1)),j);
      else assert.doesNotMatch(block,/EPP096/);
    }
  }
  const review=readFileSync(new URL('../REVIEW.csv',import.meta.url),'utf8').trim().split('\n');
  assert.equal(review.length,96);
  review.slice(1).forEach((row,i)=>assert.ok(row.startsWith(lessons[i].batch+','+code(i+1)+',')));
});

test('all five levels and section checks have distinct choices, feedback and valid links',()=>{
  assert.equal(exercises.length,23);
  assert.equal(questions.size,708);
  const normalized=[...questions.values()].map(q=>q.question).concat(lessons.map(l=>l.example))
    .map(s=>s.replace(/[\p{P}\s]+/gu,''));
  assert.equal(new Set(normalized).size,803);
  assert.equal(new Set([...questions.values()].map(q=>q.question)).size,questions.size);
  for(const [i,rows] of exercises.entries()){
    assert.deepEqual(rows.map(q=>q.level),[0,1,2,3,4,5]);
    for(const q of [...rows,...exams[i]]) {
      assert.ok(q.question && q.right && q.wrong && q.right!==q.wrong && q.reason,q.key);
      assert.ok(lessons[q.source-1]);
      if(q.level!==0) assert.equal(lessons[q.source-1].chapter,i+1);
    }
  }
});

test('local grading rejects invalid answers, requires all five levels and exam, reopens failed units',()=>{
  const state=readState('{broken');
  assert.equal(state.last,1);
  assert.throws(()=>record(state,'C1L0','invalid'));
  for(const [i,rows] of exercises.entries()) {
    for(const q of rows.slice(1)) record(state,q.key,q.right);
    assert.equal(chapterProgress(state,i).passed,false);
    for(const q of exams[i]) record(state,q.key,q.right);
    assert.equal(chapterProgress(state,i).passed,true);
    const q=rows[2];
    record(state,q.key,q.wrong);
    assert.equal(chapterProgress(state,i).passed,false);
    assert.deepEqual(mistakes(state),[q]);
    record(state,q.key,q.right);
    assert.equal(state.answers[q.key].errors,1);
    assert.equal(mistakes(state).length,0);
  }
  const restored=readState(JSON.stringify(state));
  assert.deepEqual(restored,state);
  assert.deepEqual(readState('{"last":1111,"answers":{"EPP001":{"correct":1},"fake":{"errors":0,"correct":true}}}'),{last:1,answers:{}});
});

test('deep links are local, stable and bounded',()=>{
  for (const l of lessons) for (const mode of ['lab','notes','practice','unit','exam','mistakes']) {
    assert.deepEqual(parseRoute(link(l.id,mode),42),{current:l,mode});
  }
  assert.equal(parseRoute('#EPP999',1).current.id,1);
  assert.equal(parseRoute('#<invalid>',93).current.id,93);
});

test('sound, temperature, phase and calibration simulations have achievable goals',()=>{
  const answers={
    7:[{v:1,t:120,guess:90}],8:[{action:2,where:1}],9:[{lining:2},{}],
    10:[{bath:40,t:32,place:1}],11:[{q:2200},{q:1000}],
    12:[{alt:1,t:30}],13:[{path:2,answer:2,energy:0}],
    14:[{lost:40,returnPct:80,answer:8}],93:[{d:10,route:1,guess:68}]
  };
  assert.deepEqual(Object.keys(answers),Object.keys(investigations));
  for(const [id,model] of Object.entries(investigations)) {
    const initial=labKit.defaults(model);
    const [changes,prior]=answers[id];
    assert.equal(model.read(initial).pass,false,id);
    const selected={...initial,...changes};
    const solve=model.read(selected,prior&&{...initial,...prior});
    assert.ok(solve.pass&&solve.proof&&solve.hint,id);
    for(const c of model.controls){
      const value=selected[c.key];
      if(c.options) assert.ok(c.options[value]);
      else assert.ok(value>=c.min&&value<=c.max&&Number.isInteger((value-c.min)/c.step));
      for(const v of c.options?c.options.keys():[c.min,c.max]){
        const output=model.read({...selected,[c.key]:v});
        assert.doesNotMatch(JSON.stringify(output),/NaN|Infinity|undefined/);
        for(const pair of output.chart.points??[]) assert.ok(pair.every(Number.isFinite));
      }
    }
  }
});
test('phase boundaries and controls reject misleading comparison data',()=>{
  assert.deepEqual(melting(0),{t:-10,ice:10});
  assert.deepEqual(melting(210),{t:0,ice:10});
  assert.deepEqual(melting(3550),{t:0,ice:0});
  assert.equal(melting(3970).t,10);
  const sample={lining:0,gap:0,pos:0};
  const compare=investigations[9].read;
  assert.equal(compare({...sample,lining:2,pos:1},sample).pass,false);
  assert.equal(compare({...sample,lining:2,gap:1},sample).pass,false);
  assert.equal(compare({...sample,lining:2},sample).pass,true);
  assert.equal(investigations[11].read({q:3000},{q:0}).pass,false);
  assert.equal(investigations[93].read({d:0,route:1,guess:68}).pass,false);
});

test('95 sets of five progressive lesson questions link back to the correct section',()=>{
  const state=readState(null);
  assert.equal(drills.length,95);
  for (const [i,group] of drills.entries()){
    assert.deepEqual(group.map(q=>q.level),[1,2,3,4,5]);
    for(const q of group){
      assert.equal(q.source,i+1);
      assert.ok(q.question&&q.right&&q.wrong&&q.right!==q.wrong&&q.reason,q.key);
      assert.ok(q.reason.length>6);
      assert.ok(![lessons[i].check,lessons[i].example].includes(q.question));
      record(state,q.key,q.right);
      assert.equal(lessonProgress(state,i+1),q.level);
    }
    const retry=group[1];
    record(state,retry.key,retry.wrong);
    assert.equal(lessonProgress(state,i+1),4);
    assert.equal(mistakes(state)[0].key,retry.key);
    record(state,retry.key,retry.right);
    assert.equal(lessonProgress(state,i+1),5);
  }
});

test('integration references and handoff files stay inside the subject workspace',()=>{
  for(const file of ['README.md','EVIDENCE.md','TREE.md','STANDARDS.md']){
    const source=readFileSync(new URL('../'+file,import.meta.url),'utf8');
    for (const [,url] of source.matchAll(/\]\(([^)]+)\)/g)) {
      const dest=url.split('#')[0];
      if(!dest || /^https?:\/\//.test(dest) || dest.endsWith('/')) continue;
      assert.doesNotMatch(dest,/\.\./);
      const text=readFileSync(new URL('../'+dest,import.meta.url),'utf8');
      assert.ok(text.length>100,file+' → '+dest);
    }
  }
});
