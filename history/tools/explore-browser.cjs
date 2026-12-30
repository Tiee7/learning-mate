'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'..','review',name),'utf8');
const picks=require('./blind-workshops.cjs')(read('blind-workshops.txt'));
const places=require('./blind-places.cjs')(read('blind-places.txt'));
const judgments=require('./blind-topics.cjs')(read('blind-topics.txt'));
async function explore(page,url,widths){
  const visit=async id=>{await page.goto(url+'#'+id);await page.reload()};
  const capture=async name=>{
    if(!process.env.EXPLORE_CAPTURES)return;
    await page.mouse.move(0,0);
    if(name.startsWith('r5-'))await page.evaluate(()=>window.scrollTo(0,0));
    await page.screenshot({path:path.join(process.env.EXPLORE_CAPTURES,name+'.png'),fullPage:true});
  };
  const click=async s=>page.locator(s).first().click();
  await page.evaluate(()=>localStorage.clear());
  await page.setViewportSize({width:390,height:844});
  await visit('T12');
  assert.equal(await page.inputValue('#timeScope'),'T12');
  assert(await page.isDisabled('[data-action="confirmSpot"]'));
  await click('[data-action="solo"]');
  assert.equal(await page.locator('.map .pin').count(),1);
  await click('[data-action="solo"]');
  await click('.legend [data-focus="8A01"]');
  assert(await page.isEnabled('[data-action="confirmSpot"]'));
  await click('[data-action="confirmSpot"]');
  assert.equal(await page.locator('#mapFeedback.bad').count(),1);
  await page.reload();
  await click('#wrong');await click('[data-review="T12"]');
  await click('.legend [data-focus="8A02"]');await click('[data-action="confirmSpot"]');
  assert((await page.locator('#atlasTask').innerText()).includes('签署地'));
  await click('#atlasTask .trail-choices button:has-text("同一城市")');
  assert.equal(await page.locator('#mapFeedback.bad').count(),1);
  await click('[data-action="retryMap"]');
  await click('#atlasTask .trail-choices button:has-text("增开的口岸")');
  assert((await page.locator('#mapFeedback').innerText()).includes('判断正确'));
  assert.equal(await page.evaluate(()=>Object.keys(progress.wrong).length),0);
  await capture('map-port-390');
  await page.selectOption('#timeScope','T26');
  await click('.timeline [data-focus="8A11"]');
  await page.locator('input[type=range]').press('ArrowRight');
  assert.equal(await page.evaluate(()=>focus.id),'9B09');
  assert((await page.locator('.map-label').innerText()).includes('1919年6月28日'));
  assert((await page.locator('.atlas-controls').innerText()).includes('暂编'));
  await click('[data-action="scale"]');
  assert.equal(await page.locator('.map svg').getAttribute('viewBox'),'-180 -90 360 180');
  await click('[data-action="scale"]');
  await click('[data-action="returnBook"]');
  assert.equal(await page.inputValue('#timeScope'),'');
  // Co-located Beijing cards must switch dates without offsetting the map point.
  await visit('8B08');
  await click('[data-action="graph"]');
  await page.selectOption('#graphTopic','T28');
  await click('#connections [data-topic="T28"]');
  await page.reload();
  assert.equal(await page.locator('#intro h1').innerText(),'同一座城的不同决定');
  assert(await page.locator('#after').isHidden());
  assert(await page.locator('#path [data-jump="8B08"]').isVisible());
  assert.equal(await page.locator('#compareSources').count(),0);
  await click('.legend [data-focus="8B05"]');
  const pin=()=>page.locator('.pin.active').getAttribute('style');
  const capital=await pin();
  await click('[data-action="confirmSpot"]');
  assert.equal(await page.locator('#mapFeedback.bad').count(),1);
  await click('.timeline [data-focus="8B09"]');
  assert.notEqual(await pin(),capital);
  await page.locator('input[type=range]').press('ArrowRight');
  assert.equal(await page.evaluate(()=>focus.id),'8B08');
  assert.equal(await pin(),capital);
  await click('[data-action="confirmSpot"]');
  const domains=()=>page.locator('#compareSources a').evaluateAll(nodes=>nodes.map(n=>n.hostname));
  assert.deepEqual(await domains(),['cpc.people.com.cn','www.chnmuseum.cn']);
  await click('.trail-choices button:has-text("随后签约")');
  assert.equal(await page.locator('#mapFeedback.bad').count(),1);
  await click('[data-action="retryMap"]');
  await click('.trail-choices button:has-text("签约在先")');
  assert((await page.locator('#mapFeedback').innerText()).includes('11月'));
  await capture('r5-beijing-390');
  await click('[data-action="nextTopic"]');
  assert.equal(await page.inputValue('#timeScope'),'T29');
  assert((await page.locator('.atlas-controls').innerText()).includes('暂编'));
  assert.equal(await page.locator('#intro h1').innerText(),'国名与文件年代');
  await click('#path [data-jump="8B08"]');
  assert.equal(await page.locator('#intro h1').innerText(),'伟大的历史转折');
  assert(await page.locator('#after [data-jump="8B09"].preview').last().isVisible());
  await page.setViewportSize({width:1366,height:900});
  await visit('9B18');
  await click('[data-action="graph"]');
  await page.selectOption('#graphTopic','T29');
  await click('#connections [data-topic="T29"]');
  await page.reload();
  assert(await page.locator('#path [data-jump="9B18"]').isVisible());
  await click('.legend [data-focus="9B11"]');
  await click('[data-action="confirmSpot"]');
  assert.deepEqual(await domains(),['www.marxists.org','www.un.org','www.mfa.gov.cn']);
  await click('.trail-choices button:has-text("早于苏联成立"):has-text("通知")');
  assert((await page.locator('#mapFeedback').innerText()).includes('12月26日'));
  await capture('r5-moscow-1366');
  await page.setViewportSize({width:390,height:844});
  await visit('7B05');
  await click('[data-action="scene"]');
  assert.equal(await page.inputValue('#timeScope'),'scenes');
  assert.equal(await page.evaluate(()=>focus.id),'M06');
  assert.equal(await page.locator('.ordering').count(),0);
  await page.locator('.legend [data-focus="M10"]').press('Enter');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.focus),'M10');
  assert((await page.locator('#scene').innerText()).includes('长安'));
  await page.locator('input[type=range]').press('ArrowRight');
  assert.equal(await page.evaluate(()=>location.hash),'#M11');
  await page.reload();
  assert((await page.locator('.map-label').innerText()).includes('822年'));
  assert((await page.locator('#scene').innerText()).includes('再盟'));
  await click('.time-tools [aria-label="后一个时间点"]');
  assert((await page.locator('#scene').innerText()).includes('拓本'));
  await capture('scene-390');
  await click('[data-action="returnBook"]');
  assert.equal(await page.inputValue('#timeScope'),'');
  await visit('M02');
  assert((await page.locator('#scene').innerText()).includes('涿郡'));
  await click('.map .pin[data-focus="M03"]');
  assert((await page.locator('#scene').innerText()).includes('杭州'));
  await page.selectOption('#timeScope','T09');
  assert.equal(await page.locator('#scene').count(),0);
  await visit('R2');
  await click('[data-caselevel="3"]');
  assert.equal(await page.locator('#caseQuiz [type="checkbox"]').count(),4);
  await click('#caseQuiz button[type=submit]');
  assert((await page.locator('#caseQuiz .feedback').innerText()).includes('请选 2'));
  for(const s of ['瓦特将树皮','蔡伦靠分离式'])await click('#caseQuiz label:has-text("'+s+'")');
  await click('#caseQuiz button[type=submit]');
  assert.equal(await page.locator('#caseQuiz .feedback.bad').count(),1);
  await page.reload();
  await click('#wrong');
  await click('[data-review="R2-3-A"]');
  for(const s of ['蔡伦改进','瓦特让蒸汽'])await click('#caseQuiz label:has-text("'+s+'")');
  await click('#caseQuiz button[type=submit]');
  assert((await page.locator('#caseQuiz .feedback').innerText()).includes('回答正确'));
  assert.equal(await page.evaluate(()=>Object.keys(progress.wrong).length),0);
  await click('[data-casevariant="1"]');
  await page.reload();
  assert.equal(await page.evaluate(()=>caseLevel+'-'+caseVariant),'3-1');
  await capture('workshop-390');
  await click('#cases [data-topic]');
  assert.equal(await page.inputValue('#timeScope'),'T11');
  await page.goBack();
  await page.waitForFunction(()=>document.getElementById('cross').open&&activeCase===1);
  await page.setViewportSize({width:1366,height:850});
  await visit('7A03');await click('[data-action="graph"]');
  await page.selectOption('#graphTarget','9A12');
  assert((await page.locator('#lessonPath').innerText()).includes('展柜里的证据'));
  await page.selectOption('#graphTarget','8B24');
  await capture('graph-1366');
  await click('#lessonPath [data-jump="8B24"]');
  assert.equal(await page.evaluate(()=>lesson.id),'8B24');
  let layouts=0;
  for(const width of widths){
    await page.setViewportSize({width,height:800});
    const report=await page.evaluate(()=>{
      const bad=[];let count=0;
      const check=code=>{
        count++;
        if(document.documentElement.scrollWidth>window.innerWidth)bad.push([code,'overflow',window.innerWidth]);
      };
      for(const l of Course.lessons){
        route(l,false);$('network').open=true;drawNetwork();
        if(!$('lessonPath').querySelector('[data-jump]'))bad.push([l.id,'no edges']);
        check(l.id);
      }
      $('network').open=false;
      for(const t of knowledge.topics){
        startTopic(t,false);
        for(const id of t.items){
          showMapPoint(Course.get(id));
          const map=document.querySelector('.map').getBoundingClientRect();
          const place=document.querySelector('.map .place').getBoundingClientRect();
          const marker=document.querySelector('.map .active');
          if(marker.dataset.focus!==id||!marker.ariaLabel.includes(inquiries[id].role))bad.push([id,t.id,'role']);
          if(place.top<map.top-1||place.bottom>map.bottom+1||place.left<map.left-1||place.right>map.right+1)bad.push([id,t.id,'label',window.innerWidth]);
          const rail=document.querySelector('.timeline').getBoundingClientRect();
          const selected=document.querySelector('.timeline [aria-current=true]').getBoundingClientRect();
          if(selected.left<rail.left-1||selected.right>rail.right+1)bad.push([id,t.id,'timeline',window.innerWidth]);
          check(t.id+'-'+id);
        }
      }
      for(const scene of Scenes){
        startScene(scene,false);
        const map=document.querySelector('.map').getBoundingClientRect();
        const label=document.querySelector('.map .place').getBoundingClientRect();
        const source=document.querySelector('#scene a').href;
        if(!source.includes(scene.match)||!source.startsWith('https://'))bad.push([scene.id,'source']);
        if(label.top<map.top-1||label.bottom>map.bottom+1||label.left<map.left-1||label.right>map.right+1)bad.push([scene.id,'clip']);
        if(document.querySelector('.map .pin.active').dataset.focus!==scene.id)bad.push([scene.id,'point']);
        check(scene.id);
      }
      setTab(0);$('cross').open=true;
      for(const [i,w] of workshops.entries()){
        activeCase=i;
        for(let n=0;n<=5;n++)for(let v=0;v<(n?2:1);v++){
          caseLevel=n;caseVariant=v;workshop();check(w.id+'-'+n+'-'+v);
        }
      }
      return {count,bad};
    });
    assert.deepEqual(report.bad,[]);layouts+=report.count;
  }
  const answers=await page.evaluate(({picks,judgments,places})=>{
    let drills=0,topics=0;
    progress=emptyProgress();setTab(0);$('cross').open=true;
    for(const [i,w] of workshops.entries()){
      activeCase=i;
      for(let n=1;n<=5;n++)for(let v=0;v<=1;v++){
        caseLevel=n;caseVariant=v;workshop();
        const id=w.id+'-'+n+'-'+(v?'B':'A');
        for(const label of $('caseQuiz').querySelectorAll('.options label'))if(picks[id].includes(label.textContent))label.click();
        $('caseQuiz').requestSubmit();
        if(!progress.done[id])throw Error('case '+id);
        drills++;
      }
      if(WorkshopTasks.count(w,progress.done)!==5)throw Error(w.id+' missing level');
    }
    for(const t of knowledge.topics){
      startTopic(t,false);
      if(!$('panel').querySelector('[data-action=confirmSpot]').disabled)throw Error('preselection '+t.id);
      const card=$('panel').querySelector('.legend [data-focus="'+places[t.id]+'"]');
      card.click();$('panel').querySelector('[data-action=confirmSpot]').click();
      const pick=[...$('atlasTask').querySelectorAll('[data-judgement]')].find(el=>el.textContent===judgments[t.id]);
      if(!pick)throw Error('missing '+t.id);
      pick.click();
      if(!progress.done[t.id])throw Error('theme '+t.id);
      topics++;
    }
    return {drills,topics};
  },{picks,judgments,places});
  assert.deepEqual(answers,{drills:30,topics:29});
  return {...answers,extraLayouts:layouts};
}
module.exports=explore;
