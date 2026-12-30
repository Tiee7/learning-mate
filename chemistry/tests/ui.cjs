const {chromium}=require('playwright')
const path=require('node:path')
const http=require('node:http')
const fs=require('node:fs')
const assert=require('node:assert/strict')
const publicFiles=['index.html','interactive/book.css','interactive/book.js','interactive/models.js','practice/variants.js','curriculum/lessons.js']
const server=http.createServer((req,res)=>{
  const file=req.url.slice(1)||'index.html'
  if(!publicFiles.includes(file)){res.writeHead(404);res.end();return}
  res.setHeader('Content-Type',({'.html':'text/html','.css':'text/css','.js':'text/javascript'})[path.extname(file)]+'; charset=UTF-8')
  res.end(process.env.CHEM_BUNDLE&&file==='index.html'?require('./bundle.cjs')():fs.readFileSync(path.resolve(__dirname,'..',file)))
})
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
    await p.addInitScript(()=>{Object.defineProperty(window,'localStorage',{get(){throw new Error('unavailable')}})})
    await p.goto(entry+'#CH40')
    await p.reload()
    assert.match(await p.locator('#warning').innerText(),/存储不可用/)
    assert.deepEqual(errors,[])
    console.log(report,'Storage fallback and mobile navigation passed')
  }finally{server.close();await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
