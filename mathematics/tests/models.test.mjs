import test from 'node:test'
import assert from 'node:assert/strict'
import {contacts,inscribed,quadStats,incircle,triangleGeometry,parabola,lineCross,modelFor,fromAngles,lineFromPoints,sampleBalls,frequencies} from '../models.mjs'
import {draw} from '../labs.mjs'
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' ≠ '+b)
test('68 lesson overrides, all control extrema, both slider and drag paths',()=>{
  let count=0
  for(let n=1;n<=200;n++){
    const m=modelFor(n)
    if(!m)continue
    count++
    let states=[[]]
    for(const {min,start,max} of m.fields)states=states.flatMap(p=>[min,start,max].map(k=>[...p,k]))
    if(m.drag)for(const x of [0,220,440])for(const y of [0,121,242]){
      const v=m.drag(x,y)
      states.push(m.fields.map((c,j)=>v[j]==null?c.start:Math.min(c.max,Math.max(c.min,v[j]))))
    }
    for(const state of states){
      const out=m.render(...state)
      assert.ok(out.length===3 && out.every(Boolean))
      assert.doesNotMatch(out.join(' '),/Infinity|NaN|undefined/)
    }
  }
  assert.equal(count,68)
})
test('triangle angle sum, exterior projection, centroid and bisector equidistance',()=>{
  for(let x=-3;x<=13;x+=.25)for(let h=1;h<=6;h+=.25){
    const t=triangleGeometry(x,h)
    near(t.angles.reduce((a,b)=>a+b),180)
    assert.ok(t.angles.every(a=>a>0 && a<180))
    near(t.centroid[0],5+1/3*(x-5))
    near(t.centroid[1],h/3)
    if(x<0)assert.ok(t.angles[0]>90)
    const I=incircle(x,h)
    near(I.y,I.r)
    near(Math.abs(x*I.y-h*I.x)/Math.hypot(x,h),I.r)
    near(Math.abs((x-10)*I.y-h*(I.x-10))/Math.hypot(x-10,h),I.r)
  }
})
test('parallelogram classification follows length and perpendicularity',()=>{
  assert.equal(quadStats(0,5).kind,'正方形')
  assert.equal(quadStats(-3,4).kind,'菱形')
  assert.equal(quadStats(0,4).kind,'矩形')
  assert.equal(quadStats(1,5).kind,'一般平行四边形')
  for(let x=-4;x<=4;x+=.25){
    const q=quadStats(x,4)
    near(q.diagonals[0]**2+q.diagonals[1]**2,2*(25+q.side**2))
  }
})
test('circle tangents exactly perpendicular and equal for all allowed slider pairs',()=>{
  for(let r=2;r<=5;r++)for(let j=0;j<=56;j++){
    const d=j/4,points=contacts(r,d)
    assert.equal(points.length,d<r?0:d===r?1:2)
    for(const [x,y] of points){
      near(Math.hypot(x,y),r)
      near(x*(d-x)-y*y,0)
      near(Math.hypot(d-x,y),Math.sqrt(d*d-r*r))
    }
  }
})
test('inscribed angle by dot product covers both arcs, semicircle and coincident vertices',()=>{
  const on=a=>[Math.cos(Math.PI*a/180),Math.sin(Math.PI*a/180)]
  for(let arc=30;arc<=180;arc+=5)for(let t=0;t<=360;t+=5){
    const expected=inscribed(arc,t)
    if([0,360,arc].includes(t)){assert.equal(expected,null);continue}
    const [x,y]=on(t),[u,v]=on(arc)
    const cosine=((1-x)*(u-x)-y*(v-y))/(Math.hypot(1-x,y)*Math.hypot(u-x,v-y))
    near(Math.acos(cosine)*180/Math.PI,expected)
  }
})
test('line intersection, coincident lines, parabola degeneration, roots and vertex',()=>{
  for(let k=-3;k<=3;k++)for(let m=-3;m<=3;m++)for(let b=-4;b<=4;b++){
    const p=lineCross(k,b,m,2)
    if(k===m){assert.equal(p.kind,b===2?'重合':'平行');continue}
    near(k*p.x+b,m*p.x+2)
  }
  for(let a=-2;a<=2;a++)for(let b=-5;b<=5;b++)for(let c=-4;c<=4;c++){
    const z=parabola(a,b,c)
    if(a===0){assert.equal(z,null);continue}
    const y=x=>a*x*x+b*x+c
    near(y(z.h),z.k);near(y(z.h-1),y(z.h+1))
    assert.equal(z.roots.length,z.k===0?1:z.k*a<0?2:0)
    z.roots.forEach(x=>near(y(x),0))
  }
  assert.match(draw(27,[3,0],156)[2],/无定义/)
})
test('two-angle constructions, parallel rays, unique intersection and impossible triangles',()=>{
  for(let a=15;a<=110;a+=5)for(let b=15;b<=110;b+=5)for(const d of [2,6,10]){
    const p=fromAngles(a,b,d)
    if(a+b>=180){assert.equal(p,null);continue}
    near(Math.atan2(p.h,p.x)*180/Math.PI,a)
    near(Math.atan2(p.h,d-p.x)*180/Math.PI,b)
    assert.ok(p.h>0)
  }
  assert.match(draw(14,[1],77)[1],/共线/)
  assert.match(draw(14,[9],77)[1],/共线/)
  assert.match(draw(14,[10],77)[1],/没有交点/)
  assert.match(draw(14,[8,9],80)[1],/无法构成/)
  assert.match(draw(29,[45,45],166)[2],/劣弧也等长/)
  assert.match(draw(30,[6,0],175)[1],/15 片/)
})
test('vertical line test, domain endpoints, reconstruction by slope and averaging speed',()=>{
  assert.match(draw(22,[0,1],123)[1],/2 个输出/)
  assert.match(draw(22,[3,1],123)[1],/1 个输出/)
  assert.match(draw(22,[3.25,1],123)[1],/0 个输出/)
  assert.match(draw(22,[4],124)[1],/0 升/)
  assert.match(draw(22,[4.25],124)[1],/超出/)
  assert.match(draw(23,[5],131)[1],/32 元/)
  assert.match(draw(23,[5.25],131)[1],/超出/)
  for(let x=-5;x<=5;x+=.25)for(let y=-4;y<=4;y+=.25){
    const {k,b,kind}=lineFromPoints(x,y)
    if(x===-2)assert.equal(kind,y===1?'同一点':'竖直线')
    else {
      near(k*x+b,y);near(-2*k+b,1)
      assert.equal(kind,y===1?'水平线':'一次函数')
    }
  }
  assert.match(draw(27,[1.5],159)[1],/240/)
})
test('relative weights, grouped data, projections and sample spaces',()=>{
  assert.match(draw(24,[20,30],134)[1],/76/)
  assert.match(draw(24,[9],135)[1],/中位数 4.*众数 1/)
  assert.match(draw(24,[10],139)[1],/\[10, 15\)/)
  assert.match(draw(24,[32,25],140)[2],/乙班达标率更高/)
  assert.match(draw(33,[2,1,1,2],192)[1],/总数 6/)
  for(let r=1;r<=4;r++)for(let b=1;b<=4;b++)for(const flag of [0,1]){
    const {outcomes,hits,total}=sampleBalls(r,b,flag)
    assert.equal(hits,outcomes.filter(x=>x.hit).length)
    assert.equal(total,outcomes.length)
    if(!flag)assert.ok(outcomes.every(x=>x.i!==x.j))
    assert.equal(new Set(outcomes.map(p=>p.i+','+p.j)).size,total)
  }
  const first=frequencies(20,4319),long=frequencies(500,4319)
  assert.deepEqual(first.sequence,long.sequence.slice(0,20))
  assert.equal(long.count/500,long.sequence.at(-1))
  assert.ok(long.sequence.every(x=>x>=0 && x<=1))
})
