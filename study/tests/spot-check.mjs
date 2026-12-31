// Recalculate the R8 audit sample from the fixed files, before comparing to the teacher CSV contract.
// Run at repository root with an archived evidence CSV and a new output directory.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {review,csv} from '../review-model.mjs'
import {parse,preview} from '../transfer.mjs'
const read=f=>readFileSync(f,'utf8')
const data=f=>JSON.parse(read('study/data/'+f+'.json'))
const all=data('index').map(s=>data(s.id))
const run=src=>runInNewContext(src,{window:{}},{timeout:2000})
const hist=run(['course','g7','g8','g9','inquiries','exercises','../study/history-layer'].map(f=>read('history/'+f+'.js')).join('\n')+'\n;({Course,activities,correct,placeClue})')
const app=read('civics/interactive/app.js')
const law=run(read('civics/interactive/course.js')+'\nconst {lessons,chapters}=window.CIVICS,lesson=i=>lessons[i-1],step=0;\n'+
  app.slice(app.indexOf('function question(x)'),app.indexOf('function questionHTML(x)'))+'\n;({lessons,question})')
function resolveTask(subject,t){
  if(subject==='civics'){
    const lesson=law.lessons.find(l=>l.id===t.owner),prior=law.lessons[lesson.pre-1]
    const q=law.question(lesson)
    assert(t.kind==='diagnostic'&&q.title===t.prompt&&q.options[0]===prior.action&&q.options[1]===prior.error&&q.why===prior.rule)
    assert.notEqual(prior.action,prior.error)
    return {pre:prior.id,answer:prior.action,options:[...q.options],why:q.why}
  }
  assert.equal(subject,'history')
  const l=hist.Course.get(t.owner),pre=hist.Course.get(l.pre)
  const key=t.level?hist.placeClue[l.id]||l.event:pre.claim
  const choices=[]
  for(const seed of [0,1,5,13]){
    const q=hist.activities(l,hist.Course,seed,t.level?1:0)[t.level]
    assert.equal(q.prompt,t.prompt)
    assert.equal(q.material,t.context||'')
    assert.equal(new Set(q.options).size,q.options.length)
    assert.deepEqual([...q.options].filter(x=>hist.correct(q,[x])),[key])
    if(t.level){
      assert(t.track==='B'&&t.level===2&&q.prompt.includes(l.place)&&q.why.includes(l.event))
    }else assert(q.why===pre.notes&&q.options.includes(pre.trap)&&q.material.includes(pre.source))
    choices.push({pre:t.level?'':pre.id,answer:key,options:[...q.options].sort(),why:q.why})
  }
  for(const row of choices)assert.deepEqual(row,choices[0])
  return choices[0]
}
const norm=x=>(x||'').normalize('NFKC').toLowerCase().replace(/[，、,。！？!?；;：:“”‘’「」"\s]/gu,'')
const repeated=new Map(),held=new Set(),groups=new Set()
const expected={chinese:['EPC',151,180],mathematics:['EPM',176,200],english:['EN',211,245],biology:['EPB',1,53],history:['9B',1,22],civics:['EPC',134,147]}
for(const s of all){
  const lessons=new Map(s.lessons.map(l=>[l.id,l])),seen=new Map()
  if(expected[s.id]){
    const [prefix,start,end]=expected[s.id]
    const ids=Array.from({length:end-start+1},(_,i)=>prefix+String(i+start).padStart(s.id==='history'?2:3,'0'))
    assert.deepEqual(s.lessons.filter(x=>x.hold).map(x=>x.id),ids)
    for(const id of ids){
      assert(s.id==='biology'||lessons.get(id).book==='九下')
      held.add(s.id+'/'+id)
    }
  }else assert(!s.lessons.some(l=>l.hold))
  for(const t of s.tasks){
    const sig=JSON.stringify([norm(t.prompt),norm(t.context)])
    if(!seen.has(sig)){seen.set(sig,[t]);continue}
    const group=seen.get(sig),q=resolveTask(s.id,t)
    for(const a of group){
      const first=resolveTask(s.id,a)
      if(q.pre){
        assert.deepEqual(q,first)
        for(const l of [a,t])assert.deepEqual(lessons.get(l.owner).requires,[q.pre])
      }else{
        assert(!q.options.includes(first.answer)&&!first.options.includes(q.answer))
        groups.add(a.owner);groups.add(t.owner)
      }
    }
    repeated.set('pair/'+s.id+'/'+t.key,{left:group[0].key,pre:q.pre})
    group.push(t)
  }
}
assert.equal(held.size,179)
assert.equal(repeated.size,70)
assert.equal(groups.size,12)
assert.equal([...repeated.values()].filter(r=>r.pre).length,63)
const [file,out]=process.argv.slice(2)
const [head,...src]=parse(read(file))
const evidence=new Map()
for(const fields of src){
  const r=Object.fromEntries(head.map((k,i)=>[k,fields[i]]))
  assert.equal(r['印本放行'],'未放行')
  assert(/^[a-f0-9]{64}$/.test(r['SHA-256'])&&['retrieved','200'].includes(r['响应']))
  const nodes=r['适用节点'].split(' ')
  assert.equal(nodes.length,Number(r['印本限制课数']))
  for(const id of nodes){
    assert(held.has(id))
    const key=id+' '+r['公开依据']
    assert(!evidence.has(key));evidence.set(key,r['学科'])
  }
}
const rows=review(all,data('review'),data('films')),levels=[[],[],[]]
const first=new Set(['chinese/EPC151','mathematics/EPM176','english/EN211','history/9B01','biology/EPB001','civics/EPC134',
  'history/9B18','english/EN236','english/EN241','biology/EPB037'])
for(const r of rows){
  const id=r.s.id+'/'+r.l.id
  if(r.kind==='edition'){
    assert(held.delete(id)&&r.hold&&r.action.includes('ISBN'))
    for(const url of r.public){
      const k=id+' '+url
      assert.equal(evidence.get(k),r.s.name)
      evidence.delete(k)
    }
    levels[first.has(id)?0:1].push(r)
  }else if(r.kind==='pair'){
    const x=repeated.get(r.key)
    assert(x&&x.left===r.targets[0].key&&x.pre===(r.pre?.id||''))
    repeated.delete(r.key)
    levels[!x.pre?0:r.hold?1:2].push(r)
  }
}
assert.equal(held.size+repeated.size+evidence.size,0)
assert.deepEqual(levels.map(x=>x.length),[17,180,52])
mkdirSync(out)
for(const [i,list] of levels.entries()){
  const content=csv(list)
  assert.equal(preview(content,rows).blank,list.length)
  writeFileSync(join(out,'P'+i+'-'+list.length+'.csv'),content,{flag:'wx'})
  console.log('P'+i,list.length,'pairs',list.filter(r=>r.kind==='pair').length,'edition',list.filter(r=>r.kind==='edition').length,'teacher blank round trip OK')
}
console.log('70 extra slots, 63 shared diagnostics, 7 common map clues over 12 tasks, 179 edition holds,',src.length,'evidence rows; no release')
