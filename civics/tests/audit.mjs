import { readyForB02, readyForB03, readyForB04 } from '../curriculum/media.mjs';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {runInNewContext} from 'node:vm';
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const read=p=>readFileSync(p,'utf8');
const scope={window:{}};
runInNewContext(read('interactive/course.js'),scope);
runInNewContext(read('interactive/labs.js'),scope);
const {lessons:all,chapters:chap,sources}=scope.window.CIVICS;
assert.equal(all.length,150);
assert.equal(chap.length,68);
assert.equal(new Set(chap.map(c=>c.prompt)).size,68);
for(const f of ['title','id','hook','scene','transfer']){
  assert.equal(new Set(all.map(x=>x[f])).size,150,f);
}
for(const [book,count,num] of [['七上',26,13],['七下',26,11],['八上',25,12],['八下',32,14],['九上',24,10],['九下',14,7]]){
  assert.equal(all.filter(x=>x.book===book&&x.n<=147).length,count,book);
  assert.equal(chap.filter(c=>c.book===book&&c.start<=147).length,num);
}
for(const [key,[name,url]] of Object.entries(sources)){
  assert(name.length>3,key);
  assert.equal(new URL(url).protocol,'https:',key);
}
for(const c of chap){
  assert(c.prior<c.start&&c.prior>=0);
  assert(c.count>=2);
  assert(c.refs.length&&c.refs.every(k=>sources[k]));
  assert(c.ok&&c.bad&&c.ok!==c.bad&&c.because);
  assert.equal(all.filter(x=>chap[x.ch]===c).length,c.count);
}
const tree=read('curriculum/TREE.md');
const packs=readdirSync('briefs').filter(path=>/^B\d\d\.md$/.test(path));
assert.equal(packs.length,30);
for(const name of packs){
 const pack=read('briefs/'+name);
 assert.equal(pack.match(/^## EPC\d{3} /gm)?.length,5,name);
 for(const token of ['@oral-script-anti-hedge','Gemini TTS','Google Drive','复听','BGM'])assert(pack.includes(token),name+token);
 if(+name.slice(1,3)>=27)assert(pack.includes('暂停送配'));
}
for(const [i,x] of all.entries()){
 assert.equal(x.n,i+1);
 assert.equal(x.id,'EPC'+String(i+1).padStart(3,'0'));
 assert.equal(x.batch,'B'+String(Math.floor(i/5)+1).padStart(2,'0'));
 assert(x.pre>=0&&x.pre<x.n);
 assert(x.n===1||x.pre>0);
 assert(x.hook.endsWith('？')&&x.transfer.endsWith('？'),x.id);
 assert(x.action!==x.error&&x.rule!==x.trap);
 for(const field of ['rule','scene','transfer','trap','key','action','error','material','theme','pages','version','map'])assert(x[field]?.length,x.id+field);
 assert(x.refs.every(k=>sources[k]));
 if(x.n>=134&&x.n<=147)assert(x.version.includes('旧版过渡'));
 if(x.n>=148)assert(x.map.includes('自编'));
 if(x.n>=78&&x.n<=105)assert(x.article&&x.refs.includes('12'));
 const pack=read('briefs/'+x.batch+'.md');
 const section=pack.split('## '+x.id+' ')[1].split('\n## ')[0];
 assert(section.includes(x.title)&&section.includes(x.focus),x.id);
 if(x.n<150)assert(section.includes(all[i+1].id+'《'+all[i+1].title+'》'),x.id);
 else assert(section.includes('终课收束'));
 assert(tree.includes('index.html#'+x.id));
}
assert.equal(all[128].focus,'推动高质量发展');
assert.equal(chap[all[128].ch].name,'实现高质量发展');
assert(all[123].refs.includes('8')&&all[123].key.includes('2026年8月15日'));
assert.equal(scope.window.civicsLabs.size,8);
let combos=0;
for(const [n,lab] of scope.window.civicsLabs){
 function visit(indices){
   if(indices.length===lab.fields.length){
     const text=lab.result(indices,indices.map((v,i)=>lab.fields[i][1][v]));
     assert(text&&!/undefined|NaN/.test(text),n);
     if(n===80)assert.equal(text.includes('达到表决门槛'),lab.fields[1][1][indices[1]]>=(indices[2]?151:200));
     if(n===104)assert.equal(text.includes('吻合'),indices[0]===indices[1]);
     if(n===45){
       assert.equal(text.includes('已施行'),indices[1]>=(indices[0]?4:1));
       assert.equal(text.includes('尚未公布'),indices[0]===1&&indices[1]<2);
     }
     combos++;
     return;
   }
   lab.fields[indices.length][1].forEach((v,i)=>visit([...indices,i]));
 }
 visit([]);
}
console.log('150 nodes, 68 checks, 30 packs, '+Object.keys(sources).length+' source pointers, '+combos+' simulation states OK');
const rows=read('curriculum/MEDIA-TEMPLATE.csv').trim().split('\n');
assert.equal(rows.length,151);
for(const x of all)assert(rows[x.n].startsWith('"'+x.id+'","'+x.batch+'"'));
for(const file of ['README.md','SOURCES.md','QA.md','B01-MEDIA.md','B01-MEDIA-V2.md','B02-MEDIA.md','B02-MEDIA-V2.md','B03-HANDOFF.md','B03-MEDIA.md','B03-MEDIA-V2.md','B04-HANDOFF.md','SEMINAR.md','REVIEW.md','curriculum/TREE.md','curriculum/EVIDENCE.md',...packs.map(name=>'briefs/'+name)]){
  for(const [,href] of read(file).matchAll(/\]\(([^)]+)\)/g)){
    if(href.startsWith('https://')||href.startsWith('http://127.0.0.1:'))continue;
    const url=new URL(href,new URL('../'+file,import.meta.url));
    if(href.endsWith('/'))readdirSync(url);
    else readFileSync(url);
  }
}
console.log('Media handoff rows and local documentation paths OK');

runInNewContext(read('interactive/exercises.js'),scope);
const {task,writing,validPair,shuffle,sample}=scope.window.civicsPractice;
const challenges=new Set();
const probes=new Set();
const prompts=new Set(chap.map(x=>x.prompt));
for(const x of all){
  const c=x.card;
  assert.equal(Object.keys(c).length,10,x.id);
  for(const [name,value] of Object.entries(c)){
    assert(value.length>=3&&!/[<>]/.test(value),x.id+' '+name);
  }
  assert(c.challenge.endsWith('？')&&c.probe.endsWith('？'),x.id);
  challenges.add(c.challenge);
  probes.add(c.probe);
  for(const p of [x.transfer,c.challenge,c.probe]){
    assert(!prompts.has(p),'跨题重复 '+x.id+' '+p);
    prompts.add(p);
  }
  for(const [i,[ok,bad]] of [[c.fact,c.assumption],[c.inference,c.unsound],[c.correct,c.mistake]].entries()){
    const q=task(x,i);
    assert.equal(q.options[0],ok);
    assert.equal(q.options[1],bad);
    assert.notEqual(ok,bad);
    assert(q.why.length>8);
    assert(![x.scene,x.action,x.rule,x.trap].includes(ok),x.id+' 重复案例提示 '+ok);
  }
  assert.equal(task(x,2).title,c.challenge);
  assert(writing(x,3).title.includes(x.trap));
  assert(writing(x,3).model.includes(c.fact));
  assert(writing(x,4).model.includes(c.explanation));
  assert(writing(x,4).support.includes(c.probe));
  assert.equal(writing(x,4).title,x.transfer);
  if(x.n>5){
    const pack=read('briefs/'+x.batch+'.md');
    for(const field of [c.challenge,c.correct,c.why,c.probe,c.explanation])assert(pack.includes(field),x.id+' 资料卡缺变式');
  }
  for(const u of x.updates){
    assert(x.refs.includes('R')&&u.refs.every(k=>x.refs.includes(k)));
    assert(u.title&&u.page&&u.note);
  }
}
assert.equal(challenges.size,150);
assert.equal(probes.size,150);
assert.equal(all.filter(x=>x.updates.length>0).length,22);
assert.equal(new Set(all.flatMap(x=>x.updates.map(u=>u.title))).size,9);
assert.equal(validPair('重复填写两个一样的答复','重复填写两个一样的答复。'),false);
assert.equal(validPair('太短','文字写够了但另一项还没有'),false);
assert.equal(validPair('参考原材料中的具体事实','用一个反例解释其限定范围'),true);
assert.equal(shuffle([0,1],()=>0)[0],1);
assert.equal(shuffle([0,1],()=>.999)[0],0);
for(const [name,count] of Object.entries({main:133,七上:26,七下:26,八上:25,八下:32,九上:24,九下:14,project:3})){
  const draw=sample(all,name,1000);
  assert.equal(draw.length,count);
  assert.equal(new Set(draw.map(o=>o.x.id)).size,count);
  for(const {x,order} of draw){
    assert(order.includes(0)&&order.includes(1));
    assert(name==='main'?x.n<=133:name==='project'?x.n>=148:x.book===name&&x.n<148);
  }
}
const expect=(n,source,fragments)=>{
  const x=all[n-1];
  assert(x.refs.includes(source),x.id+' missing '+source);
  for(const str of fragments)assert(JSON.stringify(x).includes(str),x.id+' missing '+str);
};
expect(45,'8',['1242','8月14日','15日起施行']);
expect(48,'1',['法定例外','授权']);
expect(51,'44',['行政罚款','附加刑']);
expect(80,'12',['全体','三分之二以上','151票']);
expect(89,'12',['第112条','自治机关']);
expect(98,'78',['财政部门']);
expect(99,'77',['第23条','当场','先申请行政复议']);
expect(102,'12',['125、132','监督关系']);
expect(103,'6',['人民检察院','审查起诉']);
expect(104,'27',['176条','起诉决定','依法判决']);
expect(108,'41',['仅在甲地','为期一年']);
expect(124,'8',['环境保护法同时废止']);
expect(128,'74',['全面从严治党']);
for(const x of all.slice(133,147))assert(x.refs.includes('80')&&x.refs.includes('81'));
for(const [label,pairs] of [
 ['情境',all.map(x=>[x.action,x.error])],['事实',all.map(x=>[x.card.fact,x.card.assumption])],
 ['推断',all.map(x=>[x.card.inference,x.card.unsound])],['变式',all.map(x=>[x.card.correct,x.card.mistake])],
 ['章测',chap.map(c=>[c.ok,c.bad])]
]){
 const longer=pairs.filter(([a,b])=>a.length>b.length).length;
 const shorter=pairs.filter(([a,b])=>a.length<b.length).length;
 assert(Math.max(longer,shorter)<pairs.length*.60,label+' 需复核选项长度偏差');
 console.log(label,'正确项较长 / 等长 / 较短',longer,pairs.length-longer-shorter,shorter);
}
console.log('450 choices, 300 written tasks, 150 follow-ups, 8 blind pools, 9 revision topics and legal regression checks OK');

const old=JSON.parse(read('curriculum/B01-review.json'));
const review=JSON.parse(read('curriculum/B01-review-v2.json'));
const media=read('B01-MEDIA-V2.md');
const prior=read('B01-MEDIA.md');
assert(prior.includes(old.revision));
assert.equal(review.previous,old.revision);
assert.equal(review.episodes.length,5);
assert(!media.includes('drive.google.com'));
const digests=new Set();
for(const [i,e] of review.episodes.entries()){
 const id='CIVICS-'+e.id;
 const reuse=old.episodes[i].status==='pass';
 assert.equal(old.episodes[i].id,e.id);
 assert.equal(prior.includes(id+'-v1.0.mp4'),reuse);
 assert.equal(e.source,reuse?'沿用首版':'返修版');
 if(reuse)for(const key of ['audio','pause','video','captions','panels'])assert.equal(e[key],old.episodes[i][key]);
 assert.equal(e.status,'pass');
 assert.equal(e.driveVerified,true);
 assert.match(e.sha256,/^[0-9a-f]{64}$/);
 digests.add(e.sha256);
 assert(media.includes(`/blob/${review.revision}/civics/episodes/${id}/${id}-v1.0.mp4`));
 assert(media.includes(`${e.pause.toFixed(2)}–${(e.pause+5).toFixed(2)} | ${e.panels} / ${e.captions}`));
 for(const term of [id+'-v1.0',e.source+'已归档','本轮通过','配音与成片已回读'])assert(rows[i+1].includes(term));
}
assert.equal(digests.size,5);
assert(readyForB02(review.episodes));
assert(!readyForB02(review.episodes.slice(0,4)));
assert(!readyForB02(old.episodes));
for(const i of review.episodes.keys()){
 for(const change of [{status:'revise'},{driveVerified:false},{driveVerified:'true'},
                       {id:review.episodes[(i+1)%5].id}]){
   const trial=structuredClone(review.episodes);
   Object.assign(trial[i],change);
   assert(!readyForB02(trial));
 }
}
const first2=JSON.parse(read('curriculum/B02-review.json'));
const review2=JSON.parse(read('curriculum/B02-review-v2.json'));
const entries=review2.episodes;
const round1=read('B02-MEDIA.md');
const media2=read('B02-MEDIA-V2.md');
assert(![round1,media2,JSON.stringify(review2)].some(t=>t.includes('drive.google.com')));
assert.match(review2.revision,/^[0-9a-f]{40}$/);
assert.equal(review2.previous,first2.revision);
assert.deepEqual(first2.episodes.map(e=>e.status),['revise','pass','pass','revise','revise']);
assert(!readyForB03(first2.episodes));
assert(readyForB03(entries));
for(const [i,e] of entries.entries()){
 const n=i+6;
 const id='CIVICS-'+e.id;
 const historical=first2.episodes[i];
 const reuse=historical.status==='pass';
 assert.equal(e.id,all[n-1].id);
 assert.equal(historical.id,e.id);
 assert.equal(e.source,reuse?'沿用首版':'返修版');
 assert.equal(e.driveVerified,true);
 assert.equal(e.status,'pass');
 assert.equal(round1.includes(`/blob/${first2.revision}/civics/episodes/${id}/${id}-v1.0.mp4`),reuse);
 assert(tree.split('\n').some(row=>row.includes('index.html#'+e.id)&&row.includes('../B02-MEDIA-V2.md')));
 assert(media2.includes(`${e.id}《${all[n-1].title}》 | ${e.source} | ${e.audio.toFixed(3)} / ${e.video.toFixed(2)} | ${e.pause.toFixed(3)}–${(e.pause+5).toFixed(3)} | ${e.panels} / ${e.captions} |`));
 assert(media2.includes(`/blob/${review2.revision}/civics/episodes/${id}/${id}-v1.0.mp4`));
 assert.match(e.sha256,/^[0-9a-f]{64}$/);
 digests.add(e.sha256);
 for(const term of [e.note,id+'-v1.0',e.source+'已归档','配音与成片已回读','本轮通过'])assert(rows[n].includes(term));
 if(reuse){
   for(const key of ['audio','pause','video','captions','panels','sha256','note'])assert.equal(e[key],historical[key]);
 }else{
   assert(!historical.video&&!historical.sha256);
   const repaired=e.note.split(' ')[0], original=historical.note.split(' ')[0];
   assert(round1.includes(original)&&media2.includes(original)&&media2.includes(repaired));
   assert.match(repaired,/^\d\d:\d\d\.\d\d–\d\d:\d\d\.\d\d$/);
   const [start,end]=repaired.split('–').map(t=>Number(t.slice(0,2))*60+Number(t.slice(3)));
   assert(start<end&&end<e.audio);
   assert(end<e.pause||start>e.pause+5);
   const delta=e.audio-historical.audio;
   assert(Math.abs(e.pause-historical.pause-(start<e.pause?delta:0))<.00001);
   assert(e.note.includes(({6:'做得是否到位',9:'语文老师',10:'同学之间'})[n]));
 }
}
assert.equal(digests.size,10);
assert(!readyForB03(review.episodes));
assert(!readyForB02(entries));
assert(!readyForB03(entries.slice(1)));
assert(!readyForB03([...entries,entries[0]]));
assert(!readyForB03([...entries].reverse()));
for(const i of entries.keys()){
 for(const change of [{status:'revise'},{driveVerified:false},{driveVerified:'true'},
                       {id:entries[(i+1)%5].id}]){
   const trial=structuredClone(entries);
   Object.assign(trial[i],change);
   assert(!readyForB03(trial));
 }
}
const dispatch=read('B03-HANDOFF.md');
const receipt3=JSON.parse(read('curriculum/B03-review.json'));
const third=receipt3.episodes;
const media3=read('B03-MEDIA.md');
const supplement=read('B04-HANDOFF.md');
assert(![dispatch,media3,supplement,JSON.stringify(receipt3)].some(t=>t.includes('drive.google.com')));
assert.match(receipt3.revision,/^[a-f0-9]{40}$/);
assert.deepEqual(third.map(e=>e.status),['pass','pass','pass','revise','pass']);
const clock=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+(t%60).toFixed(3).padStart(6,'0');
for(const [i,e] of third.entries()){
 const n=i+11,x=all[n-1],id='CIVICS-'+e.id;
 assert.equal(e.id,x.id);
 assert(dispatch.includes(x.id+' '+x.title));
 assert.equal(e.source,'首版');
 assert.equal(e.driveVerified,true);
 assert(e.pause>0&&e.pause+5<e.audio);
 const ok=e.status==='pass';
 assert(media3.includes(`${e.id}《${x.title}》 | ${ok?'通过':'返修'} | ${e.audio.toFixed(3)} / ${ok?e.video.toFixed(2):'—'} | ${clock(e.pause)}–${clock(e.pause+5)} |`));
 assert(media3.includes(e.note));
 const url=`/blob/${receipt3.revision}/civics/episodes/${id}/`;
 for(const path of [id+'-v1.0.mp4','subtitles-v1.0.srt','acceptance-v1.0.md']){
   assert.equal(media3.includes(url+path),ok);
 }
 if(ok){
   assert(Math.abs(e.video-e.audio)<.041);
   assert(media3.includes(`| ${e.panels} / ${e.captions} | [成片](`));
   assert.match(e.sha256,/^[0-9a-f]{64}$/);
   digests.add(e.sha256);
 }else{
   assert(!e.sha256&&!e.video&&!e.panels&&!e.captions);
   assert(e.note.startsWith('02:42.77–02:46.41')&&e.note.includes('大家都会服气'));
   assert(e.pause+5<162.77&&166.41<e.audio);
 }
}
assert.equal(digests.size,14);
for(const n of [11,16])assert(dispatch.includes(all[n-1].hook));
assert(!readyForB04(third));
assert(!readyForB04(entries));
assert(!readyForB03(third));
const revised3=JSON.parse(read('curriculum/B03-review-v2.json'));
const media3v2=read('B03-MEDIA-V2.md');
assert(![JSON.stringify(revised3),media3v2].some(t=>t.includes('drive.google.com')));
assert.match(revised3.revision,/^[a-f0-9]{40}$/);
assert.equal(revised3.previous,receipt3.revision);
assert.notEqual(revised3.revision,revised3.previous);
assert(readyForB04(revised3.episodes));
for(const [i,e] of revised3.episodes.entries()){
 const n=i+11,x=all[n-1],id='CIVICS-'+e.id;
 const prior3=third[i],reuse=prior3.status==='pass';
 assert.equal(e.id,x.id);
 assert.equal(e.source,reuse?'沿用首版':'返修版');
 assert(e.driveVerified===true&&e.status==='pass');
 assert(e.pause>0&&e.pause+5<e.audio&&Math.abs(e.audio-e.video)<.041);
 assert.match(e.sha256,/^[a-f0-9]{64}$/);
 assert(media3v2.includes(`${e.id}《${x.title}》 | ${e.source} | ${e.audio.toFixed(3)} / ${e.video.toFixed(2)} | ${e.pause.toFixed(3)}–${(e.pause+5).toFixed(3)} | ${e.panels} / ${e.captions} |`));
 for(const path of [id+'-v1.0.mp4','subtitles-v1.0.srt','acceptance-v1.0.md']){
   assert(media3v2.includes(`/blob/${revised3.revision}/civics/episodes/${id}/${path}`));
 }
 const state=e.source+'已归档';
 assert(tree.split('\n').some(line=>line.includes('index.html#'+e.id)&&line.includes('['+state+'](../B03-MEDIA-V2.md)')));
 for(const term of [id+'-v1.0','配音与成片已回读','本轮通过',state,e.note])assert(rows[n].includes(term));
 if(reuse){
   assert.deepEqual(e,{...prior3,source:'沿用首版'});
   assert(digests.has(e.sha256));
 }else{
   assert.equal(e.id,'EPC014');
   assert(!digests.has(e.sha256));
   assert.equal(e.pause,prior3.pause);
   assert.equal(Math.round((e.audio-prior3.audio)*1000),3358);
   assert(e.note.startsWith('02:42.767–02:50.102')&&e.note.includes('继续协商'));
   assert(e.pause+5<162.767&&170.102<e.audio);
   assert(media3v2.includes(e.note)&&media3v2.includes('02:42.77–02:46.41'));
   digests.add(e.sha256);
 }
}
assert.equal(digests.size,15);
const approved=revised3.episodes;

for(const bad of [null,[],approved.slice(1),[...approved,approved[0]],[...approved].reverse()]){
 assert(!readyForB04(bad));
}
for(const [i,e] of approved.entries()){
 for(const change of [{status:'revise'},{driveVerified:false},{driveVerified:'true'},{id:approved[(i+1)%5].id}]){
   const trial=structuredClone(approved);
   Object.assign(trial[i],change);
   assert(!readyForB04(trial));
 }
}
for(let n=16;n<=20;n++){
 const x=all[n-1];
 assert(supplement.includes(x.id+' '+x.title)&&supplement.includes(x.hook));
 assert(rows[n].includes('资料已就绪，待总调度')&&rows[n].includes('未接收')&&rows[n].includes('未复听'));
}
for(let n=21;n<=150;n++)assert(!rows[n].includes('资料已就绪，待总调度'));
assert(supplement.includes('EPC021《'+all[20].title+'》“'+all[20].hook+'”'));
for(const [n,k] of [[16,'93'],[17,'94'],[18,'95']]){
 assert(all[n-1].refs.includes(k));
 assert(supplement.includes(sources[k][1])&&read('briefs/B04.md').includes(sources[k][1]));
}
for(const n of [17,18]){
 const x=all[n-1];
 assert(!x.refs.includes('85')&&chap[x.ch].refs.includes('85')&&chap[x.ch].prompt.includes('电线'));
}
assert(all[17].refs.includes('11'));
console.log('15 unique films, EPC014 repair and four preserved films, B04 handoff only, safety references and previews OK');
