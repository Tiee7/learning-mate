"""Exercise seminar integration and load the complete HTML in a network-disabled document."""
import json
import os
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
cases = json.loads((root / "seminar/cases.json").read_text(encoding="utf-8"))
standalone = (root / "offline/civics-seminar.html").read_text(encoding="utf-8")


class LocalFixture(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def capture(page, name):
    if os.getenv("SCREENSHOTS"):
        page.screenshot(path=str(Path(os.environ["SCREENSHOTS"])/(name+".png")))


def fits(page):
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), page.url


def with_log(payload):
    return {"name":"review.json", "mimeType":"application/json",
            "buffer":json.dumps(payload, ensure_ascii=False).encode("utf-8")}


with sync_playwright() as p:
    errors = []
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM", "/usr/bin/chromium"), headless=True)
    page = browser.new_page(viewport={"width": 1160, "height": 920})
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("requestfailed", lambda r: errors.append(r.url))
    page.set_default_timeout(4500)
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(LocalFixture, directory=str(root)))
    Thread(target=server.serve_forever, daemon=True).start()
    url = "http://127.0.0.1:%d/" % server.server_port
    try:
        page.goto(url+"index.html#EPC064")
        page.locator("#study summary").first.click()
        expect(page.locator("#study .warn")).to_contain_text("印次")
        # Every open level has a distinct lesson-specific comparison hint.
        count = page.evaluate("""()=>{
          const click=a=>document.querySelector('[data-go="'+a+'"]').click();
          let count=0;
          for(const x of window.CIVICS.lessons){
            navigate(x);
            click('step-2');
            for(const i of [3,4]){
              click('level-'+i);
              for(const sel of ['#reason','#detail']){
                const el=document.querySelector(sel);el.value='填写分析并指出材料证据'+sel;
                el.dispatchEvent(new Event('input',{bubbles:true}));
              }
              click('reveal');
              const hint=document.querySelector('details.contrast');
              if(!hint?.textContent.includes(i===3?x.card.assumption:x.rule))throw Error('hint '+x.id);
              count++;
            }
          }
          return count;
        }""")
        assert count==300,count
        print("In-book guidance checked",count)
        for c in cases:
            key = 'EPC%03d' % c['n']
            page.goto(url+"index.html#"+key)
            target=page.locator('#study .seminarLink')
            expect(target).to_have_attribute('href','seminar.html#'+key)
            target.click()
            expect(page.locator('#ask')).to_have_text(c['ask'])
            expect(page.locator('#reader')).to_have_attribute('href','index.html#'+key)
            expect(page.locator("#sources .citation")).to_have_count(len(c['refs']))
            assert "undefined" not in page.locator("#sources").text_content()
            fits(page)
        page.locator("#reader").click()
        expect(page).to_have_url(url+"index.html#EPC148")
        page.locator("#study .seminarLink").click()
        with page.expect_download() as download:
            page.locator('a[download]').click()
        assert Path(download.value.path()).read_text(encoding='utf-8')==standalone
        revision=page.evaluate("window.CIVICS.seminarRevision")
        print('Online links, snapshot and download OK',revision)
    finally:
        server.shutdown()
        server.server_close()
        page.close()

    # Load exactly the HTML bytes provided for download. No hosts, service workers or file access.
    offline=browser.new_context(offline=True,accept_downloads=True,service_workers='block')
    page=offline.new_page()
    page.set_default_timeout(4000)
    network=[]
    page.on('request', lambda r: network.append(r.url))
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type=='error' else None)
    page.set_content(standalone)
    loc=page.locator
    expect(loc('.offline')).to_be_visible()
    expect(loc('#reader')).to_be_hidden()
    assert page.evaluate("window.CIVICS.seminarRevision")==revision

    def choose(c):
        loc('#selector').select_option('EPC%03d' % c['n'])
        expect(loc('#ask')).to_have_text(c['ask'])

    def op(name, value=None):
        selector='[data-op="%s"]' % name
        if value is not None:
            selector+='[data-value="%s"]' % value
        loc(selector).first.click()

    def submit(success):
        loc('#controls button[type=submit]').click()
        if success is not None:
            expect(loc('#check .feedback' if success else '#check .warn')).to_be_visible()
        fits(page)

    for width in (320,375,768,1024,1440):
        page.set_viewport_size({'width':width,'height':850})
        # Keep viewport checks independent of the scoring path.
        for c in cases:
            choose(c)
            page.evaluate("""()=>{
              const fits=()=>{if(document.documentElement.scrollWidth>innerWidth) throw Error(document.title+' overflow')};
              for(let i=0;i<5;i++){
                document.querySelector('#levels [data-value="'+i+'"]').click();
                fits();
              }
              document.getElementById('mode').click();fits();
              document.getElementById('mode').click();
            }""")
        if width in (375,1440):
            choose(cases[0])
            page.evaluate("scrollTo(0,0)")
            capture(page,'seminar-'+str(width))
    print('Offline 320/375/768/1024/1440 px x ten cases x five levels + teacher panel OK')
    page.set_viewport_size({'width':320,'height':820})
    for c in cases:
        choose(c)
        op('level',0)
        submit(False)
        for i,(_,key,_) in enumerate(c['claims']):
            loc('[name=claim%d][value="%s"]' % (i,key if i else ('否' if key!='否' else '是'))).check()
        submit(False)
        loc('[name=claim0][value="%s"]' % c['claims'][0][1]).check()
        submit(True)
        op('level',1)
        for mark in '甲乙丙':
            loc('[name=choice][value="%s"]'%mark).check()
        submit(False)
        assert '可去掉' in loc('#check').inner_text()
        extra=next(k for k in '甲乙丙' if k not in c['proof'][1])
        loc('[name=choice][value="%s"]'%extra).uncheck()
        submit(True)
        op('level',2)
        def route(n):
            return loc('[name=choice][value="%d"]'%n)
        route(2).check()
        submit(False)
        route(2).uncheck()
        for n in (0,1):
            route(n).check()
            submit(True)
            expect(loc('#check')).to_contain_text('另一条可行路径')
            route(n).uncheck()
        route(0).check()
        route(1).check()
        submit(True)
        op('level',3)
        op('take',1)
        op('remove',1)
        expect(loc('.pool button')).to_have_count(4)
        for n in '4321':
            op('take',n)
        submit(False)
        assert '应先' in loc('#check').inner_text()
        order = '1234' if c['n'] in (67,99,148) else '1324' if c['n'] in (14,60) else '2134'
        op('restart')
        for n in order:
            op('take',n)
        submit(True)
        op('level',4)
        a,b=loc('[data-slot="0"]'),loc('[data-slot="1"]')
        marker='仅测试临时文字不应导出</textarea><b id="leak">示例</b>'
        a.fill(marker)
        b.fill(marker)
        submit(False)
        b.fill('另一个选择与边界应结合材料说明')
        submit(None)
        expect(loc('#problem .feedback')).to_contain_text(c['models'][1])
        expect(loc('#leak')).to_have_count(0)
        submit(False)
        assert all(q in loc('#check').inner_text() for q in c['probes'])
        loc('[data-reflect="0"]').check()
        submit(False)
        assert c['probes'][0] not in loc('#check').inner_text()
        assert c['probes'][1] in loc('#check').inner_text()
        for n in (1,2):
            loc('[data-reflect="%d"]'%n).check()
        submit(True)
        expect(loc('#receipt')).to_contain_text('4/4')
        expect(loc('#receipt')).to_contain_text('未判定答案正误')
        op('level',2)
        route(2).check()
        expect(loc('#receipt')).to_contain_text('3/4')
        op('level',4)
        op('edit')
        expect(loc('#receipt')).to_be_hidden()
        assert a.input_value()==marker
    print('Offline student interactions, feedback, non-unique answers, re-edit and escaped text OK')
    loc('#mode').click()
    loc('[data-review="3"]').select_option('需调整')
    choose(cases[0])
    loc('[data-review="1"]').select_option('已对照')
    with page.expect_download() as record:
        op('export')
    contents=Path(record.value.path()).read_bytes()
    data=json.loads(contents)
    assert set(data)=={'revision','rows'} and len(data['rows'])==10
    assert '仅测试' not in contents.decode('utf-8')
    assert data['revision']==revision and data['rows'][0][1]=='已对照' and data['rows'][-1][3]=='需调整'
    # New document, empty review state. Import once, then attempt corrupt, stale and oversized logs.
    page.close()
    page=offline.new_page()
    page.on('request', lambda r: network.append(r.url))
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(4000)
    page.set_content(standalone)
    loc=page.locator
    loc('#mode').click()
    expect(loc('[data-review="1"]')).to_have_value("待核对")
    loc('#importLog').set_input_files(with_log(data))
    expect(loc('#logStatus')).to_contain_text('已载入')
    expect(loc('[data-review="1"]')).to_have_value('已对照')
    for invalid in [dict(data,revision='old'),dict(data,rows=[]),{'huge':'x'*17000}]:
        page.evaluate('document.getElementById("logStatus").textContent=""')
        loc('#importLog').set_input_files(with_log(invalid))
        expect(loc('#logStatus')).to_contain_text('保留')
        expect(loc('[data-review="1"]')).to_have_value('已对照')
    choose(cases[-1])
    expect(loc('[data-review="3"]')).to_have_value('需调整')
    page.evaluate("window.print=()=>window.printCalled=true")
    op('print')
    assert page.evaluate('window.printCalled')
    page.emulate_media(media='print')
    expect(loc('#learner')).to_be_hidden()
    expect(loc('.printURL').first).to_be_visible()
    assert '第4、6、13、25、73条' in loc('#sources').inner_text()
    assert len(page.pdf(format='A4'))>12000
    assert not errors,errors
    assert not network,network
    print('Teacher review export/import, stale/invalid logs, print and PDF generation OK. No offline requests.')
    browser.close()
