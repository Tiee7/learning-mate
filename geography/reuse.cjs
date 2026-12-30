// Only ordinal IDs and curriculum associations. Keep private source takes out of git.
const {course}=require('./catalog.js')
const rows=[
  ["七下01","G15"],
  ["七下02","G08","G10","G12","G15"],
  ["七下03","G25"],
  ["七下04","G19"],
  ["七下05","G20"],
  ["七下06","G27"],
  ["七下07","G21"],
  ["七下08","G22"],
  ["七下09","G16"],
  ["七下10","G30"],
  ["七下11","G29"],
  ["七下12","G31"],
  ["七下13","G23","G24"],
  ["八上01","G32","G33"],
  ["八上02","G34","G36"],
  ["八上03","G35"],
  ["八上04","G37"],
  ["八上05","G38"],
  ["八上06","G39","G41"],
  ["八上07","G42"],
  ["八上08","G44"],
  ["八上09","G43"],
  ["八上10","G45"],
  ["八上11","G47"],
  ["八上12","G48","G50"],
  ["八上13","G49"],
  ["八上14","G40"],
  ["八上15","G46","G70"],
  ["八下01","G51","G54"],
  ["八下02","G52"],
  ["八下03","G55","G56","G57"],
  ["八下04","G68"],
  ["八下05","G64"],
  ["八下06","G52"],
  ["八下07","G62"],
  ["八下08","G59","G60","G61"],
  ["八下09","G65"],
  ["八下10","G53"],
  ["八下11","G66"],
  ["八下12","G53"],
  ["八下13","G53","G62"],
  ["八下14","G70"]
]
const takes=rows.map(([slot,...ids],i)=>({
  slot, ids, batch:'R'+String(1+Math.floor(i/5)).padStart(2,'0')
}))
const followup=course.filter(r=>r.id.startsWith('G')&&r.book!=='七年级上册')
const linked=id=>takes.filter(t=>t.ids.includes(id))
const summary=id=>{
  const matches=linked(id)
  return matches.length ? matches.map(t=>t.batch+' '+t.slot).join('、')+' 关联待修' : '未见明确主讲，待查重'
}
function report(){
  const find=id=>course.find(t=>t.id===id)
  const unmatched=followup.filter(row=>!linked(row.id).length)
  const bySlot=takes.map(t=>'| '+[t.batch,t.slot,t.ids.map(id=>id+' '+find(id).title).join('、')].join(' | ')+' |')
  const byTask=followup.map(t=>'| '+[t.id+' '+t.title,t.book+' '+t.section,summary(t.id)].join(' | ')+' |')
  return [
    '# 既有稿音查重与修订状态',
    '三包 42 课的原稿与 MP3 已在私有工作区逐条核名、解码并对稿独立复听。原稿均自标人教版。湘教关联依据[版本核验](EVIDENCE.md)与内容，不认定原稿已按湘教逐节覆盖。表内只保留册次、顺序与教学任务号。原文、音频、口误时码、校验值与复听工作表留在私有交接包。',
    '## 复听结果',
    '已有素材按原次序分 8 组各 5 课，余下两课单列。R 表示旧稿复听顺序，B 表示数字教材备课顺序。收到的全部是已录文件。独立 AI 对稿分段听完，疑点回听，另逐课原速核听重点片段。没有真人验收签字。每组均有待改项，未放行配音下一批或视频。首组 R01 已交返修单，其余待前一组修订复验。尾组 R09 保留两课，等待调度。',
    '复核示例包括入海河流与内流区、季风异常的适用范围、跨流域调水工程名、地名多音字、农业分界的过渡性质和选项与讲解的一致性。技术解码、答题留白和转写结果不能替代知识核对与听审。',
    '按册号和课号查关联。跨册的 R03、R06 只表示复听顺序，课程衔接仍按原册核验。七下 02 另有三项七上主题参考，不算七上已制作。涉及部分或举例的关联不能代替完整学习任务。',
    '| 复听批 | 原包位置 | 湘教数字任务 |\n|---|---|---|\n'+bySlot.join('\n'),
    '## 从湘教任务反查',
    '七下至八下共 '+followup.length+' 个任务，其中 '+(followup.length-unmatched.length)+' 个有主题关联，'+unmatched.length+' 个未见明确主讲段（'+unmatched.map(t=>t.id).join('、')+'）。后者仍须联查其他素材，禁止按差额补配。详细待补范围以私有交接单为准。',
    '| 任务 | 湘教位置 | 录音关联及状态 |\n|---|---|---|\n'+byTask.join('\n'),
    '见[完整任务与先修索引](TASKS.md)、[媒体核查](MEDIA.md)、[交接与复验](REVIEW.md)。'
  ].join('\n\n')+'\n'
}
module.exports={takes,summary,followup,linked,report}
