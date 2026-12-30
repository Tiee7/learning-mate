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
register([78],'转动一边，固定夹角',[slider('两边的夹角',20,140,55,5),slider('镜像翻折',0,1,0)],(angle,flip)=>{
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
      label(145,232,'A')+label(295,232,'B')+label(C[0],C[1]-10,'C')+label(D[0],D[1]-10,'D')+dot(...D,orange)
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
register([129,130],'两条直线的公共点',[slider('绿线斜率 k',-3,3,1),slider('绿线截距 b',-4,4,2),slider('橙线斜率 m',-3,3,-1),slider('橙线截距 n',-4,4,0)],(k,b,m,n)=>{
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
