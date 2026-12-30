// Produce private-media-free teaching handoff notes. Does not submit or contact any service.
import {writeFileSync,mkdirSync} from 'node:fs'
import {load} from './adapter.mjs'
const {lessons,tasks}=load()
const dir=new URL('./briefs/',import.meta.url)
mkdirSync(dir,{recursive:true})
const names=['观察与细胞','结构层次和动物类群','行为、微生物与分类','绿色植物','物质、能量与气体','循环和调节','健康与免疫','健康决策与发育','生殖与遗传','变异、进化与生态','生态保护']
for(let start=0;start<53;start+=5){
  const batch=lessons.slice(start,start+5),number=String(start/5+1).padStart(2,'0')
  const books=[...new Set(batch.map(l=>l.book))]
  const group=books.length===1?books[0]:'跨册'
  let text='# 生物 '+group+' · '+names[start/5]+'\n\n'
  text+='仅作教材复习与原有稿音校对。已存在 53 课制作资产，禁止重复配音或覆盖原片。候选待核，禁止提交正式配音。题目来自数字教材，不得自动替换成片试题。纸书节次暂配，跨册按每课标记查阅。\n\n'
  text+='查阅[教育部课标](https://www.moe.gov.cn/srcsite/A26/s8001/202204/W020220420582359998122.pdf)、[人教社章序](https://www.pep.com.cn/xw/zt/hd/12/xjcjs/cz/202409/t20240914_1995532.html)和[依据说明](../SOURCES.md)。下列编号用于查找知识图谱。\n\n'
  text+='已有流程记录　后续如获另行授权，审稿环节使用 @oral-script-anti-hedge，Gemini TTS 录音及 Drive 文件按版本核对，独立复听须留存片段时间码。任何旧版回执均不代表新任务通过。\n'
  if(batch.length<5)text+='\n结课三课单列，未组成五课批次。\n'
  for(const [i,l] of batch.entries()){
    const q=tasks.find(x=>x.owner===l.id&&x.level===5),next=lessons[start+i+1],eg=l.example
    const refs=[...new Set(l.points.flatMap(p=>p.ref.split(' ')))]
    text+='\n## '+l.id+'｜'+l.title+'\n\n'
    text+=l.book+' · 第 '+l.ch+' 章 · '+l.chapter+'。先修 '+(l.requires.join('、')||'从已有观察经验开始')+'。\n\n'
    text+='- 疑问　'+eg[0]+(/[？?]/.test(eg[0])?'':'哪些观察能检验这一判断？')+'\n'
    text+='- 图谱　'+l.points.map(p=>p.id+' '+p.name).join('、')+'。教材暂配 '+refs.join('、')+'。\n'
    text+='- 板书　'+eg[1]+' '+eg[2]+'\n'
    text+='- 结论　'+eg[3]+'\n'
    text+='- 原创练习　'+q.prompt+' '+[[1,2,0],[2,0,1],[0,2,1]][(start+i)%3].map((k,j)=>'ABC'[j]+'．'+q.options[k]).join('　')+'\n'
    text+='- 答案　'+q.options[0]+'。'+q.why+'\n'
    text+=next?'- 下课衔接　'+next.id+'　'+next.example[0]+'\n':'- 结课回看　从水质、食物、栖息地和人的活动中，分别能获得哪些保护证据？\n'
  }
  writeFileSync(new URL(batch.length===5?'B'+number+'.md':'TAIL.md',dir),text)
}
