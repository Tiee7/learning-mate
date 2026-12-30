// Browser scripts and node tests share the same parser; no request to a service.
function normalizeNumber(input) {
  const text=String(input).normalize('NFKC').trim().replace(/^−/,'-')
  if(text.length>20||!/^[-+]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(text))return null
  // Compare decimals without floating point rounding or exponential notation.
  const [whole,fraction='']=text.replace(/^[-+]/,'').split('.')
  const number=(whole.replace(/^0+/,'')||'0')+'.'+fraction.replace(/0+$/,'')
  return (text.startsWith('-')&&number!=='0.'?'-':'')+number.replace(/\.$/,'')
}
function createAssessment(course,banks) {
  const packs=new Map(), chapters=new Map(), items=new Map()
  const check=(ok,where)=>{if(!ok)throw Error('课程题库字段错误 '+where)}
  let pack
  const chapterKey=r=>r.book+' · '+r.chapter
  const order=r=>r.toc.startsWith('SUPP')?8.5:Number(r.toc.slice(4))
  for(const r of [...course].sort((a,b)=>order(a)-order(b))){
    const name=chapterKey(r)
    if(!chapters.has(name))chapters.set(name,{id:'c'+String(chapters.size+1).padStart(2,'0'),name,book:r.book,title:r.chapter,questions:[]})
  }
  for(const line of banks.join('\n').split('\n').map(s=>s.trim()).filter(Boolean)){
    const [first,...fields]=line.split('|')
    if(first[0]==='@'){
      const id=first.slice(1), r=course.find(r=>r.id===id)
      check(r&&!packs.has(id)&&fields.length===5,id)
      const chapter=chapters.get(chapterKey(r))
      pack={r,chapter,variants:[],tests:[],defaults:fields.slice(2)}
      packs.set(id,pack)
      items.set(id,{key:id,name:r.title,prompt:r.exercise,options:fields.slice(0,2),correct:fields[0],cause:r.trap,why:r.answer,topic:'lesson/'+id})
      continue
    }
    const {r,chapter,variants,tests,defaults}=pack
    const [why,...alternatives]=fields
    const split=first.indexOf(' '), value=first.slice(0,split), prompt=first.slice(split+1)
    const numeric=value.startsWith('='), options=numeric?null:alternatives.length?alternatives:defaults
    const correct=numeric?normalizeNumber(value.slice(1)):options[Number(value)-1]
    const exam=variants.length===5, list=exam?tests:variants
    const key=r.id+(exam?'-t':'-v')+(list.length+1)
    check(split>0&&why&&correct&&prompt&&(!numeric?options.length===3:!alternatives.length),key)
    items.set(key,{key,prompt,options,why,correct,topic:'lesson/'+r.id,cause:r.trap,
      name:r.title+' · '+(exam?'章测 '+(chapter.questions.length+1):'变式 '+(variants.length+1))})
    list.push(key)
    if(exam)chapter.questions.push(key)
  }
  for(const {r,variants,tests} of packs.values())check(variants.length===5&&tests.length>=1,r.id)
  check(packs.size===course.length,'任务数')
  return {packs,items,chapters:new Map(Array.from(chapters.values(),c=>[c.id,c]))}
}
if(typeof module!=='undefined')module.exports={normalizeNumber,createAssessment}
