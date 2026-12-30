const {chromium}=require('playwright')
const path=require('node:path')
const assert=require('node:assert/strict')
const server=require('./local.cjs')
const captures=process.env.CHEM_CAPTURE
const key='learning-mate.chemistry.pep24.v1'
async function main(){
  const browser=await chromium.launch({headless:true,...process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}})
  try{
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
    const entry='http://127.0.0.1:'+server.address().port+'/'
    const p=await browser.newPage({viewport:{width:1280,height:920}})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.setDefaultTimeout(3500)
    const click=s=>p.locator(s).first().click()
    const shot=async name=>{if(captures)await p.screenshot({path:path.join(captures,name+'.png'),fullPage:true})}
    const inPage=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await p.goto(entry)
    await shot('chem-home')
    await click('[data-tab="3"]')
    assert.match(await p.locator('#stage h2').innerText(),/还差/)
    await click('[data-tab="0"]')
    await click('[data-choice="0"]')
    assert.match(await p.locator('#feedback').innerText(),/错题本/)
    await click('#mistakes')
    await click('[data-review="01"]')
    await click('[data-choice="1"]')
    await click('#feedback [data-tab="1"]')
    await click('[data-option="1"]')
    assert.match(await p.locator('#result').innerText(),/化学变化/)
    await click('[data-explore]')
    await click('[data-choice="0"]')
    await click('[data-retry]')
    for(let l=1;l<=5;l++){
      await click('[data-choice="1"]')
      if(l<5)await click('#feedback [data-level]')
    }
    await click('#feedback [data-tab="3"]')
    await p.reload()
    assert.match(await p.locator('#counter').innerText(),/^1 \/ 45/)
    await p.locator('#search').fill('配平')
    await click('#tree [data-go="18"]')
    await click('[data-tab="1"]')
    await p.locator('#slider0').press('ArrowRight')
    await p.locator('#slider1').press('ArrowRight')
    assert.match(await p.locator('#result').innerText(),/最简配平/)
    await shot('chem-balance')
    await p.setViewportSize({width:375,height:812})
    await shot('chem-phone')
    await click('.top .toc-toggle')
    await p.locator('#search').fill('化学式里的数字')
    await click('#tree [data-go="14"]')
    await click('[data-tab="2"]')
    await click('[data-level="5"]')
    await p.locator('#numeric input').fill('abc')
    await click('#numeric button')
    assert.match(await p.locator('#feedback').innerText(),/请填写/)
    await p.locator('#numeric input').fill('36')
    await click('#numeric button')
    assert.match(await p.locator('#feedback').innerText(),/加上硫原子/)
    await click('[data-retry]')
    await p.locator('#numeric input').fill('４５')
    await click('#numeric button')
    assert.match(await p.locator('#feedback').innerText(),/正确/)
    await inPage()
    await p.setViewportSize({width:320,height:700})
    const report=await p.evaluate(async key=>{
      let questions=0,checks=0
      const expect=(condition,why)=>{if(!condition)throw Error(why)}
      const act=s=>{const el=document.querySelector(s);expect(el,s);el.click()}
      const view=(id,phase)=>{
        checks++
        expect(document.documentElement.scrollWidth<=innerWidth,id+' overflow '+phase)
      }
      for(const [i,row] of chemRows.entries()){
        const id=row[0]
        act('#tree [data-go="'+id+'"]')
        act('[data-tab="0"]')
        act('[data-choice="1"]')
        view(id,'diagnostic')
        act('[data-tab="1"]')
        document.querySelectorAll('#stage [data-option]').forEach(el=>{el.click();view(id,'probe')})
        document.querySelectorAll('input[type=range]').forEach(el=>{el.value=el.max;el.dispatchEvent(new Event('input',{bubbles:true}));view(id,'range')})
        if(chemTransfers[id]){
          act('[data-model="more"]')
          view(id,'transfer')
          const answer={'30':[1,1,1,1],'39':[1,6,2,3],'40':[1,2,1,2],'42':[1,1,1,2]}[id]
          document.querySelectorAll('[data-slider]').forEach((el,k)=>{el.value=answer[k];el.dispatchEvent(new Event('input',{bubbles:true}))})
          expect(document.querySelector('#result').textContent.includes('最简配平'),id+' balancing')
          view(id,'transfer-checked')
        }
        act('[data-explore]')
        for(const [j,q] of chemPractice[i].items.entries()){
          act('[data-level="'+(j+1)+'"]')
          expect(document.querySelector('.question').textContent===q[0],id+' text')
          if(q[2]==='#'){
            document.querySelector('#numeric input').value=q[1]
            act('#numeric button')
          }else act('[data-choice="1"]')
          expect(document.querySelector('#feedback.yes'),id+' wrong')
          questions++
          view(id,'practice')
        }
        act('[data-tab="3"]')
        expect(JSON.parse(localStorage.getItem(key))[id].passed,id+' gate')
        view(id,'gate')
      }
      return {questions,checks,completed:document.querySelector('#counter').textContent}
    },key)
    assert.equal(report.questions,225)
    assert.match(report.completed,/45 \/ 45/)
    await p.reload()
    assert.match(await p.locator('#stage h2').innerText(),/通关/)
    // 浏览器内用独立的复算答案逐个作答，不依赖按钮的正误标记。
    await click('[data-hub]')
    await shot('chem-review')
    await click('[data-group="4"]')
    await click('[data-quiz="R15"]')
    await p.fill('#quiz-input','mgcl2')
    await click('#quiz-form button')
    assert.match(await p.locator('#quiz-answer').innerText(),/大小写/)
    await p.reload()
    await click('#mistakes')
    await click('[data-retest="R15"]')
    await p.fill('#quiz-input','MgCl₂')
    await click('#quiz-form button')
    assert.match(await p.locator('#quiz-answer').innerText(),/回答正确/)
    await click('#quiz-answer [data-wrong]')
    assert.equal(await p.locator('[data-retest="R15"]').count(),0)
    await click('[data-wrong="all"]')
    assert.match(await p.locator('[data-retest="R15"]').innerText(),/已订正/)
    await click('#review form.row button')
    await click('[data-hub]')
    await click('[data-group="1"]')
    await click('[data-quiz="R04"]')
    await p.fill('#quiz-input','1e1')
    await click('#quiz-form button')
    assert.match(await p.locator('#quiz-answer').innerText(),/非负数值/)
    await p.fill('#quiz-input','１３．５')
    await click('#quiz-form button')
    assert.match(await p.locator('#quiz-answer').innerText(),/回答正确/)
    await click('#review form.row button')
    const quizReport=await p.evaluate(({answers,key})=>{
      const act=selector=>{const el=document.querySelector(selector);if(!el)throw Error(selector);el.click()}
      const check=(ok,what)=>{if(!ok)throw Error(what)}
      const dialog=document.querySelector('#review')
      let attempts=0,wrong=0
      const fits=id=>check(dialog.scrollWidth<=dialog.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth,id+' horizontal overflow')
      for(const [i,q] of chemReview.entries()){
        act('.top [data-hub]')
        act('[data-group="'+q.group+'"]')
        act('[data-quiz="'+q.id+'"]')
        fits(q.id)
        const submit=correct=>{
          const input=document.querySelector('#quiz-input')
          if(input){
            input.value=correct?answers[i]:q.kind==='number'?'999':'Xx'
            act('#quiz-form button')
          }else{
            const options=[...document.querySelectorAll('[data-response]')].sort((a,b)=>a.innerText>b.innerText?1:-1)
            const at='ABC'.indexOf(answers[i])
            options[correct?at:(at+1)%3].click()
          }
          attempts++
          check(document.querySelector('#quiz-answer.'+(correct?'yes':'no')),q.id+' result')
          fits(q.id)
        }
        submit(false)
        wrong++
        check(!JSON.parse(localStorage.getItem(key)).review[q.id].solved,q.id+' pending')
        act('#quiz-answer [data-quiz="'+q.id+'"]')
        submit(true)
        check(JSON.parse(localStorage.getItem(key)).review[q.id].solved,q.id+' corrected')
        dialog.close()
      }
      act('.top [data-hub]')
      check(document.querySelector('#entries').textContent.includes('11 / 11'), 'chapter summary')
      for(let g=1;g<=13;g++){
        act('[data-group="'+g+'"]')
        check(document.querySelector('#entries h3').textContent==='已通关','group '+g)
        fits('group '+g)
        act('#entries [data-hub]')
      }
      dialog.close()
      return {attempts,wrong,groups:13}
    },{answers:require('./answers.cjs').extra,key})
    await p.reload()
    await click('[data-hub]')
    assert.match(await p.locator('#entries').innerText(),/11 \/ 11/)
    await click('#review form.row button')
    await click('#mistakes')
    assert.match(await p.locator('#entries').innerText(),/待订正 0/)
    await click('#review form.row button')
    console.log(quizReport)
    // 另开一轮，每题先交错误答案，再按 tests/answers.cjs 的复算结果作答。
    const originalReport=await p.evaluate(({answers,key})=>{
      const click=s=>document.querySelector(s).click()
      const check=(pass,message)=>{if(!pass)throw Error(message)}
      let attempts=0,hintCoverage=0,choices=0,labs=0,returns=0
      for(const [i,row] of answers.entries()){
        const id=String(i+1).padStart(2,'0')
        click('#tree [data-go="'+id+'"]')
        for(const [j,answer] of row.entries()){
          if(j===0)click('[data-tab="0"]')
          if(j===1)click('[data-tab="2"]')
          if(j>0)click('[data-level="'+j+'"]')
          const prefix=id+'-'+j+'-'
          const submit=correct=>{
            const input=document.querySelector('#numeric input')
            if(input){
              const wrongValue=Object.keys(chemHints).find(k=>k.startsWith(prefix))?.slice(prefix.length)
              check(wrongValue!==undefined,prefix+' missing hint')
              input.value=correct?String(answer):wrongValue
              click('#numeric button')
              if(!correct){
                check(document.querySelector('#feedback').textContent.includes('可能的错因'),prefix+' numeric feedback')
                hintCoverage++
              }
            }else{
              const options=[...document.querySelectorAll('.choices button')].sort((a,b)=>a.lastChild.textContent>b.lastChild.textContent?1:-1)
              options[(answer==='B')===correct?1:0].click()
            }
            attempts++
            check(document.querySelector('#feedback.'+(correct?'yes':'no')),prefix+' comparison')
            if(!correct){
              const k=id+'-'+j
              const exactChoice=chemChoiceHints[k]
              if(exactChoice){
                check(document.querySelector('#feedback').textContent.includes(exactChoice[1]),k+' choice mismatch')
                choices++
              }
              if(chemLabLinks[k]){
                check(document.querySelector('#feedback [data-launch]').dataset.launch===chemLabLinks[k],k+' incorrect experiment')
                labs++
              }
            }
            if(!correct&&j>0){
              check(document.querySelector('#feedback .tip').textContent.includes(chemTargets[i][j]),prefix+' target')
              check(document.querySelector('#feedback [data-study],#feedback [data-launch]'),prefix+' missing remediation')
            }
            check(JSON.parse(localStorage.getItem(key))[id].pending[j]===!correct,prefix+' pending state')
          }
          submit(false)
          if(chemLabLinks[id+'-'+j]||id==='16'&&j===2){
            const question=document.querySelector('#stage .question').textContent
            const target=chemLabLinks[id+'-'+j]
            click('#feedback [data-launch],#feedback [data-study]')
            if(target)check(document.querySelector('#inv-heading').textContent===chemInvestigations[target].title,prefix+' experiment')
            else check(document.querySelector('#result'),prefix+' study')
            click('[data-resume]')
            check(question===document.querySelector('#stage .question').textContent,prefix+' lost question')
            returns++
          }else click('[data-retry]')
          submit(true)
        }
      }
      return {attempts,hintCoverage,choices,labs,returns}
    },{answers:[...require('./answers.cjs')],key})
    assert.equal(originalReport.attempts,540)
    assert.equal(originalReport.hintCoverage,70)
    assert.equal(originalReport.choices,37)
    assert.equal(originalReport.labs,54)
    assert.equal(originalReport.returns,55)
    console.log(originalReport)
    // 旧版记录可以迁移，回答单元测不能绕过课内通关。
    await p.evaluate(key=>localStorage.setItem(key,JSON.stringify({last:'01','01':{diagnosed:true,errors:[1],solved:[]}})),key)
    await p.reload()
    await click('#mistakes')
    await click('[data-review="01"]')
    await click('[data-choice="1"]')
    await click('#mistakes')
    assert.match(await p.locator('#entries').innerText(),/待订正 0/)
    await click('#review form.row button')
    await p.evaluate(key=>{
      const old=JSON.parse(localStorage.getItem(key))
      for(let i=1;i<=4;i++)old.review['R0'+i]={solved:true,errors:0}
      localStorage.setItem(key,JSON.stringify(old))
    },key)
    await p.reload()
    await click('[data-hub]')
    await click('[data-group="1"]')
    assert.match(await p.locator('#entries h3').innerText(),/继续完成课内/)
    await click('#entries [data-return="02"]')
    assert.match(await p.locator('h1').innerText(),/能生锈/)
    await p.addInitScript(()=>{Object.defineProperty(window,'localStorage',{get(){throw new Error('unavailable')}})})
    await p.goto(entry+'#CH40')
    await p.reload()
    assert.match(await p.locator('#warning').innerText(),/存储不可用/)
    assert.deepEqual(errors,[])
    console.log(report,'Storage fallback and mobile navigation passed')
  }finally{server.close();await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
