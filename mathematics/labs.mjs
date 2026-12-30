// All diagrams represent mathematical constructions or plotted data.
const ink='#204454', green='#007f70', orange='#be4c26', pale='#c4d8d6'
const f=x=>Number(x.toFixed(3)).toString().replace('-','−')
const line=(x,y,u,v,c=ink,dash='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke="'+c+'" stroke-dasharray="'+dash+'" stroke-width="2"/>'
const label=(x,y,s,c=ink)=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" text-anchor="middle">'+s+'</text>'
const circle=(x,y,r,c=green,fill='none')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+c+'" stroke-width="2"/>'
const dot=(x,y,c=green)=>circle(x,y,6,c,c)
const poly=(points,c=green)=>'<polygon points="'+points+'" stroke="'+c+'" stroke-width="2.5" fill="'+c+'" fill-opacity=".09"/>'
const rect=(x,y,w,h,c=green)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" fill-opacity=".12" stroke="'+c+'" stroke-width="2"/>'
const formula=(top,bottom)=>label(220,103,top,green)+label(220,151,bottom,ink)
const deg=a=>a*Math.PI/180
const range=(n,cb)=>Array.from({length:n},(_,i)=>cb(i)).join('')
export const axisX=x=>220+40*x
const axis=()=>line(10,123,430,123)+line(430,123,421,118)+line(430,123,421,128)+
  range(41,i=>line(20+10*i,123,20+10*i,i%4?118:111,i%4?pale:ink))+
  range(11,i=>label(20+i*40,152,f(i-5)))
const baseGrid=()=>range(21,i=>line(i*22,0,i*22,242,pale))+
  range(11,i=>line(0,11+22*i,440,11+22*i,pale))+
  line(0,121,440,121)+line(220,0,220,242)+label(426,145,'x')+label(204,20,'y')+
  label(207,141,'0')+label(242,141,'1')+label(205,104,'1')
export const fnValue=(id,x,k,b)=>id===26?k*(x-b)**2-2:id===27?(x===0?null:k/x):k*x+b
export const position=t=>({x:65+31*t,y:56,area:25})
export const lens=(d,r=80)=>({count:d<r?2:d===r?1:0,half:d<=r?Math.sqrt((r-d)*(r+d)):0})
function graph(id,[k,b,u]){
  const at=x=>fnValue(id,x,k,b)
  // Separate polylines prevent any join across the asymptote.
  const stroke=(a,z)=>{
    const p=range(z-a+1,j=>{
      const x=(a+j)/50
      return (220+22*x)+','+(121-22*at(x))+' '
    })
    return '<polyline fill="none" stroke="'+green+'" stroke-width="3" points="'+p+'"/>'
  }
  const y=at(u)
  const coeff=k===1?'':k===-1?'−':f(k)
  const expr=id===26?'y = '+f(k)+' × (x '+(b<0?'+ ':'− ')+Math.abs(b)+')² − 2':
    id===27?'y = '+f(k)+' / x':'y = '+coeff+'x'+(b===0?'':(b<0?' − ':' + ')+Math.abs(b))
  let svg=baseGrid()+(id===27?stroke(-500,-1)+stroke(1,500):stroke(-500,500))
  if(id===26)svg+=line(220+22*b,0,220+22*b,242,orange,'5 6')+dot(220+22*b,165)
  if(y!==null && Math.abs(y)<=5.4){
    const px=220+22*u,py=121-22*y
    svg+=line(px,121,px,py,orange,'4 4')+line(220,py,px,py,orange,'4 4')+dot(px,py,orange)
  }
  const note=y===null?'x = 0 时无定义，曲线在这里断开。':
    'P ('+f(u)+', '+f(y)+')'+(Math.abs(y)>5.4?' 在当前视窗外。':'')+
    (id===27?'　xy = '+k:id===26?'　对称轴 x = '+b:'　横坐标每加 1，纵坐标变化 '+f(k))
  return [svg,expr,note]
}
const slider=(name,min,max,start,step=1)=>({name,min,max,start,step})
const x=slider('横坐标 x',-4,4,1,.25)
const slope=slider('系数 k',-3,3,1)
const intercept=slider('常数 b',-3,3,1)
const point=slider('点 P',-5,5,-2.5,.25)
const side=slider('共同倍数',1,8,4)
const shift=slider('输入值',-5,5,2)
const rot=slider('逆时针角度',0,360,90,15)
const bound=slider('离圆心距离',0,10,5)
const specs=[
  ['镜像与距离',point],
  ['两步位移',slider('起点',-2,2,-2),slider('向右为正',-3,3,3)],
  ['排成一行',slider('正方形个数',1,8,4)],
  ['拆开括号',shift],
  ['方程两边相差多少',shift],
  ['平角中的两角',slider('第一个角',0,180,65,5)],
  ['平行线与截线',slider('倾角',30,150,65,5)],
  ['夹住平方根',slider('被开方数',0,25,12)],
  ['坐标平移',slider('向右为正',-4,4,3),slider('向上为正',-3,3,2)],
  ['两式的公共解',shift],
  ['解集的边界',slider('端点',-4,4,2),slider('含端点（1 表示含）',0,1,0)],
  ['百分比与圆心角',slider('占比 %',0,100,35,5)],
  ['固定两边试拼',slider('第三边',3,11,7)],
  ['全等与翻折',slider('翻到另一侧',0,1,0)],
  ['折痕到两点',point],
  ['面积分配律',side],
  ['逆用分配律',side],
  ['观察约分后的空点',shift],
  ['算术平方根',shift],
  ['勾股定理',slider('水平直角边',1,9,4),slider('竖直直角边',1,6,3)],
  ['动点与等面积',slider('从左上角出发的路程',0,10,3,.1)],
  ['输入与输出',slope,intercept,x],
  ['斜率与截距',slope,intercept,x],
  ['离群值对均值的影响',slider('第五个数',2,18,12)],
  ['根的个数',slider('参数 m',-4,9,4)],
  ['顶点与对称轴',slider('二次项系数',-3,3,1),slider('顶点横坐标',-3,3,1),x],
  ['双曲线的两支',slider('比例系数',-6,6,4),x],
  ['绕中心旋转',rot],
  ['弦与半径',slider('圆心到弦的距离',0,8,4)],
  ['直线与圆的交点',bound],
  ['长度与面积之比',slider('放大倍数',1,3,2,.5)],
  ['锐角与边长比',slider('锐角',5,85,30,5)],
  ['三个方向看长方体',slider('进深',1,6,3)],
  ['两个骰子的和',slider('目标点数',2,12,7)]
]
export function config(id,lesson){
  if(id===1 && lesson===1)return ['零线与水位',slider('参考线高度（厘米）',0,10,8)]
  if(id===1 && lesson===2)return ['约分后再分类',slider('分子',-8,8,-6),slider('分母',1,6,3)]
  return specs[id-1]
}
export function draw(id,nums,lesson){
  const [a,b]=nums
  if(id===1 && lesson===1){
    const y=199-16*a
    return [rect(90,30,260,169)+rect(90,119,260,80,'#2473ae')+line(70,y,370,y,orange,'6 4')+
      range(11,i=>line(68,199-i*16,86,199-i*16)+(i%2 && i!==5?'':label(50,204-i*16,i)))+label(222,152,'固定水位 5 cm'),
      '相对读数　'+f(5-a)+' cm','橙色虚线是新零线。水面始终离槽底 5 厘米。']
  }
  if(id===1 && lesson===2)return [formula(a+' / '+b,'≈ '+f(a/b)),a%b===0?'整数':'非整数的有理数','分母非零，先检查能否整除。近似值保留至多三位小数。']
  if(id===1 || id===15){
    const p=axisX(a),q=axisX(-a)
    return [axis()+line(220,59,220,187,pale,'5 4')+line(220,91,p,91,green)+line(p,91,p,123,green)+dot(p,123)+
      (a?dot(q,123,orange):'')+label(220,35,'P = '+f(a)+'　　 相反数 = '+f(-a)),
      '到原点的距离　'+f(Math.abs(a)),a?'绿点和橙点的距离为 '+f(2*Math.abs(a))+' 个单位。':'两点重合，零的相反数还是零。']
  }
  if(id===2)return [axis()+line(axisX(a),123,axisX(a+b),123,orange)+dot(axisX(a),123)+dot(axisX(a+b),123,orange),
    f(a)+' ＋ ('+f(b)+') = '+f(a+b),'从绿色起点到橙色终点。位移为零时两点重合。']
  if(id===3)return [range(a,i=>rect(220-22*a+44*i,95,44,44))+label(220,180,'n = '+a),'共 '+(3*a+1)+' 根棒','第一块 4 根，以后每块添 3 根。']
  if(id===4)return [formula('5x − (2x − 3)','5x − 2x ＋ 3 = 3x ＋ 3'),'x = '+f(a)+' 时，值为 '+f(3*a+3),'改变 x，两种形式的值始终相同。']
  if(id===5 || id===10){
    const l=id===5?2*a+1:7-a,r=id===5?7:a+1
    return [formula(id===5?'2x ＋ 1 = 7':'y = 7 − x　与　y = x ＋ 1',f(l)+(l===r?' = ':l<r?' < ':' > ')+f(r)),
      l===r?'找到解　x = '+a+(id===10?'，y = '+l:''):'还差 '+Math.abs(l-r),'分别代入 x，试到两个值相等。']
  }
  if(id===6 || id===7){
    const r=deg(a),v=120*Math.cos(r),h=120*Math.sin(r)
    const rays=id===6?line(45,163,395,163)+line(220,163,220+v,163-h,green)+dot(220,163):
      line(38,75,402,75)+line(38,165,402,165)+
      line(220-62/Math.tan(r),182,220+62/Math.tan(r),58,green)+dot(220+45/Math.tan(r),75)+dot(220-45/Math.tan(r),165)
    return [rays,a+'° ＋ '+(180-a)+'° = 180°',id===6?'改变分界射线，观察平角。':'两条横线平行，同旁内角互补。倾角从向右方向逆时针量起。']
  }
  if(id===8)return [axis()+dot(axisX(Math.sqrt(a)),123),'√'+a+' ≈ '+f(Math.sqrt(a)),Number.isInteger(Math.sqrt(a))?'刚好落在整数刻度。':'两端整数为 '+Math.floor(Math.sqrt(a))+' 和 '+Math.ceil(Math.sqrt(a))+'。']
  if(id===9)return [baseGrid()+line(176,143,176+22*a,143,orange)+line(176+22*a,143,176+22*a,143-22*b,green)+dot(176,143,orange)+dot(176+22*a,143-22*b),
    '终点 ('+f(a-2)+', '+f(b-1)+')','从 (−2, −1) 先横移再纵移，每格一个单位。']
  if(id===11)return [axis()+line(axisX(a),123,425,123,green)+circle(axisX(a),123,7,green,b?green:'white'),
    'x '+(b?'≥ ': '> ')+f(a),b?'实心，等于端点也成立。':'空心，端点不能取。']
  if(id===12)return [circle(220,120,78,pale)+
    '<circle cx="220" cy="120" r="39" fill="none" stroke="'+green+'" stroke-width="78" pathLength="100" stroke-dasharray="'+a+' '+(100-a)+'" transform="rotate(-90 220 120)"/>',
    a+'% 对应 '+f(a*3.6)+'°','圆心角 = 360° × 类别占比。']
  if(id===13){
    const dx=(a*a+25-36)/(2*a),h=Math.sqrt(Math.max(0,25-dx*dx))
    return [poly('75,185 '+(75+25*a)+',185 '+(75+dx*25)+','+(185-25*h))+label(220,220,'第三边 '+a),
      a===11?'退化成线段':'两边固定为 5 与 6',a===11?'两边和等于第三边，不能围成三角形。':'1 < '+a+' < 11，满足三角形三边关系。']
  }
  if(id===14)return [poly('90,121 350,121 150,35')+poly('90,121 350,121 150,'+(a?207:35),orange)+line(60,121,380,121),
    a?'关于底边所在直线对称':'两三角形重合','沿公共边翻折，三条对应边的长度都不变。']
  if(id===16 || id===17)return [rect(60,71,40*a,100)+rect(60,71,15*a,100,orange)+label(60+7.5*a,128,'3')+label(60+27.5*a,128,'5'),
    '3 × '+a+' ＋ 5 × '+a+' = '+8*a,'长条两部分横向比例为 3 ∶ 5。竖向归一化，滑动改变共同倍数。']
  if(id===18)return [formula('(x² − 1) / (x − 1)',a===1?'0 / 0':f(a*a-1)+' / '+f(a-1)),a===1?'原式无意义':'结果　'+f(a+1),'约分得 x＋1，仍需排除 x＝1。']
  if(id===19)return [formula('√(x²) = |x|','√'+(a*a)+' = '+Math.abs(a)),a<0?'负数变为它的相反数':'值保持不变','先平方再开算术平方根。']
  if(id===20)return [poly('90,195 '+(90+26*a)+',195 90,'+(195-26*b))+rect(90,183,12,12)+label(90+13*a,218,a)+label(65,195-13*b,b),
    '斜边长 ≈ '+f(Math.hypot(a,b)),a+'² ＋ '+b+'² = '+(a*a+b*b)+'，再取算术平方根。']
  if(id===21){
    const p=position(a)
    return [rect(65,56,310,155)+poly('65,211 375,211 '+p.x+',56')+line(p.x,56,p.x,211,orange,'6 5')+dot(p.x,56,orange)+label(p.x,38,'P')+label(220,233,'10')+label(43,140,'5'),
      '面积恒为 '+p.area,'左右拖动 P，底长 10，高 5。橙色虚线表示高。']
  }
  if([22,23,26,27].includes(id)){
    const view=graph(id,id===27?[a,0,b]:nums)
    if(a===0 && id!==22)return [baseGrid(),'系数为 0，模型不成立',id===26?'这时图象退化为常值函数。':id===27?'反比例函数要求 k ≠ 0。':'常值函数不属于一次函数。']
    return view
  }
  if(id===24){
    const vals=[2,4,5,6,a],avg=(17+a)/5,med=[...vals].sort((x,y)=>x-y)[2]
    return [range(5,i=>rect(61+66*i,210-10*vals[i],44,10*vals[i])+label(83+66*i,229,vals[i]))+line(41,210-10*avg,399,210-10*avg,orange,'6 3'),
      '均值 '+f(avg)+'　中位数 '+med,'橙线是平均数。试着把第五个数调得很大。']
  }
  if(id===25)return [axis()+(a<0?'':dot(axisX(Math.sqrt(a)),123)+dot(axisX(-Math.sqrt(a)),123,orange)),
    'x² = '+f(a),a<0?'没有实根。':a===0?'两个根重合于零。':'两个不同的实根，约为 ±'+f(Math.sqrt(a))+'。']
  if(id===28){
    const px=220+86*Math.cos(deg(a)),py=121-86*Math.sin(deg(a))
    return [circle(220,121,86,pale)+line(220,121,306,121,orange)+line(220,121,px,py,green)+dot(px,py)+dot(220,121),
      '逆时针 '+a+'°','半径取 1，点的坐标约为 ('+f((px-220)/86)+', '+f((121-py)/86)+')。']
  }
  if(id===29 || id===30){
    const {count,half}=lens(a,8),yy=121-10*a
    const seg=count===2?line(220-10*half,yy,220+10*half,yy,orange):''
    const points=count?dot(220-10*half,yy,orange)+dot(220+10*half,yy,orange):''
    return [circle(220,121,80)+dot(220,121)+line(60,yy,380,yy)+line(220,121,220,yy,green,'4 4')+seg+points,
      ['相离 · 无交点','相切 · 一个交点','相交 · 两个交点'][count],
      count===2?'半径 8，弦长约 '+f(2*half)+'。垂足到两端等距。':count?'距离等于半径，此时没有非零长度的弦。':'距离大于半径 8。']
  }
  if(id===31)return [poly('65,205 '+(65+100*a)+',205 65,'+(205-58*a))+poly('65,205 165,205 65,147',orange),
    '面积变为 '+f(a*a)+' 倍','底和高分别变为原来的 '+a+' 倍。']
  if(id===32){
    const dx=176*Math.cos(deg(a)),dy=176*Math.sin(deg(a))
    return [poly('113,208 '+(113+dx)+',208 '+(113+dx)+','+(208-dy))+rect(103+dx,198,10,10)+label(113,232,a+'°'),
      'sin ≈ '+f(dy/176)+'　cos ≈ '+f(dx/176),'以左下角为参照，tan ≈ '+f(dy/dx)+'。斜边长度固定为 1。']
  }
  if(id===33)return [rect(38,29,100,60)+rect(194,29,20*a,60,orange)+rect(38,111,100,20*a)+
    label(93,20,'正面')+label(248,20,'左面')+label(244,155,'下方为俯视图'),
    '长 5，高 3，进深 '+a,'正面面积 15，左面 '+3*a+'，俯视 '+5*a+'。']
  if(id===34){
    let hits=0
    const table=range(6,i=>range(6,j=>{
      const yes=i+j+2===a
      if(yes) hits++
      return rect(130+i*30,31+j*30,30,30,yes?orange:pale)+(yes?dot(145+i*30,46+j*30,orange):'')
    }))
    return [table+range(6,i=>label(145+i*30,22,i+1)+label(111,52+i*30,i+1)),
      '点数和为 '+a+'　概率 '+hits+'/36','两枚骰子均匀且相互独立。每格是一种等可能结果。']
  }
  throw Error('Unknown chapter '+id)
}

// A unit-speed point walks up, across and down the sides of a 10 × 5 rectangle.
// Time and position are in physical units, independent of SVG scaling.
export function walk(t) {
  if(!Number.isFinite(t) || t<0 || t>20) throw RangeError('时间应在 0 至 20 秒内')
  const x=Math.min(10,Math.max(0,t-5))
  const h=Math.min(t,5,20-t)
  return {x,h,area:5*h}
}
export function walkDiagram(t){
  const {x,h,area}=walk(t)
  const px=30+x*17,py=162-h*17
  const tx=250+8*t,ty=162-3.4*area
  const shape=rect(30,77,170,85)+poly('30,162 200,162 '+px+','+py)+
    line(px,py,px,162,orange,'5 3')+dot(px,py,orange)+label(px,py-15,'P',orange)+
    label(115,188,'底长 10')+label(114,32,'位置')
  const chart=line(250,162,423,162)+line(250,162,250,54)+
    line(250,162,290,77,green)+line(290,77,370,77,green)+line(370,77,410,162,green)+
    line(290,77,290,162,pale,'5 5')+line(370,77,370,162,pale,'5 5')+
    line(250,77,290,77,pale,'5 5')+label(231,84,'25')+
    [0,5,15,20].map(s=>label(250+8*s,188,s)).join('')+
    line(tx,162,tx,ty,orange,'4 4')+dot(tx,ty,orange)+label(330,32,'面积')+label(331,221,'时间（秒）')
  const phase=t<5?'沿左边向上，高每秒增加 1。':t<15?'沿上边向右，高始终为 5。':t<20?'沿右边向下，高每秒减少 1。':'到达右下角，面积回到 0。'
  return [shape+chart,'高 '+f(h)+'　面积 '+f(area),'从左下角出发，每秒走 1 个单位。'+phase]
}
