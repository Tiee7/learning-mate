import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const read=name=>readFileSync(new URL('../../'+name+'.js',import.meta.url),'utf8')
const source=['course','g7','g8','g9','inquiries','exercises'].map(n=>read('history/'+n)).join('\n')
const {Course,activities,original,correct}=runInNewContext(source+'\nconst original=activities;\n'+read('study/history-layer')+'\n;({Course,activities,original,correct})',{window:{}})
test('only the two confirmed Bandung repeats change, across every native lesson and shuffled options',()=>{
  const changes=new Set()
  for(const l of Course.lessons)for(const v of [0,1])for(const seed of [0,1,2,5]){
    const old=original(l,Course,seed,v)
    const revised=activities(l,Course,seed,v)
    for(const [i,t] of revised.entries())if(JSON.stringify(t)!==JSON.stringify(old[i])){
      changes.add(l.id+'-'+i+(v?'-B':''))
      assert.equal(t.options.filter(a=>correct(t,[a])).length,1)
      assert.equal(t.answers[0],v?'乙 → 甲 → 丙':'1990年')
      assert(t.why.includes('1990')&&t.why.includes('1999'))
    }
  }
  assert.deepEqual([...changes],['9B19-1','9B19-1-B'])
})
test('twelve retained B2 positions use the same map cues for different events or different agents',()=>{
  const groups=[['8A02','8A07'],['8B04','9B19'],['8B11','8B12','8B19','8B23'],['8B18','8B20'],['9A16','9B06']]
  let pairs=0
  for(const group of groups){
    const questions=group.map(k=>activities(Course.get(k),Course,0,1)[2])
    for(const [i,t] of questions.entries()){
      assert.equal(t.prompt,questions[0].prompt)
      assert.equal(t.answers.length,1)
      assert.equal(t.options.filter(a=>correct(t,[a])).length,1)
      for(const other of questions)if(other!==t)assert(!other.options.includes(t.answers[0]))
      console.log(group[i],t.prompt,t.answers[0])
    }
    pairs+=questions.length-1
  }
  assert.equal(groups.flat().length,12)
  assert.equal(pairs,7)
})
