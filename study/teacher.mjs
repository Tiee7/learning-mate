// A local teacher review note has no authority over grades, signed approvals or production gates.
export const version='study-review-r7.1'
export const decisions={compare:'待补证据',revise:'退回修订',checked:'已核对，待终审'}
export function today(){
  const d=new Date()
  return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10)
}
export function record(row,input){
  if(!row||row.kind==='matrix'||!Object.hasOwn(decisions,input?.decision)||input.confirm!==true)throw Error('请选择复核意见并确认独立核对')
  const {decision,date}=input
  if(!/^\d{4}-\d\d-\d\d$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||date>today())throw Error('核验日期无效')
  function value(key,min,max){
    const t=String(input[key]??'').trim()
    if(/^[=+@＝＋＠－-]|[\u0000-\u001f\u007f]/u.test(t))throw Error('文本含公式前缀或控制符')
    if(t.length<min||t.length>max)throw Error('请补齐代号、证据定位与复核理由')
    // A labelled ISBN-13 is a legitimate book locator, never allow a phone number here.
    const checked=key==='locator'?t.replace(/ISBN(?:-13)?[ ：:]*97[89](?:[ -]?\d){10}(?!\d)/gi,''):t
    if(/(?:drive|docs)\.google\.|https?:|@|[\r\n]|\d{11}/i.test(checked))throw Error('仅记录代号、书目或公开证据定位，请勿填写链接及联系方式')
    return t
  }
  const reviewer=value('reviewer',2,24),locator=value('locator',4,120),reason=value('reason',8,300)
  if(row.kind==='edition'&&decision==='checked'&&!/[0-9一二三四五六七八九十]+\s*版.*[0-9一二三四五六七八九十]+\s*(?:次\s*)?印/.test(locator))throw Error('印本核查需记录具体版次和印次')
  return {version,key:row.key,sha:row.s.sha,archive:row.video?.f?.digest,date,decision,reviewer,locator,reason,confirm:true}
}
export function current(row,book){
  const r=book?.[row.key]
  if(r?.version!==version||r?.key!==row.key||r?.sha!==row.s.sha||r?.archive!==row.video?.f?.digest)return null
  try{return record(row,r)}catch{return null}
}
