"""Check trial storage with synthetic, same-origin learner and teacher sentinels."""
from browser import ROOT,courses,Quiet
from http.server import ThreadingHTTPServer
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright,expect
import shutil

def trial(p,base):
    p.goto(base+'/study/')
    p.evaluate("""()=>{
        localStorage.setItem('probe','student')
        localStorage.setItem('learning-mate.review.teacher.study-review-r7.1','{"fixture":true}')
    }""")
    before=p.evaluate('Object.entries(localStorage).sort()')
    for k,s in courses.items():
        x=s['lessons'][0]
        p.goto(base+'/study/reader.html?from=review&s='+k+'&id='+x['id'])
        expect(p.locator('#raw')).to_be_hidden()
        assert p.locator('#raw').get_attribute('href') is None
        f=p.frame_locator('#lesson')
        body=f.locator('body')
        expect(body).to_contain_text((x['hook'] if k in ('physics','civics') else x['title'])[:10],timeout=7500)
        old=body.evaluate("""(b,key)=>{
          const db=b.ownerDocument.defaultView.localStorage
          const old=[db.getItem('probe'),db.getItem('learning-mate.review.teacher.study-review-r7.1')]
          db.setItem('probe',key)
          return old
        }""",k)
        assert old==[None,None],(k,old)
        assert p.evaluate("sessionStorage.getItem('learning-mate.review.trial.v8.probe')")==k
        p.evaluate("sessionStorage.removeItem('learning-mate.review.trial.v8.probe')")
        assert p.evaluate('Object.entries(localStorage).sort()')==before,k
        print(p.viewport_size['width'],k,'teacher loaded, only tab sandbox readable and writable, raw link disabled',flush=True)
    p.goto(base+'/study/student.html?s=biology')
    expect(p.locator('#diagnose')).to_be_visible()
    assert p.evaluate('Object.entries(localStorage).sort()')==before

if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT))) as srv,sync_playwright() as pw:
        Thread(target=srv.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=shutil.which('chromium'),headless=True)
        base=f'http://127.0.0.1:{srv.server_port}'
        for width in (390,1366):
            p=browser.new_page(viewport={'width':width,'height':844},has_touch=width<600,is_mobile=width<600)
            errors=[]
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.on('request',lambda r:errors.append(r.url) if not r.url.startswith(base+'/') else None)
            trial(p,base)
            assert not errors,errors
            p.close()
        browser.close()
        srv.shutdown()
