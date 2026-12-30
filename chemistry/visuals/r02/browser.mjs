import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir,readFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import {lessons,read,liveReading} from './models.mjs';
const require=createRequire(import.meta.url);
const executablePath=process.env.CHROMIUM_PATH||'/usr/bin/chromium';
const browser=await chromium.launch({executablePath,headless:true});
const errors=[];
const stats={frames:0,manual:0,quizzes:0,scans:0,playback:0};
await mkdir('output/r02/browser',{recursive:true});
try{
  for(const width of [320,390,1280]){
    const touch=width<761;
    const page=await browser.newPage({viewport:{width,height:touch?840:960},hasTouch:touch,offline:true});
    page.setDefaultTimeout(3500);
    page.on('pageerror',err=>errors.push(err.message));
    page.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())});
    await page.setContent(await readFile('dist/r02/chemistry-r02.html','utf8'));
    await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
    const press=async locator=>touch?locator.tap():locator.press('Enter');
    const btn=async s=>press(page.locator(s));
    const layout=async tag=>{
      const issues=await page.evaluate(()=>{
        const bad=[];
        const bounds=el=>el.getBoundingClientRect();
        if(document.documentElement.scrollWidth>innerWidth)bad.push('page');
        for(const el of document.querySelectorAll('.writing,.panel,.question,.note,.limit,.line,.dots,.ruler,.stamp,button')){
          if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)bad.push(el.className+' '+el.innerText);
        }
        const a=bounds(document.querySelector('.writing')),b=bounds(document.querySelector('.panel'));
        if(a.right>b.left+1&&a.bottom>b.top+1)bad.push('overlap');
        for(const el of document.querySelectorAll('button,input'))if(el.offsetHeight<44||el.offsetWidth<44)bad.push('target '+el.innerText);
        if(document.querySelector('audio,video,svg'))bad.push('unexpected media');
        return bad;
      });
      assert.deepEqual(issues,[],width+' '+tag+' '+issues);
    };
    const scan=async tag=>{
      const issues=await page.evaluate(async()=>(await window.axe.run(document)).violations.map(v=>[v.id,v.nodes.map(n=>n.target)]));
      assert.deepEqual(issues,[],width+' '+tag+' '+JSON.stringify(issues));
      stats.scans++;
    };
    for(const [index,l] of lessons.entries()){
      await press(page.locator('nav button').nth(index));
      const c=l.control;
      const question=(await page.locator('.question').innerText()).replaceAll('\n','');
      assert.equal(question,l.question);
      await page.locator('.plate img').evaluate(img=>img.decode());
      await layout(l.code+' photo');
      await scan(l.code+' photo');
      stats.frames++;
      assert.ok(await page.locator('#prev').isDisabled());
      for(const p of l.steps){
        await btn('#next');
        assert.equal(await page.locator('.note').textContent(),read(l,p).note);
        await layout(l.code+JSON.stringify(p));
        stats.frames++;
      }
      assert.ok(await page.locator('#next').isDisabled());
      await btn('#prev');
      const verify=async p=>{
        assert.equal(await page.locator('.note').textContent(),read(l,p).note);
        assert.equal(await page.locator('.reading').textContent(),liveReading(l,p));
        await layout(l.code+' manual '+JSON.stringify(p));
        stats.manual++;
      };
      if(c.choices)for(let i=0;i<c.choices.length;i++){
        await press(page.locator('.choices button').nth(i));
        await verify({value:i});
      }else{
        for(let mode=0;mode<(c.modes?.length??1);mode++){
          if(c.modes)await press(page.locator('.choices button').nth(mode));
          const input=page.locator('#variable');
          await input.press('End');await verify({value:c.max,mode});
          await input.press('Home');await verify({value:c.min,mode});
          for(let value=c.min+c.step;value<c.max;value+=c.step){
            await input.press('ArrowRight');await verify({value,mode});
          }
          if(touch){
            const box=await input.boundingBox();
            await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
            const value=Number(await input.inputValue());
            assert.ok(value>c.min&&value<c.max);
            await verify({value,mode});
          }
        }
      }
      await btn('#compare');
      assert.equal(await page.locator('.note').textContent(),read(l,{compare:true}).note);
      await scan(l.code+' comparison');
      const choices=page.locator('.quiz button');
      await press(choices.nth(1-l.quiz[3]));
      assert.match(await page.locator('[role=status]').innerText(),/再试一次/);
      await press(choices.nth(l.quiz[3]));
      assert.match(await page.locator('[role=status]').innerText(),/^正确/);
      await scan(l.code+' answer');
      stats.quizzes++;
      if(width!==320)await page.screenshot({path:'output/r02/browser/'+l.code+'-'+width+'.png',fullPage:true});
      await btn('#reset');
      assert.equal(await page.locator('.plate').count(),1);
      assert.equal(await page.locator('.quiz [aria-pressed=true]').count(),0);
      await btn('#play');
      await page.waitForFunction(()=>document.querySelector('#play').innerText==='暂停');
      await btn('#play');
      assert.equal(await page.locator('#play').innerText(),'播放');
      stats.playback++;
    }
    if(width===1280){
      await page.locator('nav button').nth(1).press('Enter');
      await btn('#next');await btn('#play');
      await page.waitForFunction(()=>document.querySelector('.panel strong').innerText==='20 秒',null,{timeout:7000});
      await btn('#play');
      assert.match(await page.locator('.panel').innerText(),/15 mL/);
      await page.setViewportSize({width:390,height:844});
      await page.locator('.tall').waitFor();
      await layout('rotate');
    }
    await page.close();
    console.log(width,stats);
  }
  assert.deepEqual(errors,[]);
  console.log('offline, keyboard, touch, retry, no media or network',stats);
}finally{await browser.close()}
