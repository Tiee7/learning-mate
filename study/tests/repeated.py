"""Open all native members of the r4 duplicate groups, not just representative cards."""
from browser import ROOT, Quiet, courses, DATA
import json, shutil
from urllib.parse import urlencode
from http.server import ThreadingHTTPServer
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright,expect

def run(browser,base):
    group_list=json.loads((DATA/'duplicates.json').read_text())
    context=browser.new_context(viewport={'width':390,'height':844},has_touch=True)
    p=context.new_page()
    p.set_default_timeout(6000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    context.on('request',lambda r:errors.append(r.url) if not r.url.startswith(base) else None)
    old=json.loads((DATA/'r5-cases.json').read_text())
    for sub in ['english','history']:
        item=next(g for g in group_list if g['id']==sub)
        extras=sorted({c[k] for c in old['pairs'] if c['subject']==sub for k in ['left','right'] if not any(c[k] in keys for keys in item['repeated'])})
        if sub=='history':extras+=['8B04-1','9B19-1']
        item['repeated'].append(extras)
    total=0
    for entry in group_list:
        sub=entry['id']
        by={q['key']:q for q in courses[sub]['tasks']}
        for group in entry['repeated']:
            for key in group:
                q=by[key]
                params=urlencode(dict(s=sub,id=q['owner'],q=key,**{'from':'review'}))
                p.goto(base+'study/reader.html?'+params,wait_until='domcontentloaded')
                f=p.frame_locator('#lesson')
                if key=='B38-L2':
                    # Unit tasks retain sequential unlocking. Solve level 1 through the UI.
                    f.locator('[data-q="B38-L1"] input[value="0"]').check()
                    f.locator('[data-act="practice"]').click()
                    f.get_by_text('进入下一级',exact=True).click()
                try:
                    expect(f.get_by_text(q['prompt'],exact=False).first).to_be_visible()
                except AssertionError:
                    print('Native task not visible',sub,key,q['prompt'],flush=True)
                    raise
                total+=1
            print(sub,*group,'all native prompts visible',flush=True)
    assert total==142 and not errors,(total,errors)
    context.close()
    print('Passed all 142 positions including both integrated revisions at 390 px',flush=True)

if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT))) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        try:
            with sync_playwright() as pw:
                browser=pw.chromium.launch(executable_path=shutil.which('chromium'),headless=True)
                run(browser,f'http://127.0.0.1:{server.server_port}/')
                browser.close()
        finally:server.shutdown()
