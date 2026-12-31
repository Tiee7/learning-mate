const fs=require('node:fs');
const path=require('node:path');
const course=require('../course');
const {activities}=require('../exercises');
const inquiries=require('../inquiries');
const evidence=require('../evidence');
const workshops=require('../workshops');
const connections=require('../connections');
const tasks=require('../workshop-tasks');
const h02=require('./h02.cjs');
const h03=require('./h03.cjs');
const h02Films=new Set(['7B07','7B08','7B09']);
global.register=course.register;
const dir=path.join(__dirname,'..');
const files=['g7.js','g8.js','g9.js'];
files.forEach(f=>require(path.join(dir,f)));
const references={};
for(const file of files){
  const text=fs.readFileSync(path.join(dir,file),'utf8');
  for(const [,vol,n,line] of text.matchAll(/^\/\/\s*([七八九][上下])(\d+)(?:另参|课|补充)?[^\n]*?\s+(https?:\/\/[^\n]+)$/gm)){
    const l=course.books.find(b=>b.name===vol).items[n-1];
    const urls=line.match(/https?:\/\/[^\s]+/g)||[];
    references[l.id]=[...new Set([...(references[l.id]||[]),...urls])];
  }
}
const output=(filename,data)=>{
  const p=path.join(dir,filename);
  if(process.argv.includes('--check')){
    if(data!==fs.readFileSync(p,'utf8'))throw Error('请重新生成 '+filename);
  }else fs.writeFileSync(p,data);
};
output('references.js','// Generated from the numbered references in g7.js to g9.js.\nconst references='+JSON.stringify(references,null,2)+';\n');
const label=l=>l.id+' '+l.title;
const prereq=l=>l.pre?label(course.get(l.pre)):'出土背景与史料类别';
const media=l=>h03[l.id]?.media||inquiries[l.id].role+' · '+l.place+'，标明“'+l.date+'”。'+l.source+'用转述卡，引用原件须核权属和年代。';
const citing=l=>['[课标 '+l.standard.label+']('+l.standard.url+')',
  ...(references[l.id]||[]).map((u,i)=>'[材料核查'+(i+1)+']('+u+')'),
  ...l.book.urls.filter(x=>!x.includes("moe.gov.cn")).slice(0,4).map((u,i)=>'[目录或版本'+(i+1)+']('+u+')')].join(' · ');
const groups=new Map();
for(const l of course.lessons.filter(x=>x.batch)){
  if(!groups.has(l.batch))groups.set(l.batch,[]);
  groups.get(l.batch).push(l);
}
groups.get('H23').push(...workshops);
const scope='所有材料为备课转述，引用链接含教学辅助资料。不得将转述冒充原文、将生成插画当史料，或擅自补出精确年份。';
function questionAndAnswer(l,quiz){
  switch(l.n%5){
    case 1:return ['原创新题　小组打算在展板上写“'+l.trap+'”。根据上述材料，指出问题并改写一句可证实的结论。',
      '参考答案　材料能说明的是“'+l.claim+'”。先给出“'+l.source+'”的具体线索，再指出原判断超出了证据范围。'];
    case 2:return ['原创新题　有同学只摘录了“'+l.material+'”这段转述。请为它补出材料名称，再写一条可以支持的历史判断。',
      '参考答案　'+l.source+'。'+l.claim+'。不能据此断言“'+l.trap+'”。'];
    case 3:return ['原创新题　'+quiz.prompt+' 甲“'+quiz.options[0]+'”。乙“'+quiz.options[1]+'”。',
      '参考答案　'+(quiz.options[0]===l.claim?'甲':'乙')+'。'+quiz.why];
    case 4:return ['原创新题　把“'+l.event+'”放入本课时间线，注明准确年份或时期。另外用一句话概括所给材料能支持的判断。',
      '参考答案　'+l.date+'。'+l.claim+'。时间标签与材料说明分别给分，约数需保留。'];
    default:return ['原创新题　给本课时空地图补两条旁注。一条标出“'+l.event+'”的时间和相关地点，一条是所给材料的结论。',
      '参考答案　'+l.date+' · '+inquiries[l.id].role+' · '+l.place+'。'+l.claim+'。相关地点可能是遗址、出土地或代表地点，依课内用途表述。'];
  }
}
function packet(l){
  if(l.pair){
    const sources=l.pair.map(course.get);
    const next=workshops[workshops.indexOf(l)+1];
    const exercises=tasks.levels.flatMap((skill,n)=>[0,1].map(v=>{
      const q=tasks.get(l.id,n+1,v);
      return '**'+q.id+'　'+skill+'**　'+q.prompt+'（选 '+q.answers.length+' 项）'+
        '\n\n'+q.options.map((x,i)=>'ABCD'[i]+'　'+x).join('　/　')+
        '\n\n参考答案　'+q.answers.join('、')+'。'+q.why+'易错点为'+q.error+'。';
    }));
    return [
      '## '+label(l)+'（跨册原创专题，无教材课号）','**'+l.question+'**',
      '前置与取材　'+sources.map(x=>label(x)+' · '+x.book.version+' · '+x.material+' '+citing(x)).join('\n\n'),
      '教学要点与边界　'+l.notes,
      '原创新题　'+l.task+' '+l.choices.join(' / '),
      '答案　'+l.choices[l.answer]+'。'+l.why,'素材　将两课材料按时间、出处与证据能力分栏。原件及情境复原须明确区分。',
      '### 五级练习与变式（备选，不逐条朗读）',...exercises,
      next?'下课　'+next.title+' · '+next.question:'课程收束　复核错题本，写出一条由史料支持的解释。不虚构下一课。'
    ].join('\n\n');
  }
  const quiz=activities(l,course)[4];
  const handoff=h02[l.id]||h03[l.id];
  return [
    '## '+label(l),'**'+l.question+'**',
    '教材　'+l.book.version+'。第'+l.u+'单元第'+l.n+'课。'+citing(l),
    '前置　'+prereq(l)+'。'+l.related+'。',
    '讲解要点　'+l.date+' · '+l.event+'。'+l.notes,
    '史料　'+evidence[l.id].label+' · '+l.source+'。'+l.material,
    '继续核查　'+evidence[l.id].more,
    '常考辨析　能够支持“'+l.claim+'”。注意不能推出“'+l.trap+'”。',
    ...(handoff?[
      '核音　'+handoff.reading,
      '补充核查　'+handoff.boundary+' '+handoff.link,
      '原创新题　'+handoff.prompt,
      '作答留白　题干和选项读完后，首次揭晓前净留 '+handoff.seconds+' 秒。屏幕同步保留题面。',
      '参考答案　'+handoff.answer
    ]:questionAndAnswer(l,quiz)),
    '素材　'+(l.id==='7B07'?'卷末题记卡标明印制年代 868 年，地点卡标明发现地敦煌藏经洞。不要把 868 年标成发现时间。使用原件图像须先核许可。':media(l)),
    '预告　'+course.preview(l)
  ].join('\n\n');
}
const index=['# 历史 · 课程与交付索引',
 '七上 13 集为旧片。其余按新版教学课号重新整理，由总调度分批交接。旧合讲稿只作核对，不能算作已由指定模型完成。课程页面入口为 [index.html](index.html)。',
 '未授权公开的旧稿不进入本仓库。目录与页次核验范围、审查意见、测试命令见 [README](README.md)。',
 '按主题查 [跨册地图和研习](TRAILS.md)，按课号查 [材料链接与使用范围](review/SOURCES.md)。首批 [H01 全五课成片与听审记录](review/H01-v4.md)。',
 '## 五课交接顺序',
 '|批次|分课顺序|材料状态|音频复听 / 影片|','|---|---|---|---|'];
for(const [id,group] of groups){
  if(group.length!==5)throw Error(id+' 不是五课');
  const hold=group.some(l=>l.name==='九下');
  const state=id==='H01'?'五课均已通过':id==='H02'?'第 6、10 课待局部返修':id==='H03'?'已备妥，待 H02 全部通过':hold?'九下版本待核，暂缓投产':'待前批通过';
  const result=id==='H01'?'[v3 + v4 通过 5/5](review/H01-v4.md) / 五课均已归档':
    id==='H02'?'[首版通过 '+h02Films.size+'/5](review/H02.md) / 第 7—9 课已归档':'待交付 / 未制作';
  index.push('|['+id+'](batches/'+id+'.md)|'+group.map(label).join(' → ')+'|'+state+'|'+result+'|');
  if(id==='H01')continue;
  const pre='H'+String(Number(id.slice(1))-1).padStart(2,'0');
  output('batches/'+id+'.md',[
    '# 历史 '+id+' · 五课备课包',
    id==='H02'?'**H01 五课独立复听已通过。H02 备课包已备妥，仅由总调度提交。**':'**'+pre+' 全部独立复听通过后才由总调度提交本批。'+(hold?'须先核准九下纸本版次、课序和课名。':'')+'**',
    '请 Gemini 使用 @oral-script-anti-hedge 按五个独立课号核对已有合讲素材并撰写口播，每课从核心疑问开始，结尾给出实际下课内容。原件保留，勿搬运外部题库。练习为原创。'+scope,
    id==='H02'?'仅用 Gemini TTS。稿音按课号和版本交指定 Google Drive，附校音记录。每课以本课核心疑问开头，题目在留白后首次揭晓，结尾接下一课真实预告。注音、网址和制作说明不读。先逐课独立复听后制片，五课全通过后方可交 H03。':id==='H03'?'仅用 Gemini TTS。校音提示、链接和制作要求不朗读。每课以核心疑问开头，自测后先留白再揭晓，按预告衔接下一课。五份原稿、无背景音乐音轨和校音报告按课号及版本交指定私有 Drive。单课独立复听通过后才能制片，五课全通过后才可交 H04。':'仅用 Gemini TTS。按课号输出无背景音乐文件、稿本和版本。上传指定 Google Drive 后，逐课由独立人员复听多音字、人地名、年份与约数、口误和停顿，记录时间码及复验。任何一课未通过，不进入下一批或视频。',
    ...group.map(packet)
  ].join('\n\n')+'\n');
}
function release(l){
  if(!l.batch)return '[原课程]('+l.video+') · 保持原片。';
  if(l.batch==='H01')return '['+(['7B02','7B03','7B04'].includes(l.id)?'v3':'v4')+' 已复听通过，已归档无背景音乐成片](review/H01-v4.md)。';
  if(l.batch==='H02')return '['+(h02Films.has(l.id)?'首版已复听通过，已归档无背景音乐成片':'首版复听待局部返修，暂未制片')+'](review/H02.md)。';
  return '[备课包 '+l.batch+'](batches/'+l.batch+'.md) · Gemini、复听和视频未验收。';
}
for(const b of course.books){
  index.push('','## '+b.name+'　'+b.version,'','本册 '+b.items.length+' 个教材课目。单元名称为教学简称。课标为主题对应，非逐句对齐。');
  for(const [i,title] of b.units.entries()){
    index.push('','### 第'+(i+1)+'单元　'+title,'');
    for(const l of b.items.filter(x=>x.u===i+1)){
      index.push('#### ['+label(l)+'](index.html#'+l.id+')','',
        '- 核心疑问　'+l.question,'- 知识点　'+l.notes,
        '- 前置　'+prereq(l)+'。后续　'+course.preview(l),
        '- 关联　'+connections.groups[l.id].map(t=>'['+t.id+' '+t.title+'](index.html#'+t.id+')').join(' · '),
        '- 证据　'+l.material+'可支持“'+l.claim+'”。易错推断为“'+l.trap+'”。',
        '- 史料类型与追问　'+evidence[l.id].label+' · '+evidence[l.id].more,
        '- 单元辨析　'+inquiries[l.id].error+' · '+inquiries[l.id].prompt,
        '- 素材　'+media(l),
        '- 状态　数字课、例题、诊断、五级练习、单元测验已实现。'+(['H01','H02'].includes(l.batch)?l.related.replace('待按新课核改','已按新课分讲'):l.related)+'。'+release(l),
        '- 出处　'+citing(l),'');
    }
  }
}
const trail=['# 历史 · 跨册专题与研习',
  '在[静态服务](README.md)中打开链接。专题按取证问题组织，点击地图或时间线完成材料定位，再判断证据能支持的结论。下列课签按阅读关系排列，页面内时间线另按年代排序。含九下的专题保留暂编状态。'];
trail.push('## 隋唐分段读图',
  '七下第一单元五课的十二个节点。点位是现代约位，依说明区分枢纽、端点、都城与作诗地点。时间线位置不表示相隔时长。',
  ...require('../scenes').map(s=>'['+s.id+' · '+s.date+' '+s.event+'](index.html#'+s.id+')　'+s.place+' · '+s.role+'　[核查材料]('+references[s.lessonId].find(u=>u.includes(s.match))+')'));
for(const t of connections.topics){
  trail.push('## ['+t.id+'　'+t.title+'](index.html#'+t.id+')',
    t.question,t.items.map(id=>'['+label(course.get(id))+(id.startsWith('9B')?'（暂编）':'')+'](index.html#'+id+')').join(' · '));
}
trail.push('## 三项跨册研习','每项含诊断和五级双组练习。备课答案见 [H23](batches/H23.md)，九下版本仍须核准。');
for(const w of workshops)trail.push('### ['+label(w)+'](index.html#'+w.id+')',w.question+'　'+w.pair.map(id=>label(course.get(id))).join(' / '));
output('TRAILS.md',trail.join('\n\n')+'\n');
const list=Object.values(references).flat();
const rights=['# 逐课查证与素材使用范围','',
  '共 '+course.lessons.length+' 个课目，'+new Set(list).size+' 个不同材料链接。这里只登记查证线索，不含图像再用许可。各站的版面、现代整理、译注、摄影、拓本图和音视频均未取得本项目的转载授权。逐件核准前只作站外查阅。见 [素材核查说明](RIGHTS.md)。',
  '','|课目|材料性质与研究对象|查证入口|','|---|---|---|'];
for(const l of course.lessons)rights.push('|'+label(l)+'|'+evidence[l.id].label+' · '+l.source+'|'+references[l.id].map((u,i)=>'['+(i+1)+' · '+new URL(u).hostname+']('+u+')').join(' / ')+'|');
output('review/SOURCES.md',rights.join('\n')+'\n');
output('INDEX.md',index.join('\n').trimEnd()+'\n');
console.log(course.lessons.length+' 课，'+Object.keys(references).length+' 课有编号材料链接，'+groups.size+' 份五课备课包。');
module.exports={course,references,groups};
