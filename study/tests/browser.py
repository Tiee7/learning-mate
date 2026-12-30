"""Exercise only local static assets in a new, isolated Chromium context."""
import json
import os
import shutil
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlencode
from playwright.sync_api import sync_playwright, expect

ROOT=Path(__file__).resolve().parents[2]
DATA=ROOT/'study/data'
index=json.loads((DATA/'index.json').read_text())
courses={x['id']:json.loads((DATA/(x['id']+'.json')).read_text()) for x in index}

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def check_width(page):
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), page.url

def capture(page,label):
    if os.getenv('STUDY_CAPTURES'):
        page.screenshot(path=str(Path(os.environ['STUDY_CAPTURES'])/(label+'.png')))

def run(browser,base,w):
    errors=[]
    ctx=browser.new_context(viewport={'width':w,'height':800})
    ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
    p=ctx.new_page()
    p.set_default_timeout(9000)
    p.on('pageerror',lambda err:errors.append(str(err)))
    p.on('response',lambda res:errors.append(res.url) if res.status>=400 else None)
    def go(q=''):
        p.goto(base+'study/'+q)
        expect(p.locator('.shelf button')).to_have_count(10)
    def frame():
        return p.frame_locator('#lesson')
    def enter():
        p.locator('#list .primary').first.click()
        p.wait_for_url('**/reader.html?**')
        expect(frame().locator('body')).not_to_be_empty()
    go()
    check_width(p)
    capture(p,'courses-'+str(w))
    p.locator('#notice').click()
    expect(p.locator('#audit tr')).to_have_count(9)
    expect(p.locator('#audit')).to_contain_text('136 / 136')
    expect(p.locator('#audit')).to_contain_text('41 个重复题位')
    expect(p.locator('#media li')).to_have_count(9)
    expect(p.locator('#media')).to_contain_text('B01 五片已归档')
    expect(p.locator('#notice')).to_contain_text('教师待验收')
    expect(p.locator('#notice')).to_contain_text('生物 53 课')
    expect(p.locator('#media')).to_contain_text('42 条旧稿音')
    expect(p.locator('#media')).to_contain_text('B03 v1 共十五课已归档')
    p.locator('#notice').scroll_into_view_if_needed()
    capture(p,'audit-'+str(w))
    check_width(p)
    p.locator('#notice').click()
    p.locator('#q').fill('EPC001')
    for sub in ['civics','chinese']:
        p.locator('[data-s="'+sub+'"]').click()
        row=p.locator('[data-id=EPC001]').first
        expect(row.locator('[data-action=mark]')).to_have_attribute('aria-pressed','false')
        row.locator('[data-action='+('mark' if sub=='civics' else 'review')+']').click()
    p.reload()
    expect(p.locator('#q')).to_have_value('EPC001')
    expect(p.locator('[data-id=EPC001] [data-action=review]').first).to_have_attribute('aria-pressed','true')
    p.locator('#clear').click()
    p.locator('#state').select_option('mark')
    expect(p.locator('.row')).to_have_count(1)
    expect(p.locator('.row')).to_have_attribute('data-sub','civics')
    expect(p.locator('[data-action=mark]').first).to_have_attribute('aria-pressed','true')
    p.locator('#clear').click()
    p.locator('#next').click()
    expect(p.locator('#page')).to_contain_text('2 /')
    p.locator('#prev').click()
    for sub,s in courses.items():
        go('?s='+sub)
        for x in [s['lessons'][0],s['lessons'][-1]]:
            p.locator('#q').fill(x['id'])
            p.locator('#kind').select_option('course')
            p.locator('.row[data-id="'+x['id']+'"] .primary').click()
            expect(p.locator('#title')).to_contain_text(s['name'])
            # Read the actual frame, not the wrapper title.
            content=x['hook'] if sub in ['physics','civics'] or x['id']=='R3' else x['title']
            try: expect(frame().locator('body')).to_contain_text(content[:12])
            except Exception:
                print('Missing',sub,x['id'],content,'page',frame().locator('body').inner_text()[:220],flush=True)
                raise
            if x['hold']: expect(p.locator('#warning')).to_contain_text(x['hold'])
            check_width(p)
            assert frame().locator('body').evaluate('e=>e.ownerDocument.documentElement.scrollWidth<=e.ownerDocument.defaultView.innerWidth+1'),(w,sub,x['id'])
            p.locator('#back').click()
            expect(p.locator('#q')).to_have_value(x['id'])
        for kind in ['level','exam']:
            qs=[q for q in s['tasks'] if q['kind']==kind]
            if not qs:continue
            q=next((t for t in qs if not t['owner'].startswith('@')),next((t for t in qs if not t.get('track')),qs[0]))
            go('?s='+sub)
            p.locator('#kind').select_option(kind)
            p.locator('#q').fill(q['prompt'])
            expect(p.locator('.title').first).to_have_text(q['prompt'])
            enter()
            expect(frame().locator('body')).to_contain_text({'chinese':'精练','mathematics':'诊断','geography':'五级变式' if kind=='level' else '章测','physics':'五级变式','chemistry':'复习','biology':'一级' if kind=='level' else '交卷','history':'单元通关','english':'单元通关','civics':'章节测验'}[sub])
            if sub in ['biology','chemistry','history','physics','geography'] or kind=='level' and sub in ['chinese','civics','mathematics']:
                expect(frame().locator('body')).to_contain_text(q['prompt'][:14])
            check_width(p)
        print(w,sub,'first, last and available task routes OK',flush=True)
    go('?s=biology&q=KB001&kind=course')
    expect(p.locator('.row')).to_have_count(1)
    enter()
    frame().locator('#star').click()
    frame().locator('#finish').click()
    p.locator('#back').click()
    expect(p.locator('.row [data-action=mark]')).to_have_attribute('aria-pressed','true')
    go('?s=biology&q=EPB044-L5&kind=task')
    enter()
    expect(frame().locator('.steps .cur')).to_contain_text('五级')
    frame().locator('[data-pick="2"]').click()
    expect(frame().locator('.feedback.retry')).to_be_visible()
    go('?s=biology&state=miss')
    expect(p.locator('.row')).to_have_count(1)
    enter()
    frame().locator('[data-pick="0"]').click()
    expect(frame().locator('.feedback')).to_contain_text('答对了')
    go('?s=biology&state=miss')
    expect(p.locator('#list')).to_contain_text('暂无匹配')
    print(w,'biology mark, KB001, fifth level and saved remediation OK',flush=True)
    go('?s=civics&q=EPC001')
    enter()
    f=frame()
    f.locator('[data-go=step-0]').first.click()
    f.get_by_text('先答应，等任务开始再说',exact=True).click()
    expect(f.locator('#study')).to_contain_text('待订正')
    p.locator('#back').click()
    p.locator('#clear').click()
    p.locator('#state').select_option('miss')
    expect(p.locator('.row')).to_have_count(1)
    p.reload()
    expect(p.locator('.row')).to_have_count(1)
    enter()
    frame().get_by_text('核对自己的时间后再承诺',exact=True).click()
    p.locator('#back').click()
    expect(p.locator('#list')).to_contain_text('暂无匹配')
    go('?s=english&state=hold')
    enter()
    expect(p.locator('#warning')).to_contain_text('禁止配音')
    capture(p,'version-'+str(w))
    p.add_init_script("""Object.defineProperty(window,'localStorage',{get(){throw Error('denied')}})""")
    go()
    expect(p.locator('#storage')).to_be_visible()
    p.locator('[data-action=mark]').first.click()
    expect(p.locator('[data-action=mark]').first).to_have_attribute('aria-pressed','true')
    assert not errors,errors
    ctx.close()
    print(w,'filters, mark persistence, wrong answer, correction, version lock, restricted storage OK',flush=True)

if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT))) as srv:
        Thread(target=srv.serve_forever,daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser=pw.chromium.launch(executable_path=shutil.which('chromium'),headless=True)
                print(browser.version,flush=True)
                for w in [320,1366,390]:run(browser,f'http://127.0.0.1:{srv.server_port}/',w)
                browser.close()
        finally:srv.shutdown()
