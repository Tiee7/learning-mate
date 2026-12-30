import './lessons.js'
import { writeFileSync } from 'node:fs'
const rows = globalThis.chemRows
const topics = ['','科学探究与化学实验','物质的性质与应用','物质的组成与结构','物质的化学变化','化学与社会·跨学科实践']
const book = id => Number(id)<=27?'九上':'九下'
const locate = ([id,chapter])=>book(id)+' 第'+chapter.split('.')[0]+'单元 课题'+chapter.split('.')[1]
const pre = s => s==='-'?'无需课内前置':s.split(',').map(x=>'CH'+x).join('、')
const follows = i => rows[i+1] ? 'CH'+rows[i+1][0]+'《'+rows[i+1][4]+'》'+rows[i+1][5] : '全程收束，转入错因复盘。不要预告新课。'
for(let b=0;b<Math.floor(rows.length/5);b++){
  const n = String(b+1).padStart(2,'0')
  const pack = rows.slice(b*5,b*5+5)
  const output = `# 化学 B${n} ｜ CH${pack[0][0]}–CH${pack[4][0]} ｜ Gemini 编写资料卡

${b?'本批仅备料，上一批五课在 Google Drive 交付并逐课独立复听通过后，才可由总调度启动。':'总调度已确认九上、九下定稿和配音压缩包存在。资料仅供逐课比对，等总调度交接，暂不重写、不重新配音。'}课号为本项目映射，不能据序号认定旧稿对应。

- 由 Gemini 使用 @oral-script-anti-hedge 处理本批五课。每课从核心疑问切入，沿着证据讲清思路，留出判断时间再解释新题，最后按下列衔接收尾。保留题设条件，讲自然中文。不要念编号、资料出处、制作要求或表格。
- 仅由 Gemini TTS 配音，无 BGM。先确认已有稿音版本与采用范围。化学符号、化合价、量纲和反应条件转为准确口语，不能按字符机械朗读。禁用其他配音。只分析虚拟数据和课堂证据，不引导自行配药、点火、制气、闻尝或接触未知物。
- 每批五份稿与五份音频按课号和版本存 Google Drive，提交对应链接、时长和疑读词。独立审核者逐课完整复听多音字、数字、口误、断句、删漏与稿音一致性，标出时间码。未通过就修订复听，整批通过前禁止下批生产或视频制作。
- 底本采用六三学制人教版《化学》九年级上下册，按 2022 年版课标修订、2024 年国家目录，王晶、郑长龙主编。按单元课题定位，未认定旧稿版次或本校具体印次。练习与拆课均为本项目原创。
- [教育部用书目录第12页](https://www.moe.gov.cn/srcsite/A26/s8001/202408/W020240805496325238752.pdf#page=12) · [课标正文第四部分及附录4](https://www.ictr.edu.cn/Uploads/Picture/2022/04/28/u626a47c321fcc.pdf) · [上册目录核对](https://www.renjiaoshe.com/jiaocai/3449.html) · [下册目录核对](https://www.renjiaoshe.com/jiaocai/3450.html)

`+pack.map((row,k)=>{
    const [id,,ts,p,title,hook,points,caution,media,q,answer,,why] = row
    return `## CH${id}　${title}

**开场问题**　${hook}

- 教材与课标　${locate(row)} · ${ts.split(',').map(t=>topics[t]).join('、')}
- 前置　${pre(p)}
- 讲解要点　${points}
- 易错边界　${caution}
- 素材要求　${media}
- 原创新题　${q}
- 答案　${answer}。${why}
- 衔接　${follows(b*5+k)}
`
  }).join('\n')
  writeFileSync(new URL('../batches/B'+n+'.md',import.meta.url),output)
}
const units=['','走进化学世界','空气和氧气','物质构成的奥秘','自然界的水','化学反应的定量关系','碳和碳的氧化物','能源的合理利用与开发','金属和金属材料','溶液','常见的酸、碱、盐','化学与社会']
let index = `# 化学任务树

人教版六三学制。七、八年级无独立化学分册，初中科学课中的物态、测量与比例作为可选衔接。九上含绪论及第 1–7 单元，九下含第 8–11 单元。范围与版本差异见[核验记录](sources.md)。CH 编号只用于本项目。每个编号对应一组知识目标，点击课名查看开场、证据、易错、素材、原创诊断和收尾预告。

已备齐资料卡及数字练习。总调度已定位上下册定稿及配音压缩包，尚待交接比对，未核印次、逐课音版或复听验收结果。B01–B09 仅备料，不以云端缺件为由重做，跨批生产仍由总调度按复听结果放行。B06 跨册。活动编号按教材，不能用虚拟数据代替学生必做实验。

主题代码　${topics.slice(1).map((t,i)=>i+1+' '+t).join(' · ')}

`
let unit
rows.forEach((row,i)=>{
 const [id,c,t,p,title,hook,points]=row
 const u=Number(c.split('.')[0])
 const n=String(Math.ceil(Number(id)/5)).padStart(2,'0')
 if(u!==unit) index+='\n## '+book(id)+' · '+u+' '+units[u]+'\n\n批次 | 课名 | 课题 | 主题 | 前置 | 知识目标 | 衔接\n---|---|---|---|---|---|---\n'
 unit=u
 index+=`B${n} | [CH${id} ${title}](../batches/B${n}.md) | ${c} | ${t} | ${pre(p)} | ${points} | ${follows(i)}\n`
})
writeFileSync(new URL('./tree.md',import.meta.url),index)
