import { readyForB02, readyForB03, readyForB04 } from './curriculum/media.mjs';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const read = path => readFileSync(path, 'utf8').trim();
const checks = read('practice/checkpoints.txt').split('\n').map(line => line.split('|'));
const sources = JSON.parse(read('curriculum/sources.json'));
const cards = read('practice/contrasts.txt').split('\n');
const extensions = read('practice/extensions.txt').split('\n');
const revisions = JSON.parse(read('curriculum/revisions.json'));
const seminars=JSON.parse(read('seminar/cases.json'));
const alias64='第六课第一框暂用“树立法治观念”（聊城八上教研目录）。人教社修订解读写作“树立法治意识”。发布或录音前须复核所用印次的正式目录。';
const version = '统编六三制 · 人教社 · 依 2022 年课标修订';
const legacy = '统编六三制 · 人教社 · 2018 年 12 月第 1 版，2022 年 1 月第 5 次印刷（旧版过渡）';
const lessons = [], chapters = [];
const code = n => 'EPC'+String(n).padStart(3,'0');
const batch = n => 'B'+String(Math.ceil(n/5)).padStart(2,'0');
const groups = [
  [14,'健全人格与社会关系','14–15、34'], [20,'生命安全与健康','34–35'],
  [26,'人生观、劳动与责任','35、41'], [38,'青春、自我认同与情绪','34–35'],
  [44,'中华优秀传统文化','38'],[52,'法治教育与未成年人保护','35、37'],
  [58,'社会角色与媒介素养','34、37'], [63,'交往规范与公德','35'],
  [69,'依法办事、公平与正义','35–37'], [71,'亲社会行为与责任','34–35'],
  [77,'国家利益与安全','37'], [86,'宪法与基本权利义务','35–36'],
  [90,'国家政治制度','36'], [93,'国家制度与发展（延展）','36、41'],
  [105,'国家机关及权力约束','36'],[109,'法治思想与法治建设','35–36'],
  [115,'革命传统与党的领导','39–40'],[119,'新时代与指导思想','40–41'],
  [129,'发展格局与现代化建设','37、41'], [131,'民族团结与国家统一','36'],
  [133,'民族复兴与个人理想','41'], [141,'国际组织与人类命运共同体','37、41'],
  [147,'责任担当与生涯规划','14–15、41'], [150,'跨册综合实践（自编）','34–37、41']
];
// Source ranges are editorial pointers, not claims about the exact text of a textbook.
const evidence = [
  [1,2,'A'],[12,12,'14'],[16,16,'93'],[17,17,'94'],[18,18,'11 95'],[19,20,'84'],[29,29,'14 39'],[44,44,'38 14 1'],
  [45,45,'8 17 3 82'],[46,46,'44 14 3'],[47,49,'1'],[48,48,'38'],
  [50,52,'13 3 7'],[51,51,'44'],[52,52,'14'],[56,56,'86'],[58,58,'39 38'],
  [64,64,'1 38'],[65,65,'22'],[66,69,'12'],[67,67,'86'],[66,66,'44'],[72,73,'5'],[74,75,'10 16 81'],
  [76,77,'5 12'],[78,109,'12'],[78,78,'28'],[79,81,'41'],
  [84,84,'83'],[85,85,'38'],[86,86,'1 44 13 3'],[88,88,'21 79'],[90,90,'44'],
  [91,93,'26'],[95,97,'41'],[95,95,'78'],[98,98,'78'],[99,99,'77'],
  [102,105,'6'],[104,105,'27'],[106,109,'31 25 81'],[108,108,'23 41'],[109,109,'44'],
  [110,111,'29'],[110,133,'16'],[114,115,'12'],[115,115,'78'],[116,117,'33'],
  [118,119,'30 12'],[121,121,'79'],[124,124,'8'],[130,131,'12'],[130,130,'76'],[133,133,'86'],
  [134,147,'80 81'],[136,139,'32'],[148,150,'38 39 44 13']
];
// Any chapter item may be attempted from any of its lessons. Cite the item itself.
const checkSources = {
  9:'85',10:'84',14:'1 14',22:'3',23:'1',24:'13',28:'86',30:'22',31:'86',
  34:'1',35:'10',36:'5',37:'12',38:'12',39:'12',40:'12 38',41:'12 79',
  42:'26',43:'12 78',44:'12',45:'12',46:'12',47:'6 13',48:'27',49:'44',
  50:'41 23',51:'16',53:'12 23',54:'33',55:'12',57:'16',58:'16',59:'12',62:'32',68:'38 44'
};
const constitutional = [[78,78,'序言及第 62、64 条'],[79,81,'序言及第 5、27、64 条'],
  [82,86,'第 33–56 条'],[87,90,'序言及第 1–4、30、57、95、111–112 条'],
  [91,93,'第 6–7、11、15 条'],[94,95,'第 57–58、62、96、99、104、110 条'],
  [96,97,'第 79–81 条'],[98,99,'第 85、89、105、107、110 条'],
  [100,101,'第 62、67、86、93–94 条'],[102,103,'第 123–127、132 条'],[104,105,'第 128–140 条']];
const catalog = {
  七上:'七上 七上1 七上2 B',七下:'七下 七下1 七下2',八上:'八上 八上1 八上2 八上3 八上4',
  八下:'八下 八下1 八下2 八下3 C',九上:'九上 九上5 九上6 九上1 九上2 九上3 九上4',九下:'九下 九下1 D'
};
function material(n) {
  if(n>=148) return '匿名问卷、座位安排及异议记录，避免呈现可识别学生的信息';
  if(n>=134) return '对照两个主体的需求和证据，模拟材料必须标明虚构，旧版不替代新目录';
  if(n>=110) return '列资料出处与时间，区分目标、事实与判断，禁造史料、统计或引语';
  if(n>=78) return '用文字分栏列主体、职权和程序，标明规范名称与条次，不仿制公文印章';
  if(n>=72) return '仅用已公开的制度材料和虚构场景，避免敏感细节';
  if((n>=45&&n<=52)||n===64||n===65) return '匿名事实卡、法源与施行日，区分待核事实和判断，不替案件定性';
  if(n>=39&&n<=44) return '比较价值与行为，不给虚构人物安上真实名人身份';
  if((n>=15&&n<=20)||(n>=27&&n<=32)) return '只用文字讨论安全求助，不复演危险动作，不要求披露个人经历';
  return '并列展示两种选择及其理由，使用虚构角色，不引入真人隐私';
}
let book,unit,chapter,unitNo,chapterNo;
for(const line of read('curriculum/cases.txt').split('\n')){
  if(line.startsWith('# ')){ book=line.slice(2);unitNo=chapterNo=0;continue; }
  if(line.startsWith('@ ')){ unit=line.slice(2);unitNo++;continue; }
  if(line.startsWith('+ ')){
    const [prior,prompt,ok,bad,because]=checks[chapters.length];
    chapter={book,unit,unitNo,chapterNo:++chapterNo,name:line.slice(2),prior:+prior,
      prompt,ok,bad,because,refs:(checkSources[chapters.length+1]||'S').split(' '),
      start:lessons.length+1,count:0};
    chapters.push(chapter);
    continue;
  }
  const n=lessons.length+1;
  const fields=line.split('|');
  assert.equal(fields.length,10,'检查 '+n);
  const [focus,title,hook,rule,trap,scene,action,error,transfer,key]=fields;
  const [,theme,pages]=groups.find(([end])=>n<=end);
  const pre=chapter.count?n-1:chapter.prior;
  const laws=evidence.filter(([a,b])=>a<=n&&n<=b).flatMap(x=>x[2].split(' '));
  const seminar=seminars.find(s=>s.n===n);
  if(seminar)laws.push(...seminar.refs.map(([k])=>k));
  if(n===64)laws.push('C','91');
  if(n===48)laws.push('C','90');
  if(n===60||n===65||n===67)laws.push('C','91');
  if(n>=78&&n<=109)laws.push('92');
  const ext=extensions[n-1].split('|');
  assert.equal(ext.length,3,'追问字段 '+n);
  const [extId,probe,explanation]=ext;
  assert.equal(+extId,n,'追问顺序 '+n);
  const variant=cards[n-1].split('|');
  assert.equal(variant.length,9,'练习字段数 '+n);
  const [number,fact,assumption,inference,unsound,challenge,correct,mistake,why]=variant;
  assert.equal(Number(number),n,'练习顺序 '+n);
  assert(variant.every(v=>v.trim()===v&&v),'练习空字段 '+n);
  const updates=revisions.filter(([ids])=>ids.includes(n)).map(([,page,title,note,refs])=>({page,title,note,refs:refs.split(' ')}));
  const refs=[...new Set(['S','43','P',...updates.flatMap(item=>['R',...item.refs]),...(n>147?[]:catalog[book].split(' ')),...laws])];
  assert(refs.every(k=>sources[k]));
  const article=constitutional.find(([a,b])=>a<=n&&n<=b)?.[2];
  const map=n>147?'自编实践 · '+focus:`${book} · 第${unitNo}单元 ${unit} / 第${chapterNo}课 ${chapter.name} / ${focus}`;
  lessons.push({n,id:code(n),batch:batch(n),book,ch:chapters.length-1,pre,map,theme,pages,refs,
    alias:n===64?alias64:undefined,article,version:n>147?'跨册实践，非教材章节':n>133?legacy:version,material:material(n),
    focus,title,hook,rule,trap,scene,action,error,transfer,key,updates,
    card:{fact,assumption,inference,unsound,challenge,correct,mistake,why,probe,explanation}});
  chapter.count++;
}
assert.equal(lessons.length,150);
assert.equal(cards.length,lessons.length);
assert.equal(extensions.length,lessons.length);
assert.equal(chapters.length,checks.length);
const link=k=>`[${sources[k][0]}](${sources[k][1]})`;
const preTitle=l=>l.pre?`${code(l.pre)} ${lessons[l.pre-1].focus}`:'小学集体活动经验';
const preview=l=>l.n===150?'终课收束，回看阅读角项目并复盘，无虚构下集':
  `${code(l.n+1)}《${lessons[l.n].title}》——${lessons[l.n].hook}`;
// Tie exported teacher checks to the exact tasks, references and decision rules.
const seminarData={lessons:lessons.filter(x=>seminars.some(c=>c.n===x.n)),sources,seminars};
const seminarRevision='D3-'+createHash('sha256').update(JSON.stringify(seminarData))
  .update(read('seminar/logic.js')).update(read('interactive/exercises.js')).digest('hex').slice(0,12);
const artifacts = new Map();
const policy="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'none'; form-action 'none'; base-uri 'none'";
const standalone=read('seminar.html')
  .replace('<body>','<body class="standalone">')
  .replace('<title>',`<meta http-equiv="Content-Security-Policy" content="${policy}">\n  <title>`)
  .replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,path)=>'<style>'+read(path)+'</style>')
  .replace(/<script src="([^"]+)"><\/script>/g,(_,path)=>{
    const script=path==='interactive/course.js'
      ?'window.CIVICS = '+JSON.stringify({...seminarData,seminarRevision}).replaceAll('<','\\u003c')+';'
      :read(path);
    assert(!/<\/script/i.test(script),'Unexpected script terminator');
    return '<script>'+script+'</script>';
  });
artifacts.set('offline/civics-seminar.html',standalone+'\n');
artifacts.set('interactive/course.js','// Generated by node build.mjs. Do not edit.\nwindow.CIVICS = '+
 JSON.stringify({lessons,chapters,sources,seminars,seminarRevision},null,1)+';\n');
const review=JSON.parse(read('curriculum/B01-review-v2.json'));
const firstBatch=review.episodes;
assert.equal(firstBatch.length,5);
assert(readyForB02(firstBatch));
const review2=JSON.parse(read('curriculum/B02-review-v2.json'));
const secondBatch=review2.episodes;
assert.equal(secondBatch.length,5);
assert(readyForB03(secondBatch));
const review3=JSON.parse(read('curriculum/B03-review-v2.json'));
const thirdBatch=review3.episodes;
assert.equal(thirdBatch.length,5);
const canOfferB04=readyForB04(thirdBatch);
const reviewed=[...firstBatch,...secondBatch,...thirdBatch];
const reviewByBatch = {B01:review,B02:review2,B03:review3};
const reportByBatch = {B01:'B01-MEDIA-V2',B02:'B02-MEDIA-V2',B03:'B03-MEDIA-V2'};
for(const [i,x] of reviewed.entries()){
  assert.equal(x.id,lessons[i].id);
  assert(x.pause>0&&x.pause+5<x.audio);
  assert(['pass','revise'].includes(x.status));
  assert(['首版','沿用首版','返修版'].includes(x.source));
  if(x.status==='pass'){
    assert(/^[0-9a-f]{64}$/.test(x.sha256));
    assert(x.video&&x.captions&&x.panels&&Math.abs(x.video-x.audio)<.05);
  }else assert(!x.video&&!x.captions&&!x.panels&&!x.sha256);
}
const stamp=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+(t%60).toFixed(2).padStart(5,'0');
const state=x=>x.status==='pass'?x.source+'已归档':'待返修复听，未制片';
const index=['# 道德与法治任务树','',
 '每行是一项原创课时任务，前置用于建议复习，非强制锁课。课程名右侧是可点击的本地入口，批号链接到资料包。页面经静态服务器访问，GitHub 文件预览不执行互动。','',
 '全表统一进度：映射、案例、诊断、互动、变式、章测与资料卡已编写。逐条课标修订差异、教材逐页复校、逐题教师审定未完成。[B01](../B01-MEDIA-V2.md)、[B02](../B02-MEDIA-V2.md) 和 [B03](../B03-MEDIA-V2.md) 按课记录复听与归档结果。其余批次尚无已核媒体。九下只作旧版过渡。','',
 '课标栏为教学关联，页码属 2022 原件。参见 [来源及冲突](../SOURCES.md) 与各批资料链接。',''];
for(let page=0;page<30;page++){
  const items=lessons.slice(page*5,page*5+5);
  const id=items[0].batch;
  const pack=[`# 道德与法治 ${id} · ${items[0].id}–${items.at(-1).id}`,'',
  '备课资料，非逐字稿。前批五课全部交付 Google Drive 并独立复听合格后方可由总调度启动。请 Gemini 用 @oral-script-anti-hedge 分课写原创中文口播，每课从核心疑问开始，让学生先判断，解释选择及边界，最后使用下列真实预告。审稿后只用 Gemini TTS 制作纯人声，不加 BGM。不得念出处、编号和编辑备注。逐句复听多音字、专名、漏增字、断句及预告，错处返修重听。','',
  '统编六三制，以下案例均虚构，答案为有依据的示例，允许其他合理做法。课标页码对应教育部 2022 原件，2025 年修订提示依据二手对照资料，仅用于教研复核，页码指该对照材料，发布前须对照修订原件。教材仅作章框定位，不声称逐页审校。法律按中国内地 2026-12-31 核对快照处理，发布前复核适用规则，不给个案定罪。若需配图，只能用真实生图模型并另行校验标注。',''];
  if(items.some(x=>x.n>=134&&x.n<=147))pack.push('**暂停送配**。九下按旧版过渡，待核正式修订目录。跨册预告不得声称已对齐九下新版。','');
  for(const l of items){
    if(l.n===1||lessons[l.n-2].book!==l.book||l.n===148)index.push(`## ${l.n===148?'自编实践':l.book+' · '+l.version}`,'',
      '| 任务 | 批次 | 单元、课与框 | 前置 | 课标关联 |','|---|---|---|---|---|');
    const receipt=reviewed[l.n-1];
    const phase=receipt?` · [${state(receipt)}](../${reportByBatch[l.batch]}.md)`:'';
    index.push(`| [${l.id} ${l.title}](../index.html#${l.id}) | [${id}](../briefs/${id}.md)${phase} | ${l.map} | ${preTitle(l)} | ${l.theme} · ${l.pages} |`);
    pack.push(`## ${l.id} ${l.title}`,'',`**${l.hook}**`,'',
      `- ${l.version}。${l.map}。前置为 ${preTitle(l)}。`,
      `- 第四学段 · ${l.theme}（${l.pages} 页）。${l.article?'宪法定位 '+l.article+'。':''}证据号 ${l.refs.join('、')}。`,
      `- 讲解重点：${l.rule}。要辨析的误解为“${l.trap}”。`,
      ...(l.alias?['- 核版提醒　'+l.alias]:[]),
      ...l.updates.map(u=>`- 修订线索 · ${u.title}（对照材料第 ${u.page} 页）。${u.note}`),
      `- 例题：${l.scene}。比较“${l.action}”和“${l.error}”。前者较恰当，理由联系上述原则。`,
      `- 变式辨析　${l.card.challenge} 参考选项“${l.card.correct}”。理由为${l.card.why}。`,
      `- 原创新题：${l.transfer} 参考判断：${l.key}。`,
      `- 延伸追问　${l.card.probe} 参考论证　${l.card.explanation}。`,
      ...(seminars.some(s=>s.n===l.n)?[`- [配套案例研讨](../seminar.html#${l.id})含多种可行路径与可变条件。`]:[]),
      `- 制作素材：${l.material}。复听时特别核对“${l.focus}”。`,
      `- ${preview(l)}`,'');
  }
  pack.push('## 依据索引','',...[...new Set(items.flatMap(x=>x.refs))].map(k=>`- ${k} · ${link(k)}`));
  if(page)artifacts.set('briefs/'+id+'.md',pack.join('\n')+'\n');
}
artifacts.set('curriculum/TREE.md',index.join('\n').replace(/\n## /g,'\n\n## ')+'\n');
artifacts.set('curriculum/EVIDENCE.md',['# 核对资料链接','',
  '用于定位书目、概念、法源和版本。范围与缺口详见 [核对记录](../SOURCES.md)。','',
  ...Object.keys(sources).map(k=>`- ${k} · ${link(k)}`)].join('\n')+'\n');
const quote = s => '"' + String(s).replaceAll('"','""') + '"';
const production = [['课时','批号','批内顺序','标题','章节','前置','下一课','资料卡','数字练习','媒体准入','Gemini稿','Gemini TTS','Drive','复听人及日期','问题与时间点','重听结论','成片时间码','归档版本']];
for(const x of lessons) {
  const receipt=reviewed[x.n-1];
  const delivery=receipt?[state(receipt),receipt.source+'已收',receipt.source+'已收',receipt.driveVerified?(receipt.video?'配音与成片已回读':'配音已回读'):'待回读','独立 AI 复听 '+reviewByBatch[x.batch].date,receipt.note,
    receipt.status==='pass'?'本轮通过':'待新音重听',receipt.video?'00:00.00–'+stamp(receipt.video):'',receipt.video?'CIVICS-'+x.id+'-v1.0':'未归档']:
    [x.batch==='B04'&&canOfferB04?'资料已就绪，待总调度':x.batch==='B13'?'等前批复听与八上第六课核版':x.n>=131?'等前批复听与九下核版':'等前批复听合格',
    '未接收','未接收','待交付','未复听','','未验收','','未归档'];
  production.push([x.id,x.batch,(x.n-1)%5+1,x.title,x.map,preTitle(x),preview(x),'briefs/'+x.batch+'.md',
    '已编写，教师复核待办',...delivery]);
}
artifacts.set('curriculum/MEDIA-TEMPLATE.csv','\uFEFF'+production.map(row=>row.map(quote).join(',')).join('\n')+'\n');
for(const [path,contents] of artifacts) {
 if(process.argv.includes('--check')) assert.equal(read(path),contents.trim(),path+' 与源数据不符');
 else writeFileSync(path,contents);
}
console.log(lessons.length,'课时，',chapters.length,'章，',artifacts.size,'份生成物');
