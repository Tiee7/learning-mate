"""Synthetic student interactions for all nine subjects in a narrow browser."""
from functools import partial
import shutil
from http.server import ThreadingHTTPServer
from threading import Thread
from browser import ROOT,courses,Quiet,check_width
from playwright.sync_api import sync_playwright,expect
with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT))) as server,sync_playwright() as pw:
    Thread(target=server.serve_forever,daemon=True).start()
    b=pw.chromium.launch(executable_path=shutil.which('chromium'),headless=True)
    origin='http://127.0.0.1:'+str(server.server_port)
    p=b.new_page(viewport={'width':320,'height':810},is_mobile=True,has_touch=True)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('request',lambda r:errors.append(r.url) if not r.url.startswith(origin+'/') or r.method!='GET' else None)
    expect.set_options(timeout=12000)
    p.goto(origin+'/study/student.html?tab=proof')
    for k,s in courses.items():
        p.locator('#subject').select_option(k)
        expect(p.locator('#focus')).to_have_value(s['lessons'][0]['id'])
        expect(p.locator('.levels a')).to_have_count(5)
        p.locator('[data-op=mark]').tap()
        expect(p.locator('[data-op=mark]')).to_contain_text('取消已学')
        p.locator('[data-tab=transfer]').tap()
        other=p.locator('#compare').get_attribute('href')
        assert 's='+k in other and 'id='+s['lessons'][0]['id']+'&' not in other
        p.locator('[data-op=date1]').tap()
        p.locator('[data-tab=review]').tap()
        expect(p.locator('#content')).to_contain_text('下次复习')
        p.locator('[data-tab=today]').tap()
        expect(p.locator('#following')).to_have_attribute('class','jump')
        p.locator('[data-tab=proof]').tap()
        check_width(p)
        print('320',k,'mark, five levels, transfer, dated review, following OK',flush=True)
    p.reload()
    for k,s in courses.items():
        p.locator('#subject').select_option(k)
        # On subject change the planner offers the first unfinished course.
        expect(p.locator('#focus')).to_have_value(s['lessons'][1]['id'])
        p.locator('#focus').select_option(s['lessons'][0]['id'])
        expect(p.locator('[data-op=mark]')).to_contain_text('取消已学')
        expect(p.locator('#score')).to_contain_text('不估算' if k=='english' else '实测答对 0 / 5')
    assert p.evaluate('Object.keys(localStorage).every(k=>k.startsWith("learning-mate.study."))')
    print('320 all nine restored after reload; no extra credit, teacher or external traffic',flush=True)
    for subject,state,key,tag in [('biology','ledger','EPB019','B02v2'),('chemistry','section','A05','我们周围的空气'),('physics','direct','EPP015','B03 v2'),('chinese','ledger','EPC010','v3')]:
        p.goto(origin+'/study/?s='+subject+'&state=video-'+state+'&q='+key)
        p.locator('.film').tap()
        expect(p.locator('article')).to_contain_text(tag)
        check_width(p)
        print('320',subject,key,tag,'archive evidence matched',flush=True)
    assert not errors,errors
    b.close()
    server.shutdown()
