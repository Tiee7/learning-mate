import React,{useMemo} from 'react'
import {geoPath,geoGraticule,geoOrthographic,geoEquirectangular,geoLength,geoInterpolate,geoDistance} from 'd3-geo'
import settings from './model.cjs'
const {data,waters,channels,density,costs,dec,fmt,sum}=settings
const land={type:'MultiPolygon',coordinates:data.land}
const shore={type:'MultiPolygon',coordinates:data.coasts}
const grid=geoGraticule().step([15,15])()
const ink='#16383b',muted='#476265',orange='#c34720',sea='#145e75',green='#087664',soft='#e6efea'
const selected='#ffe7be'
const marks=data.rivers.map(r=>({type:'MultiLineString',coordinates:r}))
const riverPaths=marks.map(r=>({length:geoLength(r),pieces:r.coordinates.flatMap(points=>points.slice(1).map((pt,i)=>({
  interpolate:geoInterpolate(points[i],pt),length:geoDistance(points[i],pt)
})))}))
function position(index,f){
  const {pieces,length}=riverPaths[index]
  let left=length*f
  for(const piece of pieces){
    if(left<=piece.length)return piece.interpolate(left/piece.length)
    left-=piece.length
  }
  return pieces.at(-1).interpolate(1)
}
function label(text,x,y,style={}){
  return <text x={x} y={y} fill={ink} fontWeight="700" fontSize="24" style={style}>{text}</text>
}
function bubble(x,y,text,accent=sea){
  const width=text.length*24+26
  return <g><rect x={x-width/2} y={y-25} width={width} height={43} rx="10" fill={accent}/>
    {label(text,x,y+5,{fill:'#fff',textAnchor:'middle',fontSize:23})}</g>
}
function Globe({s,t}){
  const {path,project,world,mesh}=useMemo(()=>{
    const project=geoOrthographic().rotate([-s.lon,-34]).translate([326,261]).scale(239).precision(.3)
    const path=geoPath(project).digits(1)
    return {project,path,world:path(land),mesh:path(grid)}
  },[s.lon])
  const river=s.river, coord=project(position(river,.6))
  const time=t===null?.65:((t+2)%3)/3
  const [x,y]=project(position(river,time))
  const [lx,ly]=[[473,85],[536,317],[138,376],[144,158]][river]
  return <>
    <circle cx="326" cy="261" r="241" fill="#cce5ec" stroke="#87acb0" strokeWidth="1"/>
    <path d={world} fill="#e6d6aa" stroke="#998f6f" strokeWidth="1"/>
    <path d={mesh} stroke="#486760" strokeOpacity=".35" fill="none" strokeWidth=".9"/>
    {marks.map((m,i)=><path key={i} d={path(m)} stroke={i===river?orange:sea} strokeWidth={i===river?5:3} fill="none" strokeLinecap="round"/>)}
    <path d={'M'+coord.join(',')+' L'+lx+','+ly} fill="none" stroke={orange} strokeWidth="1.9" strokeDasharray="4 3"/>
    {bubble(lx,ly,waters[river][0],orange)}
    <circle cx={x} cy={y} r="7.5" fill={orange} stroke="white" strokeWidth="3"/>
    {label('中心经线',22,33,{fontSize:19,fill:muted})}{label(Math.round(s.lon)+'°E',22,64)}
    {label('球面正射',634,483,{textAnchor:'end',fontSize:19,fill:muted})}
  </>
}
const seaProject=geoEquirectangular().center([102,0]).translate([330,260]).scale(1500).precision(.1)
const seaPath=geoPath(seaProject).digits(2)(shore)
function Straits({s,t}){
  const loc=[[107,94],[520,160],[537,343]]
  return <g>
    <defs><clipPath id="straitClip"><rect x="57" y="12" width="540" height="492" rx="18"/></clipPath></defs>
    <g clipPath="url(#straitClip)">
      <rect width="650" height="520" fill="#cde5eb"/>
      <path d={seaPath} fill="#ebdeb9" stroke="#958768" strokeWidth="1.1" fillRule="evenodd"/>
      <line x1="57" x2="597" y1="260" y2="260" stroke={sea} strokeWidth="1.2" strokeDasharray="5 6"/>
      {label('赤道',68,248,{fontSize:20,fill:sea})}
      {label('马来半岛',341,155,{fontSize:19,textAnchor:'middle',transform:'rotate(55deg)',transformOrigin:'341px 155px',paintOrder:'stroke',stroke:'#f6eac9',strokeWidth:'3px'})}
      {label('苏门答腊岛',281,251,{fontSize:21,transform:'rotate(43deg)',transformOrigin:'281px 251px',paintOrder:'stroke',stroke:'#f6eac9',strokeWidth:'4px'})}
      {label('爪哇岛',479,463,{fontSize:19,paintOrder:'stroke',stroke:'#f6eac9',strokeWidth:'4px'})}
      {label('印度洋',135,423,{fontSize:27,fill:sea})}
      {label('南海',524,95,{fontSize:25,fill:sea})}
      {label('北 ↑',560,43,{fontSize:20,textAnchor:'middle'})}
    </g>
    {data.straits.map((pt,n)=>{
      const [x,y]=seaProject(pt),[a,b]=loc[n],active=n===s.channel,highlight=active?orange:sea
      return <g key={n}>
        <line x1={x} x2={a} y1={y} y2={b} stroke={highlight} strokeWidth="2.4"/>
        {active&&<circle r={19+(t===null?0:Math.sin(t*4)*3)} cx={x} cy={y} fill="none" stroke={highlight} strokeWidth="2.4"/>}
        <circle cx={x} cy={y} r={active?9:6} fill={highlight} stroke="white" strokeWidth="2"/>
        {bubble(a,b,channels[n][0],highlight)}
      </g>
    })}
  </g>
}
function Pop({s}){
  const values=[400,density(s)]
  return <>
    {label('人口密度',32,52,{fontSize:30})}
    {label('单位　人 / 平方千米',620,50,{fontSize:21,textAnchor:'end',fill:muted})}
    {values.map((v,i)=><g key={i} transform={'translate(34 '+(111+i*174)+')'}>
      {label((i===0?'甲地　12 万人 ÷ 300':'乙地　'+s.people+' 万人 ÷ '+s.area)+' km²',0,0,{fontSize:23})}
      {label(String(v),580,0,{fontSize:32,textAnchor:'end',fill:i?orange:green})}
      <rect x={0} y={22} width={580} height={48} rx={7} fill={soft}/>
      <rect x={0} y={22} width={v/1600*580} height={48} rx={5} fill={i?orange:green}/>
      {[0,400,800,1200,1600].map((a,n)=><g key={a}>
        <line x1={n*145} x2={n*145} y1={74} y2={84} stroke="#496b6c"/>
        {label(String(a),n*145,109,{fontSize:18,fontWeight:500,fill:muted,textAnchor:'middle'})}
      </g>)}
    </g>)}
    <rect x="30" y="441" width="590" height="54" rx={10} fill={soft}/>
    {label('控制一个变量，比较总人口和面积的影响',325,477,{fontSize:23,textAnchor:'middle'})}
  </>
}
function Costs({s}){
  const [a,b]=costs(s.share)
  return <>
    {label('运费与场地差额',29,48,{fontSize:28})}
    {label('单位　元 / 周',620,46,{fontSize:21,textAnchor:'end',fill:muted})}
    <rect x="30" y="79" width={20} height={20} fill={green}/>{label('原料运费',60,97,{fontSize:21})}
    <rect x="192" y="79" width={20} height={20} fill={orange}/>{label('场地差额',222,97,{fontSize:21})}
    {[a,b].map((v,i)=>{
      const freight=i?v:v-2000
      return <g key={i} transform={'translate(30 '+(155+i*124)+')'}>
        {label(i?'内陆厂':'港区厂',0,0,{fontSize:24})}
        {label(i?fmt(v):fmt(freight)+' + 2,000 = '+fmt(v),590,0,{fontSize:26,textAnchor:'end'})}
        <rect y="20" width="590" height="45" rx="4" fill={soft}/>
        <rect y="20" width={freight/13000*590} height="45" fill={green}/>
        {!i&&<rect x={freight/13000*590} y="20" width={2000/13000*590} height="45" fill={orange}/>}
      </g>
    })}
    {label('每周 100 吨 · 运价 1 元 /（吨·千米）',30,397,{fontSize:24})}
    {label('港区厂　进口料运 10 千米，本地料运 110 千米',30,441,{fontSize:22,fill:muted})}
    {label('内陆厂　进口料运 110 千米，本地料运 10 千米',30,481,{fontSize:22,fill:muted})}
  </>
}
function Rain({s}){
  const mid=sum(6,9),late=sum(10,12)
  return <>
    <rect x="23" y="24" width={20} height={20} fill={sea}/>{label('孟买 43057',54,43,{fontSize:22})}
    <rect x="219" y="24" width={20} height={20} fill={orange}/>{label('金奈 43279',249,43,{fontSize:22})}
    {label('月降水量 / 毫米',631,43,{fontSize:21,textAnchor:'end',fill:muted})}
    <rect x={57+(s.month-1)*47.5} y={73} width={45} height={297} rx="6" fill={selected}/>
    {[0,200,400,600,800].map(v=><g key={v}>
      <line x1={55} x2={628} y1={338-.32*v} y2={338-.32*v} stroke="#acbfbb" strokeWidth="1.4"/>
      {label(v,49,345-.32*v,{fontSize:18,fill:muted,fontWeight:500,textAnchor:'end'})}
    </g>)}
    {Array.from({length:12},(_,i)=><g key={i}>
      {[0,1].map(j=><rect key={j} x={64+i*47.5+j*16.5} y={338-data.rain[j][i]*.32}
        width={14} height={data.rain[j][i]*.32} fill={j?orange:sea}/>)}
      {label(i+1,80+i*47.5,362,{fontSize:19,textAnchor:'middle',fill:i+1===s.month?ink:muted})}
    </g>)}
    {label('月',643,362,{fontSize:18,textAnchor:'end'})}
    {label('合计 / 毫米',26,411,{fontSize:21,fill:muted})}
    {label('6—9 月',338,411,{fontSize:21,textAnchor:'middle',fill:muted})}
    {label('10—12 月',534,411,{fontSize:21,textAnchor:'middle',fill:muted})}
    {['孟买','金奈'].map((name,i)=><g key={i}>
      {label(name,26,451+i*39,{fontSize:23,fill:i?orange:sea})}
      {label(dec(mid[i]),338,451+i*39,{fontSize:24,textAnchor:'middle'})}
      {label(dec(late[i]),534,451+i*39,{fontSize:24,textAnchor:'middle'})}
    </g>)}
  </>
}
const names=['点击切换河段，红点表示水流方向','面积与人口密度比较','港区与内陆运输成本','马六甲、新加坡和巽他海峡位置','孟买和金奈逐月降水量']
const components=[Globe,Pop,Costs,Straits,Rain]
const foot=['Natural Earth · 节选河段，连线仅用于标注','教学模拟数据 · 两地均为虚构案例','教学模拟数据 · 场地差额以内陆厂为基准','Natural Earth · 等距圆柱投影，定位点不作导航','日本气象厅 ClimatView · 1991—2020 年平均']
export default function Panel({i,s,t=null}){
  const View=components[i]
  return <section className="plate"><svg viewBox="0 0 650 520" role="img" aria-label={names[i]}>
    <View s={s} t={t}/>
  </svg><div className="source">{foot[i]}</div></section>
}
