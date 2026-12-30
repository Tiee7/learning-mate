import {ink,green,orange,pale,line,label,rect,circle,dot,poly,deg,f,slider,baseGrid} from './drawing.mjs'

// Unit lengths are converted to viewBox coordinates only at the drawing boundary.
const models=new Map()
export const modelFor=n=>models.get(n)
function register(ids,title,fields,render,drag){
  for(const id of ids)models.set(id,{title,fields,render,drag})
}
const dash=(x,y,u,v,c=orange)=>line(x,y,u,v,c,'5 4')
const pts=(...pairs)=>pairs.map(p=>p.join(',')).join(' ')
const degrees=r=>180*r/Math.PI
const center=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2]
const len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const cart=(x,y)=>[220+22*x,121-22*y]
const visible=([x,y])=>x>=7 && x<=433 && y>=7 && y<=235
const markPoint=point=>visible(point)?dot(...point,orange):''
const nudge=(x,y)=>[(x-100)/24,(190-y)/24]
const baseControls=[slider('顶点横坐标',-3,13,3,.25),slider('顶点高度',1,6,5,.25)]
export function triangleGeometry(x,h){
  const a=degrees(Math.atan2(h,x)),b=degrees(Math.atan2(h,10-x))
  return {angles:[a,b,180-a-b],area:5*h,centroid:[(10+x)/3,h/3]}
}
for(const id of [72,73,74,75]){
  register([id],['拖顶点 · 高与中线','三个内角的和','沿底边作外角','三条中线与重心'][id-72],baseControls,(x,h)=>{
    const {angles:[a,b,c],area,centroid:[gx,gy]}=triangleGeometry(x,h)
    const A=[100,190],B=[340,190],C=[100+24*x,190-24*h]
    const dx=C[0]
    let s=poly(pts(A,B,C))+label(100,217,'A')+label(340,217,'B')+label(dx,C[1]-15,'C',orange)
    let main,note
    if(id===72){
      s+=dash(16,190,424,190,pale)+line(...C,220,190,green)+dash(...C,dx,190)+rect(dx,180,10,10,orange)
      main='底 10　高 '+f(h)+'　面积 '+f(area)
      note='绿线连到底边中点，橙线表示高。'+(x<0||x>10?'垂足在延长线上。':x===5?'此处高与中线重合。':'左右拖动 C，观察垂足何时落到边外。')
    } else if(id===75) {
      for(const [vertex,D,E] of [[A,B,C],[B,A,C],[C,A,B]])s+=line(...vertex,...center(D,E),green)+dot(...center(D,E))
      s+=dot(100+24*gx,190-24*gy,orange)
      main='重心距底边 ≈ '+f(gy)
      note='拖动顶点 C。三条中线始终交于一点，重心到 AB 的距离是高的三分之一。'
    }else{
      if(id===74)s+=line(...B,425,190,orange)+label(409,216,'D',orange)
      main=id===73?'∠A ＋ ∠B ＋ ∠C = 180°':'外角 CBD ≈ '+f(180-b)+'°'
      note='∠A ≈ '+f(a)+'°，∠B ≈ '+f(b)+'°，∠C ≈ '+f(c)+'°。'+(id===74?'比较 ∠A＋∠C 与外角。':'读数取近似值，可能有尾差。')
    }
    return [s+dot(...C,orange),main,note]
  },nudge)
}
register([78],'固定两边，改变夹角',[slider('两边的夹角',20,140,55,5),slider('镜像翻折',0,1,0)],(angle,flip)=>{
  const r=deg(angle),base=112,other=82,dx=other*Math.cos(r),dy=other*Math.sin(r)
  const s=poly(pts([88,143],[88+base,143],[88+dx,143-dy]))+
    poly(pts([274,122],[274+base,122],[274+dx,122+(flip?dy:-dy)]),orange)+label(145,222,'原图')+label(331,222,'对应图')
  return [s,'对应第三边 ≈ '+f(Math.hypot(base-dx,dy)/10),'两边长 11.2 和 8.2。改变夹角会改变第三边，翻折则不改变边长。']
})
register([87],'折线何时最短',[slider('接触点 P 的横坐标',-1,11,3,.25)],t=>{
  const px=60+32*t
  const d=Math.hypot(t,3)+Math.hypot(10-t,3)
  const s=line(12,121,428,121)+dash(60,25,60,217,pale)+dash(60,217,380,25,green)+
    line(60,25,px,121,orange)+line(px,121,380,25,orange)+dash(px,121,60,217)+
    dot(60,25)+dot(60,217)+dot(380,25)+dot(px,121,orange)+label(38,29,'A')+label(38,222,'A′')+label(404,29,'B')+label(px,149,'P')
  return [s,'折线路程 ≈ '+f(d),t===5?'A′、P、B 共线，取得最小值。':'拖动 P。两端离岸均为 3，水平间隔为 10。虚线 A′B 长约 '+f(Math.sqrt(136))+'。']
},x=>[(x-60)/32])
export function quadStats(x,h){
  const side=Math.hypot(x,h)
  const right=x===0,rhombus=x*x+h*h===25
  return {kind:right&&rhombus?'正方形':right?'矩形':rhombus?'菱形':'一般平行四边形',
    side,diagonals:[Math.hypot(5+x,h),Math.hypot(5-x,h)],area:5*h}
}
for(const id of [117,118,119,120,121]){
  const defaults=id===119?[0,4]:id===121?[0,5]:[3,4]
  register([id],'拖动顶点辨四边形',[slider('横向偏移',-4,4,defaults[0],.25),slider('高',1,6,defaults[1],.25)],(x,h)=>{
    const A=[145,207],B=[295,207],C=[295+x*30,207-h*30],D=[145+x*30,207-h*30]
    const {kind,area,side,diagonals:[d1,d2]}=quadStats(x,h)
    const s=poly(pts(A,B,C,D))+line(...A,...C,orange)+line(...B,...D,green)+dot(...center(A,C))+
      label(145,232,'A')+label(295,232,'B')+label(C[0]+10,C[1]-5,'C')+label(D[0]-10,D[1]-5,'D')+dot(...D,orange)
    return [s,kind+'　面积 '+f(area),'AB = 5，AD ≈ '+f(side)+'。AC ≈ '+f(d1)+'，BD ≈ '+f(d2)+'。拖 D，试试偏移 0 与高度 5。']
  },(x,y)=>[(x-145)/30,(207-y)/30])
}

export function lineCross(k,b,m,n){
  if(k===m)return {kind:b===n?'重合':'平行'}
  const x=(n-b)/(k-m)
  return {kind:'相交',x,y:k*x+b}
}
const graphLine=(k,b,c)=>line(...cart(-10,-10*k+b),...cart(10,10*k+b),c)
const inputX=slider('取点横坐标',-4,4,1,.25)
const dragX=x=>[(x-220)/22]
register([126],'过两点的两条曲线',[inputX],x=>{
  // Quadratic Bézier with midpoint control gives the exact curve y = x².
  const s=baseGrid()+graphLine(1,0,orange)+'<path d="M154 -77 Q220 319 286 -77" fill="none" stroke="'+green+'" stroke-width="3"/>'+
    markPoint(cart(x,x))+dot(...cart(x,x*x))
  return [s,'直线 y = '+f(x)+'　抛物线 y = '+f(x*x),'橙色 y = x，绿色 y = x²。拖动横坐标，检查何时两个输出相等。']
},dragX)
register([130],'两条直线的公共点',[slider('绿线斜率 k',-3,3,1),slider('绿线截距 b',-4,4,2),slider('橙线斜率 m',-3,3,-1),slider('橙线截距 n',-4,4,0)],(k,b,m,n)=>{
  const cross=lineCross(k,b,m,n)
  let s=baseGrid()+graphLine(k,b,green)+graphLine(m,n,orange)
  if(cross.kind!=='相交')return [s,'两直线'+cross.kind,cross.kind==='平行'?'斜率相同、截距不同，无公共点。':'两组系数都相同，有无数个公共点。']
  const p=cart(cross.x,cross.y)
  return [s+markPoint(p),'交点 ≈ ('+f(cross.x)+', '+f(cross.y)+')','令 kx＋b = mx＋n。'+(visible(p)?'改变截距，观察交点位置。':'当前交点在视窗外。')]
})
export function parabola(a,b,c){
  if(!a)return null
  const delta=b*b-4*a*c,h=-b/(2*a),k=c-b*b/(4*a)
  const roots=delta<0?[]:delta===0?[h]:[h-Math.sqrt(delta)/(2*Math.abs(a)),h+Math.sqrt(delta)/(2*Math.abs(a))]
  return {delta,h,k,roots}
}
const quadraticFields=[slider('二次系数 a',-2,2,1),slider('一次系数 b',-5,5,-2),slider('常数 c',-4,4,-3)]
register([144,148,149,151,152,153],'抛物线与实根',quadraticFields,(a,b,c)=>{
  const z=parabola(a,b,c)
  if(!z)return [baseGrid()+graphLine(b,c,green),'a = 0，已经降次',b?'图象变成一次函数直线。':'图象变成水平直线。']
  const {h,k,delta,roots}=z
  // Parametrise x from −10 to 10. The middle control ordinate is c−100a.
  const path=[cart(-10,100*a-10*b+c),cart(0,c-100*a),cart(10,100*a+10*b+c)]
  const p=cart(h,k)
  const s=baseGrid()+dash(p[0],0,p[0],242)+
    '<path d="M'+path[0]+' Q'+path[1]+' '+path[2]+'" stroke="'+green+'" fill="none" stroke-width="3"/>'+
    (visible(p)?dot(...p):'')+roots.map(x=>markPoint(cart(x,0))).join('')
  return [s,'Δ = '+f(delta)+'　'+roots.length+' 个交点','y = ax²＋bx＋c。顶点约为 ('+f(h)+', '+f(k)+')'+(visible(p)?'。':'，在视窗外。')+
    (roots.length?'零点约为 '+roots.map(f).join(' 和 ')+'。':'与 x 轴不相交。')]
})
register([154,155],'限定区间内的最大值',[slider('允许的右端点',1,10,4,.5),slider('试取横坐标',0,10,3,.25)],(r,u)=>{
  const val=t=>25-(t-5)**2,at=t=>[40+36*t,206-val(t)*6],best=Math.min(r,5)
  const s=rect(40,42,36*r,164,green)+line(40,206,414,206)+line(40,206,40,27)+
    '<path d="M40 206 Q220 -94 400 206" stroke="'+green+'" fill="none" stroke-width="3"/>'+
    dash(40+36*r,42,40+36*r,206)+dot(...at(best))+dot(...at(u),orange)+
    label(40,231,'0')+label(220,231,'5')+label(400,231,'10')+label(20,61,'25')
  return [s,'区间最大值 '+f(val(best))+'，在 x = '+f(best),'y = x(10−x)，绿色为 0≤x≤'+f(r)+'。橙点 '+(u>r?'越出允许区间。':'对应 y = '+f(val(u))+'。')]
},x=>[null,(x-40)/36])

const radial=(angle,r=82,x=220,y=121)=>[x+r*Math.cos(deg(angle)),y-r*Math.sin(deg(angle))]
function arc(angle,r=82,sector=false){
  const end=radial(angle,r)
  return '<path d="M'+(220+r)+' 121 A'+r+' '+r+' 0 '+(angle>180?1:0)+' 0 '+end+(sector?' L220 121 Z':'')+'" fill="'+(sector?green:'none')+'" fill-opacity=".15" stroke="'+orange+'" stroke-width="4"/>'
}
const polarDrag=(x,y)=>[(degrees(Math.atan2(121-y,x-220))+360)%360]
register([164],'点到圆心的距离',[slider('点 P 横坐标',-7,7,3,.25),slider('点 P 纵坐标',-5,5,4,.25)],(x,y)=>{
  const p=[220+x*20,121-y*20],d2=x*x+y*y
  return [circle(220,121,100)+line(220,121,...p,orange)+dot(220,121)+dot(...p,orange),
    d2===25?'点在圆上':d2<25?'点在圆内':'点在圆外',
    '拖动橙点。半径为 5，比较 OP² = '+f(d2)+' 与 25。']
},(x,y)=>[(x-220)/20,(121-y)/20])
export function inscribed(arcAngle,t){
  if(t===0||t===360||t===arcAngle)return null
  return (t>arcAngle?arcAngle:360-arcAngle)/2
}
register([167],'圆周角与所对的弧',[slider('圆周点 P 的方位角',0,360,210,5),slider('从 A 到 B 的逆时针角',30,180,110,5)],(t,angle)=>{
  const A=radial(0),B=radial(angle),P=radial(t),size=inscribed(angle,t)
  let s=circle(220,121,82,pale)+line(220,121,...A)+line(220,121,...B)+dot(220,121)+
    dot(...A)+dot(...B)+label(...radial(0,105),'A')+label(...radial(angle,105),'B')
  if(size===null)return [s,'P 与端点重合，圆周角无定义','改变 P 的位置，使它离开 A、B。']
  s+=(t>angle?arc(angle):'<path d="M302 121 A82 82 0 1 1 '+B+'" stroke="'+orange+'" stroke-width="4" fill="none"/>')+
    line(...P,...A,green)+line(...P,...B,green)+dot(...P,orange)
  return [s,'∠APB = '+f(size)+'°','沿圆拖动橙点 P。所对的弧不含 P，当前弧度数为 '+f(size*2)+'°。跨过端点后换弧。']
},polarDrag)
register([168,169],'展开一段扇形',[slider('圆心角',0,360,120,5),slider('半径',2,10,6)],(angle,r)=>{
  const scale=10*r
  const s=circle(220,121,scale,pale)+(angle===360?circle(220,121,scale,orange,'#e0f2ee'):angle?arc(angle,scale,true):'')+
    line(220,121,...radial(0,scale),green)+dot(220,121)
  return [s,'弧长 ≈ '+f(2*Math.PI*r*angle/360),'扇形面积 ≈ '+f(Math.PI*r*r*angle/360)+'。二者分别占周长、整圆面积的 '+angle+'/360。']
},polarDrag)
export function contacts(r,d){
  if(r<=0 || d<0)throw RangeError('半径须正，距离非负')
  if(d<r)return []
  if(d===r)return [[r,0]]
  const x=r*r/d,y=r*Math.sqrt((d-r)*(d+r))/d
  return [[x,y],[x,-y]]
}
register([171,172],'从一点作圆的切线',[slider('点 P 到圆心的距离',0,14,9,.25),slider('半径',2,5,4)],(d,r)=>{
  const toScreen=(x,y)=>[125+20*x,121-20*y]
  const O=toScreen(0,0),P=toScreen(d,0),tangents=contacts(r,d)
  let s=circle(...O,r*20)+dash(...O,...P,pale)+dot(...O)+dot(...P,orange)
  if(!tangents.length)return [s,'圆内的点无法作切线','向右拖动 P 直至它到达圆周。']
  if(tangents.length===1)return [s+line(P[0],10,P[0],232,orange),'恰有一条切线','此时 OP 等于半径，切线与半径垂直。']
  for(const [x,y] of tangents){
    const T=toScreen(x,y)
    const ux=(T[0]-O[0])/(20*r),uy=(T[1]-O[1])/(20*r)
    const vx=(P[0]-T[0])/len(P,T),vy=(P[1]-T[1])/len(P,T)
    const a=[T[0]-10*ux,T[1]-10*uy],b=[T[0]+10*vx,T[1]+10*vy],c=[a[0]+10*vx,a[1]+10*vy]
    s+=line(...O,...T,green)+line(...T,...P,orange)+line(...a,...c)+line(...b,...c)+dot(...T,green)
  }
  return [s,'两条切线段均长约 '+f(Math.sqrt(d*d-r*r)),'拖 P 比较圆内、圆上和圆外。半径与切线段构成直角，切线段长的平方为 '+f(d*d-r*r)+'。']
},x=>[(x-125)/20])
export function incircle(x,h){
  const a=Math.hypot(10-x,h),b=Math.hypot(x,h),c=10,sum=a+b+c
  return {x:(10*b+c*x)/sum,y:c*h/sum,r:10*h/sum}
}
register([173],'随顶点移动的内切圆',baseControls,(x,h)=>{
  const A=[100,190],B=[340,190],C=[100+24*x,190-h*24],inc=incircle(x,h),I=[100+24*inc.x,190-24*inc.y]
  let s=poly(pts(A,B,C))+circle(...I,24*inc.r,orange)+dot(...I,orange)+dot(...C,green)
  for(const [D,E] of [[A,B],[A,C],[B,C]]){
    const dx=E[0]-D[0],dy=E[1]-D[1],u=((I[0]-D[0])*dx+(I[1]-D[1])*dy)/(dx*dx+dy*dy)
    s+=dash(...I,D[0]+u*dx,D[1]+u*dy)
  }
  return [s,'内切圆半径 ≈ '+f(inc.r),'拖动上方顶点。内心到三边的距离始终相等，半径 = 面积 ÷ 半周长。']
},nudge)
register([174],'圆内接正多边形',[slider('边数',3,16,6),slider('外接圆半径',2,8,6)],(n,r)=>{
  const points=Array.from({length:n},(_,i)=>radial(360*i/n,12*r))
  const s=circle(220,121,12*r,pale)+poly(pts(...points))+line(220,121,...points[0])+line(220,121,...points[1])+line(...points[0],...points[1],orange)
  return [s,'圆心角 ≈ '+f(360/n)+'°','边长约 '+f(2*r*Math.sin(Math.PI/n))+'。边数为 6 时，边长恰等于半径。']
})
register([177,180],'平行截线与面积比',[slider('小三角形高度占比（%）',5,95,50,5)],v=>{
  const t=v/100, A=[181,24],B=[40,208],C=[400,208]
  const cut=([x,y])=>[A[0]+(x-A[0])*t,A[1]+(y-A[1])*t]
  const D=cut(B),E=cut(C)
  return [poly(pts(A,B,C))+poly(pts(A,D,E),orange)+line(...D,...E,orange),
    '小三角形占总面积 '+f(100*t*t)+'%','橙色截线始终平行于底边。对应边的长度比为 '+v+'%，面积比取其平方。']
},(_,y)=>[(y-24)*100/184])
register([182,183],'改变位似中心',[slider('中心横坐标',-3,2,1),slider('有向倍率',-2,2,1.5,.25)],(h,k)=>{
  const original=[[2,1],[3,1],[2,2]],o=cart(h,0)
  let s=baseGrid()+poly(pts(...original.map(p=>cart(...p))))+dot(...o,orange)
  if(k===0)return [s,'倍率为 0 时不构成位似','所有点压到一个点，不能保持相似。']
  const targets=original.map(([x,y])=>cart(h+(x-h)*k,y*k))
  targets.forEach((p,i)=>{s+=dash(...cart(...original[i]),...o,pale)+dash(...o,...p)})
  return [s+poly(pts(...targets),orange),'面积变为 '+f(k*k)+' 倍','先相对中心 ('+f(h)+', 0) 缩放，再加回中心。'+(k<0?'负号表示反向。':'沿同一射线。')+(targets.every(visible)?'':'部分顶点超出视窗。')]
})
// SSS. Two circles intersect on the perpendicular to their line of centres.
register([77],'三边确定顶点的位置',[slider('底边长 AB',1,10,6,.5)],d=>{
  const A=[209-11*d,120],B=[209+11*d,120]
  let s=circle(...A,88,green)+circle(...B,110,orange)+line(...A,...B)+dot(...A)+dot(...B)+label(A[0]-16,115,'A')+label(B[0]+16,115,'B')
  const dx=(d*d+16-25)/(2*d), h=Math.sqrt(Math.max(0,16-dx*dx))
  if(d>9)return [s,'两个圆没有交点','4＋5＜AB，不能围成三角形。']
  const P=[A[0]+22*dx,120-22*h], Q=[P[0],120+22*h]
  if(!h)return [s+dot(...P,orange),'三点共线，不能构成三角形','底边等于另两边之和或之差。']
  s+=poly(pts(A,P,B))+poly(pts(A,Q,B),orange)+dot(...P)+dot(...Q,orange)
  return [s,'两个顶点位置，三角形全等','半径分别为 4 和 5，镜像两点到 A、B 的距离相同。试把 AB 调到 1 或 9。']
})
export function fromAngles(a,b,d){
  if(a+b>=180 || a<=0 || b<=0 || d<=0)return null
  const c=180-a-b,leg=d*Math.sin(deg(b))/Math.sin(deg(c))
  return {x:leg*Math.cos(deg(a)),h:leg*Math.sin(deg(a)),c}
}
register([79],'从两端按角度作射线',[slider('∠A',15,110,45,5),slider('∠B',15,110,60,5),slider('夹边 AB',2,10,6)],(a,b,d)=>{
  const p=fromAngles(a,b,d)
  if(!p){
    const s=line(135,190,305,190)+line(135,190,135+150*Math.cos(deg(a)),190-150*Math.sin(deg(a)),green)+
      line(305,190,305-150*Math.cos(deg(b)),190-150*Math.sin(deg(b)),orange)+label(135,218,'A')+label(305,218,'B')
    return [s,a+b===180?'两射线平行':'两射线不能相交','两内角之和须小于 180°。']
  }
  const left=Math.min(0,p.x),right=Math.max(d,p.x),k=Math.min(27,340/(right-left),146/p.h)
  const u=220-(left+right)*k/2
  const A=[u,190],B=[u+d*k,190],C=[u+p.x*k,190-p.h*k]
  return [poly(pts(A,B,C))+line(...A,...C,green)+line(...B,...C,orange)+dot(...C,orange)+
    label(u,220,'A')+label(B[0],220,'B')+label(C[0],C[1]-12,'C'),
    '∠C = '+p.c+'°　AC ≈ '+f(Math.hypot(p.x,p.h)),
    '两角和夹边固定时，底边上方的交点唯一。若给非夹边，先补出第三角。长边超出视窗时会整体缩小。']
})
register([80],'直角、斜边和一条直角边',[slider('斜边 c',3,13,10),slider('直角边 a',1,12,6)],(c,a)=>{
  const x=93+a*20
  let s=line(93,212,x,212)+line(93,212,93,10,pale)+label((93+x)/2,235,'a = '+a)
  if(a>=c)return [s,'无法构成直角三角形','斜边须严格长于每一条直角边。']
  const b=Math.sqrt(c*c-a*a),scale=Math.min(20,180/b)
  const u=93+a*scale,v=212-b*scale
  s=poly(pts([93,212],[u,212],[93,v]))+line(93,v,u,212,orange)+rect(93,200,12,12)+label((93+u)/2,235,'a = '+a)+label((93+u)/2+27,(v+212)/2-11,'c = '+c)
  return [s,'另一直角边 ≈ '+f(b),'另一边的平方 = '+(c*c)+' − '+(a*a)+' = '+(c*c-a*a)+'，只能取正的平方根。']
})
register([81],'角内点到两边的垂距',[slider('P 与下边的夹角',5,55,30,5),slider('OP 长度',3,9,7)],(theta,r)=>{
  const at=(a,d)=>[80+d*22*Math.cos(deg(a)),211-d*22*Math.sin(deg(a))]
  const O=at(0,0),P=at(theta,r),D=at(0,r*Math.cos(deg(theta))),E=at(60,r*Math.cos(deg(60-theta)))
  const s=line(...O,...at(0,11))+line(...O,...at(60,10))+dash(...O,...at(30,10),pale)+
    line(...O,...P,green)+dash(...P,...D)+dash(...P,...E)+dot(...P,orange)+label(60,220,'O')+label(P[0]+17,P[1]-8,'P')
  return [s,'两垂距 ≈ '+f(len(P,D)/22)+' 与 '+f(len(P,E)/22),theta===30?'P 在 60° 角的平分线上，两段垂距相等。':'调整 OP 的方向，找两段橙线等长的位置。']
})
for(const id of [115,116])register([id],id===115?'从一个顶点分割多边形':'沿边走一周',[slider('边数',3,12,5)],n=>{
  const sides=Array.from({length:n},(_,i)=>radial(90+i*360/n,80))
  let s=poly(pts(...sides))
  if(id===115){
    s+=sides.slice(2,-1).map(p=>line(...sides[0],...p,orange)).join('')
    return [s,(n-2)+' 个三角形，内角和 '+((n-2)*180)+'°','从同一个顶点可作 '+(n-3)+' 条对角线。这里取正多边形演示，凸多边形都能这样分。']
  }
  for(let i=0;i<n;i++){
    const A=sides[i],B=sides[(i+1)%n],d=27/len(A,B)
    s+=line(...B,B[0]+d*(B[0]-A[0]),B[1]+d*(B[1]-A[1]),orange)
  }
  return [s,'每次转向约 '+f(360/n)+'°','橙线延续前进方向。沿正多边形走一圈，转向 '+n+' 次，外角和为 360°。']
})
register([166],'同圆的弦与圆心角',[slider('绿色弦对应角',15,165,75,5),slider('橙色弦对应角',15,165,110,5)],(a,b)=>{
  const chord=(angle,mid,col)=>{
    const p=radial(mid-angle/2,100),q=radial(mid+angle/2,100)
    return line(220,121,...p,pale)+line(220,121,...q,pale)+line(...p,...q,col)+dot(...q,col)+dot(...p,col)
  }
  const length=t=>f(10*Math.sin(deg(t/2)))
  return [circle(220,121,100,pale)+chord(a,90,green)+chord(b,270,orange)+dot(220,121),
    '弦长约 '+length(a)+' 和 '+length(b),'半径同为 5。'+(a===b?'圆心角相等，两条弦等长，所对劣弧也等长。':'调节两个较小圆心角，比较绿色和橙色的弦长。')]
})
register([175],'圆片在板上能排几行',[slider('圆片直径',2,12,6),slider('片间最小间距',0,3,0,.5)],(d,g)=>{
  const cols=Math.floor((30+g)/(d+g)),rows=Math.floor((20+g)/(d+g))
  let s=rect(70,21,300,200)
  for(let x=0;x<cols;x++)for(let y=0;y<rows;y++)s+=circle(70+5*d+10*x*(g+d),21+5*d+10*y*(g+d),5*d,orange)
  return [s,cols+' 列 × '+rows+' 行 = '+(cols*rows)+' 片','30 × 20 的板，边缘无须留空。横竖对齐，n 片之间只有 n−1 个间隔。错位排法另论。']
})
// Read a relation, a restricted domain, and a discrete table as different objects.
register([123],'竖线与图象的交点',[slider('竖线 x',-4,4,2,.25),slider('0 抛物线，1 圆',0,1,1)],(x,kind)=>{
  const h=kind?Math.sqrt(Math.max(0,9-x*x)):x*x/4
  const values=!kind?[h]:Math.abs(x)>3?[]:h===0?[0]:[-h,h]
  const s=baseGrid()+(kind?circle(220,121,66):'<path d="M132 33 Q220 209 308 33" stroke="'+green+'" stroke-width="3" fill="none"/>')+
    dash(220+x*22,0,220+x*22,242)+values.map(y=>dot(...cart(x,y),orange)).join('')
  return [s,'当前输入对应 '+values.length+' 个输出',kind?'竖线穿过圆时可能有两个交点，所以整个圆不表示 y 关于 x 的函数。':'在 −4≤x≤4 内，每个 x 恰好对应一个 y = x²/4。']
},dragX)
for(const id of [124,131])register([id],id===124?'水流尽的时刻':'场租与时间上限',[slider(id===124?'分钟':'小时',-1,7,2,.25)],t=>{
  const water=id===124,last=water?4:5,at=x=>water?8-2*x:12+4*x
  const baseline=water?144:199
  const pt=x=>[88+42*x,baseline-at(x)*(water?12:4.25)]
  const valid=t>=0&&t<=last,unit=water?' 升':' 元'
  const s=line(30,baseline,412,baseline)+line(88,230,88,18)+dash(...pt(-1),...pt(7),pale)+
    line(...pt(0),...pt(last),green)+dot(...pt(0))+dot(...pt(last))+dot(...pt(t),orange)+
    label(73,baseline+24,0)+label(88+42*last,baseline+25,last)+label(418,baseline+22,'t')+label(58,pt(0)[1]+4,at(0))
  return [s,valid?(water?'剩余水量 ':'场地费 ')+f(at(t))+unit:'超出允许的时间范围',
    (water?'余量 8−2t，0≤t≤4。':'场租 12＋4t，0≤t≤5。')+'绿色实线段含端点，灰色延长线只表示代数运算。']
},x=>[(x-88)/42])
register([125],'从一列数据找到一点',[slider('表中 x',-2,3,1)],x=>{
  const xs=[-2,-1,0,1,2,3],y=t=>1-2*t
  const s=baseGrid()+xs.map(t=>dot(...cart(t,y(t)),t===x?orange:green)).join('')+
    dash(...cart(x,y(x)),...cart(0,y(x)))+dash(...cart(x,y(x)),...cart(x,0))
  return [s,'所选点 ('+f(x)+', '+f(y(x))+')','输入 −2、−1、0、1、2、3，对应 5、3、1、−1、−3、−5。只给六列数据，不能随意连线。']
},dragX)
export function lineFromPoints(x,y){
  // First point is fixed at (−2,1).
  if(x===-2)return {kind:y===1?'同一点':'竖直线'}
  const k=(y-1)/(x+2)
  return {kind:k===0?'水平线':'一次函数',k,b:1+2*k}
}
register([129],'过两个点的直线',[slider('B 点横坐标',-5,5,2,.25),slider('B 点纵坐标',-4,4,3,.25)],(x,y)=>{
  const {kind,k,b}=lineFromPoints(x,y)
  const pts=dot(...cart(-2,1))+dot(...cart(x,y),orange)
  if(kind==='同一点')return [baseGrid()+pts,'两点重合','只有一个位置，可以作无数条直线。']
  if(kind==='竖直线')return [baseGrid()+line(176,0,176,242)+pts,'直线 x = −2','横差为 0，不能相除。竖直线无法写成 y = kx＋b。']
  const s=baseGrid()+graphLine(k,b,green)+dash(...cart(-2,1),...cart(x,1))+dash(...cart(x,1),...cart(x,y))+pts
  return [s,'斜率 ≈ '+f(k)+'　截距 ≈ '+f(b),'A (−2, 1) 固定。拖动橙点 B，纵差 '+f(y-1)+' 除以横差 '+f(x+2)+'。'+(k===0?'水平线表示常值函数。':'')]
},(x,y)=>[(x-220)/22,(121-y)/22])
register([132],'匀速节拍计数表',[slider('每分钟拍数',60,140,90,5),slider('整分钟数',1,5,4)],(rate,t)=>{
  let s=label(70,96,'分钟')+label(70,159,'拍数')
  for(let i=1;i<=5;i++)s+=rect(82+54*i,63,54,127,i===t?orange:pale)+label(109+54*i,96,i)+label(109+54*i,159,i*rate)
  return [s,t+' 分钟共 '+(t*rate)+' 拍','按完整分钟计数，每多一分钟多 '+rate+' 拍。拍数和时长成正比。']
})
register([141],'整理后再判断次数',[slider('右边 x² 的系数 m',-3,3,1)],m=>{
  const a=1-m
  return [label(220,90,'x² ＋ 3x = mx² ＋ 6')+label(220,151,(a===0?'':f(a)+'x² ＋ ')+'3x − 6 = 0',green),
    a?'一元二次方程':'一元一次方程','合并后 x² 的系数是 1−m = '+f(a)+'。'+(a?'二次项仍然存在。':'两边的二次项正好抵消。')]
})
register([143],'补出缺角的正方形',[slider('一次项系数 b',2,12,6,2)],b=>{
  const v=b/2,w=16*v
  const s=rect(105,15,112,112)+rect(217,15,w,112)+rect(105,127,112,w)+rect(217,127,w,w,orange)+label(161,79,'x²')+
    label(217+w/2,127+w/2+6,v*v,orange)
  return [s,'两边各加 '+v*v,'用正长度 x 示意。把 '+b+'x 平分为两条宽 '+v+' 的长条，再补橙色小正方形。左边变为 (x＋'+v+')²。']
})
for(const id of [145,146])register([id],id===145?'零因式与漏根':'根的和与积',[slider('第一根 p',-4,4,id===145?0:2),slider('第二根 q',-4,4,3)],(p,q)=>{
  const str=v=>v===0?'x':'(x '+(v>0?'− ':'＋ ')+Math.abs(v)+')'
  const term=(n,last='')=>n===0?'':(n<0?' − ':' ＋ ')+Math.abs(n)+last
  const s=label(220,89,str(p)+' · '+str(q)+' = 0')+label(220,153,'x²'+term(-p-q,'x')+term(p*q)+' = 0',green)
  return [s,'根的和 '+f(p+q)+'　根的积 '+f(p*q),p===q?'两个根重合，按重数计算和与积。':'两个根为 '+f(p)+' 与 '+f(q)+'。直接除去某个因式，会漏掉使它为零的根。']
})
register([147],'连续两次按比例改变',[slider('每次变化率（%）',-50,50,10,5)],rate=>{
  const vals=[100,100+rate,100*(1+rate/100)**2]
  const s=vals.map((v,i)=>rect(65+115*i,198-.71*v,68,.71*v,i===2?orange:green)+label(99+115*i,186-.71*v,f(v))+label(99+115*i,226,['原量','一次后','两次后'][i])).join('')
  return [s,'总变化率 '+f(vals[2]-100)+'%','初值 100。第二次以 '+f(vals[1])+' 为基数，最终值 = 100 × (1＋变化率)²。']
})
register([159],'固定里程下的平均速度',[slider('用时（小时）',1,6,1.5,.25)],t=>{
  const xy=u=>[40+60*u,205-180/u]
  const s=line(40,205,419,205)+line(40,205,40,12)+
    '<polyline points="'+pts(...Array.from({length:251},(_,i)=>xy(1+i/50)))+'" stroke="'+green+'" stroke-width="3" fill="none"/>'+
    rect(40,xy(t)[1],60*t,180/t,orange)+dot(...xy(t),orange)+label(100,231,'1')+label(400,231,'6')+label(21,31,'360')
  return [s,'平均速度 ≈ '+f(360/t)+' 千米/时','横轴为时间，纵轴为平均速度。固定 360 千米，仅取正数。时间翻倍，速度减半。']
},x=>[(x-40)/60])
const bars=values=>values.map((v,i)=>rect(40+66*i,200-10*v,43,10*v)+label(61+66*i,225,v)).join('')
register([134],'合班后的平均分',[slider('甲班人数',10,50,20),slider('乙班人数',10,50,30)],(p,q)=>{
  const w=340*p/(p+q),mean=(70*p+80*q)/(p+q)
  return [rect(50,78,w,90)+rect(50+w,78,340-w,90,orange)+label(50+w/2,130,'70')+label(220+w/2,130,'80',orange),
    '合并均分 ≈ '+f(mean),'条带宽度表示人数。总分 '+(70*p+80*q)+' 除以 '+(p+q)+'。'+(p===q?'两组人数一样，均分可直接平均。':'人数较多的一组权重更大。')]
})
register([135],'中位数和众数',[slider('第六个数',1,9,9)],v=>{
  const values=[1,1,3,5,8,v].sort((a,b)=>a-b)
  const count=n=>values.filter(x=>x===n).length
  const modes=[...new Set(values)].filter(x=>count(x)===Math.max(...values.map(count)))
  return [bars(values)+rect(168,35,116,198,orange),'中位数 '+f((values[2]+values[3])/2)+'　众数 '+modes.join('、'),
    '先排序，取中间两项的平均。出现次数最多的数可以有多个。']
})
for(const id of [136,137])register([id],'极差不变，方差会变吗',[slider('中间两数距均值',0,6,2)],d=>{
  const values=[2,8-d,8,8+d,14],variance=(72+2*d*d)/5
  return [bars(values)+dash(25,120,380,120),'极差 12　总体方差 '+f(variance),'平均数固定为 8。离均差之和总是零，五个离均差平方和为 '+(variance*5).toFixed(0)+'。']
})
register([138],'移动上下四分位数',[slider('第八个数',11,17,13),slider('第二个数',2,5,3)],(v,w)=>{
  const values=[1,w,5,6,8,10,11,v]
  const q1=(w+5)/2,q3=(10+11)/2
  const x=n=>30+22*n
  let s=line(29,128,412,128)+rect(x(q1),84,x(q3)-x(q1),88)+line(x(7),84,x(7),172,orange)
  values.forEach((a,i)=>{s+=dot(x(a),128)+label(x(a),i%2?206:63,a)})
  return [s,'Q₁ = '+f(q1)+'　Q₂ = 7　Q₃ = '+f(q3),'按上下各四个数分别取中位数。移动最大值，比较第三四分位数是否改变。']
})
register([139],'移动组界旁的数据',[slider('第十个观测值',0,19,10)],v=>{
  const values=[1,2,4,5,6,8,11,13,17,v],index=Math.floor(v/5)
  let s=''
  for(let i=0;i<4;i++){
    const n=values.filter(x=>Math.floor(x/5)===i).length
    s+=rect(60+80*i,195-30*n,80,30*n,i===index?orange:green)+label(100+80*i,183-30*n,n)+label(60+80*i,220,5*i)
  }
  return [s+label(380,220,'20'),v+' 归入 ['+5*index+', '+(5*index+5)+')','数据为 '+values.join('、')+'。每组含左端点，四组频数相加恒为 10。']
})
register([140],'达标人数和达标率',[slider('甲班达标人数（共 40 人）',0,40,32),slider('乙班达标人数（共 30 人）',0,30,25)],(a,b)=>{
  const s=rect(70,49,320,48,pale)+rect(70,142,320,48,pale)+rect(70,49,8*a,48)+rect(70,142,b*320/30,48,orange)+label(43,79,'甲')+label(43,172,'乙')
  return [s,'甲 '+f(a*2.5)+'%　乙约 '+f(100*b/30)+'%','两条底框各代表本班全体。'+(3*a===4*b?'达标率相同。':(3*a>4*b?'甲':'乙')+'班达标率更高。')+'只分析模拟数据。']
})
register([190],'点光源与投影放大',[slider('光源到物体的距离',2,9,4)],d=>{
  const h=160/d
  let s=line(390,18,390,224)+dot(50,121,orange)+line(50+34*d,105,50+34*d,137,green)
  for(const dir of [1,-1])s+=dash(50,121,390,121+dir*h)
  return [s+line(390,121-h,390,121+h,orange)+label(50,154,'光源')+label(390,232,'屏'),
    '影长 ≈ '+f(10/d),'长 1 的线段平行于屏。点光源到屏的距离固定为 10，影长与物距成反比。']
})
register([192],'用俯视图数方块',[0,1,2,3].map((i)=>slider(['前左','前右','后左','后右'][i]+'层数',1,3,i===0||i===3?2:1)),(...v)=>{
  const grid=(x,y,h)=>Array.from({length:h},(_,i)=>rect(x,y-26*i,26,26)).join('')
  const front=[Math.max(v[0],v[2]),Math.max(v[1],v[3])],side=[Math.max(v[2],v[3]),Math.max(v[0],v[1])]
  const s=front.map((n,i)=>grid(60+26*i,148,n)).join('')+side.map((n,i)=>grid(193+26*i,148,n)).join('')+
    v.map((n,i)=>rect(321+38*(i%2),136-38*Math.floor(i/2),38,38,orange)+label(340+38*(i%2),162-38*Math.floor(i/2),n)).join('')+
    label(86,206,'主视')+label(219,206,'左视')+label(359,206,'俯视层数')
  return [s,'方块总数 '+v.reduce((a,b)=>a+b),'方块自底层堆叠。主视和左视沿各自视线只显示最高列，俯视图中数字记录层数。']
})
for(const id of [194,195])register([id],'等可能与有利结果',[slider('正整数上限 n',2,12,10),slider('除数 k',1,12,3)],(n,k)=>{
  const count=Math.floor(n/k)
  let s=''
  for(let i=1;i<=n;i++){
    const x=64+62*((i-1)%6),y=i>6?142:54
    s+=rect(x-24,y,48,48,i%k?green:orange)+label(x,y+32,i,i%k?green:orange)
  }
  return [s,'抽到 '+k+' 的倍数的概率为 '+count+'/'+n,'从 1 到 '+n+' 等可能抽一个整数。橙色标出符合条件的结果。'+(!count?'此事件不可能发生。':count===n?'此事件必然发生。':'')]
})
register([196],'两次独立抛币的顺序',[slider('恰好几次正面',0,2,1)],k=>{
  const outcomes=['正正','正反','反正','反反']
  let s=label(60,129,'开始'),count=0
  for(let i=0;i<2;i++)s+=line(90,120,181,64+i*110,pale)+label(197,70+110*i,i?'反':'正')
  outcomes.forEach((str,i)=>{
    const hit=str.split('正').length-1===k,c=hit?orange:pale
    if(hit)count++
    s+=line(211,64+110*Math.floor(i/2),306,36+55*i,c)+label(345,43+55*i,str,hit?orange:ink)
  })
  return [s,'概率 '+count+'/4','均匀硬币，两次独立。四个有序结果等可能，正反和反正要分别列出。']
})
export function sampleBalls(red,blue,replace){
  const n=red+blue,den=n-(replace?0:1)
  const outcomes=[]
  for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(replace||i!==j)outcomes.push({i,j,hit:i<red&&j<red})
  return {outcomes,total:n*den,hits:red*(red-(replace?0:1))}
}
register([198],'放回与不放回',[slider('红球数',1,4,2),slider('蓝球数',1,4,1),slider('0 不放回，1 放回',0,1,0)],(red,blue,replace)=>{
  const n=red+blue,{outcomes,total,hits}=sampleBalls(red,blue,replace),left=220-12*n
  let s=''
  for(let i=0;i<n;i++)s+=label(left-18,47+24*i,i+1)+label(left+12+24*i,24,i+1)
  for(const {i,j,hit} of outcomes)s+=rect(left+i*24,28+j*24,24,24,hit?orange:pale)+(hit?dot(left+i*24+12,40+j*24,orange):'')
  return [s,'两次都是红球的概率 '+hits+'/'+total,'从 1 起编号，前 '+red+' 个为红球。列为第一次、行为第二次。'+(replace?'放回后可以再次抽中同一球。':'不放回，去掉对角线上的重复编号。')]
})
export function frequencies(n,seed){
  let count=0,state=seed
  const sequence=[]
  for(let i=1;i<=n;i++){
    state=(state*16807)%2147483647
    if(state<1073741824)count++
    sequence.push(count/i)
  }
  return {count,sequence}
}
register([199],'模拟抛币的累计频率',[slider('模拟次数',10,500,100,10),slider('模拟组号',1,20,5)],(n,group)=>{
  const {count,sequence}=frequencies(n,group*78233)
  const path=sequence.map((f,i)=>(45+i*350/(n-1))+','+(201-170*f)).join(' ')
  const s=line(45,201,410,201)+line(45,201,45,18)+dash(45,116,395,116)+label(22,120,'0.5')+
    label(23,36,'1')+label(45,227,'1')+label(395,227,n)+
    '<polyline points="'+path+'" fill="none" stroke="'+green+'" stroke-width="2"/>'
  return [s,'正面 '+count+' 次，频率约 '+f(count/n),'可复现的伪随机模拟，横轴为累计次数。橙线表示理论概率 0.5。频率不会每一步都更接近它。']
})
register([200],'前面的结果会影响下一次吗',[slider('已连续出现正面的次数',1,10,5)],n=>{
  const s=label(108,125,'连续正面 '+n+' 次')+line(188,120,278,56,green)+line(188,120,278,186,orange)+label(335,63,'正面 1/2')+label(335,193,'反面 1/2')
  return [s,'下一次反面的概率仍为 1/2','每次独立、硬币均匀。同时要求前 '+n+' 次正面且下一次反面的概率才是 1/'+2**(n+1)+'。']
})
