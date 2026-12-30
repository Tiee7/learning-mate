"""Use exported bytes as the template. The synthetic test reviewer is never a production reviewer."""
from browser import ROOT,Quiet,capture,check_width
from http.server import ThreadingHTTPServer
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright,expect
import csv,io,json,shutil

def run(p,base,width):
    def click(locator):
        if width<600:locator.tap()
        else:locator.click()
    def download():
        with p.expect_download() as d:click(p.locator('#export'))
        return d.value.path().read_bytes()
    def upload(buf):
        p.locator('#batchFile').set_input_files(dict(name='local.csv',mimeType='text/csv',buffer=buf))
    def table(data):
        return list(csv.DictReader(io.StringIO(data.decode('utf-8-sig'))))
    def dump(rows):
        f=io.StringIO()
        w=csv.DictWriter(f,fieldnames=rows[0].keys())
        w.writeheader();w.writerows(rows)
        return f.getvalue().encode('utf-8-sig')
    p.goto(base+'/study/review.html?kind=gap&subject=history')
    expect(p.locator('#found')).to_contain_text('12 项')
    items=table(download())
    assert len(items)==12
    for i,r in enumerate(items[:2]):
        r.update({'核验日期':'2026-01-01','依据或版本定位':'测试印本第1版第1次印刷','实际差异':'测试专用,复核 "标记" 和中文记录。','责任学科复核记录':'TEST-'+str(i),'复测结果':'待补证据','独立核对声明':'是'})
    click(p.locator('#batchTools summary'))
    status=p.locator('#transferStatus')
    upload(b'\xff\x80')
    expect(status).to_contain_text('文件编码错误')
    upload(dump(items[:2]+items[:1]))
    expect(status).to_contain_text('重复')
    stale=[*items[:1],dict(items[1],学科提交='a'*40)]
    upload(dump(stale))
    expect(status).to_contain_text('版本不匹配')
    expect(p.locator('#acceptBatch')).to_be_disabled()
    expect(p.locator('.reviewed')).to_have_count(0)
    upload(dump(items))
    expect(status).to_contain_text('待写入 2 条')
    check_width(p)
    p.locator('#acceptBatch').scroll_into_view_if_needed()
    capture(p,'preview-'+str(width))
    click(p.locator('#acceptBatch'))
    expect(p.locator('.reviewed')).to_have_count(2)
    actual=download()
    assert table(actual)==items
    upload(actual)
    expect(status).to_contain_text('已有相同 2 条')
    expect(p.locator('#acceptBatch')).to_be_disabled()
    conflict=[dict(items[0],责任学科复核记录='TEST-OTHER')]
    upload(dump(conflict))
    expect(status).to_contain_text('冲突')
    click(p.locator('#undoBatch'))
    expect(p.locator('.reviewed')).to_have_count(0)
    upload(actual)
    expect(status).to_contain_text('待写入 2 条')
    click(p.locator('#acceptBatch'))
    p.reload()
    expect(p.locator('.reviewed')).to_have_count(2)
    assert download()==actual
    click(p.locator('[data-confirm]').first)
    click(p.locator('#withdraw'))
    expect(p.locator('.reviewed')).to_have_count(1)
    click(p.locator('[data-confirm]').first)
    p.locator('#who').fill('TEST-NEW')
    p.locator('#where').fill('原题复测位置')
    p.locator('#why').fill('测试用重新复核，仍待补证。')
    p.locator('#decision').select_option('compare')
    p.locator('#own').check()
    click(p.locator('#confirm button[type=submit]'))
    expect(p.locator('.reviewed').first).to_contain_text('TEST-NEW')
    expect(p.locator('#hold')).to_contain_text('未放行')
    print(width,'CSV invalid UTF-8, duplicate, SHA mismatch, two notes, skip identical, conflict, undo, re-import, byte-identical export after reload, withdraw and recheck OK',flush=True)
    p.goto(base+'/study/?s=mathematics&state=video-direct&q=B03')
    expect(p.locator('#results')).to_contain_text('5 项')
    expect(p.locator('.film')).to_have_count(5)
    click(p.locator('article[data-id=EPM011] .film'))
    expect(p.locator('article')).to_have_attribute('data-key','films/mathematics/EPM011')
    expect(p.locator('article')).to_contain_text('原音不得直接复用')
    print(width,'B03 math EPM011-015 archived with correction notice',flush=True)
    p.goto(base+'/study/?s=physics&state=video-direct&q=B02')
    expect(p.locator('#results')).to_contain_text('5 项')
    expect(p.locator('.film')).to_have_count(5)
    click(p.locator('article[data-id=EPP006] .film'))
    expect(p.locator('#found')).to_contain_text('1 项')
    expect(p.locator('article')).to_contain_text('B02 v2')
    for sub,key in [('chinese','EPC009'),('english','EN008'),('biology','EPB020')]:
        p.goto(base+f'/study/?s={sub}&q={key}&state=video-ledger')
        expect(p.locator('.film')).to_contain_text('仅核清单')
    for subject,count in [('chinese',4),('english',5)]:
        p.goto(base+f'/study/?s={subject}&state=video-ledger&q=B02')
        expect(p.locator('.film')).to_have_count(count)
        expect(p.locator('.film').first).to_contain_text('仅核清单')
    p.goto(base+'/study/?s=chinese&state=video-repair')
    expect(p.locator('article')).to_have_attribute('data-id','EPC010')
    print(width,'Chinese revised four including EPC009, English revised five including EN008, no duplicate credit, EPC010 pending',flush=True)
    p.goto(base+'/study/?s=biology&state=video-repair')
    p.locator('#q').fill('')
    expect(p.locator('#results')).to_contain_text('4 项')
    expect(p.locator('.film')).to_have_count(0)
    capture(p,'repair-'+str(width))
    p.goto(base+'/study/?state=video-missing')
    expect(p.locator('#results')).to_contain_text('999 项')
    p.goto(base+'/study/?s=geography&q=R01&state=video-legacy')
    expect(p.locator('#results')).to_contain_text('7 项')
    expect(p.locator('article[data-id=G15]')).to_contain_text('R01 七下01、R01 七下02')
    expect(p.locator('article[data-id=G08]')).to_contain_text('仅跨册主题参考')
    expect(p.locator('.film')).to_have_count(0)
    capture(p,'geo-'+str(width))
    for name in ['chinese','civics']:
        p.goto(base+'/study/?kind=course&q='+name+'/EPC009')
        expect(p.locator('#results')).to_contain_text('1 项')
        expect(p.locator('article')).to_have_attribute('data-sub',name)
        expect(p.locator('.film')).to_contain_text('仅核清单' if name=='chinese' else '已验文件')
        click(p.locator('.film'))
        expect(p.locator('article')).to_have_attribute('data-key','films/'+name+'/EPC009')
        expect(p.locator('article .sources a')).to_have_count(3 if name=='chinese' else 4)
    p.goto(base+'/study/review.html?kind=films&subject=chemistry&stage=intro')
    expect(p.locator('article')).to_have_attribute('data-key','films/chemistry/A01')
    expect(p.locator('.targets a')).to_have_count(0)
    p.goto(base+'/study/?s=chemistry&state=video-section&q=A04')
    expect(p.locator('article')).to_have_attribute('data-id','CH04')
    click(p.locator('.film'))
    expect(p.locator('article')).to_have_attribute('data-key','films/chemistry/A04')
    expect(p.locator('article')).to_contain_text('化学实验基本操作')
    print(width,'A01 archived without lesson, A04 section-only CH04, EPC009 ledger vs direct OK',flush=True)
    print(width,'R01 five originals, seven linked topics, no films, EPC009 namespaces kept apart',flush=True)
    print(width,'B02 verified files, three private ledgers, pending repair and unavailable filter OK',flush=True)
    # Seed old records ONLY in this test profile. Changing the integrated reader cannot edit those bytes.
    old={'done':{'9B19-1':True,'9B19-1-B':True,'9B19-2-B':True},'pass':{},'revision':2,'wrong':{'9B19-1':{'id':'9B19','index':1}}}
    p.evaluate("old=>{localStorage.removeItem('learning-mate.history.review.v7');localStorage.setItem('mrcloud.history.study.v1',JSON.stringify(old))}",old)
    def history(key):
        p.goto(base+'/study/reader.html?s=history&id=9B19&q='+key)
        expect(p.locator('#warning')).to_contain_text('九下')
    def answer(text,correct):
        click(f.locator('#quiz label').filter(has_text=text))
        click(f.locator('#quiz button[type=submit]'))
        expect(f.locator('#quiz .feedback')).to_contain_text('判断正确' if correct else '再想一想')
    history('9B19-1')
    f=p.frame_locator('#lesson')
    expect(f.locator('#prompt')).to_contain_text('纳米比亚')
    expect(f.locator('[data-level="1"]')).not_to_contain_text('✓')
    answer('1960年',False)
    p.goto(base+'/study/?s=history&state=miss&q=9B19-1')
    expect(p.locator('#results')).to_contain_text('1 项')
    click(p.locator('#list .primary').first)
    answer('1990年',True)
    history('9B19-1-B')
    expect(f.locator('#prompt')).to_contain_text('跨洲')
    expect(f.locator('[data-variation="1"]')).not_to_contain_text('✓')
    answer('乙 → 甲 → 丙',True)
    capture(p,'bandung-'+str(width))
    stored=p.evaluate("JSON.parse(localStorage.getItem('learning-mate.history.review.v7'))")
    assert all(stored['done'][x] for x in old['done']) and not stored['wrong']
    assert p.evaluate("JSON.parse(localStorage.getItem('mrcloud.history.study.v1'))")==old
    print(width,'9B19 A1 new wrong answer through gallery and correction, B1 sorting correct, original store intact, unrelated B2 credit retained, edition blocked',flush=True)

if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT))) as server,sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=shutil.which('chromium'),headless=True)
        base=f'http://127.0.0.1:{server.server_port}'
        for width in (390,1366,320):
            errors=[]
            c=browser.new_context(viewport={'width':width,'height':844},is_mobile=width<600,has_touch=width<600)
            c.on('request',lambda r:errors.append(r.url) if not r.url.startswith(base+'/') or r.method!='GET' else None)
            p=c.new_page()
            p.set_default_timeout(11000)
            p.on('pageerror',lambda e:errors.append(str(e)))
            run(p,base,width)
            assert not errors,errors
            c.close()
        browser.close()
        server.shutdown()
