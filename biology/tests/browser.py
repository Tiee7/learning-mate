"""Run with Python Playwright and Chromium. Uses a temporary loopback-only server."""
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import os,threading,shutil,tempfile,subprocess
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
def run(browser,url,w):
    print('start',w,flush=True)
    p=browser.new_page(viewport={'width':w,'height':850},has_touch=w<600,is_mobile=w<600)
    p.set_default_timeout(5000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    p.goto(url)
    p.wait_for_selector('.unit')
    def click(selector):
        p.locator(selector).first.click()
    def goto(route,selector):
        p.goto(url+'#'+route)
        p.wait_for_selector(selector)
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),route
    assert p.locator('.row').count()==53
    for part,n in [('七上',15),('七下',15),('八上',13),('八下',10)]:
        p.locator('.filters a',has_text=part).click()
        p.wait_for_function('n=>document.querySelectorAll(".row").length===n',arg=n)
    click('.filters a')
    p.locator('#search').fill('KB001')
    assert p.locator('.row').count()==1
    click('.row a');click('#star');click('#finish');p.reload()
    assert '已读完' in p.locator('#finish').inner_text()
    assert '已收藏' in p.locator('#star').inner_text()
    click('[href="#EPB001/diagnose"]');click('[data-pick="1"]')
    p.wait_for_selector('.retry')
    p.reload()
    click('nav a[href="#mistakes"]');click('.mistake');click('[data-pick="0"]')
    p.wait_for_selector('.feedback');click('#task a.primary')
    p.wait_for_selector('.empty')
    goto('EPB001/L1','#task')
    for i in range(1,6):
        p.wait_for_url('**/#EPB001/L'+str(i))
        click('[data-pick="0"]')
        assert p.locator('.ok').count()==1
        click('#task .primary')
    p.wait_for_selector('#grade')
    click('#grade')
    assert '未作答' in p.locator('#status').inner_text()
    click('#Q0 [data-pick="2"]')
    p.reload()
    p.wait_for_selector('.pick')
    for i in range(1,6):click('#Q%d [data-pick="0"]'%i)
    click('#grade')
    assert '5 / 6' in p.locator('.intro').inner_text()
    assert p.locator('.test .feedback').count()==6
    click('#grade')
    for i in range(6):click('#Q%d [data-pick="0"]'%i)
    click('#grade')
    assert '已通过' in p.locator('.intro').inner_text()
    p.reload();p.wait_for_selector('.feedback')
    goto('map/KB001','.graph');assert p.locator('#nodes .chip').count()==257
    click('.column a');p.wait_for_selector('.graph');click('.detail a');p.wait_for_selector('.prose')
    goto('sources','#refs')
    assert p.locator('#refs details').count()==186
    p.locator('#search').fill('KB001')
    click('#refs summary');click('#refs .chip');p.wait_for_selector('.graph')
    for n,actions in [(2,'right right right up up lens:1'),(5,'size:2 phase:1 phase:2 phase:3'),(21,'light:0 input:3'),(25,'back'),(27,'next '*10),(44,'a:1 roll:20'),(48,'step bg:0 step step'),(50,'omit:2 omit:1')]:
        goto('EPB%03d/lab'%n,'.blab')
        for x in actions.split():
            action,sep,val=x.partition(':')
            if action=='input':
                p.locator('.blab input').first.evaluate('(e,v)=>{e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}))}',val)
            else:click(f'[data-act="{action}"]'+(f'[data-val="{val}"]'if sep else ''))
        p.wait_for_selector('.blab-ok')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),n
        click('[data-act="reset"]')
    goto('books/0','.bookrow')
    total=0
    for term in range(4):
        goto('books/'+str(term),'.bookrow')
        p.wait_for_function('t=>document.querySelector(".filters .on").textContent===t',arg=['七上','七下','八上','八下'][term])
        total+=p.locator('.bookrow').count()
    assert total==64
    goto('lab','.labcard')
    assert p.locator('.labcard',has_text='已完成').count()==8
    # Traverse every lesson, task and point on the real page. Click to grade both wrong and right.
    results=p.evaluate("""() => {
      let checked=0
      const ok=()=>{if(document.body.scrollWidth>innerWidth)throw Error('overflow '+document.title)}
      for(const l of lessons){
        lesson(l,'');ok()
        document.querySelectorAll('.worked summary').forEach(e=>e.click())
        if(!document.querySelector('.worked').textContent.includes(l.example[3]))throw Error('example '+l.id)
        if(document.querySelectorAll('.prose').length!==l.paragraphs.length)throw Error(l.id)
        for(const q of setFor(l.id)){
          lesson(l,q.level?'L'+q.level:'diagnose')
          document.querySelector('[data-pick="2"]').click()
          if(!document.querySelector('.retry'))throw Error(q.key)
          document.querySelector('#again').click()
          document.querySelector('[data-pick="0"]').click()
          if(!document.querySelector('.ok')||!document.querySelector('.feedback').textContent.includes(q.why))throw Error(q.key)
          ok();checked++
        }
      }
      for(const g of groups){
        exam(g,'')
        if(document.querySelector('.feedback'))document.querySelector('#grade').click()
        document.querySelectorAll('[data-pick="0"]').forEach(a=>a.click())
        document.querySelector('#grade').click()
        if(document.querySelectorAll('.ok').length!==6)throw Error(g.id)
        checked+=6;ok()
      }
      for(const p of points){
        graph(p.id)
        if(!document.querySelector('.detail').textContent.includes(p.name))throw Error(p.id)
      }
      return [checked,missed().length,Object.keys(state.exams).length]
    }""")
    assert results==[378,0,10] and not errors,(results,errors)
    print('passed',w,results,flush=True);p.close()
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
    os.chdir(tmp)
    for f in ROOT.iterdir():
        if f.is_file() and f.suffix in ('.html','.txt','.css','.js','.json'):shutil.copy(f,tmp)
    subprocess.run(['node',ROOT/'standalone.mjs','offline.html'],check=True)
    srv=ThreadingHTTPServer(('127.0.0.1',0),Handler)
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    b=pw.chromium.launch(executable_path=shutil.which('chromium'))
    url=f'http://127.0.0.1:{srv.server_port}/'
    for w in [360,1366]:run(b,url,w)
    p=b.new_page();p.goto(url+'offline.html');p.wait_for_selector('.unit')
    p.context.set_offline(True);p.locator('a.primary[href="#EPB001"]').click()
    p.wait_for_selector('.prose')
    p.locator('nav a[href="#lab"]').click();p.wait_for_selector('.labcard')
    assert p.locator('.labcard').count()==8
    print('self-contained offline page passed')
    b.close();srv.shutdown()
