const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
process.argv.push('--check');
const {course,references,groups}=require('./compile.cjs');
const {activities,correct}=require('../exercises');
const C=course.get;
assert.deepEqual(course.books.map(b=>b.items.length),[21,22,22,24,22,22]);
assert.equal(new Set(course.lessons.map(x=>x.id)).size,133);
let combos=0,tests=0,units=0,checks=0;
for(const b of course.books){
  units+=b.units.length;
  for(const [i,l] of b.items.entries()){
    assert.equal(l.n,i+1);assert(l.unitTitle);
    assert(l.key&&Math.abs(l.lat)<=90&&Math.abs(l.lon)<=180,l.id);
    assert(l.question.includes('？'),l.id);
    assert(!l.pre||C(l.pre).pos<l.pos,l.id);
    assert(l.claim!==l.trap);
    assert(l.video?l.name==='七上':l.batch.startsWith('H'));
    assert(references[l.id]?.length,l.id);
    for(const u of [l.standard.url,...references[l.id],...b.urls]){
      assert.equal(new URL(u).protocol,'https:');checks++;
    }
    assert(course.preview(l).includes(course.next(l)?.question||'跨册研习'));
    for(const seed of [0,1,17]){
      const tasks=activities(l,course,seed);
      assert.equal(tasks.length,7);
      for(const t of tasks){
        const details=l.id+' '+t.name;
        assert(t.options.length>=2&&t.options.length<=4,details);
        assert.equal(new Set(t.options).size,t.options.length,details);
        assert.equal(t.answers.length,t.multi?2:1);
        let pass=0;
        for(let mask=0;mask<(1<<t.options.length);mask++){
          const picked=t.options.filter((_,i)=>mask&(1<<i));
          if(correct(t,picked))pass++;
          combos++;
        }
        assert.equal(pass,1,details);tests++;
      }
    }
  }
}
assert.equal(units,34);
for(const [id,items] of groups){
  assert.equal(items.length,5);
  const brief=fs.readFileSync(path.join(__dirname,'..','batches',id+'.md'),'utf8');
  for(const item of items){assert(brief.includes(item.id),item.id);assert(brief.includes(item.question),item.id)}
  assert(brief.includes('@oral-script-anti-hedge')&&brief.includes('Gemini TTS'));
}
assert.equal(groups.size,23);
for(const [a,b] of [['7A19','7A20'],['7B11','7B13'],['7B12','7B10'],['7B20','7B21'],['8A12','8A22'],['9A07','9A11']]){
  assert(!activities(C(a),course)[1].options.includes(C(b).date),a);
  assert(!activities(C(b),course)[1].options.includes(C(a).date),b);
}
assert(C('7A01').date.includes('约'));assert(C('7A03').notes.includes('传说'));
assert.equal(C('7A04').date,'公元前1046年');
assert(C('7B01').notes.includes('589年'));assert(C('7B01').date==='605年');
assert(C('7B02').source.includes('君道'));assert(C('7B05').notes.includes('641年'));
assert(C('9B10').key<C('9B09').key);assert(C('9A06').key===-27);
assert(C('9B21').notes.includes('10月24日'));
assert(C('9B22').book.version.includes('暂编'));
console.log({units,lessons:course.lessons.length,checksWithRepetitions:checks,variants:tests,answerCombinations:combos});
