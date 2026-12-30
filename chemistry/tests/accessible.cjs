const {chromium}=require('playwright')
const path=require('node:path')
const assert=require('node:assert/strict')
const server=require('./local.cjs')
const routes=require('./investigations.cjs')
const axe=require.resolve('axe-core/axe.min.js')
async function run(){
  const browser=await chromium.launch({headless:true,...process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}})
  try{
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
    const base='http://127.0.0.1:'+server.address().port+'/'
    const errors=[],violations=new Map()
    let scans=0,views=0,doors=0,touchPaths=0
    const widths=[320,390,1024]
    for(const width of widths){
      const p=await browser.newPage({viewport:{width,height:800},hasTouch:width===390,reducedMotion:'reduce'})
      p.setDefaultTimeout(4000)
      p.on('pageerror',e=>errors.push(e.message))
      await p.goto(base)
      await p.addScriptTag({path:axe})
      const testAxe=async target=>{
        const issues=await p.evaluate(async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(x=>[x.id,x.nodes[0].target,x.nodes[0].failureSummary]))
        scans++
        for(const [rule,selector,message] of issues)violations.set(rule+selector,[target,message])
      }
      const fits=async label=>{
        const bad=await p.evaluate(()=>{
          const root=document.querySelector('.investigation')
          return [document.documentElement,root,...root.querySelectorAll('button,dl,dd,[role=status]')].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.id||el.outerHTML.slice(0,65))
        })
        assert.deepEqual(bad,[],label)
        views++
      }
      const press=async selector=>{
        const btn=p.locator(selector).first()
        await btn.focus()
        await p.keyboard.press('Enter')
        assert.ok(await btn.evaluate(el=>el===document.activeElement),'focus lost '+selector)
      }
      for(const id of Object.keys(routes).sort()){
        const prefix=width+' / '+id
        await p.locator('.top [data-hub]').click()
        await p.locator('[data-listlabs]').click()
        await p.locator('#entries [data-launch="'+id+'"]').click()
        assert.ok(await p.locator('[data-guess="0"]').evaluate(el=>el===document.activeElement))
        await p.keyboard.press('Tab')
        assert.ok(await p.locator('[data-guess="1"]').evaluate(el=>el===document.activeElement))
        await p.keyboard.press('Tab')
        assert.ok(await p.locator('[data-op="0"]').evaluate(el=>el===document.activeElement))
        await p.keyboard.press('Shift+Tab')
        assert.ok(await p.locator('[data-guess="1"]').evaluate(el=>el===document.activeElement))
        assert.ok(await p.locator('.investigation button').evaluateAll(buttons=>buttons.every(b=>b.offsetHeight>=44&&b.offsetWidth>=44)))
        const status=p.locator('#lab-note')
        assert.equal(await status.getAttribute('role'),'status')
        await fits(prefix+' start')
        const before=await p.locator('#observations').textContent()
        await press('[data-op="0"]')
        assert.equal(await p.locator('#observations').textContent(),before)
        if(width===320)await testAxe(prefix+' initial')
        await press('[data-guess="'+(1-chemInvestigations[id].predict[3])+'"]')
        const pathToGoal=routes[id]
        await press('[data-op="'+pathToGoal[0]+'"]')
        await press('[data-undo]')
        assert.equal(await p.locator('#observations').textContent(),before)
        for(const index of pathToGoal)await press('[data-op="'+index+'"]')
        assert.match(await status.innerText(),/实验目标达成。修正预测/)
        await p.locator('.evidence summary').click()
        await fits(prefix+' done')
        if(width!==390)await testAxe(prefix+' solved')
        if(process.env.CHEM_CAPTURE&&((width===320&&id==='40')||(width===1024&&id==='18')))await p.screenshot({path:path.join(process.env.CHEM_CAPTURE,'lab-'+id+'.png'),fullPage:true})
        await p.locator('[data-startover]').click()
        assert.equal(await p.locator('#observations').textContent(),before)
        assert.equal(await p.locator('[data-explore]').getAttribute('aria-disabled'),'true')
        await p.locator('[data-model="base"]').click()
        await p.locator('[data-model="trial"]').click()
        const act=width===390?selector=>p.locator(selector).tap():press
        await act('[data-guess="'+chemInvestigations[id].predict[3]+'"]')
        for(const index of pathToGoal)await act('[data-op="'+index+'"]')
        if(width===390)touchPaths++
        assert.match(await status.innerText(),/实验目标达成。预测吻合/)
        await p.locator('[data-explore]').click()
        assert.match(await p.locator('#stage h2').innerText(),/级/)
        doors++
      }
      await p.reload()
      await p.locator('.top [data-hub]').click()
      assert.match(await p.locator('[data-listlabs]').innerText(),/12 \/ 12/)
      await p.keyboard.press('Escape')
      if(width<850){
        await p.locator('.top .toc-toggle').click()
        assert.ok(await p.locator('#search').evaluate(el=>el===document.activeElement))
        await p.keyboard.press('Escape')
        assert.ok(await p.locator('.top .toc-toggle').evaluate(el=>el===document.activeElement))
      }
      await p.close()
    }
    assert.equal(touchPaths,12)
    console.log('Virtual labs',{doors,views,scans,touchPaths,errors,violations:[...violations]})
    assert.deepEqual(errors,[])
    assert.deepEqual([...violations],[])
  }finally{server.close();await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
