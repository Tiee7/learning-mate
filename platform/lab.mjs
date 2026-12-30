const $=id=>document.getElementById(id)
const make=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n}
const demo=await (await fetch('examples/demo.json')).json()
const quiz=[
  {name:'前置诊断',question:'同组共有 8 人，其中 4 人打卡。参与率怎样算？',options:['8 ÷ 4','4 ÷ 8'],answer:'4 ÷ 8',reason:'用参与人数除以同组总人数，4 ÷ 8 = 50%。'},
  ...demo.lessons.map((l,i)=>({name:'第 '+(i+1)+' 级 · '+l.title,...l.exercise})),
  {name:'独立通关',question:'同一天，甲组 8 人中 6 人完成，乙组 12 人中 8 人完成。哪项同时正确？',
    options:['甲组参与率更高，乙组完成人数更多','乙组两项都更高','两组参与率相同'],
    answer:'甲组参与率更高，乙组完成人数更多',reason:'甲组 6/8 = 75%，乙组 8/12 约为 66.7%。但 8 人多于 6 人。'}
]
const groups=[{name:'红组',max:5,start:4},{name:'蓝组',max:10,start:6}]
let rate=true, step=0, wrong=new Set()
function draw() {
  $('players').setAttribute('aria-pressed',!rate)
  $('rate').setAttribute('aria-pressed',rate)
  const scores=groups.map(g=>{
    const n=Number(g.slider.value),percent=100*n/g.max
    g.count.textContent=n+' / '+g.max+' 人'
    g.meter.max=rate?100:10
    g.meter.value=rate?percent:n
    g.label.textContent=rate?n+' ÷ '+g.max+' = '+percent+'%':n+' 人'
    return g.meter.value
  })
  const diff=scores[0]-scores[1]
  const what=rate?'参与率':'打卡人数'
  $('conclusion').textContent=diff===0?'两组'+what+'相同。':
    (diff>0?'红组':'蓝组')+what+(rate?'更高，高出 '+Math.abs(diff)+' 个百分点。':'更多，多 '+Math.abs(diff)+' 人。')
}
for(const [i,g] of groups.entries()) {
  const control=make('label',''),input=document.createElement('input')
  input.type='range'
  input.min='0'
  input.max=g.max
  input.value=g.start
  input.oninput=draw
  input.setAttribute('aria-label',g.name+'打卡人数')
  g.slider=input
  g.count=make('span','')
  g.label=make('strong','')
  g.meter=make('progress','')
  g.meter.setAttribute('aria-label',g.name+'比较条')
  g.meter.className=i?'blue':'red'
  control.append(make('b',g.name),g.count,input,g.meter,g.label)
  $('groups').append(control)
}
$('rate').onclick=()=>{rate=true;draw()}
$('players').onclick=()=>{rate=false;draw()}
$('default').onclick=()=>{groups.forEach(g=>g.slider.value=g.start);rate=true;draw()}
function ask() {
  const q=quiz[step]
  $('step').textContent=q.name
  $('position').textContent=(step+1)+' / '+quiz.length
  $('progress').value=step
  $('question').textContent=q.question
  $('options').replaceChildren()
  $('result').replaceChildren()
  $('mistakes').replaceChildren()
  $('next').hidden=true
  for (const answer of q.options) {
    const b=make('button',answer)
    b.onclick=()=>{
      const pass=answer===q.answer
      $('result').textContent=(pass?'答对了。':'再看一看。')+q.reason
      $('result').className=pass?'ok':'retry'
      if (!pass) {wrong.add(step);return}
      $('progress').value=step+1
      for (const node of $('options').children) node.disabled=true
      b.className='ok'
      if(step<quiz.length-1) {
        $('next').hidden=false
        $('next').focus()
      } else {
        const summary=$('mistakes')
        summary.append(make('h2','已通关'),make('p',wrong.size?'本次需要回看的判断':'本次所有判断均一次答对。'))
        for (const i of wrong) summary.append(make('strong',quiz[i].name),make('p',quiz[i].reason))
        summary.tabIndex=-1
        summary.focus()
      }
    }
    $('options').append(b)
  }
}
$('next').onclick=()=>{step++;ask();$('question').focus()}
$('restart').onclick=()=>{step=0;wrong.clear();ask();$('default').click();$('question').focus()}
draw()
ask()
