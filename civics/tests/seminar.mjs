import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {runInNewContext} from 'node:vm';
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const read=p=>readFileSync(p,'utf8');
const ctx={window:{}};
for(const path of ['interactive/course.js','seminar/logic.js'])runInNewContext(read(path),ctx);
const {lessons,seminars,sources,seminarRevision:revision}=ctx.window.CIVICS;
const {verdict,validLog,reviewLabels}=ctx.window.seminarRules;
assert.match(revision,/^D3-[0-9a-f]{12}$/);
assert.equal(JSON.stringify(seminars),JSON.stringify(JSON.parse(read('seminar/cases.json'))));
assert.equal(lessons[63].alias.includes('法治意识'),true);
assert.match(read('briefs/B13.md'),/印次的正式目录/);
assert.equal(read('curriculum/MEDIA-TEMPLATE.csv').split('等前批复听与八上第六课核版').length,6);
const offline=read('offline/civics-seminar.html');
assert.doesNotMatch(offline,/<(link |script src|iframe|img )/i);
assert.match(offline,/connect-src 'none'/);
assert(offline.includes(revision));
const refs={14:'87',48:'1 38',60:'87',65:'22',67:'86 88',82:'12 1',84:'12 89 83 88',99:'77 44',108:'41',148:'38'};
const ids=Array.from(seminars,c=>lessons[c.n-1].id);
assert.equal(ids.length,10);
assert.equal(new Set(ids).size,10);
const permutations=xs=>xs.length?xs.flatMap(n=>permutations(xs.filter(v=>v!==n)).map(v=>[n,...v])):[[]];
const subsets=xs=>Array.from({length:8},(_,mask)=>xs.filter((_,i)=>mask&(1<<i)));
let combos=0,orders=0;
for(const c of seminars){
 const x=lessons[c.n-1];
 assert.equal(c.refs.map(([k])=>k).join(' '),refs[c.n]);
 for(const [k,article,summary] of c.refs){
   assert(x.refs.includes(k)&&sources[k][1].startsWith('https://'));
   assert(article.startsWith('第')&&summary.length>=15);
 }
 assert.equal(c.materials.length,3);
 assert.equal(new Set(c.materials).size,3);
 assert.equal(c.claims.length,3);
 assert.equal(c.steps.length,4);
 assert.equal(c.routes.length,3);
 assert.equal(c.routes.filter(r=>r[1]==='可').length,2);
 assert.equal(new Set(c.models).size,2);
 assert.equal(new Set(c.probes).size,3);
 assert(c.probes.every(s=>s.endsWith('？')));
 assert(c.mission&&c.change&&c.limit&&c.orderNote&&c.ask.endsWith('？'));
 assert(read('briefs/'+x.batch+'.md').includes('seminar.html#'+x.id));
 let correct=[0,0,0,0];
 const run=(level,a)=>{
   const result=verdict(c,level,a);
   if(result.ok)correct[level]++;
   combos++;
   assert(result.headline);
   return result;
 };
 for(const a of '是否缺')for(const b of '是否缺')for(const d of '是否缺'){
   const result=run(0,[a,b,d]);
   assert.equal(result.lines.length,3);
   assert.equal(result.ok,a+b+d===c.claims.map(r=>r[1]).join(''));
 }
 for(const answer of subsets(['甲','乙','丙'])){
   const result=run(1,answer);
   assert.equal(result.ok,answer.join('')===c.proof[1]);
   if(answer.length===3)assert(result.lines.some(s=>s.includes('可去掉')));
 }
 for(const answer of subsets([0,1,2])){
   const result=run(2,answer);
   assert.equal(result.ok,answer.length>0&&!answer.includes(2));
   if(result.ok&&answer.length===1)assert(result.lines.some(s=>s.includes('另一条可行路径')));
   if(answer.includes(2))assert(result.lines.some(s=>s.includes('需改')));
 }
 // Independent of edge evaluator. These orders were also checked with a question-only reading.
 const allowed=[67,99,148].includes(c.n)?['1234']:[14,60].includes(c.n)?['1234','1324']:['1234','2134'];
 for(const answer of permutations([1,2,3,4])){
   const result=run(3,answer);
   assert.equal(result.ok,allowed.includes(answer.join('')));
   if(!result.ok)assert(result.lines.some(s=>s.startsWith('应先')));
 }
 assert.deepEqual(correct,[1,1,3,allowed.length]);
 orders+=correct[3];
 for(let i=0;i<4;i++)assert.equal(verdict(c,i,[]).ok,false);
 assert(!verdict(c,3,[1,2,2,4]).ok);
 assert(!verdict(c,0,['缺','是',null]).ok);
 assert(!verdict(c,2,[8]).ok);
 assert.throws(()=>verdict(c,4,['示例','文字']),/开放回答不自动评分/);
}
assert.equal(combos,670);
assert.equal(orders,17);
const log={revision,rows:ids.map(id=>[id,...reviewLabels.map(()=>'待核对')])};
assert(validLog(log,ids,revision));
for(const mutate of [
  d=>d.revision='old',d=>d.rows.pop(),d=>d.rows[1]=d.rows[0],d=>d.rows[4].push('注入'),
  d=>d.rows[5][1]='签字通过',d=>d.rows[8]=null,d=>d.rows[9][0]='EPC999',d=>d.rows.reverse()
]){
  const data=structuredClone(log);mutate(data);
  assert(!validLog(data,ids,revision));
}
console.log(revision,combos,'combinations,',orders,'valid orders, 10 case references + log input guards OK');
