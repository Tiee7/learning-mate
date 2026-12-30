import { writeFileSync } from 'node:fs';
import { root, read, Chinese, Study, extensions, writingGuides, passages } from './load.mjs';

const { units, books, skills, preview, requires } = Chinese;
const references = read('curriculum/SOURCES.md').split('\n').filter(line=>line.startsWith('|B'));
const standard = 'https://www.moe.gov.cn/srcsite/A26/s8001/202204/W020220420582344386456.pdf#page=21';
const compare = text => text.replace(/\[([^\]]+)\]/g,'**$1**');
const pre = q => requires(q).map(p=>p.code+' '+p.name).join('、') || '读懂简单问答';
const doc = (path, value) => {
  const output = value.trimEnd() + '\n';
  if (process.argv.includes('--check')) {
    if (read(path) !== output) throw Error('请更新 ' + path);
  } else writeFileSync(root + path,output);
};
const readings = [
  '# 单元精读与修改参考',
  '以下是独立编写的语境练习。报道、示例数字、文言故事和分行诗均为教学自拟，与教材篇目分开使用。短文中的编号是选取证据的段落或行号。优先找最直接的原句，欢迎在讨论中补其他解释和依据。答案供教师核对。'
];
const index = [
  '# 初中语文任务树 · 统编六三制',
  '按教学顺序编号，一单元一个五课批次。点批次可看每课的原创新题、答案、素材、前置、易错边界及相邻预告。预告从下一知识点自动读取，末课收束。B01 为首批定制资料，后续均为未放行的备课底稿。',
  '覆盖 6 册、36 单元、180 个自编能力点。已编单元诊断、对读、五课核心题、写作自评、通关。180 课各有辨认、对比、辨误、迁移、综合五级练习，36 个单元各有三步写作自评和一个示例。各批均待任课教师审阅。B01 v2 已逐课复听，EPC003、005 通过，EPC001、002、004 待局部返修。B02–36 尚未放行，暂无成片。九下的教材映射须先核新版。',
  '[版本和证据](SOURCES.md) · [精读与修改](READING.md) · [网页入口](../index.html) · [运行与核验](../README.md)',
  '读、表、梳按第四学段的阅读与鉴赏、表达与交流、梳理与探究栏内序号定位。课次为项目编号。单元标题为自定，不等同于教材原题。'
];
function example(q) {
  return q.question + '　参考解　' + q.answer + '。易混项　' + q.trap + '。解析　' + q.why;
}
for (const u of units) {
  const [year,version,gap] = books[u.book];
  const ref = references[Math.floor(u.index/6)];
  const n = '一二三四五六'[u.no-1];
  const title = u.batch + ' · ' + u.title;
  const lines = [
    '# 语文 '+title+'｜备课资料，尚未放行',
    '仅供总调度备课。上一批五课在 Google Drive 交齐并独立复听合格后，才可启动此批制作。届时由 Gemini 使用 @oral-script-anti-hedge 撰写五课口播，逐课从核心疑问开始，使用本项目自编材料讲清理由、误区和下节问题。勿朗读编号和元数据，勿把自编句说成教材原文，不扩录课文。不确定的版本信息先核验。配音仅用 Gemini TTS。',
    '**定位**　人民教育出版社统编六三制《语文》'+year+'第'+n+'单元 · '+version+'。'+gap+'。校本版权页、印次与页码未核。',
    '**证据**　'+ref.split('|')[3],
    '[教育部《义务教育语文课程标准（2022年版）》第四学段印刷页14–17]('+standard+')。读、表、梳分别为阅读与鉴赏、表达与交流、梳理与探究，序号在栏目内查找。教学短句含自拟文言练习，不作古籍引文。',
    '**起点诊断**　'+example(u.diagnostic),
    '**单元对读**　甲　'+compare(u.before)+'　乙　'+compare(u.after)+'　'+u.compare
  ];
  if (u.no===1) index.push('## '+year+' · '+version, gap+'。');
  index.push('### 第'+n+'单元　['+title+'](../briefs/'+u.batch+'.md) · 精练 '+Study.activities(u).length+' 题',
    '|编号|课题|篇目或栏目|课标|建议前置|\n|---|---|---|---|---|\n'+
    u.tasks.map(q => '|'+[q.code,q.name+(extensions.has(q.id)?"（五级）":""),q.anchor,q.skill,q.prereq.map(Chinese.eid).join('、')||'简单问答'].join('|')+'|').join('\n'));
  for (const q of u.tasks) {
    const [skill,material] = skills[q.skill];
    lines.push('## '+q.code+'｜'+q.name,
      '**核心疑问**　'+q.question,
      '- 课内定位　'+q.anchor+'。主关联 '+q.skill+'，'+skill+'。\n'+
      '- 前置　'+pre(q)+'。\n'+
      '- 原创新题　围绕上面的问题作判断，易混项为 '+q.trap+'。\n'+
      '- 参考解与边界　'+q.answer+'。'+q.why+'\n'+
      '- 素材　'+material+'。本课只需文字排版。\n'+
      '- '+(Chinese.lessons[q.id]?'下节　':'结课　')+preview(q));
    if (extensions.has(q.id)) lines.push('**变式备选**\n\n'+extensions.get(q.id).map((item,i)=>(i+1)+'. '+example(item)).join('\n'));
  }
  const guide = writingGuides[u.index];
  const r = passages[u.batch];
  readings.push('## '+u.batch+' · '+r.title+'（'+year+'第'+n+'单元）',
    ...(r.note ? [r.note] : []),r.text.map((t,i)=>(i+1)+'. '+t).join('\n'),
    '### 回到原文',
    ...r.prompts.map(([q,no,why,quote,cue])=>'**'+q+'**　'+cue+'\n\n第 '+no+' 处　**'+quote+'**。'+why),
    '**延伸练笔**　'+r.rewrite,'**单元写作**　'+u.write,
    guide.goals.map((t,i)=>(i+1)+'. '+t).join('\n'),'**示例**　'+guide.example);
  lines.push('## 本批检验','**写作**　'+u.write,
    '**两稿自评**　'+guide.goals.join('　')+'\n\n**推敲示例**　'+guide.example,
    '**通关**　'+example(u.exit),
    '复听时逐课核对多音字、人名、停连、漏字和误读，记录版本、时码、修复与复核人。本批未启动录制。');
  if (u.index) doc('briefs/'+u.batch+'.md',lines.join('\n\n'));
}
doc('curriculum/READING.md',readings.join('\n\n'));
doc('curriculum/TREE.md',index.join('\n\n'));
console.log('Validated directory and 35 follow-up packets. B01 is separately authored.');
