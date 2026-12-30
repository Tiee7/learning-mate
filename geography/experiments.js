// The visuals below are quantitative plots: signed degrees, graticule projection,
// local solar time, geometric day length and monthly temperature/rainfall.
function experiment(root,key) {
  const {mod,coord,rad}=geo
  const range=(label,name,min,max,v,step=1)=>'<label class="range">'+label+'<output id="'+name+'Val"></output><input type="range" name="'+name+'" min="'+min+'" max="'+max+'" value="'+v+'" step="'+step+'"></label>'
  const select=(label,name,choices,index=0)=>'<label class="select">'+label+'<select name="'+name+'">'+choices.map((t,i)=>'<option value="'+i+'" '+(i===index?'selected':'')+'>'+t+'</option>').join('')+'</select></label>'
  const stats=entries=>'<dl>'+entries.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>'
  const plot=(content,h,desc)=>'<svg class="plot" viewBox="0 0 400 '+h+'" role="img" aria-label="'+desc+'">'+content+'</svg>'
  const label=(x,y,t,c='')=>'<text x="'+x+'" y="'+y+'" class="'+c+'">'+t+'</text>'
  const line=(x1,y1,x2,y2,c='grid')=>'<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" class="'+c+'"/>'
  const draw=(text,html,hint)=>{view.innerHTML=html; readout.innerHTML=text; note.textContent=hint}
  const plans={
    legend:'',
    map:select('图例','legend',['研学路线','水文调查'])+select('指北方向','north',['向上 ↑','向右 →','向下 ↓','向左 ←'])+select('比例尺','scale',['1∶10 000','1∶25 000','1∶50 000','1∶100 000'],1),
    grid:range('经度 · 西负东正','lon',-180,180,-10)+range('纬度 · 南负北正','lat',-90,90,30),
    spin:range('零度经线平均太阳时','hour',0,23,12)+range('测站经度','lon',-180,180,60,5),
    orbit:range('从春分起的公转角度','angle',0,360,90)+range('测站纬度','lat',-89,89,40)+'<div class="buttons">'+['春分','夏至','秋分','冬至'].map((s,i)=>'<button data-angle="'+i*90+'">'+s+'</button>').join('')+'</div>',
    wind:select('风的来向','wind',['北风','东风','南风','西风'],1)+select('山脊走向','axis',['南北','东西'])+select('空气','vapor',['湿润','干燥']),
    climate:select('模拟站','station',geo.stations.map(s=>s[0]),1)+range('读取月份','month',1,12,7),
    region:select('模拟站','site',['甲站','乙站','丙站','丁站'],2)+range('已知证据','clues',1,3,1),
    density:range('甲人口','n1',5,100,60,5)+range('甲面积','a1',500,5000,3000,100)+range('乙人口','n2',5,100,30,5)+range('乙面积','a2',500,5000,1000,100)
  }
  root.innerHTML='<div class="view"></div><div class="readout" aria-live="polite"></div><div class="controls '+key+'">'+plans[key]+'</div><p class="note"></p>'
  const view=root.querySelector('.view'), readout=root.querySelector('.readout'),note=root.querySelector('.note')
  const get=name=>root.querySelector('[name="'+name+'"]')
  const value=name=>Number(get(name).value)
  const caption=(name,text)=>{root.querySelector('#'+name+'Val').textContent=text}
  function map(){
    const d=[10000,25000,50000,100000][value('scale')],n=value('north')*90
    const s=geo.scale(d,n)
    const [a,b]=value('legend')?['井口','水位站']:['营地','观测站']
    let svg=''
    for(let i=0;i<=6;i++)svg+=line(47+i*45,16,47+i*45,241)
    for(let i=0;i<=5;i++)svg+=line(47,16+i*45,317,16+i*45)
    svg+=line(92,196,272,61,'highlight')+label(92,203,'●','mark')+label(272,68,'▲','mark')
    svg+=label(92,224,'A · '+a)+label(272,42,'B · '+b)
    svg+=label(361,47,'北')+label(361,76,['↑','→','↓','←'][value('north')],'mark')
    draw(stats([['B 在 A 的',s.dir+'方'],['原图直线','5 厘米'],['实地直线',s.km+' 千米']]),plot(svg,252,'A 到 B 向右四格、向上三格')+'<div class="legend">● '+a+'　▲ '+b+'　<span>原图每格 1 厘米</span></div>',
      '向右 4 格、向上 3 格，直线长 5 格。以指北标为起点顺时针约 '+Math.round(s.bearing)+'°。屏幕缩放不改变原图数据。')
  }
  // Reuse pixels from the existing worksheet, keeping the original file untouched.
  // Positions are in the 1489×2105 page coordinate system. Exclude the answer row.
  const symbols=['洲界线','铁路','水库','时令河湖','长城','常年河湖','港口','高速公路','省级行政中心','沙漠']
  const order=[1,6,8,3,4,7,0,5,2,9]
  const hints=['点与短段交替','黑白相间','横线上带三角形','虚线河湖','方齿状','实线带水面','圆内有锚','双平行线','两道同心圆','密集点纹']
  let cursor=0
  const seen=new Set()
  function legend(){
    const i=order[cursor],x=[67,333,592,928,1183][i%5],y=i<5?1616:1814
    // Scale the source uniformly. Its containing frame is 242×113 in page units.
    const frame='<div class="viewport"><img src="../pages/1.jpg" alt="练习页图例，特征为'+hints[i]+'" style="left:-'+x/242*100+'%;top:-'+y/113*100+'%"></div>'
    const choices=symbols.map((s,n)=>'<button data-symbol="'+n+'">'+s+'</button>').join('')
    const footer='<div class="row"><button id="prevSymbol">上一张</button><span>已认出 '+seen.size+' / 10</span><button id="nextSymbol">下一张</button></div>'
    draw('', '<div class="symbols"><div>原页辨认 · '+(cursor+1)+' / 10</div>'+frame+'<div class="buttons">'+choices+'</div>'+footer+'</div>','取自站内七上默写小纸条第 1 页。此处仅练习这一页的约定，实地读图须查本图图例。')
    view.querySelectorAll('[data-symbol]').forEach(b=>b.onclick=()=>{
      const ok=i===Number(b.dataset.symbol)
      if(ok)seen.add(i)
      view.querySelector('.row span').textContent='已认出 '+seen.size+' / 10'
      note.textContent=ok?'答对了。'+hints[i]+'，代表'+symbols[i]+'。':'再观察。当前图例是'+hints[i]+'，你选的图例特征是'+hints[Number(b.dataset.symbol)]+'。'
      b.setAttribute('aria-pressed',String(ok))
    })
    view.querySelector('#prevSymbol').onclick=()=>{cursor=mod(cursor-1,10);legend()}
    view.querySelector('#nextSymbol').onclick=()=>{cursor=mod(cursor+1,10);legend()}
  }
  function grid(){
    const lon=value('lon'),lat=value('lat')
    const polar=Math.abs(lat)===90
    caption('lon',polar?'极点无唯一经度':coord(lon));caption('lat',coord(lat,true))
    // Orthographic projection looking at the equator. Clip at the visible limb.
    const center=lon-35
    const x=(dl,y)=>200+108*Math.cos(y*rad)*Math.sin(dl*rad)
    const y=p=>128-108*Math.sin(p*rad)
    let svg='<circle cx="200" cy="128" r="108" class="globe"/>'
    for(let i=-75;i<=75;i+=15)svg+=line(x(-90,i),y(i),x(90,i),y(i),i?'grid':'axis')
    const meridian=(d,c)=>{
      let path=''
      for(let i=-90;i<=90;i+=2)path+=(i===-90?'M':'L')+x(d,i)+' '+y(i)
      return '<path class="'+c+'" d="'+path+'"/>'
    }
    for(let i=-180;i<180;i+=15){
      const delta=geo.wrap(i-center)
      if(Math.abs(delta)<90)svg+=meridian(delta,'grid')
    }
    if(!polar)svg+=meridian(35,'highlight')+line(x(-90,lat),y(lat),x(90,lat),y(lat),'warm')
    svg+='<circle cx="'+x(35,lat)+'" cy="'+y(lat)+'" r="5" fill="#fff"/>'
    svg+=label(200,14,'北极')+label(200,255,'南极')+label(45,132,'赤道')
    const [ns,ew]=geo.hemispheres(lon,lat)
    draw(stats([['南北',ns],['东西',ew],['纬线圈长／赤道',(100*Math.cos(lat*rad)).toFixed(1)+'%']]),plot(svg,264,polar?'全部经线汇聚于极点':'经线高亮，交点为所选位置')+'<div class="legend"><b>'+(polar?'全部经线在此汇聚':'经线 '+coord(lon))+'</b>　<em>'+coord(lat,true)+'</em></div>',
      '球面正投影跟随所选经线转动。20°W 和 160°E 分东西半球，赤道分南北。两极的纬线圈缩为点。')
  }
  function spin(){
    const h=value('hour'),lon=value('lon'), t=geo.clock(h,lon)
    const time=t.hours+':'+String(t.minutes).padStart(2,'0')
    caption('hour',h+':00');caption('lon',Math.abs(lon)===180?(lon>0?'向东算 180°':'向西算 180°'):coord(lon))
    let svg='<path d="M100 123 A100 100 0 0 1 300 123Z" fill="#39786c"/><circle cx="200" cy="123" r="100" class="grid"/>'
    for(let i=0;i<360;i+=15){
      const a=(i+15*h-180)*rad
      const x=r=>200+r*Math.sin(a), y=r=>123-r*Math.cos(a)
      svg+=line(x(92),y(92),x(100),y(100))
      if(i%90===0)svg+=label(x(70),y(70)+5,coord(geo.wrap(i)))
    }
    const a=(lon+15*h-180)*rad
    const x=200+100*Math.sin(a),y=123-100*Math.cos(a)
    svg+=line(200,123,x,y,'warm')+'<circle cx="'+x+'" cy="'+y+'" r="6" fill="#ffd094"/>'
    svg+=label(200,15,'正午')+label(200,242,'午夜')+label(61,128,'06:00')+label(339,128,'18:00')
    const m=t.hours*60+t.minutes
    draw(stats([['地方平均太阳时',(t.day<0?'前日 ':t.day?'次日 ':'')+time],['理想赤道站',m===360||m===1080?'晨昏交界':m>360&&m<1080?'白昼':'黑夜']]),plot(svg,252,'南极上空看赤道，亮半圆为昼，测站以金色点表示'),
    '从南极上空看，地球顺时针自转。以二分日赤道为例，忽略均时差和折射。经度每向东 1°，地方平均太阳时快 4 分钟。'+(Math.abs(lon)===180?'东西经 180° 是同一条经线。两个端点按相反方向累计，钟点相同，日期标记相差一天。模型不表示法定日期界线。':''))
  }
  function orbit(){
    const a=value('angle'),lat=value('lat'),delta=geo.declination(a),day=geo.daylight(lat,delta)
    caption('angle',a+'°');caption('lat',coord(lat,true))
    const x=i=>44+i/360*322, y=d=>184-d*6.5
    let svg=''
    for(let i=0;i<=24;i+=6)svg+=line(44,y(i),366,y(i))+label(22,y(i)+5,i+'h')
    let path=''
    for(let i=0;i<=360;i++)path+=(i?'L':'M')+x(i)+' '+y(geo.daylight(lat,geo.declination(i)))
    svg+='<path class="highlight" d="'+path+'"/>'
    ;['春分','夏至','秋分','冬至','春分'].forEach((s,i)=>{svg+=label(x(i*90),208,s)})
    svg+=line(x(a),18,x(a),184,'warm')+'<circle cx="'+x(a)+'" cy="'+y(day)+'" r="6" fill="white"/>'
    draw(stats([['太阳直射',coord(Number(delta.toFixed(1)),true)],['白昼',day.toFixed(1)+' 小时'],['黑夜',(24-day).toFixed(1)+' 小时']]),plot(svg,221,'所选纬度全年昼长曲线，横轴为北半球节气，纵轴为小时'),
      '横轴按公转角度等分，节气以北半球命名。地轴倾角取 23.5°，按太阳中心算几何昼长，不计折射、地形和太阳视半径。')
  }
  function wind(){
    const f=value('wind'),axis=value('axis'),wet=!value('vapor')
    const [result,desc]=geo.slope(f,axis,wet)
    const dirs=['北','东','南','西']
    const records=[0,1,2,3].map(i=>'<div class="tile '+(i===f?'active':'')+'"><small>'+dirs[i]+'侧</small><strong>'+(i%2===axis?'山脊沿线':i===f?'先受风':i===(f+2)%4?'背风':'横向')+'</strong></div>').join('')
    draw(stats([['空气移动',dirs[f]+' → '+dirs[(f+2)%4]],['判断',result]]),'<div class="matrix">'+records+'</div>',desc+'。本实验只比较正交或平行于山脊的来风，不预测实际降水。')
  }
  function climate(){
    const {t,r,delta,total,share}=geo.climate(value('station')),m=value('month')-1
    caption('month',(m+1)+' 月')
    const x=i=>46+i*28, yt=v=>205-(v+10)*4,yr=v=>205-v*.8
    let svg='<rect x="'+(x(m)-13)+'" y="14" width="26" height="192" fill="#326058"/>'
    for(let i=0;i<=4;i++)svg+=line(30,205-40*i,368,205-40*i)+label(15,210-40*i,i*10-10,'temp')+label(384,210-40*i,i*50)
    svg+=label(15,24,'℃','temp')+label(383,24,'mm')
    for(let i=0;i<12;i++)svg+='<rect x="'+(x(i)-8)+'" y="'+yr(r[i])+'" width="16" height="'+r[i]*.8+'" fill="'+(i===m?'#bdf6ff':'#62bfc5')+'"/>'+label(x(i),225,i+1)
    svg+='<polyline class="warm" points="'+t.map((v,i)=>x(i)+','+yt(v)).join(' ')+'"/><circle cx="'+x(m)+'" cy="'+yt(t[m])+'" r="5" fill="#ffe6b9"/>'
    draw(stats([['年较差',delta+' ℃'],['年降水',total+' mm'],['6–8 月占比',Number(share.toFixed(1))+'%']]),plot(svg,235,'模拟站月均温与月降水。左轴气温右轴降水，下方为月份。')+'<div class="legend">'+(m+1)+' 月　<em>曲线 '+t[m]+' ℃</em>　<b>柱 '+r[m]+' mm</b></div>',
      '年较差用最高与最低月均温相减，年降水量累加十二个月。甲乙两站年雨量相同，比较它们在 6 至 8 月的分配。')
  }
  function region(){
    const [answer,...info]=geo.regions[value('site')],n=value('clues')
    caption('clues',n+' / 3')
    const evidence=info.slice(0,3).map((s,i)=>'<li>'+(i<n?s:'尚未读取')+'</li>').join('')
    const choices=geo.regions.map(([name])=>'<button data-region="'+name+'" '+(n<3?'disabled':'')+'>'+name+'</button>').join('')
    draw('', '<div class="region"><ol>'+evidence+'</ol><div class="buttons">'+choices+'</div></div>', n<3?'拖动证据滑块，收集三条线索后再选。':'按典型组合选择，模拟数据不能替代实地划界。')
    view.querySelectorAll('button').forEach(btn=>btn.onclick=()=>{
      note.textContent=(answer===btn.dataset.region?'判断正确。':'再核对一遍。')+info[3]
    })
  }
  function density(){
    const p=['n1','a1','n2','a2'].map(k=>{caption(k,value(k)+(k[0]==='n'?' 万人':' km²'));return value(k)})
    const numbers=geo.density(...p)
    const bars=numbers.map((n,i)=>'<div class="barplot">'+['甲','乙','合并'][i]+'<span><i style="width:'+n/Math.max(...numbers)*100+'%"></i></span><b>'+Number(n.toFixed(1))+'</b></div>').join('')
    draw('', '<div class="bars">人口密度 · 人／平方千米'+bars+'</div>','用总人口除以总面积。两个地区合并前，先分别把人口、面积相加。条长以本组最大值为基准。')
  }
  const render={map,legend,grid,spin,orbit,wind,climate,region,density}[key]
  root.oninput=render
  root.querySelectorAll('[data-angle]').forEach(b=>b.onclick=()=>{get('angle').value=b.dataset.angle;render()})
  render()
}
