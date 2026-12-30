// Read selection controls only. Do not inspect answers, recordings, drafts or user-entered text.
export function selected(s,d,l){
  const get=sel=>d.querySelector(sel)
  const name=s.id
  if(name==='chinese'){
    const k=get('[data-do=jump][aria-pressed=true]')?.dataset.val
    return k&&s.tasks.find(q=>q.key===l.route+':'+k&&q.owner===l.id)
  }
  if(name==='mathematics'){
    const mode=get('#tabs .active')?.dataset.tab
    const step=[...d.querySelectorAll('#levels button')].findIndex(b=>b.classList.contains('active'))+1
    return s.tasks.find(q=>mode==='lesson'?q.owner===l.id&&q.level===step:mode==='train'?q.owner===l.unit&&q.level===step:
      mode==='exit'?q.owner===l.unit&&q.kind==='exam':mode==='learn'&&q.owner===l.id&&q.kind==='diagnostic')
  }
  let step,track=''
  if(name==='chemistry')step=Number(get('[data-level][aria-pressed=true]')?.dataset.level)
  if(name==='geography')step=Number(get('[data-level][aria-current=step]')?.dataset.level)
  if(name==='civics')step=1+Number(get('[data-go^="level-"][aria-pressed=true]')?.dataset.go.slice(6))
  if(name==='history'){
    step=Number(get('[data-level][aria-current=true]')?.dataset.level)
    if(get('[data-variation="1"][aria-current=true]'))track='B'
  }
  if(name==='english'){
    step=1+Number(get('[data-oral=level][aria-current=step]')?.dataset.index)
    track='oral'
  }
  if(!Number.isInteger(step)||step<1)return
  return s.tasks.find(q=>q.owner===l.id&&q.level===step&&(q.track||'')===track)
}
