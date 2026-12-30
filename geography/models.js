const geo = (() => {
  const rad = Math.PI / 180
  const mod = (x,n) => ((x%n)+n)%n
  const wrap = x => mod(x+180,360)-180
  const coord = (x,lat=false) => Math.abs(x)+'°'+(x===0||(!lat&&Math.abs(x)===180)?'':lat?(x>0?'N':'S'):(x>0?'E':'W'))
  function hemispheres(lon,lat) {
    const x=wrap(lon)
    return [lat===0?'赤道':lat>0?'北半球':'南半球',
      Math.abs(lat)===90?'极点无唯一经度':x===-20||x===160?'东西分界':x>-20&&x<160?'东半球':'西半球']
  }
  function clock(hour,longitude) {
    const total=Math.round(hour*60+longitude*4)
    return {day:Math.floor(total/1440),hours:Math.floor(mod(total,1440)/60),minutes:mod(total,60)}
  }
  function daylight(latitude,declination){
    // Ideal spherical Earth, Sun's center at the horizon; no atmospheric refraction.
    const c = -Math.tan(latitude*rad)*Math.tan(declination*rad)
    if(c<=-1+1e-12)return 24
    if(c>=1-1e-12)return 0
    return Math.acos(c)*24/Math.PI
  }
  function declination(angle) {
    return Math.asin(Math.sin(23.5*rad)*Math.sin(angle*rad))/rad
  }
  function slope(from,axis,moist){
    if((from%2)===axis) return ['沿山脊吹','不能据此判断哪一侧抬升']
    return [['北','东','南','西'][from]+'坡迎风',moist?'气流抬升冷却，具备形成地形雨的有利条件':'水汽有限，不能只根据来风就判定有雨']
  }
  function scale(denominator,north){
    const bearing=mod(Math.atan2(4,3)/rad-north,360)
    return {km:5*denominator/1e5,bearing,dir:['北','东北','东','东南','南','西南','西','西北'][Math.round(bearing/45)%8]}
  }
  const stations=[
    ['甲 · 均匀降水',[-4,-1,5,12,18,23,26,25,19,12,4,-2],Array(12).fill(50)],
    ['乙 · 夏雨集中',[-4,-1,5,12,18,23,26,25,19,12,4,-2],[20,20,20,20,20,140,140,140,20,20,20,20]],
    ['丙 · 南半球夏干',[24,24,22,18,14,12,11,12,14,17,20,22],[5,7,17,36,75,95,100,89,67,36,20,8]],
    ['丁 · 全年湿热',[25,26,27,27,27,26,25,25,26,27,26,25],[185,183,204,211,187,177,161,178,210,220,210,190]],
    ['戊 · 热带干湿季',[26,27,28,28,27,26,25,24,25,25,25,25],[8,8,8,110,110,110,110,110,110,110,8,8]]
  ]
  const sum = arr=>arr.reduce((a,b)=>a+b,0)
  function climate(i){
    const [name,t,r]=stations[i]
    return {name,t,r,delta:Math.max(...t)-Math.min(...t),total:sum(r),share:sum(r.slice(5,8))/sum(r)*100}
  }
  const regions=[
    ['北方地区','海拔 120 米，平原连片','一月均温 −5 ℃，年雨量 580 毫米','旱地较多，小麦和玉米轮作','平原、冬冷、雨量适中与旱作组合，更接近北方平原。'],
    ['南方地区','海拔 80 米，河网稠密','一月均温 7 ℃，年雨量 1350 毫米','低地多水田，丘陵种茶','冬季温和、雨水充足、连片水田共同支持南方低地。'],
    ['西北地区','内陆盆地，海拔 950 米','年雨量 85 毫米，昼夜温差大','山麓灌溉绿洲，周边荒漠广布','干旱内陆与依赖灌溉的绿洲组合，优先考虑西北地区。'],
    ['青藏地区','高原腹地，海拔 4400 米','夏季短凉，最热月均温 9 ℃','高寒草地，河谷种青稞','极高海拔和冷凉生长期有助于识别青藏高原。']
  ]
  function density(n1,a1,n2,a2){
    return [n1*10000/a1,n2*10000/a2,(n1+n2)*10000/(a1+a2)]
  }
  return {rad,mod,wrap,coord,hemispheres,clock,daylight,declination,slope,scale,stations,climate,regions,density}
})()
if(typeof module!=='undefined')module.exports=geo
