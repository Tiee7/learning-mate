"""Run headless checks against a temporary loopback-only server. No account or external services."""
from contextlib import contextmanager
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread
from shutil import which
import os
from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

@contextmanager
def environment():
    server = ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=Path(__file__).resolve().parents[2]))
    worker=Thread(target=server.serve_forever,daemon=True)
    worker.start()
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or which('chromium'),headless=True)
            page=browser.new_page()
            page.set_default_timeout(4000)
            errors=[]
            page.on('pageerror',lambda error: errors.append(str(error)))
            page.goto(f'http://127.0.0.1:{server.server_port}/geography/')
            yield page
            assert not errors,errors
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
        worker.join()

def route(page,path):
    page.evaluate('''h => new Promise(resolve => {
        if(location.hash==='#'+h) return resolve()
        window.addEventListener('hashchange',()=>resolve(),{once:true})
        location.hash=h
    })''',path)
    page.wait_for_function('(h)=>location.hash==="#"+h',arg=path)
    page.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')

def width_check(page):
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),page.url

def scope(page):
    for w,h,key in [(1280,870,'map'),(390,844,'grid'),(390,844,'climate'),(320,670,'spin')]:
        page.set_viewport_size({'width':w,'height':h})
        route(page,'lab/'+key)
        page.wait_for_selector('.choice')
        width_check(page)
        if os.getenv('CAPTURE'):
            page.screenshot(path=str(Path(os.environ['CAPTURE'])/(key+'.png')),full_page=True)
        print(key, page.locator('h1').inner_text(), w)
def set_input(page,name,value):
    page.locator('[name="'+name+'"]').evaluate('(el,v)=>{el.value=v;el.dispatchEvent(new Event("input",{bubbles:true}))}',str(value))

def click_option(page,answer):
    from re import compile,escape
    page.locator('.choice b').filter(has_text=compile('^'+escape(answer)+'$')).click()
    page.locator('.feedback button').wait_for()

def check_models(page):
    route(page,'lab/map')
    set_input(page,'legend',1)
    assert '井口' in page.locator('.legend').inner_text()
    set_input(page,'north',1)
    set_input(page,'scale',2)
    assert '西北' in page.locator('dl').inner_text() and '2.5' in page.locator('dl').inner_text()
    route(page,'lab/grid')
    set_input(page,'lon',160)
    assert '东西分界' in page.locator('dl').inner_text()
    set_input(page,'lat',90)
    assert '无唯一经度' in page.locator('dl').inner_text()
    route(page,'lab/spin')
    set_input(page,'hour',22)
    assert '次日 2:00' in page.locator('dl').inner_text()
    route(page,'lab/orbit')
    set_input(page,'lat',75)
    page.locator('[data-angle="270"]').click()
    assert '0.0 小时'==page.locator('dd').nth(1).inner_text()
    route(page,'lab/wind')
    set_input(page,'wind',3)
    assert '西坡' in page.locator('dl').inner_text()
    route(page,'lab/climate')
    for station,share in [(0,'25%'),(1,'70%')]:
        set_input(page,'station',station)
        assert share in page.locator('dl').inner_text()
    route(page,'lab/region')
    assert page.locator('[data-region]:disabled').count()==4
    set_input(page,'clues',3)
    page.locator('[data-region="西北地区"]').click()
    assert '正确' in page.locator('.note').inner_text()
    route(page,'lab/density')
    assert '225' in page.locator('.bars').inner_text()
    route(page,'lab/legend')
    page.wait_for_function('document.querySelector(".viewport img")?.naturalWidth===1489')
    for i,answer in enumerate([1,6,8,3,4,7,0,5,2,9]):
        if os.getenv('CAPTURE') and i==0:
            page.screenshot(path=str(Path(os.environ['CAPTURE'])/'legend.png'),full_page=True)
        page.locator(f'[data-symbol="{answer}"]').click()
        assert '答对了' in page.locator('.note').inner_text()
        if i!=9: page.locator('#nextSymbol').click()
    assert '10 / 10' in page.locator('.symbols .row').inner_text()
    print('9 interactive models including 10 worksheet symbols')

def check_assessment(page):
    route(page,'lab/map')
    items=page.evaluate('labs.flatMap(l=>l.items)')
    click_option(page,items[0]['options'][1])
    assert '图例与注记' in page.locator('.retry').inner_text()
    assert page.locator('.path button:disabled').count()==5
    page.reload()
    assert page.locator('#nwrong').inner_text()=='1'
    for lab in page.evaluate('labs'):
        route(page,'lab/'+lab['key'])
        for item in lab['items']:
            assert page.locator('#quiz h3').inner_text()==item['prompt']
            click_option(page,item['correct'])
            assert page.locator('.success').is_visible()
            page.locator('.feedback button').click()
        assert '通关' in page.locator('#quiz h2').inner_text()
    page.reload()
    assert page.locator('.path .done').count()==6
    page.locator('[data-nav=review]').click()
    click_option(page,items[0]['correct'])
    page.locator('.feedback button').click()
    assert page.locator('#nwrong').inner_text()==''
    assert '暂无' in page.locator('.finish').inner_text()
    print('All 54 diagnostic and staged items passed, wrong-answer retention, reload and independent review verified')

def check_books(page):
    route(page,'book')
    for i,n in enumerate([29,17,19,20]):
        page.locator(f'[data-book="{i}"]').click()
        assert page.locator('.entry').count()==n
        width_check(page)
    page.locator('#search').fill('台湾省')
    assert page.locator('.entry').count()==1
    page.locator('.entry').click()
    page.wait_for_function('location.hash === "#lesson/G65" && document.querySelector("h1")?.textContent.includes("台湾省")')
    route(page,'lesson/EPG001')
    for row in page.evaluate('course'):
        page.wait_for_function('id=>location.hash==="#lesson/"+id',arg=row['id'])
        page.wait_for_function('name=>document.querySelector("h1").textContent===name',arg=row['title'])
        assert page.locator('.reading article h2').inner_text()==row['question']
        width_check(page)
        click_option(page,page.evaluate('id=>registry.get(id).correct',row['id']))
        assert row['answer'] in page.locator('.feedback').inner_text()
        page.locator('.feedback button').click()
    page.wait_for_selector('#search')
    assert '85 / 85' in page.locator('.intro').inner_text()
    print('Four book filters, search, all 85 lesson deep links and exercise keys passed')

def viewport_sweep(page):
    keys=page.evaluate('labs.map(l=>l.key)')
    for width in [320,375,390,768,1024,1440]:
        page.set_viewport_size({'width':width,'height':900})
        for key in keys:
            route(page,'lab/'+key)
            width_check(page)
            assert page.evaluate('document.querySelector(".topics").scrollWidth<=document.querySelector(".topics").clientWidth+1'),(key,width)
        route(page,'book')
        width_check(page)
    print('54 lab layouts and 6 book pages without horizontal overflow')

if __name__=='__main__':
    with environment() as page:
        scope(page)
        viewport_sweep(page)
        page.set_viewport_size({'width':375,'height':812})
        check_models(page)
        check_assessment(page)
        check_books(page)
