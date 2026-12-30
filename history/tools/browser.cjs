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
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
    page.on('request',request=>{
      if(new URL(request.url()).origin!==new URL(url).origin)errors.push('External resource '+request.url());
    });
    await page.goto(url);
    const explore=await require('./explore-browser.cjs')(page,url,widths);
    console.log(explore);
    await page.evaluate(()=>localStorage.setItem(key,JSON.stringify({
      revision:2,done:{'9B18-1':true,'9B18-1-B':true,'8B03-2-B':true,'8B05-2-B':true,'8B08-2-B':true,'8B08-1':true},
      pass:{'9B-5':{first:4,total:5}},wrong:{'8B08-2':{id:'8B08',index:2,error:'空间错位'}}
    })));
    await page.evaluate(()=>history.replaceState(null,'','#9B18'));await page.reload();
    await page.click('[data-tab="2"]');await page.click('[data-level="1"]');
    assert((await page.locator('#panel').innerText()).includes('保留原题'));
    assert(await page.evaluate(()=>Object.keys(progress.priorR5).length===5&&!progress.done['9B18-1']&&
      progress.done['8B08-1']&&progress.pass['9B-5'].first===4&&progress.wrong['8B08-2'].index===2));
    await page.click('#quiz label:has-text("1990年")');
    await page.click('#quiz [type="submit"]');
    assert((await page.locator('#quiz .feedback').innerText()).includes('国家主权宣言'));
    await page.reload();await page.click('#wrong');await page.click('[data-review="9B18-1"]');
    await page.click('#quiz label:has-text("1991年")');await page.click('#quiz [type="submit"]');
    await page.reload();
    assert(await page.evaluate(()=>progress.done['9B18-1']&&!progress.wrong['9B18-1']&&progress.priorR5['9B18-1']));
    const r5=await page.evaluate(picks=>{
      for(const [key,answer] of Object.entries(picks)){
        const [id,n,v]=key.split('-');
        route(Course.get(id),false);setTab(2);
        step=Number(n);variation=Number(!!v);practice();
        const label=[...document.querySelectorAll('#quiz label')].find(l=>l.textContent===answer);
        if(!label)throw Error('missing option '+key);
        label.click();$('quiz').requestSubmit();
        if(!progress.done[key]||!$('quiz').innerText.includes('判断正确'))throw Error('blind pick '+key);
      }
      return Object.keys(picks).length;
    },require('./blind-r5.cjs')());
    assert.equal(r5,7);
    console.log({revisedDeck:r5,creditMigration:true});
    await page.evaluate(()=>{progress=emptyProgress();localStorage.clear()});
    await page.goto(url+'#7B01');await page.reload();
    await page.setViewportSize({width:390,height:844});
    const title=()=>page.locator('h1').innerText();
    assert.equal(await title(),'隋朝统一与灭亡');
    await page.click('#method summary');
    assert((await page.locator('#method').innerText()).includes('唐人回看运河'));
    await page.click('#method summary');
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
    await page.click('.time-tools [aria-label="后一个时间点"]');
    assert((await page.locator('.map-label').innerText()).includes('1921年'));
    await page.click('.time-tools [aria-label="前一个时间点"]');
    await page.click('[data-action="resetFocus"]');
    await page.click('[data-order="2"]');
    await page.click('[data-order-op="undo"]');
    assert.equal(await page.locator('[data-order][aria-pressed=true]').count(),0);
    for(const n of [0,1,2])await page.click('[data-order="'+n+'"]');
    await page.click('[data-order-op="check"]');
    assert((await page.locator('.ordering .feedback').innerText()).includes('顺序正确'));
    assert.equal(await page.evaluate(()=>!!progress.pass[unitKey()]),false);
    await page.click('[data-tab="2"]');
    await page.click('[data-level="4"]');
    const answer=ok=>page.evaluate(ok=>{
      const l=tab===3?Course.unit(lesson)[testIndex]:lesson;
      const task=activities(l,Course,attempt,variation)[tab===3?6:step];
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
    await page.click('[data-variation="1"]');
    await page.click('[data-level="5"]');
    assert.equal(await answer(false),true);
    await page.reload();
    await page.click('#wrong');
    await page.click('[data-review="9B10-5-B"]');
    assert.equal(await page.evaluate(()=>variation),1);
    assert.equal(await answer(true),false);
    assert.equal(await page.evaluate(()=>!!progress.done['9B10-5']),false);
    await page.goto(url+'#9A05');
    await page.reload();
    await page.click('[data-tab="3"]');
    assert.equal(await answer(true),false);
    await page.click('[data-action="advance"]');
    await page.click('[data-tab="3"]');
    assert.equal(await page.evaluate(()=>testIndex),1);
    await page.reload();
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
    assert.equal(await page.evaluate(()=>!!progress.pass[unitKey()]),false);
    await page.click('[data-action="advance"]');
    assert(!(await page.locator('#path').isVisible()));
    for(const n of [1,0,2])await page.click('[data-order="'+n+'"]');
    await page.click('[data-order-op="check"]');
    assert.equal(await page.evaluate(()=>!!progress.pass[unitKey()]),false);
    await page.reload();
    await page.click('#wrong');
    await page.click('[data-review="9A05-7"]');
    for(const n of [0,1,2])await page.click('[data-order="'+n+'"]');
    await page.click('[data-order-op="check"]');
    assert.deepEqual(await page.evaluate(()=>progress.pass[unitKey()]),{first:1,total:3});
    assert.equal(await page.evaluate(()=>Object.keys(progress.wrong).length),0);
    await page.click('[data-action="results"]');
    assert((await page.locator('#panel h2').innerText()).includes('通关'));
    assert((await page.locator('#panel .strong').innerText()).includes('1 / 3'));
    await page.click('[data-action="restart"]');
    assert.equal(await page.locator('#quiz').count(),1);
    await page.goto(url+'#9B22');
    await page.reload();
    await page.click('[data-action="cross"]');
    for(const entry of ['0-1','1-0','2-2']){
      await page.click('[data-project="'+entry+'"]');
      assert((await page.locator('#cases .feedback').innerText()).includes('正确'));
      if(!entry.startsWith('2'))await page.click('#cases [data-case="'+(+entry[0]+1)+'"]');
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
            if(i===0){
              $('method').open=true;
              if(document.documentElement.scrollWidth>innerWidth||!$('method').innerText.includes(Evidence[l.id].more))bad.push(l.id+' evidence');
            }
            if(i===1){
              const map=document.querySelector('.map').getBoundingClientRect();
              const pin=document.querySelector('.active').getBoundingClientRect();
              if(pin.x+18<map.left||pin.x+18>map.right||pin.y+18<map.top||pin.y+18>map.bottom)bad.push(l.id+' position');
              const place=document.querySelector('.map .place').getBoundingClientRect();
              if(place.top<map.top-1||place.bottom>map.bottom+1||place.left<map.left-1||place.right>map.right+1)bad.push(l.id+' label '+innerWidth);
              if(!document.querySelector('.map .active').ariaLabel.includes(inquiries[l.id].role))bad.push(l.id+' role');
              const rail=document.querySelector('.timeline').getBoundingClientRect();
              const marker=document.querySelector('.timeline [aria-current=true]').getBoundingClientRect();
              if(marker.left<rail.left-1||marker.right>rail.right+1)bad.push(l.id+' marker');
            }
            cases++;
            if(i===2){
              for(const v of [0,1]){
                variation=v;
                for(step=1;step<=5;step++){
                  practice();
                  if(document.documentElement.scrollWidth>innerWidth)bad.push(l.id+' drill '+v+' '+step);
                  cases++;
                }
              }
            }
          }
        }
        return {bad,cases};
      });
      assert.deepEqual(result.bad,[]);layouts+=result.cases;
    }
    // Select by visible answer text from the independently answered, shuffled deck.
    const picks=require('./blind.cjs').selections(20261231,fs.readFileSync(path.join(root,'review','blind-final.txt'),'utf8'));
    assert.equal(Object.keys(picks).length,133);
    const sorted=require('./blind-order.cjs').selections(fs.readFileSync(path.join(root,'review','blind-order.txt'),'utf8'));
    const flow=await page.evaluate(({picks,sorted})=>{
      let unitCount=0,questions=0;
      progress=emptyProgress();
      for(const l of Course.lessons){
        if(Course.unit(l)[0]!==l)continue;
        route(l,false);setTab(3);
        for(const row of Course.unit(l)){
          const selected=[...document.querySelectorAll('#quiz label')].find(node=>node.textContent===picks[row.id]);
          if(!selected)throw Error(row.id+' missing response');
          selected.click();
          $('quiz').requestSubmit();
          $('panel').querySelector('[data-action=advance]').click();
          questions++;
        }
        if(progress.pass[unitKey()])throw Error(l.id+' early pass');
        for(const event of sorted[l.book.code+l.u]){
          const card=[...document.querySelectorAll('.order-cards span')].find(node=>node.textContent===event);
          if(!card)throw Error(l.id+' missing card '+event);
          card.click();
        }
        document.querySelector('[data-order-op=check]').click();
        document.querySelector('[data-action=results]').click();
        if(progress.pass[unitKey()]?.first!==Course.unit(l).length+1)throw Error(l.id+' incorrect score');
        if(!progress.pass[unitKey()]||!$('panel').querySelector('[data-action=restart]'))throw Error(l.id);
        unitCount++;
      }
      return {unitCount,questions};
    },{picks,sorted});
    assert.deepEqual(flow,{unitCount:34,questions:133});
    const practiceCount=await page.evaluate(()=>{
      let count=0;
      for(const l of Course.lessons){
        route(l,false);setTab(2);
        for(const v of [0,1]){
          variation=v;
          for(step=v?1:0;step<=5;step++){
            practice();
            const task=activities(l,Course,attempt,v)[step];
            for(const opt of document.querySelectorAll('#quiz input'))if(task.answers.includes(task.options[+opt.value]))opt.click();
            $('quiz').requestSubmit();
            if(!progress.done[slot(l,step,v)])throw Error(l.id+' practice '+step);
            count++;
          }
        }
        if(!complete(l))throw Error('missing completion '+l.id);
      }
      return count;
    });
    assert.equal(practiceCount,1463);
    await page.evaluate(()=>localStorage.setItem(key,JSON.stringify({
      done:{'7A01-1':true},pass:{'7A-1':true},wrong:{'7A01-2':{id:'7A01',index:2,error:'地点'},'7A01-6':{id:'7A01',index:6,error:'旧测验'}}
    })));
    await page.reload();
    assert(await page.evaluate(()=>progress.done['7A01-1']&&progress.legacy.pass['7A-1']&&!progress.pass['7A-1']&&progress.wrong['7A01-2']&&!progress.wrong['7A01-6']));
    assert.deepEqual(errors,[]);
    if(process.env.CAPTURES){
      await page.mouse.move(1,1);
      await page.evaluate(()=>{progress=emptyProgress();globalMap=false});
      for(const [w,id,section] of [[1366,'7B01',0],[390,'7B01',1],[390,'9B10',2],[390,'8B24',3],[1366,'9B09',1],[390,'8A02',2]]){
        await page.setViewportSize({width:w,height:w>760?920:844});
        await page.evaluate(([id,section])=>{route(Course.get(id),false);setTab(section);if(!section)$('method').open=true},[id,section]);
        if(id==='8A02'){
          await page.click('[data-level="5"]');
          await page.click('[data-variation="1"]');
        }
        if(id==='8B24'){
          await answer(true);await page.click('[data-action="advance"]');
          await answer(true);await page.click('[data-action="advance"]');
        }
        await page.screenshot({path:path.join(process.env.CAPTURES,id+'-'+w+'.png'),fullPage:true});
      }
    }
    console.log({chromium:browser.version(),widths,layouts,practiceCount,errors,...flow});
  }finally{await browser.close()}
}
server.listen(0,'127.0.0.1',()=>test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close()));
