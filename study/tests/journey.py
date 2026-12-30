"""Drive a real lesson and its six-item retake in a test-only browser profile."""
from browser import ROOT,Quiet,check_width,capture
from http.server import ThreadingHTTPServer
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright,expect
import shutil

def journey(p,base,width):
    mode='touch' if width<600 else 'mouse'
    def act(locator):
        if mode=='touch':locator.tap()
        else:locator.click()
    def check():
        check_width(p)
        assert f.locator('body').evaluate('b=>b.ownerDocument.documentElement.scrollWidth<=b.ownerDocument.defaultView.innerWidth+1')
    p.goto(base+'/study/?s=biology&q=EPB001-L0')
    expect(p.locator('#results')).to_contain_text('1 项')
    act(p.locator('#list .primary'))
    f=p.frame_locator('#lesson')
    expect(f.locator('#task small')).to_contain_text('前置诊断')
    check()
    act(f.locator('#task [data-pick="0"]'))
    expect(f.locator('.feedback')).to_contain_text('答对了')
    act(f.locator('#task a.primary'))
    expect(f.locator('.prose').first).to_be_visible()
    act(f.locator('#finish'))
    expect(f.locator('#finish')).to_contain_text('已读完')
    act(f.locator('a.primary[href="#EPB001/practice"]'))
    for i in range(1,6):
        name='一二三四五'[i-1]+'级'
        expect(f.locator('.steps .cur')).to_contain_text(name)
        if i==2:
            act(f.locator('#task [data-pick="2"]'))
            expect(f.locator('.feedback.retry')).to_be_visible()
            act(p.locator('#back'))
            expect(p.locator('#q')).to_have_value('EPB001-L0')
            p.locator('#state').select_option('miss')
            p.locator('#q').fill('EPB001-L2')
            expect(p.locator('#results')).to_contain_text('1 项')
            expect(p.locator('#list .row')).to_have_attribute('data-id','EPB001')
            capture(p,'miss-'+str(width))
            act(p.locator('#list .primary'))
            expect(f.locator('.steps .cur')).to_contain_text(name)
        if i>=2:expect(p.locator('#raw')).to_have_attribute('href','../biology/#EPB001/L'+str(i))
        act(f.locator('#task [data-pick="0"]'))
        expect(f.locator('.feedback')).to_contain_text('答对了')
        check()
        act(f.locator('#task .primary'))
    expect(f.locator('#grade')).to_be_visible()
    expect(p.locator('#title')).to_contain_text('怎样从观察走到细胞')
    expect(p.locator('#raw')).to_have_attribute('href','../biology/#ch1')
    expect(p.locator('#warning')).to_contain_text('待核印本')
    act(f.locator('#grade'))
    expect(f.locator('#status')).to_contain_text('未作答')
    for i in range(6):act(f.locator('#Q%d [data-pick="%d"]'%(i,2 if i==0 else 0)))
    act(f.locator('#grade'))
    expect(f.locator('.intro')).to_contain_text('5 / 6')
    expect(f.locator('.test .feedback')).to_have_count(6)
    expect(f.locator('.test .retry')).to_have_count(1)
    act(f.locator('#grade'))
    for i in range(6):act(f.locator('#Q%d [data-pick="0"]'%i))
    act(f.locator('#grade'))
    expect(f.locator('.intro')).to_contain_text('已通过')
    check()
    p.reload()
    expect(f.locator('.intro')).to_contain_text('已通过')
    capture(p,'passed-'+str(width))
    act(p.locator('#back'))
    expect(p.locator('#scope')).to_contain_text('章测通关 1 / 10')
    expect(p.locator('#results')).to_contain_text('0 项')
    expect(p.locator('[data-s="biology"]')).to_contain_text('已学 1 · 错题 0')
    print(width,mode,'EPB001 diagnosis, reading, L1–5, wrong answer, filtered correction, retake 5/6 to 6/6, persistence and chapter title OK',flush=True)

if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT))) as srv,sync_playwright() as pw:
        Thread(target=srv.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=shutil.which('chromium'),headless=True)
        for w in (390,1366):
            p=browser.new_page(viewport={'width':w,'height':844},is_mobile=w<600,has_touch=w<600)
            p.set_default_timeout(6500)
            journey(p,f'http://127.0.0.1:{srv.server_port}',w)
            p.close()
        browser.close()
        srv.shutdown()
