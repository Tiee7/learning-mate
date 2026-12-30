// Exact station values for independent table-reading tasks. Null means missing, never zero.
const climatePapers={
  'G02-t1':{series:['月均温 ℃'],rows:[[-7,-5,2,9,17,23,27,25,19,10,3,-4]]},
  'G03-t1':{series:['雨量 mm'],rows:[[20,30,35,45,65,95,140,105,60,35,90,null]]},
  'G06-t1':{series:['月均温 ℃','雨量 mm'],rows:[
    [10,11,13,16,19,23,26,25,23,18,14,11],
    [98,88,56,27,11,3,1,2,5,24,62,85]
  ]}
}
function stationTable(series,rows,highlight=-1){
  const cell=(s,index,tag='td')=>'<'+tag+(tag==='th'?' scope="col"':'')+(index===highlight?' class="current"':'')+'>'+(s===null?'缺测':s)+'</'+tag+'>'
  return '<div class="months">'+[0,6].map(offset=>{
    const title=offset===0?'一至六月':'七至十二月'
    return '<table aria-label="'+title+'观测资料"><thead><tr><th scope="col">月份</th>'+
      Array.from({length:6},(_,j)=>cell(offset+j+1,offset+j,'th')).join('')+'</tr></thead><tbody>'+
      rows.map((row,i)=>'<tr><th scope="row">'+series[i]+'</th>'+
        row.slice(offset,offset+6).map((v,j)=>cell(v,offset+j)).join('')+'</tr>').join('')+'</tbody></table>'
  }).join('')+'</div>'
}
// The source image is an existing worksheet. Keep the unmodified 1489 by 2105 page
// and show only the 242 by 113 window around the selected symbol.
const symbolHints=['点与短段交替','黑白相间','横线上带三角形','虚线河湖','方齿状','实线带水面','圆内有锚','双平行线','两道同心圆','密集点纹']
function worksheetSymbol(i){
  const x=[67,333,592,928,1183][i%5],y=i<5?1616:1814
  return '<div class="viewport"><img src="../pages/1.jpg" alt="原页符号，'+symbolHints[i]+'" style="left:-'+x/242*100+'%;top:-'+y/113*100+'%"></div>'
}
function paperEvidence(k){
  const data=climatePapers[k]
  if(data)return stationTable(data.series,data.rows)
  if(k==='EPG003-t2')return '<div class="paired">'+[6,8].map((s,i)=>
    '<div><b>位置'+['甲','乙'][i]+'</b>'+worksheetSymbol(s)+'<small>'+symbolHints[s]+'</small></div>'
  ).join('')+'</div>'
  if(k==='EPG005-t1')return '<table class="coords"><thead><tr><th scope="col">位置</th><th scope="col">经度</th><th scope="col">纬度</th></tr></thead>'+
    '<tbody><tr><th scope="row">起点</th><td>20°E</td><td>15°N</td></tr><tr><th scope="row">终点</th><td>30°E</td><td>15°N</td></tr></tbody></table>'
  return ''
}
if(typeof module!=='undefined')module.exports={climatePapers,stationTable,paperEvidence}
