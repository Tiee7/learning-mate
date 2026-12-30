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
assert.equal(scope.window.civicsLabs.size,6);
let combos=0;
for(const [n,lab] of scope.window.civicsLabs){
 function visit(indices){
   if(indices.length===lab.fields.length){
     const text=lab.result(indices,indices.map((v,i)=>lab.fields[i][1][v]));
     assert(text&&!/undefined|NaN/.test(text),n);
     if(n===80)assert.equal(text.includes('达到表决门槛'),lab.fields[1][1][indices[1]]>=200);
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
for(const file of ['README.md','SOURCES.md','QA.md','curriculum/TREE.md','curriculum/EVIDENCE.md',...packs.map(name=>'briefs/'+name)]){
  for(const [,href] of read(file).matchAll(/\]\(([^)]+)\)/g)){
    if(href.startsWith('https://')||href.startsWith('http://127.0.0.1:'))continue;
    const url=new URL(href,new URL('../'+file,import.meta.url));
    if(href.endsWith('/'))readdirSync(url);
    else readFileSync(url);
  }
}
console.log('Media handoff rows and local documentation paths OK');
