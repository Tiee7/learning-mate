'use strict';
// Same public question boundary as study/build.mjs and study/contract.mjs at the review commit.
// --compare additionally reads the two pinned data files with git show, without a checkout.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {runInNewContext}=require('node:vm');
const {execFileSync}=require('node:child_process');
const fixed='70fe5379497e598343ad003c97aab9a75ea1002a';
const locked='88c2a69ad016dc9061409d236c29a939704661a9';
const root=path.resolve(__dirname,'..');
const changed=['8B03-2-B','8B05-2-B','8B08-2-B','9B18-1','9B18-1-B'];
const files='course g7 g8 g9 inquiries exercises workshops chronology workshop-tasks connections';
const source=files.split(' ').map(n=>fs.readFileSync(path.join(root,n+'.js'),'utf8')).join('\n');
const {Course,activities,workshops,Chronology,WorkshopTasks,Connections}=runInNewContext(
  source+'\n;({Course,activities,workshops,Chronology,WorkshopTasks,Connections})',{window:{}},{timeout:3000});
const stem=x=>String(x??'').normalize('NFKC').toLowerCase().replace(/[，、,。！？!?；;：:“”‘’「」"\s]/gu,'');
const signature=t=>JSON.stringify([stem(t.prompt),stem(t.context)]);
const all=[];
function add(key,prompt,context=''){all.push({key,prompt,context})}
const answers=require('./blind-r5.cjs')();
const checked=new Set();
for(const l of Course.lessons){
  if(Course.unit(l)[0]===l)add(l.id+'-7','按时间先后排一排',Chronology.get(l).cards.map(c=>c.event).sort().join(' / '));
  for(const variant of [1,0]){
    const set=activities(l,Course,0,variant);
    for(let i=variant?1:0;i<=(variant?5:6);i++){
      const key=l.id+'-'+i+(variant?'-B':'');
      add(key,set[i].prompt,set[i].material);
      if(!answers[key])continue;
      checked.add(key);
      for(const seed of [0,1,7,31,89]){
        const q=activities(l,Course,seed,variant)[i];
        assert.equal(q.answers[0],answers[key],key);
        assert.deepEqual([...q.options].sort(),[...set[i].options].sort());
      }
    }
  }
}
assert.equal(checked.size,7);
for(const w of workshops){
  add(w.id+'-0',w.task);
  for(const v of [0,1])for(let n=1;n<=5;n++){
    const q=WorkshopTasks.get(w.id,n,v);add(q.id,q.prompt);
  }
}
for(const t of Connections.topics)add(t.id,t.prompt,Course.get(t.target).material);
assert.equal(new Set(all.map(t=>t.key)).size,all.length);
const groups=tasks=>{
  const bySignature=new Map();
  for(const t of tasks){
    const sig=signature(t);
    if(!bySignature.has(sig))bySignature.set(sig,[]);
    bySignature.get(sig).push(t.key);
  }
  return [...bySignature.values()].filter(g=>g.length>1);
};
const dup=groups(all);
const diagnostics=dup.filter(g=>g[0].endsWith('-0'));
for(const g of diagnostics){
  const signatures=g.map(key=>{
    assert(key.endsWith('-0'));
    const l=Course.get(key.split('-')[0]);
    const q=activities(l,Course)[0];
    assert(l.pre);
    return JSON.stringify([l.pre,q.prompt,q.material,q.options.sort(),q.answers,q.why]);
  });
  assert.equal(new Set(signatures).size,1,g[0]);
}
const pool=new Set(dup.flat());
const sets=new Map();
for(const q of all){
  const m=q.key.match(/^([789][AB]\d\d|R[1-3])-([1-5])(-[AB])?$/);
  if(!m)continue;
  const k=m[1]+(m[3]||'-A');
  if(!sets.has(k))sets.set(k,[]);
  sets.get(k).push(q);
}
const fingerprints=new Set(),clear=new Set();
for(const [id,items] of sets){
  assert.equal(items.length,5);
  fingerprints.add(JSON.stringify(items.map(signature).sort()));
  const hit=items.some(q=>pool.has(q.key));
  if(/^(8B08|9B18)-/.test(id))assert(!hit,id);
  if(!hit)clear.add(id.split('-')[0]);
}
assert.equal(sets.size,272);assert.equal(fingerprints.size,sets.size);
assert.equal(clear.size,136);
assert.equal(dup.length,31);assert.equal(diagnostics.length,25);
assert.equal(diagnostics.flat().length-diagnostics.length,34);
assert.equal(dup.flat().length-dup.length,42);
assert.equal(all.length,1692);
const a=Course.get('8B08'),b=Course.get('9B18');
assert.deepEqual([a.pre,b.pre],['8B05','9B11']);
assert.equal(Course.get('8B06').pre,a.pre);
assert.equal(Course.next(a).id,'8B09');
assert.equal(Course.next(b).id,'9B19');
for(const id of ['8B07','8B08','9B17','9B18']){
  const l=Course.get(id),next=Course.next(l);
  assert(Course.preview(l).includes(next.title)&&Course.preview(l).includes(next.question));
}
if(process.argv.includes('--compare')){
  const read=file=>JSON.parse(execFileSync('git',['show',fixed+':study/data/'+file+'.json'],{cwd:root,encoding:'utf8'}));
  const before=read('history'),log=read('duplicates').find(x=>x.id==='history');
  assert.equal(before.sha,locked);assert.equal(log.sha,locked);
  assert.deepEqual(groups(before.tasks),log.repeated);
  assert.deepEqual(dup,log.repeated.filter(g=>g.every(k=>!changed.includes(k))));
  const old=new Map(before.tasks.map(t=>[t.key,t]));
  assert.deepEqual(all.filter(t=>!old.has(t.key)).map(t=>t.key),['T28','T29']);
  assert.deepEqual(all.filter(t=>old.has(t.key)&&(t.prompt!==old.get(t.key).prompt||
    t.context!==(old.get(t.key).context||''))).map(t=>t.key).sort(),changed);
  assert.deepEqual(all.slice(0,before.tasks.length).map(t=>t.key),[...old.keys()]);
  const baseline=['course','g7','g8','g9','inquiries','exercises'].map(name=>
    execFileSync('git',['show',locked+':history/'+name+'.js'],{cwd:root,encoding:'utf8'})).join('\n');
  const oldAPI=runInNewContext(baseline+'\n;({Course,activities})',{window:{}},{timeout:3000});
  // H03 separates the local 三司 from the 1380 central reform. The same
  // note is displayed in two date exercises and two prerequisite explanations.
  const corrected=['7B15-1','7B15-1-B','7B17-0','7B19-0'];
  const beforeNote='1380年废丞相，六部直接对皇帝负责，地方分设三司。';
  const afterNote='明初在地方分设三司。在中央，1380年废丞相，六部直接对皇帝负责。';
  const differences=[],explanations=[];
  let native=0;
  for(const l of Course.lessons)for(const variant of [0,1]){
    const previous=oldAPI.activities(oldAPI.Course.get(l.id),oldAPI.Course,0,variant);
    const next=activities(l,Course,0,variant);
    for(let i=variant?1:0;i<=(variant?5:6);i++){
      const key=l.id+'-'+i+(variant?'-B':'');
      if(corrected.includes(key)){
        assert(previous[i].why.includes(beforeNote),key);
        const expected={...previous[i],why:previous[i].why.replace(beforeNote,afterNote)};
        assert.equal(JSON.stringify(next[i]),JSON.stringify(expected),key);
        explanations.push(key);
      }else if(JSON.stringify(previous[i])!==JSON.stringify(next[i]))differences.push(key);
      native++;
    }
  }
  assert.equal(native,1596);assert.deepEqual(differences.sort(),changed);
  assert.deepEqual(explanations.sort(),corrected);
  console.log({fixed,locked,native,changed,explanations,added:['T28','T29']});
}
console.log({slots:all.length,unique:new Set(all.map(signature)).size,repeated:dup.length,
  diagnostics:diagnostics.length,distinctSets:fingerprints.size,lessonsWithClearSet:clear.size});
