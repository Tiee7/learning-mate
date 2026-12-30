"""Isolated headless Chromium with an ephemeral loopback static server, no external requests."""
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json
import os
import shutil
from threading import Thread
from playwright.sync_api import sync_playwright, expect


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass


@contextmanager
def server():
    root = Path(__file__).resolve().parents[2]
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root))) as srv:
        thread = Thread(target=srv.serve_forever,daemon=True)
        thread.start()
        try:
            yield 'http://127.0.0.1:'+str(srv.server_port)
        finally:
            srv.shutdown()
            thread.join()


def verify(page, origin, width):
    page.set_default_timeout(4000)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console',lambda e: errors.append(e.text) if e.type=='error' else None)
    page.route('**/*', lambda route: route.continue_() if route.request.url.startswith(origin+'/') else route.abort())
    page.goto(origin+'/platform/')
    def viewport(name):
        assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'), (name,width)
        if directory:=os.getenv('SCREENSHOTS'):
            page.screenshot(path=Path(directory)/f'{name}-{width}.png')
    expect(page.locator('#results details').first).to_be_visible()
    viewport('catalog')
    page.locator('#results > button').click()
    expect(page.locator('#results summary')).to_have_count(100)
    page.locator('#phase').select_option('flagged')
    page.locator('#search').fill('EPM200')
    expect(page.locator('#results .tag')).to_have_text('目录待核')
    page.locator('#reset').click()
    page.locator('#metrics [data-id=video]').click()
    expect(page.locator('#results details')).to_have_count(28)
    if width>720:
        page.locator('#subjects [data-id=geography]').click()
    else:
        page.locator('#subject').select_option('geography')
    expect(page.locator('#results details')).to_have_count(15)
    page.locator('#search').fill('EPG009')
    expect(page.locator('#results details')).to_have_count(1)
    page.locator('#results summary').click()
    expect(page.locator('#results a')).to_have_attribute('href', f'https://github.com/Tiee7/mrcloud/blob/522dfffeccebf8eb6860fe92d85edcc921db0ca3/geography/episodes/EPG009/brief.md')
    page.locator('#term').select_option('九下')
    expect(page.locator('#results .empty')).to_be_visible()
    page.locator('#reset').click()
    page.locator('#search').fill('EPC001')
    expect(page.locator('#results details')).to_have_count(2)
    page.locator('#reset').click()
    page.locator('#phase').select_option('later')
    page.locator('#term').select_option('九全')
    expect(page.locator('#results summary').first).to_contain_text('物理')
    expect(page.locator('#results .tag').first).to_contain_text('后续备料')
    page.locator('#term').select_option('九下')
    page.locator('#search').fill('EN245')
    expect(page.locator('#results .tag')).to_have_text('禁配音')
    page.locator('#search').fill('')
    page.locator('#phase').select_option('first')
    page.locator('#term').select_option('')
    expect(page.locator('#results details').first).to_be_visible()
    page.locator('#metrics [data-id=interactive]').click()
    page.locator('#results summary').first.click()
    expect(page.locator('#results a').first).to_have_attribute('href','../index.html#geo-1-1')
    page.locator('nav [href="#batches"]').click()
    page.locator('#demo').click()
    expect(page.locator('#review details')).to_have_count(5)
    page.locator('#review summary').first.click()
    expect(page.locator('#review')).to_contain_text('教学示例禁止送制')
    viewport('batches')
    with page.expect_download() as dl:
        page.locator('#report').click()
    assert json.loads(dl.value.path().read_text())['batches'][0]['ready']['audio'] is False
    demo=json.loads((Path(__file__).resolve().parents[1]/'examples/demo.json').read_text())
    demo['lessons'][0]['title']='<img src=x onerror=alert(1)>'
    page.locator('#import').set_input_files(dict(name='test.json',mimeType='application/json',buffer=json.dumps(demo).encode()))
    expect(page.locator('#review summary').first).to_contain_text('<img')
    expect(page.locator('#review img')).to_have_count(0)
    page.locator('#import').set_input_files(dict(name='invalid.json',mimeType='application/json',buffer=b'[]'))
    expect(page.locator('#feedback')).to_contain_text('无法导入')
    expect(page.locator('#report')).to_be_disabled()
    expect(page.locator('#review details')).to_have_count(0)
    page.locator('nav [href="#quality"]').click()
    expect(page.locator('#problems article').first).to_be_visible()
    viewport('quality')
    page.locator('nav [href="lab.html"]').click()
    expect(page.locator('#conclusion')).to_contain_text('红组参与率更高')
    page.locator('#players').click()
    expect(page.locator('#conclusion')).to_contain_text('蓝组打卡人数更多')
    page.locator('#groups input').nth(1).press('End')
    page.locator('#rate').click()
    expect(page.locator('#conclusion')).to_contain_text('蓝组参与率更高')
    page.locator('#default').click()
    viewport('lab')
    page.locator('#options button').first.click()
    expect(page.locator('#next')).to_be_hidden()
    expect(page.locator('#result')).to_contain_text('再看')
    for i,option in enumerate([1,0,1,0,1,0,0]):
        page.locator('#options button').nth(option).click()
        if i<6:
            page.locator('#next').click()
    expect(page.locator('#mistakes')).to_contain_text('已通关')
    expect(page.locator('#mistakes')).to_contain_text('前置诊断')
    page.locator('#restart').click()
    expect(page.locator('#progress')).to_have_js_property('value',0)
    assert not errors,errors
    print('OK',width,'catalog, filters, evidence, review, safety, mobile layout, practice and mastery')


if __name__=='__main__':
    with server() as origin, sync_playwright() as p:
        browser=p.chromium.launch(headless=True,executable_path=shutil.which('chromium'))
        print('Chromium',browser.version)
        for width in [320,390,768,1366]:
            page=browser.new_page(viewport={'width':width,'height':900},has_touch=width<=768)
            verify(page, origin, width)
            page.close()
        browser.close()
