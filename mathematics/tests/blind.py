"""Drive the UI with independent reference outputs. The browser never reads the key file."""
import json
from fractions import Fraction
import subprocess
from ui import Quiet, ROOT, http, functools, threading, sync_playwright, os, shutil

def gestures(page,width,url):
    scene=page.locator('#scene')
    def visit(n):
        code=f'EPM{n:03d}'
        page.goto(url+'#'+code)
        page.wait_for_function("id=>document.querySelector('#intro').textContent.includes(id)",arg=code)
        scene.scroll_into_view_if_needed()
    def verify(fragment):
        actual=page.inner_text('#numbers')
        assert fragment in actual,(width,page.url,fragment,actual)
        assert fragment in scene.get_attribute('aria-label')
    def touch(x,y):
        px,py=scene.evaluate("""(el,[x,y])=>{
          const p=new DOMPoint(x,y).matrixTransform(el.getScreenCTM())
          return [p.x,p.y]
        }""",[x,y])
        if width<600:
            page.touchscreen.tap(px,py)
        else:
            rect=scene.bounding_box()
            page.mouse.move(rect['x']+rect['width']/2,rect['y']+rect['height']/2)
            page.mouse.down()
            page.mouse.move(px,py,steps=10)
            page.mouse.up()
    def adjust(j,*keys):
        slider=page.locator('#controls input').nth(j)
        for k in keys: slider.press(k)
    visit(72)
    touch(52,70)
    verify('延长线')
    touch(220,70)
    verify('高与中线重合')
    visit(79)
    adjust(0,'End')
    adjust(1,'ArrowRight','ArrowRight')
    verify('两射线平行')
    adjust(1,'ArrowRight')
    verify('两射线不能相交')
    visit(118)
    touch(145,57)
    verify('正方形')
    touch(235,87)
    verify('菱形')
    visit(129)
    touch(176,99)
    verify('两点重合')
    touch(176,143)
    verify('直线 x = −2')
    touch(220,99)
    verify('水平线表示常值函数')
    visit(130)
    verify('交点')
    adjust(2,'ArrowRight','ArrowRight')
    verify('平行')
    adjust(3,'ArrowRight','ArrowRight')
    verify('重合')
    visit(151)
    verify('2 个交点')
    adjust(2,'ArrowRight','ArrowRight','ArrowRight','ArrowRight')
    verify('1 个交点')
    adjust(2,'ArrowRight')
    verify('0 个交点')
    adjust(0,'ArrowLeft')
    verify('降次')
    visit(155)
    touch(328,110)
    verify('越出允许区间')
    adjust(0,'End')
    verify('区间最大值 25')
    visit(164)
    verify('点在圆上')
    touch(220,121)
    verify('点在圆内')
    touch(340,121)
    verify('点在圆外')
    visit(167)
    verify('55°')
    touch(220,39)
    verify('125°')
    touch(302,121)
    verify('无定义')
    visit(172)
    touch(165,121)
    verify('无法作切线')
    touch(205,121)
    verify('一条切线')
    touch(225,121)
    verify('两条切线段均长约 3')
    visit(173)
    touch(100,70)
    verify('半径 ≈ 1.91')
    visit(175)
    verify('15 片')
    adjust(1,'End')
    verify('6 片')
    visit(180)
    touch(220,70)
    verify('6.25%')
    if width<600:
        # Drive a continuous vertical gesture in the isolated headless test context.
        session=page.context.new_cdp_session(page)
        before=page.evaluate("window.scrollY")
        rect=scene.bounding_box()
        for i,y in enumerate(range(70,165,5)):
            session.send("Input.dispatchTouchEvent",{"type":"touchMove" if i else "touchStart",
                "touchPoints":[{"x":rect["x"]+rect["width"]/2,"y":rect["y"]+rect["height"]*y/242}]})
        session.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
        session.detach()
        assert page.evaluate("window.scrollY")==before
        verify('56.25%')
    print(f'PASS {width}px touch or mouse gestures, keyboard controls and accessible model descriptions')

def run(browser,url):
    raw=subprocess.check_output(['node','--input-type=module','-e',
        "import {reference,diagnostic} from './tests/solutions.mjs'; console.log(JSON.stringify({reference,diagnostic}))"],cwd=ROOT)
    key=json.loads(raw)
    def numeric(a):
        return a if isinstance(a,str) else str(Fraction(a).limit_denominator(1000000))
    key['reference']=[[numeric(a) for a in group] for group in key['reference']]
    key['mistakes']=[row.split('|') for row in (ROOT/'feedback.txt').read_text().strip().splitlines()]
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
    page.goto(url+'#EPM002')
    page.wait_for_function("document.querySelector('#intro').textContent.includes('EPM002')")
    page.click('#blind')
    page.select_option('#scope','volume')
    assert page.locator('#sheet label').count()==5
    page.select_option('#scope','single')
    assert page.locator('#sheet select').count()==2
    assert page.locator('#sheet input').count()==3
    for label in page.locator('#sheet label').all():
        question=label.inner_text().split('．',1)[1]
        if label.locator('select').count():
            label.locator('select').select_option('否' if '7/0' in question else '是')
        else:
            value='-3' if '−15/5' in question else '6' if '1 至 12' in question else '3'
            label.locator('input').fill(value)
    page.click('#sheet .cta')
    assert '5 / 5' in page.inner_text('#examNotice')
    page.click('#endExam')
    assert page.inner_text('#count')=='0 / 34 章通关'
    page.evaluate('localStorage.clear()')
    page.reload()
    page.wait_for_selector('.choice')
    print('PASS touch, wrong-answer routing, lesson/section separation, no disclosure until submission, blind rotation')
    for width in [375,1280]:
        page.set_viewport_size({'width':width,'height':850})
        gestures(page,width,url)
        result=page.evaluate("""({reference,diagnostic,mistakes})=>{
          const get=s=>document.querySelector(s)
          let count=0
          for(let n=0;n<reference.length;n++){
            const id='EPM'+String(n+1).padStart(3,'0')
            history.replaceState(null,'','#'+id)
            dispatchEvent(new HashChangeEvent('hashchange'))
            for(const j of [1,3]){
              const wrong=[...document.querySelectorAll('.choice')].find(e=>e.lastChild.textContent===mistakes[n][j])
              if(!wrong)return [id,'missing wrong answer',j]
              wrong.click()
              if(!get('.feedback.bad')?.innerText.includes(mistakes[n][j+1]))return [id,'wrong feedback',j]
              get('#question .cta').click()
            }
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
        print(f'PASS {width}px 400 feedback routes + 200 independent diagnostic inputs + 1000 lesson submissions')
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
