// Generate review packets and a human-readable task tree from the same data as the app.
const {writeFileSync, readFileSync} = require('node:fs')
const {join} = require('node:path')
const {course, archive} = require('./catalog.js')
const pad = n => String(n).padStart(2, '0')
const std = row => row.std.map(n=>'STD-'+String(n).padStart(3,'0')).join('、')
const source = row => row.toc+' '+row.refs.map(([range,a,b])=>'[P'+range+']('+archive+'/ALL-NARRATION.md#L'+a+'-L'+b+')').join('、')
const next = row => course[course.indexOf(row)+1]
const loc = row => [...new Set([row.book,row.chapter,row.section])].join(' · ')+(row.start?' [目录起页 '+row.start+']('+row.preview+')':'')+(row.toc.startsWith('SUPP')?'（关联地形课的课标补充，非独立节）':'')
const trailer = row => next(row) ? next(row).id+'《'+next(row).title+'》'+next(row).question : '全课程收束。回到 G69 的家乡方案，用两项新证据复核，不编造下一课。'
const pre = row => row.pre.join('、') || '无'
const textbook='湖南教育出版社《地理》，依据 2022 年课程标准修订。[湘教四册目录]('+archive+'/xiangjiao-scope.md)核到章、节与实践。所列起页来自公开预览的目录，八下待补。正文逐页及实际印次待核。[教育部课标](https://www.moe.gov.cn/srcsite/A26/s8001/202204/W020220420582354066450.pdf)按[项目核对号]('+archive+'/curriculum-detail-checklist.csv)追溯，STD 不是部颁编号。'
const out = (name,s) => {
  const path=join(__dirname,name)
  if(process.argv.includes('--check')){
    if(readFileSync(path,'utf8')!==s) throw new Error(name+' is stale. Run node build.cjs')
  } else writeFileSync(path,s)
}
const labels=['天气与气候','气候观察与居民','遗产、发展与洲际比较','大洲与亚洲','地区与极地','五国比较','巴西与中国概况','人口、自然环境与灾害','湖泊与资源','生产、运输与科技','地理分区与东北','城乡、家乡与港澳','区域协作与城市','区域治理与未来']
const groups=labels.map((title,i)=>{
  const id='B'+pad(i+1)
  const rows=course.filter(r=>r.batch===id)
  if(i>0){
    const body=rows.map(r=>[
      '## '+r.id+'｜'+r.title,
      '**开头疑问**　'+r.question,
      loc(r)+' · '+source(r)+' · '+std(r)+'。前置 '+pre(r)+'。',
      ...r.facts.map((s,j)=>'- 要点 '+(j+1)+'　'+s+'。'),
      '- 易错边界　'+r.trap+'。',
      '- 素材需求　'+r.asset+'。',
      '- 原创新题　'+r.exercise,
      '- 答案　'+r.answer+'。',
      '- 常见误答（勿作答案）　'+r.wrong+'。',
      '- 下一步　'+trailer(r)
    ].join('\n\n')).join('\n\n')
    out('briefs/'+id+'.md',[
      '# 地理 '+id+' · '+title,
      '备课资料，暂不启动。仅在 B'+pad(i)+' 五课独立复听通过、总调度确认并与既有稿音查重后，才可交给 Gemini。',
      '请启用 @oral-script-anti-hedge，用每课开头疑问引入，讲清因果、对照和边界，留出独立解题时间，再说明答案和下一步。题中数据为模拟。不要朗读项目编号、错误示例标签、来源或舞台指令。禁止增编统计、考试出处或教材页码。独立核稿后仅用指定 Gemini TTS 录制干声，不加 BGM。五课分文件按任务号和版次交 Google Drive 并返回清单。等待逐句复听，禁止连续投产。',
      textbook,
      '地图核来源、年份、图例与边界，采用合规底图。情境插画和示意素材须用实际生图模型并审校，精确的数量关系可按数据动态演示。涉及防灾以当地官方发布和预案为准。',
      body
    ].join('\n\n')+'\n')
  }
  return '| ['+id+' · '+title+'](briefs/'+id+'.md) | '+rows.map(r=>r.id+' '+r.title).join(' → ')+' | '+(i?'待上批复听':'待查重及调度')+' |'
})
const rows=course.map(r=>{
  const state=r.movie?'[已有 '+r.movie.split('-')[1].slice(0,-4)+']('+archive+'/episodes/'+r.id+'/'+r.movie+') · [待听审]('+archive+'/episodes/'+r.id+'/'+r.movie.replace(r.id,'acceptance').replace('.mp4','.md')+')':'['+r.batch+'](briefs/'+r.batch+'.md) · 备课'
  return '| '+r.id+' '+r.title+' | '+loc(r)+'<br>'+source(r)+'<br>'+std(r)+' | '+state+'<br>前置 '+pre(r)+' | '+r.question+'<br>'+r.facts.join('。')+'。 | '+r.trap+'<br>需要'+r.asset+' | '+trailer(r)+' |'
})
out('TASKS.md',[
  '# 初中地理 · 任务与交接索引',
  textbook,
  '按学习顺序列出，前置列表示知识依赖。旧片沿用 EPG 编号，前 15 行的题目和预告用于数字课衔接，不声称旧片已经录制这些句子。新课用 G 编号防止抢占正片序号，全部为备课资料，未验收音频及视频。最后一课回到家乡任务。试题、答案和备选误答可在 [catalog.js](catalog.js) 按编号查到。',
  '| 五课包 | 课序 | 媒体状态 |\n|---|---|---|\n'+groups.join('\n'),
  '## 逐课定位',
  '| 任务 | 教材与资料 | 状态与前置 | 开头疑问与知识点 | 边界与素材 | 下节衔接 |\n|---|---|---|---|---|---|\n'+rows.join('\n')
].join('\n\n')+'\n')
