// Original application exercises. These are independent of any recorded narration.
const data=require('./geo.json')
const lessons=[
  {title:'亚洲的自然环境',short:'河流',art:'tarim',tag:'G15 · 亚洲案例',title2:'亚洲的河流都流向大海吗？',
    look:'沿着河道观察两岸。沙漠中有水，能说明这条河一定通海吗？',
    prompt:'沿河追踪时，哪条河的水系不通向海洋？',
    options:['叶尼塞河','长江','塔里木河','印度河'],key:2,
    why:'塔里木河属于内流河。中部高、四周低有助于解释一些大河的流向，不能推出所有河流都入海。',
    link:'https://slt.xinjiang.gov.cn/xjslt/c114427/202309/bb16da3959cb4ebea8ba35fe76077e8e.shtml',cite:'新疆水利厅 · 内流河',next:'亚洲的人文环境'},
  {title:'亚洲的人文环境',short:'人口',art:'plain',tag:'G08 · G10 · G12 · G15',title2:'人口相同，哪里住得更密？',
    look:'河边有农田、桥梁和城镇。能从一幅画中数出当地的人口密度吗？',
    prompt:'甲地 12 万人、300 平方千米。乙地 24 万人、1200 平方千米。哪里更密？',
    options:['甲地','乙地','两地相同','还要知道气候才能算'],key:0,
    why:'甲地每平方千米 400 人，乙地 200 人。解释人口为何集中，还要查水源、交通和就业等证据。',
    link:'https://www.un.org/en/desa/WUP-2025',cite:'联合国 · 城市化与人口',next:'日本'},
  {title:'日本',short:'工业',art:'harbour',tag:'G25 · 工业区位',title2:'工厂一定要建在港口旁吗？',
    look:'在画面中先找码头，再找厂房。假如大部分原料改从内陆购买，运输账会怎样变？',
    prompt:'按本课设定，进口原料占 60% 时，哪种选址的周成本更低？',
    options:['港区厂','内陆厂','两地都是 7000 元','离港近就一定更低'],key:2,
    why:'港区厂运费 5000 元，另计场地差额 2000 元。内陆厂运费 7000 元。输入来源改变，选址优势也会改变。',
    link:'https://www.pref.gunma.jp/site/invest/688180.html',cite:'日本群马县 · 内陆汽车产业',next:'东南亚'},
  {title:'东南亚',short:'海峡',art:'strait',tag:'G19 · 海上通道',title2:'马六甲海峡有替代通道吗？',
    look:'两岸夹着一条水道。要判断船去哪里，还需要知道起讫港、船型和通航条件。',
    prompt:'马六甲海峡暂时不能通行，船从印度洋驶往东亚，该怎样判断？',
    options:['只换到新加坡海峡就行','所有船都只能停航','任何船都能改走巽他海峡','按船型和港口复核其他通道'],key:3,
    why:'马六甲和新加坡海峡在常见航路上前后相接。巽他、龙目等可作候选，具体还要看吃水、航程与通航条件。',
    link:'https://www.eia.gov/todayinenergy/detail.php?id=32452',cite:'美国能源信息署 · 替代通道',next:'印度'},
  {title:'印度',short:'季风',art:'rain',tag:'G20 · 南亚案例',title2:'印度两岸的雨季同步吗？',
    look:'稻田上空正下着雨。单看一次天气，能确定这里哪个月通常降水最多吗？',
    prompt:'金奈站 10—12 月降水合计超过 6—9 月，这说明什么？',
    options:['全印度冬季雨量都更多','东南沿海秋末仍可能多雨','只要雨季准时就会丰收','10 月起全国都进入旱季'],key:1,
    why:'金奈站 10—12 月合计 862.4 毫米。印度东南沿海能受到东北季风带来的降水，农业还受灌排条件等影响。',
    link:'https://mausam.imd.gov.in/chennai/mcdata/ne_monsoon_2023.pdf#page=5',cite:'印度气象部门 · 东北季风',next:'俄罗斯'}
]
const waters=[
 ['叶尼塞河','北冰洋','图中的河段大致向北，河流经叶尼塞湾汇入北冰洋。'],
 ['长江','太平洋','金沙江和长江中下游的部分河段总体向东。长江经东海通向太平洋。'],
 ['印度河','印度洋','印度河经过山地和平原，总体向西南流入阿拉伯海，属于印度洋水系。'],
 ['塔里木河','内流区','水在内陆汇集，不通外海。画面只标出部分河段，线的末端不代表河口。']
]
const channels=[
 ['马六甲海峡','苏门答腊岛与马来半岛之间。经这条水道向东南航行，可接新加坡海峡。'],
 ['新加坡海峡','位于新加坡岛以南。它和马六甲海峡前后相接，不能单独替代前一段。'],
 ['巽他海峡','苏门答腊岛和爪哇岛之间，通往爪哇海。是否适航仍要逐船、逐段核实。']
]
const defaults=[{river:0,lon:94},{people:12,area:1200},{share:80},{channel:0},{month:7}]
const density=({people,area})=>Math.round(people*10000/area*10)/10
const costs=share=>[13000-100*share,1000+100*share]
const rain=month=>data.rain.map(a=>a[month-1])
const sum=(a,b)=>data.rain.map(row=>Math.round(row.slice(a-1,b).reduce((acc,x)=>acc+x,0)*10)/10)
const dec=n=>n.toFixed(1)
const fmt=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',')
function reading(i,s){
  if(i===0)return [waters[s.river][0],waters[s.river][1],waters[s.river][2]]
  if(i===1){
    const d=density(s)
    return ['乙地每平方千米',d+' 人',d===400?'密度相同。实际分布还要观察聚落和道路。':
      (d<400?'甲地更密。':'乙地更密。')+'人口密度等于人口数除以面积。地形、水源、交通和就业都可能影响分布。']
  }
  if(i===2){
    const [p,u]=costs(s.share),diff=Math.abs(p-u)
    return ['进口原料占 '+s.share+'%',diff?(p<u?'港区':'内陆')+'省 '+fmt(diff)+' 元':'两地成本相同',
      '太平洋沿岸和濑户内海沿岸有工业集聚，群马县也有内陆汽车产业。这里只比较两项成本。']
  }
  if(i===3)return ['水道 '+(s.channel+1),...channels[s.channel]]
  const [w,e]=rain(s.month)
  return [s.month+' 月 · 两站相比',w>e?'孟买雨量较多':'金奈雨量较多',
    '孟买 '+dec(w)+' 毫米，金奈 '+dec(e)+' 毫米。'+(s.month>=10?'东南沿海在东北季风期也能迎来明显降雨。':'比较 7 月和 11 月，观察两站雨季差异。')]
}
const fps=24,seconds=26
function sceneAt(i,frame){
  const t=frame/fps
  const phase=t<4?'intro':t<16?'demo':t<21?'question':'answer'
  const p=Math.max(0,Math.min(1,(t-4)/12))
  const state={...defaults[i]}
  const k=Math.min(3,Math.floor(p*4))
  const step=Math.min(2,Math.floor(p*3))
  if(i===0){state.river=k;state.lon=80+23*Math.sin(p*Math.PI)}
  if(i===1){state.people=[12,12,24][step];state.area=[300,1200,1200][step]}
  if(i===2){state.share=p<.2?90:p>.8?30:90-Math.round((p-.2)*100)}
  if(i===3)state.channel=step
  if(i===4)state.month=[7,11,12][step]
  return {phase,state,t,k,step,progress:Math.max(0,Math.min(1,frame/(seconds*fps-1)))}
}
module.exports={data,lessons,waters,channels,defaults,density,costs,rain,sum,dec,fmt,reading,fps,seconds,sceneAt}
