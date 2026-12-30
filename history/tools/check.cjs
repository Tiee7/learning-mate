const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
process.argv.push('--check');
const {course,references,groups}=require('./compile.cjs');
const {activities,correct}=require('../exercises');
const C=course.get;
const inquiries=require('../inquiries');
const evidence=require('../evidence');
assert.equal(new Set(Object.values(evidence).map(x=>x.more)).size,133);
const chronology=require('../chronology');
assert.equal(Object.keys(inquiries).length,133);
assert.equal(new Set(Object.values(inquiries).map(t=>t.prompt)).size,133);
let orderChecks=0;
const books=['7A','7B','8A','8B','9A','9B'];
assert.deepEqual(course.books.map(b=>b.code),books);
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
    const e=evidence[l.id];
    assert(e.label&&e.method&&e.more.length>20,l.id);
    const q=inquiries[l.id];
    assert(q.role&&q.error&&q.why&&q.prompt.includes('？'),l.id);
    assert.equal(new Set([q.answer,...q.others]).size,3,l.id);
    assert(![l.trap,l.claim,l.source,l.event,l.date].includes(q.answer),l.id);
    if(course.unit(l)[0]===l){
      const {cards,why}=chronology.get(l);
      assert.equal(new Set(cards.map(x=>x.date)).size,3);
      assert(why.length>=20);
      assert(cards.every(x=>b.items[x.n-1].u===l.u));
      for(const card of cards)if(!card.id)assert(b.items[card.n-1].notes.includes(card.date),l.id);
      const permutations=new Set();
      for(let a=0;a<5;a++){
        const ids=chronology.shuffled(l,a);
        assert.deepEqual([...ids].sort(),[0,1,2]);
        assert(!chronology.correct(ids));
        permutations.add(ids.join());
      }
      assert.equal(permutations.size,5);
      for(let a=0;a<3;a++)for(let b=0;b<3;b++)for(let c=0;c<3;c++){
        assert.equal(chronology.correct([a,b,c]),a===0&&b===1&&c===2);
        orderChecks++;
      }
    }
    for(const seed of [0,1,17]){
      const tasks=activities(l,course,seed);
      assert.equal(tasks.length,7);
      const extra=activities(l,course,seed,1);
      assert.deepEqual(extra[6],tasks[6]);
      assert.equal(tasks[6].answers[0],q.answer);
      assert(tasks[2].prompt.includes(q.role));
      assert(extra[2].prompt.includes(l.place));
      for(let i=1;i<=5;i++){
        assert.notEqual(extra[i].prompt,tasks[i].prompt,l.id);
        assert.notDeepEqual(extra[i].answers,tasks[i].answers,l.id);
      }
      for(const t of [...tasks,...extra.slice(1,6)]){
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
const scenes=require('../scenes');
assert.equal(new Set(scenes.map(x=>x.id)).size,12);
assert.deepEqual(scenes.map(x=>parseInt(x.date)),[605,608,610,627,628,641,713,755,757,821,822,823]);
assert.deepEqual(scenes.slice(-3).map(x=>x.place),['长安（今西安）','逻些（今拉萨）','逻些（今拉萨）']);
for(const stop of scenes){
  assert.equal(C(stop.lessonId).batch,'H01');
  assert.equal(references[stop.lessonId].filter(u=>u.includes(stop.match)).length,1);
  assert(stop.role&&stop.event&&stop.source&&stop.notes);
  assert(stop.lat>28&&stop.lat<41&&stop.lon>90&&stop.lon<121);
}
assert.equal(chronology.precision('757年春'),'时期');
for(const title of ['九品中正制后期','征发男女'])assert((C('7B01').notes+C('7B01').material).includes(title));
assert(C('7B04').notes.includes('部分藩镇'));
assert(C('7B05').notes.includes('710年'));
assert(C('7B05').notes.includes('曾多次会盟'));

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
assert.equal(C('8A02').source,'中英《北京条约》第四款');
assert(!references['8B08'].some(x=>x.includes('ARTI1382683065898177')));
assert(inquiries['8B24'].role.includes('南端'));
assert(C('7A16').notes.includes('221年受封吴王'));
assert(C('7A01').notes.includes('出土地层'));
assert(C('7B22').standard.label.includes('学业要求'));
assert(C('7B11').notes.includes('次年定都'));
assert(C('8A15').notes.includes('2月8日通过'));
assert(C('9B06').notes.includes('1802年'));
assert(!C('9B06').claim.includes('开始'));
assert(C('9B15').notes.includes('中美英发表'));
assert(C('9B20').notes.includes('1994年'));
assert.equal(chronology.precision('公元前1046年'),'年份');
assert.equal(chronology.precision('约公元前26世纪'),'约数');
assert.equal(chronology.precision('713—741年'),'时段');
assert.equal(chronology.precision('公元前18世纪'),'时期');
console.log({units,orderChecks,lessons:course.lessons.length,checksWithRepetitions:checks,variants:tests,answerCombinations:combos});
