"""Drive the UI with independent reference outputs. The browser never reads the key file."""
import json
from fractions import Fraction
import subprocess
from ui import Quiet, ROOT, http, functools, threading, sync_playwright, os, shutil

def run(browser,url):
    raw=subprocess.check_output(['node','--input-type=module','-e',
        "import {reference,diagnostic} from './tests/solutions.mjs'; console.log(JSON.stringify({reference,diagnostic}))"],cwd=ROOT)
    key=json.loads(raw)
    def numeric(a):
        return a if isinstance(a,str) else str(Fraction(a).limit_denominator(1000000))
    key['reference']=[[numeric(a) for a in group] for group in key['reference']]
    errors=[]
    page=browser.new_page(viewport={'width':375,'height':830},has_touch=True)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.goto(url+'#EPM098')
    page.wait_for_selector('.choice')
    page.locator('[data-tab=lesson]').tap()
    page.fill('#question input','1')
    page.locator('#question .cta').tap()
    assert page.inner_text('#errors b')=='1'
    page.locator('#errors').tap()
    page.locator('#list button').tap()
    page.fill('#question input','-7')
    page.locator('#question .cta').tap()
    assert page.inner_text('#errors b')=='0'
    page.reload()
    page.click('[data-tab=lesson]')
    assert '第 2 级' in page.inner_text('#question')
    page.click('[data-tab=train]')
    assert '第 1 级' in page.inner_text('#question')
    page.click('#blind')
    assert page.locator('#sheet input').count()==5
    first=page.locator('#sheet label').all_inner_texts()
    assert page.locator('#graded .feedback').count()==0
    page.locator('#sheet input').first.fill('1/0')
    for f in page.locator('#sheet input').all()[1:]:
        f.fill('987654')
    page.click('#sheet .cta')
    assert page.locator('#graded .feedback').count()==0
    page.locator('#sheet input').first.fill('987654')
    page.click('#sheet .cta')
    assert page.locator('#graded .bad').count()==5
    assert '0 / 5' in page.inner_text('#examNotice')
    page.click('#graded .cta')
    second=page.locator('#sheet label').all_inner_texts()
    assert not {s.split('．',1)[1] for s in first}.intersection({s.split('．',1)[1] for s in second})
    page.click('#endExam')
    assert page.inner_text('#count')=='0 / 34 章通关'
    page.evaluate('localStorage.clear()')
    page.reload()
    page.wait_for_selector('.choice')
    print('PASS touch, wrong-answer routing, lesson/section separation, no disclosure until submission, blind rotation')
    for width in [375,1280]:
        page.set_viewport_size({'width':width,'height':850})
        result=page.evaluate("""({reference,diagnostic})=>{
          const get=s=>document.querySelector(s)
          let count=0
          for(let n=0;n<reference.length;n++){
            const id='EPM'+String(n+1).padStart(3,'0')
            history.replaceState(null,'','#'+id)
            dispatchEvent(new HashChangeEvent('hashchange'))
            const opt=[...document.querySelectorAll('.choice')].find(e=>e.lastChild.textContent===diagnostic[n])
            if(!opt)return [id,'missing diagnosis']
            opt.click()
            if(!get('.feedback.good'))return [id,'diagnosis']
            get('[data-tab=lesson]').click()
            for(let k=0;k<5;k++){
              const v=reference[n][k]
              const button=document.querySelectorAll('#levels button')[k]
              if(button.disabled)return [id,k,'premature lock']
              button.click()
              const field=get('#question input')
              if(field){
                field.value=v
                get('#question form').requestSubmit()
              }else{
                const pick=[...document.querySelectorAll('.choice')].find(btn=>btn.textContent===v)
                if(!pick)return [id,k,'binary']
                pick.click()
              }
              if(!get('.feedback.good'))return [id,k,v,get('#question').innerText]
              if(document.documentElement.scrollWidth>innerWidth+1)return [id,k,'overflow']
              count++
            }
          }
          return count
        }""",key)
        assert result==1000,result
        assert page.inner_text('#errors b')=='0'
        assert page.inner_text('#count')=='0 / 34 章通关'
        print(f'PASS {width}px 200 independent diagnostic inputs + 1000 lesson submissions')
    assert not errors,errors[:5]

if __name__=='__main__':
    handler=functools.partial(Quiet,directory=str(ROOT))
    with http.server.ThreadingHTTPServer(('127.0.0.1',0),handler) as server,sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM') or shutil.which('chromium'))
        try:
            run(browser,f'http://127.0.0.1:{server.server_port}/')
        finally:
            browser.close()
            server.shutdown()
