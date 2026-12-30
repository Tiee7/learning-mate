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
const textbook='湖南教育出版社《地理》，依据 2022 年课程标准修订。[湘教四册目录]('+archive+'/xiangjiao-scope.md)核到章、节与实践。所列起页来自公开目录预览，八下据检索收录的目录文字录入。正文逐页及实际印次待核。[教育部课标](https://www.moe.gov.cn/srcsite/A26/s8001/202204/W020220420582354066450.pdf)按[项目核对号]('+archive+'/curriculum-detail-checklist.csv)追溯，STD 不是部颁编号。'
const out = (name,s) => {
  const path=join(__dirname,name)
  if(process.argv.includes('--check')){
    if(readFileSync(path,'utf8')!==s) throw new Error(name+' is stale. Run node build.cjs')
  } else writeFileSync(path,s)
}
const reuse=require('./reuse.cjs')
out('REUSE.md',reuse.report())
const labels=['天气与气候','气候观察与居民','遗产、发展与洲际比较','大洲与亚洲','地区与极地','五国比较','巴西与中国概况','人口、自然环境与灾害','湖泊与资源','生产、运输与科技','地理分区与东北','城乡、家乡与港澳','区域协作与城市','区域治理与未来']
const groups=labels.map((title,i)=>{
  const id='B'+pad(i+1)
  const rows=course.filter(r=>r.batch===id)
  if(i>0){
    const body=rows.map(r=>[
      '## '+r.id+'｜'+r.title,
      ...(r.book==='七年级上册'?[]:['[旧稿音交叉核查](../REUSE.md)　'+reuse.summary(r.id)+'。禁止重配。']),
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
      i===1?'备课资料，暂不启动。仅在 B01 五课独立复听通过、总调度确认并与既有稿音查重后，才可交给 Gemini。':i===2?'跨册学习清单，禁止整包投产。G15 属七下，保留旧稿音，禁止重配。七上仅 G11–G14 待查重，分课备选见 [七上尾批](UPPER03.md)。':'仅供数字教材与旧稿音对照，禁止重配。本册原稿音已逐条复听，关联与缺项见[查重表](../REUSE.md)。当前无整批放行。',
      i===1?'请启用 @oral-script-anti-hedge，用每课开头疑问引入，讲清因果、对照和边界，留出独立解题时间，再说明答案和下一步。题中数据为模拟。不要朗读项目编号、错误示例标签、来源或舞台指令。禁止增编统计、考试出处或教材页码。独立核稿后仅用指定 Gemini TTS 录制干声，不加 BGM。五课分文件按任务号和版次交 Google Drive 并返回清单。等待逐句复听，禁止连续投产。':'保留原版次。节名、疑问、题解与预告供查重和数字课程使用，不把学习任务数换算成缺片数。',
      textbook,
      '地图核来源、年份、图例与边界，采用合规底图。情境插画和示意素材须用实际生图模型并审校，精确的数量关系可按数据动态演示。涉及防灾以当地官方发布和预案为准。',
      body
    ].join('\n\n')+'\n')
  }
  return '| ['+id+' · '+title+'](briefs/'+id+'.md) | '+rows.map(r=>r.id+' '+r.title).join(' → ')+' | '+(['待查重及调度','待上批复听','仅前四项属七上，G15 锁定复用'][i]||'[已审待修](REUSE.md)，禁重配')+' |'
})
const rows=course.map(r=>{
  const state=r.movie?'[已有 '+r.movie.split('-')[1].slice(0,-4)+']('+archive+'/episodes/'+r.id+'/'+r.movie+') · [待听审]('+archive+'/episodes/'+r.id+'/'+r.movie.replace(r.id,'acceptance').replace('.mp4','.md')+')':'['+r.batch+'](briefs/'+r.batch+'.md) · '+(r.book==='七年级上册'?'七上待查重':reuse.summary(r.id)+'，禁重配')
  return '| '+r.id+' '+r.title+' | '+loc(r)+'<br>'+source(r)+'<br>'+std(r)+' | '+state+'<br>前置 '+pre(r)+' | '+r.question+'<br>'+r.facts.join('。')+'。 | '+r.trap+'<br>需要'+r.asset+' | '+trailer(r)+' |'
})
out('TASKS.md',[
  '# 初中地理 · 任务与交接索引',
  textbook,
  '按学习顺序列出，前置列表示知识依赖。旧片沿用 EPG 编号，前 15 行的题目和预告用于数字课衔接，不声称旧片已经录制这些句子。新课用 G 编号防止抢占正片序号，五课包按数字学习任务编排。七上余 12 项目录未见对应正片，七下至八下[42 课旧稿音](REUSE.md)已审待修，禁止重配。见[媒体查核](MEDIA.md)。最后一课回到家乡任务。试题、答案和备选误答可在 [catalog.js](catalog.js) 按编号查到。',
  '| 五课包 | 课序 | 媒体状态 |\n|---|---|---|\n'+groups.join('\n'),
  '## 逐课定位',
  '| 任务 | 教材与资料 | 状态与前置 | 开头疑问与知识点 | 边界与素材 | 下节衔接 |\n|---|---|---|---|---|---|\n'+rows.join('\n')
].join('\n\n')+'\n')

// Optional seven-upper tail. This leaves the digital IDs and all old media intact.
const tail=course.filter(r=>['G11','G12','G13','G14'].includes(r.id)).map(r=>({...r}))
const supply=tail[2]
tail[2]={...supply,id:'G13a',refs:[['1',563,563],['3',567,567]]}
tail.splice(3,0,{...supply,id:'G13b',pre:['G13a','G01'],title:'跨境河流的信息接力',question:'两国共用一条河，上游先看到水位变化，怎样把有用的信息传到下游？',
  refs:[['2',565,565],['4',569,569]],
  facts:['区分商品供应和公共信息协作','沿上下游标出测站、观测时刻、统一基准、数据接收与反馈单位','比较共享前后信息延迟，联系环境保护与跨境减灾'],
  trap:'测站水位需核高程基准，通信延迟不等于洪水传播时间，实际响应依当地官方指引',
  asset:'虚构流域两站的同步观测表与收发日志，避免绘制真实边界',
  exercise:'同一时区，甲站 08:10 观测，原流程 09:00 收到记录，共享后 08:25 收到。信息提前多少分钟？能据此推出洪峰到达时刻吗？',
  answer:'提前 35 分钟。传播速度、河道与流量资料不足，不能推出洪峰时刻'})
tail[4].pre=['G13a','G13b']
out('briefs/UPPER03.md',[
  '# 七上尾批分课备选 · 文化遗产与发展差异',
  '仅供总调度查重。前批 B02 五课独立复听合格，并确认 G13 的两类协作问题需分开讲时才可采用。本页将同一教材节的两个不同目标分开备课，不增加教材目录项、数字课或已核片数。七下已有旧稿音，不得补配或混入。',
  textbook,
  '经确认后，Gemini 使用 @oral-script-anti-hedge 按核心疑问、推理、停顿答题、解析、后续问题组织。不要朗读编号、出处或提示。数值为教学模拟。核稿后仅用指定 Gemini TTS 录干声，无 BGM。五课分文件交 Google Drive，停批等待独立复听。情境插图用实际生图模型，真实地图用合规底图并核界线。',
  ...tail.map((r,i)=>['## '+r.id+'｜'+r.title,...(r.book==='七年级上册'?[]:['[旧稿音交叉核查](../REUSE.md)　'+reuse.summary(r.id)+'。禁止重配。']),
      '**开头疑问**　'+r.question,
    loc(r)+' · '+source(r)+' · '+std(r)+'。前置 '+pre(r)+'。',
    ...r.facts.map(x=>'- '+x+'。'),'- 边界　'+r.trap+'。','- 素材　'+r.asset+'。','- 新题　'+r.exercise,'- 答案　'+r.answer+'。',
    '- 衔接　'+(tail[i+1]?tail[i+1].title+'。'+tail[i+1].question:'本册收束。下册转入亚洲及欧洲，先用纬度和海陆位置比较两地。旧稿首课只涉及亚洲，跨洲对照另核，不承诺上线时间。')].join('\n\n'))
].join('\n\n')+'\n')
