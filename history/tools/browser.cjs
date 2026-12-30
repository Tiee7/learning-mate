const assert=require('node:assert/strict');
const path=require('node:path');
const http=require('node:http');
const fs=require('node:fs');
const {chromium}=require('playwright');
const root=path.join(__dirname,'..');
const mime={html:'text/html',css:'text/css',js:'text/javascript',png:'image/png',svg:'image/svg+xml'};
const server=http.createServer((req,res)=>{
  if(!/^\/[a-z0-9_-]+\.(html|js|png|css|svg)$/.test(req.url)){res.writeHead(404).end();return}
  const file=path.join(root,req.url);
  if(!fs.existsSync(file)){res.writeHead(404).end();return}
  res.setHeader('Content-type',mime[path.extname(file).slice(1)]);
  res.end(fs.readFileSync(file));
});
const widths=[320,390,760,1024,1366];
async function test(){
  const executablePath=process.env.CHROMIUM_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined);
  const browser=await chromium.launch({headless:true,executablePath});
  try {
    const errors=[];
    const page=await browser.newPage({viewport:{width:390,height:844}});
    page.setDefaultTimeout(5000);
    const url='http://127.0.0.1:'+server.address().port+'/index.html';
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url);
    const title=()=>page.locator('h1').innerText();
    assert.equal(await title(),'隋朝统一与灭亡');
    await page.click('#after details:first-child summary');
    assert.ok((await page.locator('#after details:first-child [data-jump="7A19"]').count())===1);
    assert.ok((await page.locator('#after details:first-child [data-jump="7B02"]').count())===1);
    await page.click('#drawer');
    assert.equal(await page.locator('#panel .split').count(),1);
    await page.fill('#search','十月革命');
    await page.click('#toc [data-jump="9B10"]');
    assert((await title()).includes('十月革命'));
    await page.click('[data-tab="1"]');
    await page.click('[data-action="scale"]');
    await page.click('[data-action="scale"]');
    await page.locator('input[type=range]').press('ArrowRight');
    assert((await page.locator('.map-label').innerText()).includes('1919年'));
    await page.click('[data-action="resetFocus"]');
    await page.click('[data-tab="2"]');
    await page.click('[data-level="4"]');
    const answer=ok=>page.evaluate(ok=>{
      const l=tab===3?Course.unit(lesson)[testIndex]:lesson;
      const task=activities(l,Course,attempt)[tab===3?6:step];
      const selected=task.answers.slice();
      if(!ok)selected[0]=task.options.find(x=>!selected.includes(x));
      for(const opt of document.querySelectorAll('#quiz input'))if(selected.includes(task.options[+opt.value]))opt.click();
      document.getElementById('quiz').requestSubmit();
      return document.querySelector('.feedback').classList.contains('bad');
    },ok);
    assert.equal(await answer(false),true);
    await page.reload();
    await page.click('#wrong');
    await page.click('[data-review="9B10-4"]');
    assert.equal(await answer(true),false);
    assert((await page.locator('#wrong').innerText()).endsWith('0'));
    await page.goto(url+'#9A05');
    await page.reload();
    await page.click('[data-tab="3"]');
    assert.equal(await answer(true),false);
    await page.click('[data-action="advance"]');
    await page.click('[data-tab="3"]');
    assert.equal(await page.evaluate(()=>testIndex),1);
    assert.equal(await answer(false),true);
    await page.click('#wrong');
    await page.click('[data-review="9A06-6"]');
    await answer(true);
    await page.click('[data-action="advance"]');
    assert.equal(await page.evaluate(()=>testIndex),0);
    assert.equal(await page.evaluate(()=>!!progress.pass[unitKey()]),false);
    await answer(true);
    assert.equal(await page.evaluate(()=>!!progress.pass[unitKey()]),true);
    await page.click('[data-action="advance"]');
    assert((await page.locator('#panel h2').innerText()).includes('通关'));
    await page.goto(url+'#9B22');
    await page.reload();
    await page.click('[data-action="cross"]');
    for(const entry of ['0-1','1-0','2-2']){
      await page.click('[data-project="'+entry+'"]');
      assert((await page.locator('#cases .feedback').innerText()).includes('正确'));
      if(!entry.startsWith('2'))await page.click('#cases .feedback button');
    }
    await page.goto(url);
    await page.click('[data-book="0"]');
    await page.goBack();
    await page.waitForFunction(()=>lesson.id==='9B22');
    let layouts=0;
    for(const width of widths){
      await page.setViewportSize({width,height:800});
      const result=await page.evaluate(()=>{
        let cases=0;const bad=[];
        for(const l of Course.lessons){
          route(l,false);
          for(let i=0;i<4;i++){
            if(i)setTab(i);
            if(document.documentElement.scrollWidth>innerWidth)bad.push(l.id+' overflow '+i);
            if(i===1){
              const map=document.querySelector('.map').getBoundingClientRect();
              const pin=document.querySelector('.active').getBoundingClientRect();
              if(pin.x+18<map.left||pin.x+18>map.right||pin.y+18<map.top||pin.y+18>map.bottom)bad.push(l.id+' position');
              const rail=document.querySelector('.timeline').getBoundingClientRect();
              const marker=document.querySelector('.timeline [aria-current=true]').getBoundingClientRect();
              if(marker.left<rail.left-1||marker.right>rail.right+1)bad.push(l.id+' marker');
            }
            cases++;
          }
        }
        return {bad,cases};
      });
      assert.deepEqual(result.bad,[]);layouts+=result.cases;
    }
    const flow=await page.evaluate(()=>{
      let unitCount=0,questions=0;
      for(const l of Course.lessons){
        if(Course.unit(l)[0]!==l)continue;
        route(l,false);setTab(3);
        for(const row of Course.unit(l)){
          const task=activities(row,Course,attempt)[6];
          for(const opt of document.querySelectorAll('#quiz input'))if(task.answers.includes(task.options[+opt.value]))opt.click();
          $('quiz').requestSubmit();
          $('panel').querySelector('[data-action=advance]').click();
          questions++;
        }
        if(!progress.pass[unitKey()]||!$('panel').querySelector('[data-action=restart]'))throw Error(l.id);
        unitCount++;
      }
      return {unitCount,questions};
    });
    assert.deepEqual(flow,{unitCount:34,questions:133});
    assert.deepEqual(errors,[]);
    if(process.env.CAPTURES){
      await page.mouse.move(1,1);
      await page.evaluate(()=>{progress={done:{},wrong:{},pass:{}};globalMap=false});
      for(const [w,id,section] of [[1366,'7B01',0],[390,'7B01',1],[390,'9B10',2]]){
        await page.setViewportSize({width:w,height:w>760?920:844});
        await page.evaluate(([id,section])=>{route(Course.get(id),false);setTab(section)},[id,section]);
        await page.screenshot({path:path.join(process.env.CAPTURES,id+'-'+w+'.png'),fullPage:true});
      }
    }
    console.log({chromium:browser.version(),widths,layouts,errors,...flow});
  }finally{await browser.close()}
}
server.listen(0,'127.0.0.1',()=>test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close()));
