import {chromium} from 'playwright-core';
import axe from 'axe-core';
import {createServer} from 'node:http';
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {html} from './build.mjs';
import {scenes,sample} from '../src/cues.mjs';
const index=JSON.parse(await readFile('dist/cuepoints.json','utf8'));
for(const scene of scenes){
  const item=index.entries.find(r=>r.id==='CH'+scene.id);
  assert.equal(item.cues.length,scene.stops.length);
  item.cues.forEach((cue,i)=>{
    assert.equal(cue.note,scene.stops[i].note);
    assert.equal(sample(scene,cue.reviewAt).mix,1);
    assert.equal(sample(scene,cue.stableFrom).mix,1);
    assert.equal(sample(scene,cue.toExclusive-1).i,i);
    assert.equal(sample(scene,cue.from).i,i);
  });
}

await mkdir('output',{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true});
const local=createServer((req,res)=>{
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
  res.end(html);
});
await new Promise(resolve=>local.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+local.address().port;
const errors=[];
const external=[];
let count=0,transitions=0,audits=0;
function geometry(){
  const root=document.querySelector('.cv');
  const panel=root.querySelector('.cv-panel');
  const violations=[];
  const scale=root.getBoundingClientRect().width/root.offsetWidth;
  const rect=node=>node.getBoundingClientRect();
  function inside(child,box){
    const a=rect(child),b=rect(box);
    return a.top>=b.top-1&&a.bottom<=b.bottom+1&&a.left>=b.left-1&&a.right<=b.right+1;
  }
  const bad=message=>violations.push(message);
  if(document.documentElement.scrollWidth>window.innerWidth+1)bad('page scrolls horizontally');
  if(document.querySelector('audio,video'))bad('unexpected media element');
  const sections=[...root.children];
  for(let j=0;j<sections.length;j++){
    const a=rect(sections[j]);
    if(!inside(sections[j],root))bad('outside frame '+sections[j].className);
    for(const next of sections.slice(j+1)){
      const b=rect(next);
      if(Math.min(a.right,b.right)>Math.max(a.left,b.left)+1&&
        Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+1)bad('overlap '+sections[j].className+' + '+next.className);
    }
  }
  for(const el of root.querySelectorAll('*')){
    if(panel.contains(el)&&!inside(el,panel))bad('panel overflow '+el.className+' '+el.textContent.slice(0,28));
    if(el.clientWidth&&el.scrollWidth>el.clientWidth+2)bad('text overflow '+el.className);
    if(el.firstChild?.nodeType===Node.TEXT_NODE&&el.firstChild.textContent.trim()&&
      parseFloat(getComputedStyle(el).fontSize)*scale<13)bad('tiny text '+el.textContent.slice(0,25));
  }
  for(const el of document.querySelectorAll('select,button,input')){
    const box=rect(el);
    if(box.width<44||box.height<44)bad('small control '+el.tagName+' '+el.className);
  }
  const tokens=[...root.querySelectorAll('[data-token],.cv-ion-grid>span,.cv-gram')];
  for(const [j,el] of tokens.entries()){
    for(const other of tokens.slice(j+1)){
      const a=rect(el),b=rect(other);
      if(Math.min(a.right,b.right)>Math.max(a.left,b.left)+.5&&
         Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)+.5)bad('tokens overlap');
    }
  }
  if(root.dataset.scene==='18'){
    if(root.querySelectorAll('[data-token="H"]').length!==8||root.querySelectorAll('[data-token="O"]').length!==4)bad('atom count');
    if(+root.dataset.stop>=2&&root.querySelector('.cv-motion strong').textContent.includes('↑')&&root.querySelector('.cv-electric')?.textContent!=='通电')bad('missing electrolysis condition');
  }
  if(root.dataset.scene==='08'&&root.querySelectorAll('[data-token]').length!==4)bad('water count');
  if(root.dataset.scene==='38'){
    const k=+root.dataset.stop;
    if(Array.from(root.querySelectorAll('.cv-meter .mark')).map(el=>el.textContent).join()!==['','6','6,8','6,8'][k])bad('pH');
  }
  if(!document.querySelector('.transcript').textContent.includes(root.querySelector('.cv-note').textContent))bad('transcript mismatch');
  return violations;
}
try {
  for(const [width,height,shape] of [[320,640,'tall'],[390,844,'tall'],[1280,900,'wide']]){
    const touch=shape==='tall';
    const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
    page.setDefaultTimeout(6000);
    page.on('pageerror',e=>{errors.push(String(e).slice(0,300));console.error(String(e).slice(0,300))});
    await page.route('**/*',route=>{
      if(route.request().url().startsWith(base+'/'))return route.continue();
      external.push(route.request().url().slice(0,100));
      return route.abort();
    });
    // One pass boots the single-file artifact with no server or base URL.
    if(width===320)await page.setContent(html);
    else await page.goto(base);
    await page.locator('.cv.'+shape).waitFor();
    assert.equal(await page.locator('.play').textContent(),'播放');
    if(width!==320)await page.addScriptTag({content:axe.source});
    for(const scene of scenes){
      await page.locator('select').selectOption(scene.id);
      for(let i=0;i<scene.stops.length;i++){
        await page.locator('[data-beat="'+i+'"]').evaluate(el=>el.click());
        await page.locator('.cv[data-scene="'+scene.id+'"][data-stop="'+i+'"]').waitFor();
        if(scene.photo)await page.waitForFunction(()=>document.querySelector('.cv img')?.naturalWidth>0);
        const issues=await page.evaluate(geometry);
        if(i===scene.stops.length-1&&width!==320){
          const violations=await page.evaluate(async()=>{
            const result=await window.axe.run(document,{runOnly:{
              type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']
            }});
            return result.violations.map(v=>[v.id,v.nodes.slice(0,2).map(n=>n.target)]);
          });
          audits++;
          if(violations.length)errors.push([width,scene.id,'axe',violations]);
          await page.screenshot({path:'output/player-'+width+'-'+scene.id+'.png',fullPage:true});
        }
        if(issues.length)errors.push([width,scene.id,i,issues]);
        count++;
        if(i>0&&width!==390){
          const mid=scene.stops[i].frame+9;
          await page.locator('input').evaluate((el,n)=>{
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,String(n));
            el.dispatchEvent(new Event('input',{bubbles:true}));
          },mid);
          await page.locator('.cv[data-frame="'+mid+'"]').waitFor();
          const midIssues=await page.evaluate(geometry);
          if(midIssues.length)errors.push([width,scene.id,mid,midIssues]);
          transitions++;
        }
      }
    }
    const button=page.locator('.play');
    if(touch)await button.tap();
    else{await button.focus();await page.keyboard.press('Space')}
    await page.waitForFunction(()=>document.querySelector('.play').textContent==='暂停');
    const initial=await page.locator('input').inputValue();
    await page.waitForFunction(n=>+document.querySelector('input').value>n,+initial);
    if(touch)await button.tap();
    else await page.keyboard.press('Space');
    assert.equal(await button.textContent(),'播放');
    await page.locator('input').press('Home');
    await page.locator('.cv[data-stop="0"]').waitFor();
    await page.locator('input').press('End');
    await page.getByRole('button',{name:'重播'}).waitFor();
    await page.locator('.formats [aria-pressed="false"]').click();
    await page.locator('.cv.'+(touch?'wide':'tall')).waitFor();
    await page.close();
  }
  if(errors.length)console.error(JSON.stringify(errors.slice(0,12)));
  assert.equal(errors.length,0);
  assert.deepEqual(external,[]);
  console.log('Chromium '+browser.version()+' · '+count+' settled + '+transitions+' transitions · '+audits+' axe audits · 320 / 390 / 1280 · keyboard, touch, scrub, format switch · 0 external requests');
}finally{
  await browser.close();
  local.close();
}
