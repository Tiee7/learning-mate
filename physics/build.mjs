import {lessons,chapters,books,code,batchCode} from './course.js';
import {reportFor,practical} from './practical.js';
import {authority,editions,editionIds} from './sources.js';
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const check = process.argv.includes('--check');
const base = fileURLToPath(new URL('.', import.meta.url));
function emit(path, lines) {
  const data = lines.join('\n').trimEnd()+'\n';
  if (check) {
    if (data !== readFileSync(base+path,'utf8')) throw new Error('Run npm run build to update '+path);
  } else writeFileSync(base+path,data);
}

const next = l=> lessons[l.id] ? '**下节 '+code(l.id+1)+'　'+lessons[l.id].title+'**　'+lessons[l.id].question
    : '**课程收束**　没有下一节。请核对三次综合实验的数据、误差与改进理由，回到错题再测。';
const pre = l=>l.prereqs.length?l.prereqs.map(n=>code(n)+' '+lessons[n-1].title).join('、'):'小数运算与单位换算';
const series = [
  '# 物理任务树 · 课程与制作顺序','',
  '六三制。七上、七下无本套独立物理册，不虚设章节。先修准备为小数运算、比与单位换算、读取坐标。八上 28 节，八下 24 节，九全 40 节，另有 3 节原创综合复习。章节点按实册，编号与批次为本项目约定。九全不预设学期断点。','',
  '每行关联的备课包列出问题、边界、原创新题与解、素材要求及预告。第 1 批另有独立手编算例。每章在数字教材中设前测、模型、变式和通关。详细交付及未完成状态见 [项目索引](README.md) 和 [核验表](EVIDENCE.md)。','',
  '八上 28 课原 ZIP 已对齐文件与章节。B01–B04 共 20 课已实听通过并制片，EP04 采用 v3，其余沿用 v2。八上其余 8 课原音已实听，均有待修或待核位置，详见[听审状态](production/STATUS.md)。不重复配音。','',
  '| 批次 | 范围 | 任务 | 口播、TTS、Drive、独立复听、成片 |','|---|---|---|---|'
];
for (let i=0;i<lessons.length;i+=5) {
  const slot = batchCode(i/5+1);
  const part = lessons.slice(i,i+5);
  const used = [...new Set(part.flatMap(l=>editionIds(l.book)))];
  series.push('| ['+slot+'](batches/'+slot+'.md) | '+part[0].code+'–'+part.at(-1).code+' | '+part.map(l=>l.title).join(' / ')+' | '+(i===0?'[五课均通过并完成无配乐制片](production/EP04-v3.md)':i===5?'[五课通过，22 项复核与无配乐成片](production/B02-v2.md)':i===10?'[五课通过，21 项复核与无配乐成片](production/B03-v2.md)':i===15?'[五课通过，19 项复核与无配乐成片](production/B04-v2.md)':i<28?'['+(i===25?'八上三课暂缓，八下两课待核':'五课均已实听，暂缓')+'](production/remaining/'+slot+'.md)':'均待核验，须前批全通过')+' |');
  if (!i) continue;
  const files = [
    '# 物理 '+slot+' · '+part[0].code+'–'+part.at(-1).code+'｜Gemini 备课资料','',
    ...(i<=15?['**本批已验收**　[五课 v2 无配乐成片与复听记录](../production/'+slot+'-v2.md)。以下为原备课包，保留学科资料，不再重复送配。','']:i<28?['**八上优先校核原件**　八上 28 课 ZIP 已按题名、章节和音频文件名匹配，前四批 20 课通过，后续暂缓，B05 未开启。其余 8 课已独立实听，各有待修或待核位置。[逐课返修单](../production/remaining/'+slot+'.md)列出时间码。禁止重复配音。B06 还含 EPP029–030，保持原批次核验顺序。','']:[]),
    '下列为原创学科资料。先按主题和编号查重，上一批五课独立听审全部合格才可启动。请 Gemini 使用 @oral-script-anti-hedge 写稿、Gemini TTS 配音，以每课疑问开头，按真实下节预告收束。提交 Google Drive，独立复听多音字、公式、单位、断句、漏读与口误，任一退回须重听。单课通过即可制作无 BGM 成片，整批全部通过后才开下一批。','',
    '情境为教学模拟，禁止当作实测发布。图像示意须用真实生图模型并校对，精确原理可用程序动态演示。热源、用电等环节不引导学生做危险操作。','',
    '## 版本与定位','',
    '[教育部通知]('+authority.moe+') · [2022 年版课标编号核对]('+authority.standard+') · [人教社新版说明]('+authority.pep+')。课标编号指相关条目，不等于达成证明。','',
    ...used.map(k=>'- ['+editions[k].label+']('+editions[k].source+') · [对照目录]('+editions[k].verify+')。'+editions[k].note),''
  ];
  for (const l of part) files.push('## '+l.code+'　'+l.title,'',
    '**核心疑问**　'+l.question,'',
    '- '+l.locator+'，相关课标 '+l.standard+'。前置为 '+pre(l)+'。',
    '- **讲解要点**　'+l.lesson,
    '- **易错边界**　'+l.boundary,
    '- **原创新题**　'+l.example+'　**解析**　'+l.solution,
    '- **追问**　'+l.check+'　答案为「'+l.right+'」，辨析干扰项「'+l.wrong+'」。',
    '- **素材**　'+l.materials+'。',
    '- '+next(l),'');
  emit('batches/'+slot+'.md',files);
}
for(const c of chapters){
  series.push('','## '+books[c.book]+' · '+(c.number<23?'第 '+c.number+' 章 ':'')+c.title,'',
    '| 顺序 | 定位 | 核心疑问 | 前置 | 2022 相关条目 | 备课及素材 | 下节 |','|---|---|---|---|---|---|---|');
  for(const l of c.lessons) series.push('| ['+l.code+' '+l.title+'](index.html#'+l.code+') | '+l.locator+' | '+l.question+' | '+(l.prereqs.map(code).join('、')||'小数、单位')+' | '+l.standard+' | ['+l.batch+'](batches/'+l.batch+'.md) | '+(lessons[l.id]?.code||'全程复盘')+' |');
}
emit('TREE.md',series);
const matrix=['# 2022 年版课标相关条目反查','',
  '数字为条目定位，关联既包括核心学习也包括拓展与准备活动。未把程序实验等同于实物实验，亦未将条目引用视作完全达标。新增修订和缺口见 [核验记录](EVIDENCE.md)。',''];
const tags = new Map();
for (const l of lessons) for (const t of l.standard.split(' ')) {
  if (!tags.has(t)) tags.set(t,[]);
  tags.get(t).push('['+l.code+' '+l.title+'](index.html#'+l.code+')');
}
for(const t of [...tags.keys()].sort((a,b)=>a.localeCompare(b,'en',{numeric:true}))) matrix.push('- '+t+'　'+tags.get(t).join('、'));
emit('STANDARDS.md',matrix);
const practicalPages=['# 实验记录与现场复核','',
  '以下为原创教师追问和预习提示。采用[2022 年版课标]('+authority.standard+')的条目编号，版本与适用范围见[核验记录](EVIDENCE.md)。9 项测量、12 项探究分别列出，均待真人现场验收。','',
  '学生先保留原始记录，再解释计算、对照和偏差来源。仿真数据单独标记，不能抄作实测。实物器材、操作条件和安全要求由学校教师确认。带电、加热、光源场景在本软件中仅供模拟。','',
  '建议教师按操作是否独立规范、原始数据能否复算、结论是否说明条件和误差三方面分别记录观察结果。出现缺项，保留原记录并写明复测安排。',''];
for (const [tag,[name,raw,probe,argument]] of Object.entries(practical)) {
  const pageLinks=lessons.filter(l=>reportFor(l).includes(tag)).map(l=>'['+l.code+' '+l.title+'](index.html#'+l.code+'/notes)');
  practicalPages.push('## '+tag+'　'+name,'',pageLinks.join(' · '),'',
    '- 记录　'+raw,'- 追问　'+probe,'- 解释　'+argument,'');
}
emit('PRACTICAL.md',practicalPages);
console.log(lessons.length+' tasks, '+chapters.length+' units, '+tags.size+' referenced standards.');
