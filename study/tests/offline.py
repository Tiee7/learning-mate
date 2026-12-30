"""Verify the exported artifact in an isolated Chromium profile with the server actually stopped."""
from roundtrip import run as teacher_journey
from student import journey as student_journey
from pathlib import Path
from journey import journey
from urllib.parse import urlencode,urlsplit
from html.parser import HTMLParser
import posixpath
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from tempfile import TemporaryDirectory
import sys,json,zipfile,hashlib,shutil,subprocess
from playwright.sync_api import sync_playwright,expect
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass

def check_links(z):
    names=set(z.namelist())
    assert len(names)==len(z.namelist())
    assert not any(n.endswith(('.mp3','.wav','.mp4','.mov','.webm','.env','.jsx','.pdf')) or 'node_modules/' in n or '/private/' in n for n in names)
    checked=set()
    class Links(HTMLParser):
        def handle_starttag(self,tag,attrs):
            for key,value in attrs:
                if key not in ('src','href') or not value:continue
                link=urlsplit(value)
                if link.scheme or link.netloc or not link.path:continue
                target=posixpath.normpath(posixpath.join(posixpath.dirname(page),link.path))
                if link.path.endswith('/'):target+='/index.html'
                assert target in names,(page,key,target)
                checked.add((page,target))
    for page in names:
        if page.endswith('.html'):Links().feed(z.read(page).decode())
    print('Verified local static HTML links',len(checked),flush=True)

def test(temp,bundle):
    with zipfile.ZipFile(bundle) as z:
        assert z.testzip() is None
        assert all('..' not in Path(k).parts and not Path(k).is_absolute() for k in z.namelist())
        check_links(z)
        z.extractall(temp)
    lines=(temp/'SHA256SUMS').read_text().splitlines()
    for line in lines:
        digest,filename=line.split('  ',1)
        assert hashlib.sha256((temp/filename).read_bytes()).hexdigest()==digest
    print('Archive verified',len(lines),'checksums',flush=True)
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(temp))) as srv, sync_playwright() as pw:
        t=Thread(target=srv.serve_forever,daemon=True);t.start()
        base=f'http://127.0.0.1:{srv.server_port}'
        browser=pw.chromium.launch(executable_path=shutil.which('chromium'),headless=True)
        c=browser.new_context(has_touch=True,viewport={'width':390,'height':844})
        errors=[]
        c.on('request',lambda req:errors.append(req.url) if not req.url.startswith(base+'/') else None)
        p=c.new_page()
        p.on('pageerror',lambda err:errors.append(str(err)))
        p.goto(base+'/study/')
        p.locator('#offline').click()
        expect(p.locator('#offline')).to_have_text('已保存，可离线使用',timeout=60000)
        p.wait_for_function('!!navigator.serviceWorker.controller')
        srv.shutdown();srv.server_close();t.join()
        c.set_offline(True)
        p.on('requestfailed',lambda req:print('offline failure',req.url,req.failure,flush=True))
        rows=json.loads((temp/'study/data/index.json').read_text())
        for width in (390,1366):
            p.set_viewport_size({'width':width,'height':844})
            p.goto(base+'/study/')
            expect(p.locator('.shelf button')).to_have_count(10)
            p.locator('#q').fill('EPM200')
            expect(p.locator('.row').first).to_have_attribute('data-id','EPM200')
            for item in rows:
                if not item['lessons']:continue
                sub=item['id']
                s=json.loads((temp/f'study/data/{sub}.json').read_text())
                x=s['lessons'][0]
                p.goto(base+'/study/reader.html?s='+sub+'&id='+x['id'])
                content=x['hook'] if sub in ('physics','civics') else x['title']
                expect(p.frame_locator('#lesson').locator('body')).to_contain_text(content[:12],timeout=7000)
                checked=[]
                for track,level in [('reading',0),('writing',0),('decision',0),('workshop',1),('oral',1),('oral',4),('oral',5),('seminar',2),('seminar',5),('map',0),('workshop',4),('typed',2),('scenario',1),('applied',0),('B',1),('order',0)]:
                    task=next((q for q in s['tasks'] if q.get('track')==track and q['level']==level),None)
                    if not task:continue
                    params=urlencode(dict(s=sub,id=task['owner'],q=task['key']))
                    p.goto(base+'/study/reader.html?'+params)
                    # Chronology opens within the exam only after completing its other questions.
                    needle='另有排序挑战' if track=='order' else task['prompt'][:10]
                    if track=='map':needle='第一步 · 找到材料所属的课签'
                    print('Checking',width,sub,task['key'],track,flush=True)
                    expect(p.frame_locator('#lesson').get_by_text(needle).first).to_be_visible(timeout=9000)
                    checked.append(task['key'])
                print(width,sub,'offline',*checked,flush=True)
            for sub,owner,task,target in [
              ('biology','EPB006','EPB006-L0','#task'),('biology','EPB044','EPB044-L5','.steps .cur'),
              ('biology','@ch10','ch10-Q2','#Q2'),('history','R3','R3-5-B','#casePrompt'),
              ('chinese','EPC005','EPC005-S3','.case-text')]:
                entry=json.loads((temp/f'study/data/{sub}.json').read_text())
                question=next(q for q in entry['tasks'] if q['key']==task)
                p.goto(base+'/study/reader.html?'+urlencode(dict(s=sub,id=owner,q=task)))
                f=p.frame_locator('#lesson')
                expect(f.locator(target).first).to_be_visible()
                expect(f.locator('body')).to_contain_text(question['prompt'][:12])
                if task=='EPB044-L5':
                    f.locator('[data-pick="2"]').click()
                    expect(f.locator('.feedback.retry')).to_be_visible()
                    p.reload()
                    f.locator('[data-pick="0"]').click()
                    expect(f.locator('.feedback')).to_contain_text('答对了')
                print(width,sub,task,'offline route and visible prompt OK',flush=True)
            p.goto(base+'/study/reader.html?s=civics&id=EPC001')
            f=p.frame_locator('#lesson')
            f.locator('[data-go=step-0]').first.click()
            f.get_by_text('先答应，等任务开始再说',exact=True).click()
            expect(f.locator('#study')).to_contain_text('待订正')
            p.reload()
            f.locator('[data-go=step-0]').first.click()
            f.get_by_text('核对自己的时间后再承诺',exact=True).click()
            expect(f.locator('#study')).not_to_contain_text('待订正')
            p.goto(base+'/study/review.html?kind=gap&category=repeat')
            expect(p.locator('#found')).to_contain_text('1 项')
            p.locator('[data-mark]').select_option('query')
            p.reload()
            expect(p.locator('[data-mark]')).to_have_value('query')
            p.locator('.targets a').last.click()
            expect(p.frame_locator('#lesson').locator('body')).to_contain_text('Our club needs a singer. Can you join ___?')
            p.locator('#back').click()
            expect(p.locator('#category')).to_have_value('repeat')
            p.locator('[data-kind=edition]').click()
            expect(p.locator('#found')).to_contain_text('179 项')
            p.locator('#subject').select_option('biology')
            expect(p.locator('#found')).to_contain_text('53 项')
            with p.expect_download() as dl:p.locator('#export').click()
            assert len(dl.value.path().read_text(encoding='utf-8-sig').splitlines())==54
            p.locator('[data-kind=matrix]').click()
            p.locator('#query').fill('KB246')
            expect(p.locator('[data-key="matrix/biology/EPB037"]')).to_be_visible()
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
            print(width,'offline audit, saved draft, native task, export and KB lookup OK',flush=True)
            p.goto(base+'/study/?s=chinese&q=EPC009&kind=course')
            p.locator('article[data-id="EPC009"] .film').click()
            expect(p.locator('#found')).to_contain_text('1 项')
            expect(p.locator('[data-key="films/chinese/EPC009"]')).to_contain_text('仅核清单')
            expect(p.locator('article .sources a')).to_have_count(3)
            p.locator('[data-confirm]').first.click()
            p.locator('#who').fill('TEST-3')
            p.locator('#where').fill('清单定位 EPC009')
            p.locator('#decision').select_option('compare')
            p.locator('#why').fill('仅为离线复核流程测试。')
            p.locator('#own').check()
            p.locator('#confirm button[type=submit]').click()
            expect(p.locator('#teacher')).not_to_be_visible()
            p.reload()
            expect(p.locator('.reviewed')).to_contain_text('TEST-3')
            expect(p.locator('#hold')).to_contain_text('未放行')
            print(width,'offline EPC009 ledger-only and teacher record persist without release',flush=True)
            # Fresh learner state for the second width in this isolated profile.
            if width==1366:p.evaluate("for(const k of ['learning-mate.biology.v1','learning-mate.study.v1.biology','learning-mate.review.teacher.study-review-r7.1'])localStorage.removeItem(k)")
            journey(p,base,width)
            teacher_journey(p,base,width)
            student_journey(p,base,width,False)
            p.goto(base+'/platform/#batches')
            p.locator('#demo').click()
            expect(p.locator('#feedback')).to_contain_text('示例')
        assert not errors,errors[:8]
        print('Offline reload, search, native answer correction and batch check passed without external requests.')
        browser.close()

if __name__=='__main__':
    with TemporaryDirectory() as td:
        root=Path(td)
        bundle=Path(sys.argv[1]) if len(sys.argv)>1 else root/'study.zip'
        if len(sys.argv)==1:
            subprocess.run([sys.executable,'-B',str(Path(__file__).resolve().parents[1]/'package.py'),str(bundle)],check=True)
        test(root/'site',bundle)
