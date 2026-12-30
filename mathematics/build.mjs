import {readFileSync,writeFileSync} from 'node:fs'
import {books,sources,standard,parseCourse,batch,ep} from './course.mjs'
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8')
const write=(file,lines)=>writeFileSync(new URL(file,import.meta.url),lines.join('\n').trimEnd()+'\n')
const {chapters,lessons}=parseCourse(read('lessons.txt'),read('practice.txt'))
const preview=i=>lessons[i.n] ? lessons[i.n].id+'《'+lessons[i.n].title+'》' : '全程收束，回看错题与分支实验，无下一课。'
const location=(i,c)=>books[c.book]+' · 第'+c.id+'章 '+c.name+' · '+i.section+(c.book===5?'（目录待正式核对）':'')
const index=['# 初中数学任务树','',
'六三制人教修订版。200 个原创微课任务、40 个五课批次。每课有诊断、错项反馈、五级练习和资料卡，每章另有章练与通关题。见[逐课核查表](AUDIT.md)。课次是编排单元，不代表已录制或逐条课标验收。九下目录暂定。详见[证据与缺口](SOURCES.md)。','',
'**制作状态**　[B01 V2 五轨均通过模型复听，五课无配乐成片已验件](reviews/B01-v2/README.md)。[Remotion 工程及复核说明](remotion/B01/README.md)。[B02 V1 五课通过复听并完成成片](reviews/B02-v1/README.md)，[工程及复现说明](remotion/B02/README.md)。[B03 五课剪辑后通过复核](reviews/B03-v1/README.md)，[工程及复现说明](remotion/B03/README.md)。[B04 五课剪辑后通过复核](reviews/B04-v1/README.md)，[工程及复现说明](remotion/B04/README.md)。[B05 资料就绪，待总调度派发](batches/B05.md)。B06–40 仅备料。批间须五轨全部合格。无凭据不得改为已通过。','',
'**读法**　每章列出知识前置，章内按序学习，可按诊断结果跳转。题号对应知识任务，链接打开五课资料，内含逐课新题、答案和讲解。']
for(const c of chapters){
  if((c.id-1)%6===0) index.push('','## '+books[c.book]+(c.book===5?'（暂定）':''))
  index.push('','### 第'+c.id+'章 '+c.name,'','前置为'+c.prerequisites+'。素材需准备'+c.media+'。','',
    '|任务|节|核心疑问|易错边界|下一课|批次|','|---|---|---|---|---|---|')
  for(const i of c.items) index.push('|'+[i.id,i.section,i.title,i.trap,lessons[i.n]?.id??'收束','['+i.batch+'](batches/'+i.batch+'.md)'].join('|')+'|')
}
write('INDEX.md',index)
// Preserve the delivered B01–04 briefs and manually reviewed B05 packet.
for(let start=25;start<200;start+=5){
  const code=batch(start+1)
  const lines=['# 数学 '+code+' ｜ '+ep(start+1)+'–'+ep(start+5),'',
    '备料，前一批独立复听全通过前不得送制。由总调度提交 Gemini，以 @oral-script-anti-hedge 逐课独立写稿。只用本批五节，标题疑问开头，解释后给新题留思考时间，核算后揭示，尾句按紧邻课次预告。下列为教学资料，非逐字稿。','',
    '六三制人教版，按 2022 课标修订的新教材目录编排，非逐页核对。[教育部课标第四学段]('+standard+')、[版本与证据](../SOURCES.md)。每批交 Google Drive 仅用 Gemini TTS，无 BGM。复听数字、单位、负号、根号、指数、括号、字母与停连，有错逐轨重录复核，全部合格方可制作视频或启动下一批。','']
  for(const i of lessons.slice(start,start+5)){
    const c=chapters[i.chapter-1]
    lines.push('## '+i.id+' ｜ '+i.title,'','- ['+location(i,c)+']('+sources[c.book]+')。前置为'+c.prerequisites+'。'+(i.prior!==c.prerequisites?'上节为 '+i.prior:''),
      '- 讲解要点　'+i.explain,'- 易错边界　'+i.trap,'- 原创新题　'+i.question,'- 答案　'+i.answer,
      '- 画面按本题取用章内素材　'+c.media+'。公式与精确动态由程序绘制，情境插画另用实际生图模型。',
      '- 下课预告　'+preview(i),'')
  }
  write('batches/'+code+'.md',lines)
}
console.log(books.map((b,k)=>[b,chapters.filter(c=>c.book===k).flatMap(c=>c.items).length]))
