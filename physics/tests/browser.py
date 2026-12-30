"""Isolated headless checks. Install Python Playwright and Chromium to run."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from subprocess import run as invoke
from tempfile import TemporaryDirectory
from threading import Thread
from playwright.sync_api import sync_playwright
from workshop import run_workshop

ROOT=Path(__file__).resolve().parents[1]

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass


def run(page,base):
    errors=[]
    page.on("pageerror",lambda err:errors.append(str(err)))
    page.set_default_timeout(4500)
    page.goto(base)
    page.wait_for_selector("#model .plab")
    findings=[]
    for width,height in [(320,720),(390,844),(1360,900)]:
        page.set_viewport_size({"width":width,"height":height})
        findings+=page.evaluate("""async width => {
          const failures=[];
          const wait=()=>new Promise(resolve=>requestAnimationFrame(resolve));
          for(let n=1;n<=95;n++){
            const id='EPP'+String(n).padStart(3,'0');
            if(location.hash!=='#'+id) {
              await new Promise(resolve=>{
                window.addEventListener('hashchange',resolve,{once:true});
                location.hash=id;
              });
            }
            await wait();
            const model=document.querySelector('#model'), title=document.querySelector('h1');
            if(!model?.children.length||!title?.textContent.endsWith('？')||
              !document.querySelector('.line')?.textContent.includes(id)){
              failures.push([width,id,'route or question']);continue;
            }
            if(!model.querySelector('input,select')||!model.querySelector('button')) failures.push([width,id,'missing controls']);
            if(/NaN|Infinity|undefined/.test(model.innerHTML)) failures.push([width,id,'invalid output']);
            const spill=document.documentElement.scrollWidth-innerWidth;
            if(spill>1) failures.push([width,id,'overflow',spill]);
            const clipped=[...model.querySelectorAll('button,select,input,.ec-view,.mech-stage,.plab-stage,.dens-stage')].filter(el=>{
              const b=el.getBoundingClientRect();
              return b.width>0 && (b.right>innerWidth+1||b.left< -1);
            });
            if(clipped.length) failures.push([width,id,'clipped',clipped[0].outerHTML.slice(0,70)]);
            if(!model.querySelector('svg,figure,.op-colors')) failures.push([width,id,'visual missing']);
            if(n===95 && document.querySelector('.turn').textContent.includes('下一课')) failures.push([width,id,'false promise']);
          }
          return failures;
        }""",width)
    print('Route sweep: 95 lessons × 3 widths. Findings:',findings,flush=True)
    assert not errors, errors
    assert not findings,findings

    def jump(index,mode=''):
        route=f'EPP{index:03}'+mode
        page.goto(base+'#'+route)
        page.wait_for_function("id=>document.querySelector('.line')?.textContent.includes(id)",arg=route[:6])
        if not mode:
            page.wait_for_selector("#model > :first-child")
    def adjust(selector,value):
        page.locator(selector).first.evaluate("""(el,value)=>{
          el.value=value;
          if(el.value!=value) throw new Error(el.outerHTML+' cannot accept '+value);
          el.dispatchEvent(new Event('input',{bubbles:true}));
        }""",str(value))
    def verify(selector):
        page.locator(selector).first.wait_for(state='visible')
    def action(name):
        page.locator(f'#model [data-action="{name}"]').click()

    page.set_viewport_size({"width":375,"height":812})
    page.locator("#browse").click()
    page.locator("#find").fill("EPP001")
    page.locator("#find").press("Enter")
    verify(".plab-answer input")
    assert page.locator("#browse").get_attribute("aria-expanded")=="false"
    page.locator('.path summary').click()
    verify('.path [href="#EPP004"]')
    page.locator(".plab-answer input").nth(0).fill("6.83")
    page.locator(".plab-answer input").nth(1).fill("2.5")
    page.locator('[data-check="number"]').click()
    verify('.plab-feedback[data-pass="false"]')
    page.locator(".plab-answer input").nth(0).fill("5.63")
    page.locator(".plab-answer input").nth(0).press("Enter")
    verify('.plab-feedback[data-pass="true"]')
    jump(4)
    page.locator(".plab-play").click()
    page.wait_for_timeout(120)
    assert float(page.locator('[name="time"]').input_value())>0
    page.locator('.plab-answer input').fill("0.320")
    page.locator('[data-check="number"]').click()
    verify('.plab-feedback[data-pass="true"]')
    jump(5)
    page.locator('[name="medium"]').select_option("vacuum")
    page.locator('[data-check="no"]').click()
    verify('.plab-feedback[data-pass="true"]')
    jump(9)
    action("save")
    adjust('[name="lining"]',2)
    action("check")
    verify('.ec-feedback[data-style=ok]')
    action("undo")
    assert not page.locator(".ec-log li").count()
    action("reset")
    assert page.locator('[name="lining"]').input_value()=="0"
    jump(22)
    adjust('[name="object"]',10)
    page.locator('[data-check="none"]').click()
    verify('.plab-feedback[data-pass="true"]')
    page.locator(".op-log button").first.click()
    verify(".op-log li")
    jump(25)
    for step in ({"rider":0,"trim":2},{"weights":25,"rider":2.4},{"weights":65,"rider":3.6},{"answer":"41.2"}):
        for key,value in step.items():
            adjust(f'[data-key="{key}"]',value)
        action('check')
    verify('.dens-status[data-done=true]')
    jump(37)
    adjust('[data-key="depth"]',60)
    adjust('[data-key="side"]',2)
    action('save')
    verify('.mech-history li')
    action('check')
    verify('.mech-status[data-success=true]')
    jump(54)
    adjust('[name=temp]',0)
    action('save')
    adjust('[name=temp]',2)
    action('check')
    verify('.ec-feedback[data-style=ok]')
    jump(72)
    adjust('[name=u]',2)
    action('save')
    adjust('[name=u]',4)
    adjust('[name=answer]',20)
    action('check')
    verify('.ec-feedback[data-style=ok]')
    jump(93)
    for name,value in [('d',10),('route',1),('guess',68)]:
        adjust('[name='+name+']',value)
    action('check')
    verify('.ec-feedback[data-style=ok]')
    print('Hands-on challenges passed across all lab components.',flush=True)

    jump(1)
    page.locator('.preflight summary').click()
    page.locator('.side [data-ans]').filter(has_text='7.2').click()
    page.locator('#errors').click()
    verify('[data-task=C1L0]')
    page.reload()
    page.locator('[data-ans]').filter(has_text='72').click()
    assert '没有待订正' in page.locator('.completion').inner_text()
    page.locator('.completion a').click()
    page.locator('[href="#EPP001/notes"]').first.click()
    page.locator('.notes > .worked summary').click()
    verify('.notes > .worked p')
    page.locator('.solid').click()
    verify('.assessment [data-task=EPP001L5]')
    page.locator('.scope [href="#EPP001/unit"]').click()
    verify('.assessment [data-task=C1L5]')
    result=page.evaluate("""async ()=>{
       const {chapters}=await import('./course.js');
       const {questions}=await import('./training.js');
       const go=hash=>new Promise(resolve=>{
         if(hash===location.hash){resolve();return;}
         addEventListener('hashchange',resolve,{once:true});location.hash=hash;
       });
       let checks=0;
       for(const c of chapters){
         const href='#'+c.lessons[0].code;
         for(const l of c.lessons){
           await go('#'+l.code+'/notes');
           const worked=document.querySelector('.notes > .worked');
           worked.open=true;
           if(!worked.querySelector('p')||document.body.scrollWidth>innerWidth) throw Error(l.code+' notes');
           await go('#'+l.code+'/practice');
           const cards=document.querySelectorAll('.assessment .quiz');
           if(cards.length!==5)throw Error(l.code+' count');
           for(const el of cards){
             const q=questions.get(el.dataset.task);
             if(q.source!==l.id) throw Error(l.code+' link');
             for(const ans of [q.wrong,q.right]){
               const btn=[...el.querySelectorAll('[data-ans]')].find(x=>x.querySelector('b').textContent===ans);
               btn.click();
               if(!btn.classList.contains(ans===q.right?'yes':'no'))throw Error(q.key+' drill feedback');
               if(document.body.scrollWidth>innerWidth)throw Error(q.key+' overflow');
               checks++;
             }
           }
           if(!document.querySelector('.completion').textContent.includes('五级已通过')) throw Error(l.code+' proficiency');
         }
         for(const mode of ['unit','exam']){
           await go(href+'/'+mode);
           const cards=document.querySelectorAll('.assessment .quiz');
           if(cards.length!==(mode==='unit'?5:c.lessons.length))throw Error(href+' count');
           document.querySelector('.preflight').open=true;
           const all=mode==='unit'?[...cards,document.querySelector('.side .quiz')]:cards;
           for(const el of all){
             const q=questions.get(el.dataset.task);
             for(const ans of [q.wrong,q.right]){
               const btn=[...el.querySelectorAll('[data-ans]')].find(x=>x.querySelector('b').textContent===ans);
               btn.click();
               if(!btn.classList.contains(ans===q.right?'yes':'no'))throw Error(q.key+' feedback');
               if(document.body.scrollWidth>innerWidth)throw Error(q.key+' overflow');
               checks++;
             }
           }
         }
         if(!document.querySelector('.completion').textContent.includes('已通关'))throw Error(c.title);
       }
       return checks;
    }""")
    assert result==1416,result
    page.reload()
    verify('#unit-count.passed')
    assert page.locator("#progress").get_attribute('value')=='23'
    assert page.locator("#errors").inner_text()=='错题本 0'
    page.locator('[data-task=EPP095] button').filter(has_text='520 J').click()
    assert page.locator("#progress").get_attribute('value')=='22'
    page.locator('#errors').click()
    page.locator('[data-task=EPP095] button').filter(has_text='480 J').click()
    assert page.locator("#progress").get_attribute('value')=='23'
    page.evaluate("""() => { localStorage.clear(); }""")
    page.reload()
    verify('#main .completion')
    assert page.locator("#progress").get_attribute('value')=='0'
    print('All 708 assessment items: wrong and right feedback, persistence and correction passed.',flush=True)
    assert not errors,errors


def offline_test(browser):
    # Only the two standalone HTML files are served. No source files are accessible.
    with TemporaryDirectory() as directory:
        path=Path(directory)/'physics.html'
        invoke(['node',str(ROOT/'offline.mjs'),str(path)],check=True)
        invoke(['node',str(ROOT/'review/pack.mjs'),str(path.with_name('review.html'))],check=True)
        with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=directory)) as server:
            Thread(target=server.serve_forever,daemon=True).start()
            try:
                url=f'http://127.0.0.1:{server.server_port}/physics.html'
                page=browser.new_page()
                errors=[]
                resources=[]
                page.on('pageerror',lambda err:errors.append(str(err)))
                page.on('request',lambda req:resources.append(req.url) if req.url.startswith('http') else None)
                page.goto(url+'#EPP001')
                page.wait_for_selector('.plab',timeout=4000)
                page.context.set_offline(True)
                page.locator('#find').fill('EPP095')
                page.locator('#find').press('Enter')
                page.wait_for_selector('.thermal-lab',timeout=4000)
                page.locator("#transfer").click()
                page.wait_for_selector("#work-desk")
                page.locator("[data-log]").click()
                page.locator("[name=mode]").select_option('1')
                page.locator("[data-check]").click()
                assert page.locator(".work-design .work-reply").get_attribute("data-state")=="good"
                assert not errors and resources==[url],(errors,resources)
                page.context.set_offline(False)
                review=url.replace('physics.html','review.html')
                page.goto(review)
                page.context.set_offline(True)
                for width in (320,1360):
                    page.set_viewport_size({'width':width,'height':810})
                    for kind,count in [('',746),('已修订',69),('沿用',639),('迁移',15),('章测',23)]:
                        page.get_by_label('复核类别').select_option(kind)
                        assert page.locator('details:visible').count()==count
                        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                    page.get_by_label('复核类别').select_option('')
                    page.locator('input').fill('C10L1')
                    assert page.locator('details:visible').count()==1
                    page.locator('details:visible').evaluate('el=>el.open=true')
                    page.wait_for_selector('details:visible dd')
                    assert '上方细绳' in page.locator('details:visible').inner_text()
                    assert '原题独立选择' in page.locator('details:visible').inner_text()
                    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                    page.locator('input').fill('')
                assert not errors and resources==[url,review],(errors,resources)
                page.close()
            finally:
                server.shutdown()
    print('Standalone student and teacher HTML work independently with no dependent requests.')


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT))) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        try:
            with sync_playwright() as playwright:
                browser=playwright.chromium.launch(executable_path=which('chromium'),headless=True)
                run(browser.new_page(),f'http://127.0.0.1:{server.server_port}/index.html')
                run_workshop(browser.new_page(),f'http://127.0.0.1:{server.server_port}/index.html')
                offline_test(browser)
                browser.close()
        finally:
            server.shutdown()
