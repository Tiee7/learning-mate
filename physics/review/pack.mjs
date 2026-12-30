// Build a self-contained read-only review copy. No student storage or network requests.
import {readFileSync,writeFileSync} from 'node:fs';
import {lessons,labels} from '../course.js';
import {questions,extras} from '../training.js';
import {scenarios} from '../transfer.js';
import {expected} from '../applied.js';

const read=name=>readFileSync(new URL(name+'.tsv',import.meta.url),'utf8').trimEnd().split('\n').map(s=>s.split('\t'));
const changes=read('changes'),letters=read('order');
const reviews=new Map(['early','middle','late'].flatMap(read).map(([id,ans,work],i)=>{
  const [key,letter,originalRight]=letters[i];
  if(id!==key||ans!==letter) throw new Error('Review discrepancy at '+key);
  return [id,{ans,work,originalRight}];
}));
const fields={question:'题干',right:'正确选项',wrong:'干扰项',reason:'解析'};
const rows=[...questions.values(),...extras].map(q=>{
  const l=lessons[q.source-1],p=scenarios.find(s=>s.key===q.scenario);
  // C22L0 is a prerequisite from chapter 18, but belongs with the chapter 22 diagnostic.
  const unit=Number(/^C(\d+)L/.exec(q.key)?.[1])||l.chapter;
  const changed=changes.filter(([id])=>id===q.key);
  const base=reviews.get(q.key);
  const info=[];
  if(base){
    const wrong=changed.find(row=>row[1]==='wrong')?.[2]??q.wrong;
    const [a,b]=base.ans==='A'?[base.originalRight,wrong]:[wrong,base.originalRight];
    info.push(['当前答案',q.right],['当前干扰项',q.wrong],['当前解析',q.reason]);
    if(changed.length) info.push(...changed.map(([,k,v])=>['原'+fields[k],v]));
    info.push(['原题盲选顺序','A　'+a+'　　B　'+b],['原题独立选择',base.ans+'　'+base.work]);
  } else {
    if(p) info.push(['任务背景',p.background],['模型边界',p.boundary]);
    if(q.type==='quantity'){
      info.push(['参考计算值',q.units.flatMap(([unit,m],i)=>m?[expected(q,i)+' '+unit]:[]).join(' 或 ')],
        ['不适用的单位',q.units.filter(row=>!row[1]).map(row=>row[0]).join('、')]);
      info.push(...q.errors.map(([num,text])=>['易错计算',num+' '+q.units[0][0]+'　'+text]));
    }
    if(q.type==='choice') info.push(['正确判断',q.options[0][0]],...q.options.slice(1).map(([a,b])=>['干扰项',a+'。'+b]));
    info.push(['验证依据',q.proof]);
  }
  const kind=p?'迁移':!base?'章测':changed.length?'已修订':'沿用';
  info.push(['关联课',l.code+'　'+l.title],['课标定位','2022 年版　'+l.standard],['本课边界',l.boundary]);
  return {key:q.key,unit,kind,question:q.question,info,context:p?.name??labels[unit-1]};
}).sort((a,b)=>a.unit-b.unit||a.key.localeCompare(b.key,'en',{numeric:true}));
if(rows.length!==746||reviews.size!==708) throw new Error('Check coverage before export');
const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" href="data:,"><title>物理 · 逐题复核册</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f1f5f5;color:#1b3745;font:16px/1.7 system-ui,sans-serif;overflow-wrap:anywhere}
main{max-width:950px;margin:auto;padding:18px}h1{font-size:26px;margin:0}p{margin:8px 0}
nav{position:sticky;top:0;background:#f1f5f5;padding:6px 0;display:flex;gap:6px;flex-wrap:wrap;align-items:center}
select,input{font:inherit;min-width:0;height:44px;border:1px solid #aecac7;border-radius:7px;padding:6px;background:#fff;color:inherit}
input{flex:1 1 165px}select{max-width:60%}output{color:#05655c;font-weight:600;margin-left:auto}
details{border:1px solid #d0dedf;border-radius:12px;background:white;padding:12px 15px;margin:10px 0}
summary{cursor:pointer}summary span{color:#02695d;font-size:14px;font-weight:650}summary strong{display:block;margin-top:5px}
dl{display:grid;grid-template-columns:130px 1fr;margin-bottom:2px}
dt,dd{padding:7px 0;border-top:1px solid #ebefef;margin:0}dt{color:#09685e}
@media(max-width:520px){main{padding:12px}details{padding:12px}dl{display:block}dt{padding-bottom:0}dd{padding-top:0;border:0}}
@media print{nav{display:none}details{break-inside:avoid}}
</style>
<main>
<h1>物理 · 逐题复核册</h1>
<p>人教版六三制 · 2022 年版课标关联。2025 修订全文、学校印次及教师审定待核。</p>
<p>708 道原题有分组 AI 盲选记录，其中 69 道随后修订。原始选项随盲选顺序展示，学生页会重新排列。另有 23 道计算章测和 15 道综合实验任务，采用计算或模型验证。所有题目均待真人验收。</p>
<nav><input type="search" aria-label="题号或关键词" placeholder="题号、题干或解析"><select aria-label="单元"><option value="">全部单元</option></select>
<select aria-label="复核类别"><option value="">全部类别</option><option>已修订</option><option>沿用</option><option>章测</option><option>迁移</option></select><output></output></nav>
<section></section></main>
<script>
const rows=${JSON.stringify(rows).replaceAll('<','\\u003c')},units=${JSON.stringify(labels)};
const [unit,kind]=document.querySelectorAll('select'),query=document.querySelector('input');
units.forEach((u,i)=>unit.add(new Option((i+1)+' '+u,i+1)));
function node(tag,txt){
  const box=document.createElement(tag);box.textContent=txt;return box;
}
const container=document.querySelector('section');
const entries=rows.map(r=>{
  const card=document.createElement('details'),s=document.createElement('summary');
  s.append(node('span',r.key+'　'+r.context+' · '+r.kind),node('strong',r.question));
  card.append(s);
  card.ontoggle=()=>{
    if(!card.open||card.children.length>1)return;
    const list=document.createElement('dl');
    r.info.forEach(([title,text])=>list.append(node('dt',title),node('dd',text)));
    card.append(list);
  };
  container.append(card);
  return {card,r,text:[r.key,r.question,r.context,...r.info.flat()].join(' ').toLowerCase()};
});
function show(){
  let count=0;
  const term=query.value.toLowerCase().trim();
  for(const {card,r,text} of entries){
    card.hidden=!!((unit.value&&r.unit!==+unit.value)||(kind.value&&kind.value!==r.kind)||!text.includes(term));
    if(!card.hidden) count++;
  }
  document.querySelector('output').textContent=count+' / '+rows.length+' 题';
}
query.oninput=unit.onchange=kind.onchange=show;show();
</script></html>`;
const path=process.argv[2]||'physics-review.html';
if(!path.endsWith('.html'))throw new Error('Choose an HTML file name');
writeFileSync(path,html,{flag:'wx'});
console.log(path);
