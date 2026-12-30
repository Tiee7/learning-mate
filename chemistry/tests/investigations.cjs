const assert=require('node:assert/strict')
require('../interactive/investigations.js')
const paths={
  '03':[1,2,3,3,3],'08':[0,2,1,3,2,0],'10':[0,1],'14':[0,1,1],
  '17':[0,0,0,1,1,1,2],'18':[0,1,0,1,0,0,2],'30':[0,0,1],
  '34':[0,0,2,1,1],'35':[0,0,0],'38':[1,0,2,3],'40':[2,0,0,0,1],'42':[2,0,0,0,1]
}
// 用预期的终态、预测与边界表独立核对，避免仅凭界面提示判断实验是否成功。
const goals={
  '03':[1,32,s=>s.warm&&!s.fast&&!s.fine&&s.n===3],
  '08':[0,31,s=>s.seen&&[3,5,6,9,10,12].includes(s.gas)],
  '10':[1,4,s=>s.a&&s.b],
  '14':[1,16,s=>s.groups===3&&s.checked&&s.expanded],
  '17':[0,20,s=>s.both&&s.moved===3],
  '18':[1,16,s=>s.h===4&&s.o===2&&s.reduced],
  '30':[0,8,s=>s.steps===2&&s.liquid],
  '34':[1,9,s=>s.t===2&&s.out===24],
  '35':[0,5,s=>[175,200].includes(s.water)],
  '38':[1,6,s=>s.a&&s.b&&s.choice==='乙'],
  '40':[0,14,s=>s.pairs===3&&s.spectators],
  '42':[1,14,s=>s.pairs===3&&s.spectators]
}
const checks={
  '03':({times,valid,mean},s)=>{
    assert.equal(times.length,s.n)
    if(valid)assert.deepEqual(times,[49,46,49].slice(0,s.n))
    assert.equal(valid,s.warm&&!s.fast&&!s.fine)
    if(times.length===3)assert.equal(times.reduce((a,b)=>a+b,0),mean*3)
  },
  '08':({liquid,vapor,inGas,inLiquid})=>{
    assert.equal(liquid+vapor,4)
    assert.deepEqual([...inGas,...inLiquid].sort(),['甲','乙','丙','丁'].map(s=>s+'·H₂O').sort())
  },
  '10':({mg,cl1,cl2,net},s)=>{
    assert.equal(mg+cl1+cl2,46)
    assert.equal(cl1,s.a?18:17)
    assert.equal(cl2,s.b?18:17)
    assert.equal(net,0)
  },
  '14':({al,s,o},state)=>{
    assert.equal(s*2,al*3)
    assert.equal(o,s*4)
    assert.equal(s+o,15*state.groups)
  },
  '17':({main,total,formed,moved})=>{assert.equal(total,86);assert.equal(main+moved,total);assert.ok(moved<=formed&&formed<=3)},
  '18':({h,o,leftH,leftO},s)=>{assert.equal(h*2+leftH,8);assert.equal(o*2+leftO,4);if(s.reduced)assert.equal(h+o,6)},
  '30':({solid,solution,fe,cu})=>{assert.equal(solid+solution,421);assert.equal(fe*8,cu*7);assert.equal(solid,21+cu-fe)},
  '34':({capacity,dissolved,crystal,out},s)=>{
    assert.equal(capacity,[16,28,40][s.t])
    assert.equal(dissolved+crystal+out,40)
    assert.ok(dissolved<=capacity)
    if(crystal)assert.equal(dissolved,capacity)
  },
  '35':({water,dissolved,residue,solution})=>{assert.equal(water+dissolved,solution);assert.equal(residue+dissolved,15);assert.equal(dissolved,Math.min(15,water/10))},
  '38':({a,b,choice})=>{if(choice)assert.ok(a&&b)},
  '40':({a,b,pairs,sodium,chloride,net})=>{assert.equal(a+pairs,5);assert.equal(b+pairs,3);assert.equal(sodium,3);assert.equal(chloride,5);assert.equal(net,0)},
  '42':({a,b,pairs,sodium,chloride,net})=>{assert.equal(a+pairs,3);assert.equal(b+pairs,5);assert.equal(sodium,10);assert.equal(chloride,6);assert.equal(net,0)}
}
assert.equal(Object.keys(chemInvestigations).length,12)
let total=0,transitions=0,blocked=0
for(const id of Object.keys(paths).sort()){
  const p=chemInvestigations[id],seen=new Set(),queue=[p.start]
  assert.equal(p.read(p.start).done,false)
  const [prediction,states,finished]=goals[id]
  assert.equal(p.predict[3],prediction,id)
  const reachable=paths[id].reduce((s,index)=>{
    const op=p.actions[index]
    assert.ok(op.allowed(s),id+' unavailable '+op.label)
    return op.change(s)
  },p.start)
  assert.ok(p.read(reachable).done,id+' no solution')
  while(queue.length){
    const s=Object.freeze(queue.shift()),key=JSON.stringify(s)
    if(seen.has(key))continue
    seen.add(key)
    assert.ok(seen.size<200,id+' unexpectedly unbounded')
    const result=p.read(s)
    assert.ok(result.headline&&result.trace&&result.hint&&result.metrics.length)
    assert.doesNotMatch(JSON.stringify(result),/NaN|undefined|null|Infinity/)
    assert.ok(Object.values(result.values).every(v=>typeof v!=='number'||v>=0))
    assert.equal(result.done,finished(s),id+' '+key)
    checks[id](result.values,s)
    if(id==='38')assert.deepEqual(result.metrics.slice(0,2).map(r=>r[1]),[s.a?6:'待测',s.b?8:'待测'])
    if(id==='35')assert.equal(result.headline,'溶质质量分数 '+({100:'9.09%',125:'9.09%',150:'9.09%',175:'7.89%',200:'6.98%'})[s.water])
    if(id==='17')assert.equal(result.headline,s.both?'两室合计 86 g':'仅主室 '+(86-s.moved)+' g')
    if(id==='30')assert.equal(result.values.solution,[400,399,398,397][s.steps])
    if(id==='18'&&s.reduced)assert.equal(result.headline,'2H₂O → 2H₂↑ + O₂↑')
    for(const op of p.actions){
      if(!op.allowed(s)){blocked++;continue}
      const next=op.change(s)
      if(id==='03'&&op!==p.actions[3])assert.equal(next.n,0)
      if(next.mispaired&&!s.mispaired){
        assert.deepEqual(p.read(next).values,result.values)
        assert.match(p.read(next).hint,/计数不变/)
      }
      assert.notDeepEqual(next,s)
      assert.equal(JSON.stringify(s),key)
      queue.push(next)
      transitions++
    }
  }
  assert.equal(seen.size,states,id)
  total+=seen.size
  if(require.main===module)console.log(id,seen.size,'states')
}
assert.deepEqual([total,transitions,blocked],[175,464,108])
assert.equal(chemInvestigations['35'].read({water:125}).headline,chemInvestigations['35'].read({water:150}).headline)
assert.notEqual(chemInvestigations['35'].read({water:150}).headline,chemInvestigations['35'].read({water:175}).headline)
assert.equal(chemInvestigations['34'].read({t:0,out:0}).values.crystal,24)
assert.equal(chemInvestigations['34'].read({t:2,out:24}).values.dissolved,16)
if(require.main===module)console.log({total,transitions,blocked})
module.exports=paths
