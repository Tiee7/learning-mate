// Universal loader. No answer or option is exported by the library adapter.
(function(root) {
  function parse(texts) {
    const [lessons, standards, textbook, examples, ...sets]=texts, tasks=[]
    const cases=Object.fromEntries(examples.trim().split(/\r?\n/).map(s=>{
      const [id,...parts]=s.split('|')
      if(parts.length!==4||!parts.every(Boolean))throw Error('例题格式错误 '+id)
      return [id,parts]
    }))
    lessons.forEach(l=>{l.example=cases[l.id]})
    const asId=n=>'EPB'+String(n).padStart(3,'0')
    sets.forEach((src,index)=>{
      let owner, pos
      const exam=index===3
      for(const raw of src.split(/\r?\n/)){
        const line=raw.trim()
        if(!line)continue
        if(/^#\d+$/.test(line)){
          const n=Number(line.slice(1))
          owner=exam?'@ch'+n:asId(n)
          pos=0;continue
        }
        const fields=line.split('|').map(s=>s.trim())
        if(!owner||fields.length!==(exam?6:5)||fields.includes(''))throw Error('题库格式错误 '+owner)
        const [prompt,answer,b,c,why,back=owner]=fields
        const kind=exam?'exam':pos===0?'diagnostic':'level'
        const key=owner.replace('@','')+'-'+(exam?'Q':'L')+pos
        tasks.push({key,owner,kind,prompt,options:[answer,b,c],why,back,level:exam?0:pos})
        pos++
      }
    })
    const groups=[]
    for(const l of lessons) if(!groups.find(g=>g.ch===l.ch)){
      groups.push({ch:l.ch,id:'@ch'+l.ch,title:l.chapter,book:[...new Set(lessons.filter(a=>a.ch===l.ch).map(a=>a.book))].join(' · '),route:'ch'+l.ch,kind:'unit'})
    }
    return {lessons,standards,tasks,groups,textbook}
  }
  root.BioData={parse,files:['lessons.json','requirements.json','textbook.json','examples.txt','questions1.txt','questions2.txt','questions3.txt','exams.txt']}
})(globalThis)
