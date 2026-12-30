export const books = ['七年级上册','七年级下册','八年级上册','八年级下册','九年级上册','九年级下册']
export const sources = [
  'https://www.renjiaoshe.com/p/530819.html',
  'https://www.renjiaoshe.com/p/532347.html',
  'https://www.dzskb.com/rjbsx8sc-2024.html',
  'https://time.dzskb.com/rjbsx8xc-2024.html',
  'https://www.ai2book.com/diandu/book/45872?p=127257',
  'https://jx.panqjy.cn/catalog/list?book_id=3002637'
]
export const standard = 'https://www.moe.gov.cn/srcsite/A26/s8001/202204/W020220420582346895190.pdf#page=65'
export const oldLabs = {
  1: [['破题通 · 两端距离和','https://math7a.vercel.app/']],
  4: [['破题通 · 系数归零','https://math7a.vercel.app/']],
  5: [['SS LAB · 方程诊断','https://sslab.1idea.xyz/'],['SS LAB · 数轴相遇与距离','https://sslab.1idea.xyz/moving.html'],['破题通 · 一次项与分段计费','https://math7a.vercel.app/']],
  6: [['破题通 · 线段中点与角平分线','https://math7a.vercel.app/']]
}
const lines = input => input.trim().split(/\r?\n/)
export const ep = number => 'EPM'+String(number).padStart(3,'0')
export const batch = number => 'B'+String(Math.ceil(number/5)).padStart(2,'0')
export function parseCourse(content, practice) {
  const chapters=[], lessons=[]
  let ch
  for (const line of lines(content)) {
    const fields=line.split('|')
    if (line.startsWith('#')) {
      const [key,name,prior,media]=fields, id=Number(key.slice(1)), book=Math.floor((id-1)/6)
      if(fields.length!==4 || id!==chapters.length+1 || !books[book]) throw Error(line)
      const prerequisites=/^\d/.test(prior) ? prior.split(',').map(n=>{
        if(!chapters[n-1]) throw Error(line)
        return chapters[n-1].name
      }).join('、') : prior
      ch={id,name,book,prerequisites,media,items:[],levels:[]}
      chapters.push(ch)
    } else {
      const [section,title,question,answer,wrong1,wrong2,explain,trap]=fields
      const n=lessons.length+1, id=ep(n)
      if(fields.length!==8 || !fields.every(Boolean) || new Set([answer,wrong1,wrong2]).size!==3 ||
        !(section==='实践' || section.startsWith(ch.id+'.'))) throw Error(line)
      const prev=ch.items.at(-1)
      const prior=prev ? prev.id+' '+prev.title+'（建议顺序）' : ch.prerequisites
      const item={n,id,section,title,question,answer,wrong1,wrong2,explain,trap,chapter:ch.id,prior,batch:batch(n)}
      lessons.push(item)
      ch.items.push(item)
    }
  }
  for(const line of lines(practice)){
    if(line.startsWith('#')) ch=chapters[Number(line.slice(1))-1]
    else {
      const [question,answer,explain,...rest]=line.split('|')
      if(rest.length || !explain || !Number.isFinite(numberInput(answer))) throw Error(line)
      ch.levels.push({question,answer,explain})
    }
  }
  if(chapters.length!==34 || lessons.length!==200 || chapters.some(c=>c.levels.length!==5 || !c.items.length)) throw Error('课次或分级题数量错误')
  return {chapters,lessons}
}
// Accept signed decimals and fractions, including Chinese full-width keys.
export function numberInput(value) {
  const clean=String(value).normalize('NFKC').replaceAll('−','-').trim()
  const parts=clean.split('/').map(part=>part.trim())
  if(parts.length>2 || !parts.every(part=>/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(part))) return NaN
  const [a,b=1]=parts.map(Number)
  return b && Number.isFinite(a) && Number.isFinite(b) ? a/b : NaN
}
// Preserve exact decimal and fraction input, including numbers smaller than 1e-10.
// Numeric arguments occur only in test calculations and may carry floating point roundoff.
function ratio(v){
  const parts=String(v).normalize('NFKC').replaceAll('−','-').trim().split('/').map(x=>x.trim())
  const decimal=s=>{
    const [ whole, cents='' ]=s.split('.')
    return [BigInt((whole+cents).replace(/^\+/,'')), 10n**BigInt(cents.length)]
  }
  const [a,b]=decimal(parts[0]), [c,d]=decimal(parts[1]??'1')
  return [a*d,b*c]
}
export function correctNumber(v,target){
  const a=numberInput(v),b=numberInput(target)
  if(!Number.isFinite(a)||!Number.isFinite(b))return false
  if(typeof v==='number')return Math.abs(a-b)<1e-10
  const [p,q]=ratio(v),[r,s]=ratio(target)
  return p*s===q*r
}
