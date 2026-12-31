"""Five student scenarios, real controls in isolated profiles. No external destinations."""
import json,shutil,re
from functools import partial
from http.server import ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright,expect
from browser import ROOT,Quiet,capture,check_width

def journey(p,base,w,online=True):
    def go(suffix):p.goto(base+'/study/'+suffix)
    def press(target):
        x=p.locator(target) if isinstance(target,str) else target
        if w<600:x.tap()
        else:x.click()
    def shot(name):
        check_width(p)
        capture(p,('online-' if online else 'offline-')+name+'-'+str(w))
    def tab(k):press('[data-tab="'+k+'"]')
    def state():return p.evaluate('Object.fromEntries(Object.entries(localStorage).sort())')
    def upload(data,fn='student.json'):
        p.locator('#upload').set_input_files(dict(name=fn,mimeType='application/json',buffer=data))
    def save():
        with p.expect_download() as d:press('#download')
        return d.value.path().read_bytes()
    # Synthetic profile only. Keep an actual legacy mark, a local draft, and sentinel teacher data.
    go('')
    p.evaluate('''()=>{
      localStorage.clear();sessionStorage.clear()
      localStorage.setItem('learning-mate.review.teacher.study-review-r7.1',JSON.stringify({private:'TEST-TEACHER'}))
      localStorage.setItem('learning-mate.chinese.v1.B01',JSON.stringify({draft:'TEST-PRIVATE-TEXT',passed:{'EPC001-1':true},checkEdition:2}))
      localStorage.setItem('learning-mate.civics.v1',JSON.stringify({last:135,passed:{'EPC135-0':true}}))
      localStorage.setItem('mrcloud.history.study.v1',JSON.stringify({done:{'9B18-1':true,'9B19-2-B':true},wrong:{'8B03-2-B':{id:'8B03',index:2}},pass:{}}))
      localStorage.setItem('learning-mate.study.v1.mathematics',JSON.stringify({last:'EPM002',at:100,EPM002:{opened:true,review:true}}))
    }''')
    go('?s=biology')
    expect(p.locator('#continue')).to_have_count(0)
    press('#planner')
    expect(p.locator('#subject')).to_have_value('biology')
    expect(p.locator('#focus')).to_have_value('EPB001')
    shot('first')
    press('#diagnose')
    f=p.frame_locator('#lesson')
    expect(f.locator('#task small')).to_contain_text('前置诊断')
    press(f.locator('#task [data-pick="0"]'))
    press(f.locator('#task a.primary'))
    press(f.locator('#finish'))
    press(f.locator('a.primary[href="#EPB001/practice"]'))
    press(f.locator('#task [data-pick="0"]'));press(f.locator('#task .primary'))
    expect(f.locator('.steps .cur')).to_contain_text('二级')
    press(f.locator('#task [data-pick="2"]'))
    expect(f.locator('.feedback.retry')).to_be_visible()
    press('#back')
    expect(p.locator('#resumeNow')).to_have_attribute('href',re.compile('.*EPB001-L2.*'))
    p.reload()
    expect(p.locator('#correctNow')).to_be_visible()
    press('#resumeNow')
    expect(f.locator('.steps .cur')).to_contain_text('二级')
    press('#back');tab('review')
    expect(p.locator('#content')).to_contain_text('待订正 1 题')
    shot('mistake')
    press('#content a.go')
    expect(f.locator('.steps .cur')).to_contain_text('二级')
    press(f.locator('#task [data-pick="0"]'))
    expect(f.locator('.feedback')).to_contain_text('答对了')
    p.wait_for_function("""()=>JSON.parse(localStorage.getItem('learning-mate.study.plan.v2.biology')||'{}').calendar?.EPB001""")
    press('#back');expect(p.locator('#content')).to_be_visible();p.reload()
    expect(p.locator('#content')).to_contain_text('待订正 0 题')
    expect(p.locator('#content')).to_contain_text('下次复习')
    press('[data-op=date3] >> nth=0')
    p.reload();expect(p.locator('#content')).to_contain_text('下次复习')
    tab('proof');expect(p.locator('#score')).to_contain_text('实测答对 2 / 5')
    shot('evidence')
    tab('today')
    expect(p.locator('#following')).to_have_attribute('href',re.compile('.*EPB002.*'))
    press('#following')
    expect(p.locator('#title')).to_contain_text('生物')
    assert 'EPB002' in p.url
    press('#back')
    p.locator('#focus').select_option('EPB001')
    tab('transfer')
    expect(p.locator('#content')).to_contain_text('EPB008')
    shot('across')
    press('#compare')
    expect(f.locator('#task small')).to_contain_text('前置诊断')
    assert 'EPB008' in p.url
    press('#back');expect(p.locator('#content')).to_be_visible()
    print(w,'diagnose, read, wrong L2, resume after reload, correct, due date, 2/5 evidence, next EPB002, cross-chapter EPB008 OK',flush=True)
    go('student.html?s=english&tab=proof')
    expect(p.locator('#score')).to_contain_text('不估算正确率')
    tab('backup')
    press('#older summary');press('#migrate')
    expect(p.locator('#result')).to_contain_text('数学')
    press('#commit');expect(p.locator('#result')).to_contain_text('已更新')
    press('#migrate');expect(p.locator('#result')).to_contain_text('已经迁移')
    shot('backup')
    doc=save()
    assert b'TEST-PRIVATE' not in doc and b'TEST-TEACHER' not in doc and b'learning-mate.review.' not in doc
    original=state()
    parsed=json.loads(doc)
    parts={s['id']:s for s in parsed['subjects']}
    assert parts['civics']['plan']['point']=={'id':'EPC135'}
    assert parts['civics']['practice']==dict(last=135,miss={},passed={},exams={})
    history=parts['history']['practice']
    assert history['priorR5']=={'9B18-1':True} and history['done']=={'9B19-2-B':True} and not history['wrong']
    parsed['subjects'][0]['sha']='0'*40
    for bad in [b'a,b,c\n',b'\xff',b'{',b'{"format":"teacher"}',json.dumps(parsed).encode(),doc[:-1]+b',"teacher":{}}']:
        upload(bad)
        expect(p.locator('#result')).to_contain_text('整份未导入')
        expect(p.locator('#commit')).to_be_disabled()
        assert state()==original
    p.evaluate("""()=>{for(const k of Object.keys(localStorage))if(k.includes('biology'))localStorage.removeItem(k)}""")
    before=state()
    upload(doc);expect(p.locator('#commit')).to_be_enabled()
    assert state()==before
    press('#commit');expect(p.locator('#result')).to_contain_text('已更新')
    assert json.loads(state()['learning-mate.biology.v1'])['answers']['EPB001-L2']['correct']
    assert state()['learning-mate.review.teacher.study-review-r7.1']==original['learning-mate.review.teacher.study-review-r7.1']
    assert 'TEST-PRIVATE-TEXT' in state()['learning-mate.chinese.v1.B01']
    assert save()==doc
    for k in ['mrcloud.history.study.v1','learning-mate.civics.v1']:assert state()[k]==original[k]
    assert json.loads(state()['learning-mate.civics.v2'])['last']==135
    assert json.loads(state()['learning-mate.history.review.v7'])['priorR5']=={'9B18-1':True}
    print(w,'civics v1 position only, history replaced misses excluded, archived passes retained and both originals untouched',flush=True)
    press('#undo');expect(p.locator('#result')).to_contain_text('已撤销')
    assert state()==before
    upload(doc);expect(p.locator('#commit')).to_be_enabled();press('#commit')
    p.reload();go('student.html?s=biology&id=EPB001&tab=proof')
    expect(p.locator('#score')).to_contain_text('实测答对 2 / 5')
    print(w,'legacy local migration, bad inputs, mixed teacher record, SHA conflict, byte-identical backup round trip, undo, reapply and reload OK',flush=True)
    # Make the very same question wrong in a fresh teacher trial. Student state must remain byte-for-byte unchanged.
    original=state()
    go('reader.html?s=biology&id=EPB001&q=EPB001-L2&from=review')
    expect(p.locator('#raw')).not_to_be_visible()
    press(f.locator('#task [data-pick="2"]'))
    expect(f.locator('.feedback.retry')).to_be_visible()
    assert state()==original
    go('review.html?subject=biology&kind=matrix&stage=miss')
    expect(p.locator('#found')).to_contain_text('1 项')
    assert state()==original
    go('student.html?s=biology&id=EPB001&tab=review')
    expect(p.locator('#content')).to_contain_text('待订正 0 题')
    print(w,'trial-only miss visible to teacher; no leaked student wrong answer, student storage untouched',flush=True)
if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT))) as srv,sync_playwright() as pw:
        Thread(target=srv.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=shutil.which('chromium'),headless=True)
        base=f'http://127.0.0.1:{srv.server_port}'
        for w in (390,1366,320):
            p=browser.new_page(viewport={'width':w,'height':844},is_mobile=w<600,has_touch=w<600)
            p.set_default_timeout(8500)
            errors=[]
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.on('request',lambda req:errors.append(req.url) if not req.url.startswith(base+'/') else None)
            journey(p,base,w)
            assert not errors,errors
            p.close()
        browser.close();srv.shutdown()
