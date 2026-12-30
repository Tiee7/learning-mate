import {numberInput,correctNumber} from './course.mjs'

export function readDrills(text,items){
  let lesson, index=0
  for(const line of text.trim().split(/\r?\n/)){
    if(line.startsWith('#')){
      lesson=items[index++]
      if(!lesson || lesson.n!==Number(line.slice(1)))throw Error('逐课题顺序异常 '+line)
      lesson.drills=[]
      continue
    }
    const [question,answer,method,...extra]=line.split('@')
    const binary=answer==='是'||answer==='否'
    if(!lesson || !question || !method || extra.length || (!binary&&!Number.isFinite(numberInput(answer))))throw Error(line)
    const level=lesson.drills.length+1
    lesson.drills.push({id:lesson.id+'-'+level,question,answer,binary,explain:method+'。'})
  }
  if(items.some(item=>item.drills?.length!==5)) throw Error('逐课五级题缺失')
}
export const isRight=(item,input)=>item.binary?input===item.answer:correctNumber(input,item.answer)

// Observable checks, not assertions about what a particular learner thought.
export function explainMiss(item,value,lesson) {
  const actual=numberInput(value),target=numberInput(item.answer)
  const close=(a,b)=>Math.abs(a-b)<1e-10
  const cases={
    'EPM003-3':[-6,'把六个小格当成了六个单位。每格只代表四分之一。'],
    'EPM012-2':[16,'指数只作用于 2。负号在乘方运算之外。'],
    'EPM016-3':[16,'首公里已收费，追加里程是 5−1。'],
    'EPM024-4':['是','原式 x＝3 同乘零变成 0＝0，x＝4 也满足新式。'],
    'EPM055-5':[1,'两式相减的顺序决定得到 x−y 还是 y−x。'],
    'EPM071-4':[5,'长度为 7 或 11 时，三条边都排成了一条直线。'],
    'EPM098-5':[3,'代入 3 会使原分母为零，即使分子也为零仍无意义。'],
    'EPM099-5':[4,'4 是被排除的输入。题目求的是对应的输出。'],
    'EPM112-5':[4,'4 只是高度变化。再除以底端移动距离。'],
    'EPM122-5':[2,'2 是第一次达到目标的时刻，还需要找到下降段的时刻再作差。'],
    'EPM139-5':[5,'第五组是 [16,20)，最大值 20 属于下一组。'],
    'EPM145-5':[0,'先移到一边再提公因式，两个根都不为零。'],
    'EPM147-3':[19,'这代表累计降幅，每次的保留比例应把总保留比例开平方。'],
    'EPM152-5':[4,'4 是对称轴的横坐标，要求的 b 还要代入对称轴公式。'],
    'EPM165-5':[1,'两条弦在圆心两边，垂距相加。相减对应同侧情况。'],
    'EPM198-4':[.3,'先红后蓝只是一种顺序。先蓝后红也要统计。'],
    'EPM200-5':[.25,'只数到一个顺序，正反与反正都符合。']
  }
  const targeted=cases[item.id]
  if(targeted && (item.binary?targeted[0]===value:close(actual,targeted[0])))return '检查这一步　'+targeted[1]
  if(item.binary)return '检验判断　'+item.explain
  if(target!==0 && close(-actual,target))return '检查符号　大小吻合，方向或正负号相反。'
  if(target!==0 && close(actual*target,1))return '检查分子与分母　你给出的是所求值的倒数。'
  if(target!==0 && (close(actual,100*target)||close(actual*100,target)))return '检查单位　相差 100 倍，确认题目要比例、百分数还是换算后的长度。'
  if(target!==0 && [13,20,21,29,30,31,32].includes(lesson.chapter) && (close(2*actual,target)||close(actual,2*target))){
    return '检查倍数　两数相差一倍。核对你求的是半段、整段还是面积。'
  }
  if([1,11,12,24].includes(lesson.chapter) && Number.isInteger(target) && close(Math.abs(actual-target),1)){
    return '检查边界　只差 1，核对端点、零和取整方向。'
  }
  return '回到本课　'+lesson.trap
}

export function blindSet(chapters,book,history,rand=Math.random,scope='chapter',current=0){
  const pool=chapters.filter(c=>c.book===book).flatMap(c=>{
    if(scope==='chapter')return [...c.levels,c.exit].map((q,i)=>({...q,chapter:c.name,key:c.id+'-'+i}))
    return c.items.filter(l=>scope==='volume'||l.n===current).flatMap(l=>l.drills.map(q=>({...q,chapter:c.name,key:q.id})))
  })
  // Prefer unseen questions, then keep the sample distinct within the paper.
  for(let i=pool.length-1;i>0;i--){
    const j=Math.floor(rand()*(i+1))
    ;[pool[i],pool[j]]=[pool[j],pool[i]]
  }
  return pool.sort((a,b)=>(history[a.key]||0)-(history[b.key]||0)).slice(0,5)
}

// Bind feedback by the option content rather than the shuffled A/B/C label.
export function readFeedback(text,lessons){
  const rows=text.trim().split(/\r?\n/)
  if(rows.length!==lessons.length)throw Error('诊断反馈不完整')
  rows.forEach((row,i)=>{
    const [id,wrong1,hint1,wrong2,hint2,...extra]=row.split('|')
    const lesson=lessons[i]
    if(+id!==lesson.n || wrong1!==lesson.wrong1 || wrong2!==lesson.wrong2 ||
      !hint1 || !hint2 || hint1===hint2 || extra.length)throw Error(lesson.id+' 错项与反馈不符')
    lesson.byChoice=[hint1,hint2]
  })
}
