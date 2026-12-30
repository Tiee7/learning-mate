const raw=require('./geo.json')
const colors=['#066259','#ae4217','#513683']
const one=n=>n.toFixed(1)
const total=xs=>Math.round(xs.reduce((n,x)=>n+x,0)*10)/10
const juneToAugust=s=>total(s.p.slice(5,8))
const annual=s=>total(s.p)
const range=s=>Math.round((Math.max(...s.t)-Math.min(...s.t))*10)/10
const coord=(d,isLon=false)=>Math.abs(d).toFixed(2)+'°'+(d===0?'':isLon?d<0?'W':'E':d<0?'S':'N')
const letter=i=>'ABC'[i]
const short=(kind)=>kind==='t'?'℃':'mm'
const route=[
 {label:'只知道载重吨',answer:'信息不足',why:'还要查当次吃水、船宽和适用的通航规定。'},
 {label:'已获通行许可',answer:'可以比较两条路',why:'运河可用，但选哪条还要比较时间、费用与安全条件。'},
 {label:'禁行且不减载或转运',answer:'绕行好望角',why:'题设只允许两条路线，排除运河后只剩绕行非洲南端。'}]
function revenue(share,fall){
 if(![share,fall].every(v=>Number.isFinite(v)&&v>=0&&v<=100))throw RangeError('请输入 0 到 100 间的比例')
 return Math.round((100-share*fall/100)*100)/100
}
const notes=[
 {g:'G27',name:'俄罗斯',title:'越往北，冬天会冷多少？',month:0,metric:'t',
  sub:'从两座站读冬温差，再判断这条证据能否解释铁路走向。',
  stat:'气温年较差',calc:s=>one(range(s))+' ℃',
  aside:'西伯利亚大铁路从莫斯科通往符拉迪沃斯托克（海参崴）。两个端点都不能当作国界的极点。',
  fact:'1 月，较南的伊尔库茨克比 Tura 暖 16.4 ℃。两站对照不能替代沿线调查。',
  limit:'解释线路还要结合地形、冻土、人口、产业和运输需求。'},
 {g:'G21',name:'西亚',title:'少雨和油运，分别看什么证据？',month:6,metric:'p',
  sub:'看波斯湾附近一站的月降水，再换一份航运条件作判断。',
  stat:'全年各月降水合计',calc:s=>one(annual(s))+' mm',
  aside:'只比较从波斯湾到欧洲西部的两条路线，一条经苏伊士运河，另一条绕行好望角。假定绕行可行。',
  fact:'该站各月降水量常年值合计 132.7 mm。7 月显示 0.0 mm，不能推出每年 7 月都无雨。',
  limit:'水资源还要查河流、地下水、用水需求等。船舶通航要另查当次条件。'},
 {g:'G22',name:'欧洲西部',title:'两片海岸，夏天一样湿润吗？',month:6,metric:'p',
  sub:'对比爱尔兰香农与法国南部马赛附近的站点，观察牧草生长的水分条件。',
  stat:'6 至 8 月降水合计',calc:s=>one(juneToAugust(s))+' mm',
  aside:'夏季有水分有利于牧草生长。奶牛养殖还会考虑饲料、市场需求和冷链运输。',
  fact:'6 至 8 月，香农比 Marignane 多 167.6 mm 降水。两地的夏季降水节律不同。',
  limit:'不能把整个欧洲西部都归为同一种气候，也不能据此排除谷物种植。'},
 {g:'G16',name:'撒哈拉以南非洲',title:'离赤道更近，气温就更高吗？',month:6,metric:'t',
  sub:'对照两站的纬度、海拔与气温。再试一个完全独立的出口收入算例。',
  stat:'观测站海拔',calc:s=>s.h+' m',
  aside:'设出口收入初值为 100，只有某种商品价格下跌，所有销量和其他商品价格不变。',
  fact:'7 月，内罗毕这座站比阿比让低 7.7 ℃。它更接近赤道，海拔却高了 1617 m。',
  limit:'海拔是解释线索，还须考虑海陆位置等因素。两站不能概括非洲全洲。'},
 {g:'G30',name:'澳大利亚',title:'东南部的首都也靠海吗？',month:6,metric:'t',
  sub:'从三处机场看东南部的沿海与内陆，再比较南半球 1 月和 7 月。',
  stat:'观测站海拔',calc:s=>s.h+' m',
  aside:'长期地理隔离限制了许多陆生动物种群的交流，有助于独立演化。化石记录也显示，这里曾有大型食肉动物。',
  fact:'东南部也有内陆城市。首都堪培拉在内陆，悉尼和墨尔本靠海。',
  limit:'圆点代表机场气象站。沿海位置和气温差都不能单独决定城市规模。'}
]
// Blank areas beyond the land layer are marine background. No border or route inference.
function project([w,e,s,n]){
 const k=Math.cos((s+n)/2*Math.PI/180), z=Math.min(432/((e-w)*k),244/(n-s))
 const point=(x,y)=>[240+(x-(w+e)/2)*z*k,140+((s+n)/2-y)*z]
 const [x,y]=point(w,n),[x1,y1]=point(e,s)
 return {point,x,y,x1,y1}
}
function scale({sites},kind){
 const a=sites.flatMap(s=>s[kind])
 let step=kind==='t'?10:Math.max(...a)>200?100:Math.max(...a)>100?25:10
 const min=kind==='p'?0:Math.floor(Math.min(0,...a)/step)*step
 const max=Math.ceil(Math.max(...a)/step)*step
 const ticks=Array.from({length:(max-min)/step+1},(_,i)=>min+i*step)
 return {min,max,ticks,y:v=>224-196*(v-min)/(max-min)}
}
const cases=notes.map((c,i)=>({...c,...raw[i],id:'q7'+String(i+6).padStart(2,'0')}))
const questions=[
 [
  ['1 月，B 站比 A 站暖多少？',['16.4 ℃','51.6 ℃','−16.4 ℃'],0,'用 B 减 A，−17.6 减去 −34.0。负数相减要看清符号。'],
  ['能仅凭这两站，确定西伯利亚大铁路的最佳路线吗？',['能，选更暖的地方','能，选海拔更低的地方','不能，还缺沿线和运输需求资料'],2,'站点给出局部气候证据，工程条件和沿线需求另需调查。']
 ],[
  ['7 月降水常年值写作 0.0 mm，说明什么？',['整个西亚全年无雨','该站这项常年值按图示精度为零','这个月每年都不降雨'],1,'地点、时段和数值精度都有限定。'],
  ['只知载重吨，能断定油轮必须绕行吗？',['不能，还要核实船宽、吃水及通航限制','必须绕行好望角','一定能通行'],0,'两个方案里，只有明确运河不可用且不能减载或转运，才可排除运河方案。']
 ],[
  ['6 至 8 月两站降水合计相差多少？',['65.3 mm','292.6 mm','167.6 mm'],2,'230.1 减 62.5 得 167.6。65.3 是单看 7 月的差。'],
  ['关于欧洲西部农业，哪项推断更稳妥？',['牧场多就不种谷物','部分地区适合牧草，奶业还要看市场','两站代表整个地区'],1,'两座站已显示夏季降水差异，粮食种植和奶业也能在同一区域并存。']
 ],[
  ['7 月，哪项符合站点读数？',['A 更近赤道却更凉','B 海拔更高','两地月均气温相同'],0,'A 在南纬 1.33°、海拔 1624 m，月均气温 17.7 ℃。'],
  ['初值 100，主商品占 80%，单价下跌 25%，其余不变。能推出什么？',['收入变成 75','一定有贸易逆差','出口收入降至 80，逆差未知'],2,'减少 80 × 25% 即 20。还缺进口额，无法确定差额。']
 ],[
  ['从三站位置看，哪个机场在内陆、离海更远？',['悉尼机场','堪培拉机场','墨尔本机场'],1,'堪培拉位于东南部内陆。三点是机场站，位置不代表整座城市的范围。'],
  ['能较好解释澳大利亚独特动物群的机制是？',['长期地理隔离，种群独立演化','从未出现大型食肉动物','所有动物都停止演化'],0,'海洋限制部分陆生动物往来。隔离不等于没有捕食者或停止演化。']
 ]]
module.exports={cases,questions,colors,coord,letter,one,short,route,revenue,project,scale,annual,juneToAugust,range}
