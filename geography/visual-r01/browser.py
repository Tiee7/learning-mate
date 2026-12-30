"""Local, isolated Chromium. Never access personal profiles or third-party pages."""
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from pathlib import Path
import os,sys,tempfile,shutil
from playwright.sync_api import sync_playwright
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
root=Path(__file__).resolve().parent
single='--offline' in sys.argv
tmp=tempfile.TemporaryDirectory()
serve=root/'public'
if single:
    serve=Path(tmp.name)
    shutil.copyfile(sys.argv[sys.argv.index('--offline')+1],serve/'index.html')
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(serve)))
Thread(target=server.serve_forever,daemon=True).start()
base='http://127.0.0.1:'+str(server.server_port)+'/'
errors=[]
screens=Path(sys.argv[1]) if len(sys.argv)>1 and sys.argv[1]!='--offline' else None
if screens:screens.mkdir(parents=True,exist_ok=True)
def fit():
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(w,p.url)
    assert p.evaluate('Array.from(document.querySelectorAll("button")).every(x=>x.getBoundingClientRect().height===0||x.getBoundingClientRect().height>=44)'),(w,p.url)
def btn(selector,n):
    p.locator(selector).nth(n).click()
    p.wait_for_timeout(95)
def change(n):
    p.locator('input[type=range]').evaluate('(input,n)=>{const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set;set.call(input,n);input.dispatchEvent(new Event("input",{bubbles:true}))}',n)
    p.wait_for_timeout(65)
def state():return p.locator('.outcome').inner_text()
def capture(tag):
    if screens and w in [360,1280]:p.screenshot(path=str(screens/f'{w}-{tag}.png'),full_page=True)
def check_figure(i):
    assert p.locator('svg').count()==1
    if i==0:
        for n,s in enumerate(['北冰洋','太平洋','印度洋','内流区']):
            btn('.pair button',n)
            assert s in state(),state()
        for x in [60,130,94]:
            change(x)
            assert str(x)+'°E' in p.locator('svg').text_content()
    elif i==1:
        btn('.controls .segments button',2)
        change(24)
        assert '200 人' in state()
        btn('.controls .segments button',0)
        assert '800 人' in state() and '乙地更密' in state()
    elif i==2:
        for v,label in [(59,'内陆省 200 元'),(60,'两地成本相同'),(61,'港区省 200 元')]:
            change(v)
            assert label in state(),state()
    elif i==3:
        for n,s in enumerate(['马六甲海峡','新加坡海峡','巽他海峡']):
            btn('.vertical button',n)
            assert s in state()
        assert '苏门答腊岛' in p.locator('svg').text_content()
    elif i==4:
        for n in range(1,13):
            change(n)
            assert str(n)+' 月' in state()
        change(11)
        assert '8.8 毫米' in state() and '381.1 毫米' in state()
        p.locator('summary').click()
        assert p.locator('tbody tr').count()==12
        assert p.locator('tbody tr').nth(6).inner_text().split()==['7','790.5','104.3']
    p.locator('.reset').click()
    if w<=800:
        p.locator('.zoom').click()
        assert p.locator('.viewport').evaluate('x=>x.scrollWidth>x.clientWidth') or w>=700
        fit()
        p.locator('.zoom').click()
try:
 with sync_playwright() as api:
    browser=api.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),headless=True)
    for w,h in [(360,780),(1280,840),(320,670),(768,1024)]:
        p=browser.new_page(viewport={'width':w,'height':h})
        p.set_default_timeout(7000)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('request',lambda r:None if r.url.startswith(base) else errors.append(r.url))
        p.goto(base)
        if single:p.context.set_offline(True)
        p.locator('h1').wait_for()
        for i,key in enumerate([2,0,2,3,1]):
            btn('nav button',i)
            p.wait_for_url('**/#0'+str(i+1))
            assert p.locator('.choices').count()==0
            assert p.locator('details').count()==1
            check_figure(i)
            fit()
            capture(i+1)
            btn('.modes button',0)
            p.locator('.photo img').wait_for()
            assert p.locator('.photo img').evaluate('(x)=>x.decode().then(()=>x.naturalWidth===1536)')
            fit()
            btn('.modes button',2)
            p.locator('.choices').wait_for()
            assert p.locator('.choices button').count()==4
            assert not p.locator('.quiz .forward').count()
            btn('.choices button',(key+1)%4)
            assert '再试' in p.locator('.feedback').inner_text()
            assert p.locator('.progress').inner_text().startswith(str(i)+' /')
            btn('.choices button',key)
            assert '答对' in p.locator('.feedback').inner_text()
            assert p.locator('.progress').inner_text().startswith(str(i+1)+' /')
            fit()
        if single:p.context.set_offline(False)
        p.reload()
        p.locator('.progress').wait_for()
        assert '5 / 5' in p.locator('.progress').inner_text()
        assert '季风' in p.locator('nav [aria-current]').inner_text()
        p.close()
        print(w,'5 displays, offline assets, controls, accessibility sizes, wrong/retry, saved score and anchor passed',flush=True)
    browser.close()
finally:server.shutdown();server.server_close();tmp.cleanup()
assert not errors,errors
