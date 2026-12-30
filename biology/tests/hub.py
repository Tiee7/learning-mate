"""Test a host integration on a disposable copy of study/ and platform/, never deploy."""
import os, sys, shutil, json, subprocess, tempfile, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
bio=Path(__file__).resolve().parents[1]
src=Path(sys.argv[1]).resolve()
sha=subprocess.check_output(['git','-C',bio,'rev-parse','HEAD'],text=True).strip()
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
def patch(filename,old,new):
    p=Path('study')/filename
    s=p.read_text()
    assert s.count(old)==1,(p,old)
    p.write_text(s.replace(old,new))
def connect():
    path=Path('study/lock.json')
    d=json.loads(path.read_text());d['biology']={'branch':'edu/20261231-biology','sha':sha}
    path.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
    patch('build.mjs',"import assert from 'node:assert/strict'","import {makeSubject} from '../biology/adapter.mjs'\nimport assert from 'node:assert/strict'")
    builder=Path('study/build.mjs').read_text()
    i=builder.index("  const {lesson}=subject('biology'")
    j=builder.index('\n}',i)
    patch('build.mjs',builder[i:j],"  out.biology=makeSubject(lock.biology.sha)")
    patch('build.mjs',"l.hold,reserved.get(l.id)||","l.hold,reserved.get(l.id)||(s.id==='biology'?'沿用已有课程，须核验稿音与图片版本，禁止重复配音':'')||")
    patch('reader.mjs','  let route=x.route',"""  let route=x.route
  if(subject==='biology'&&q)route+='/'+(exam?q.key.split('-')[1]:level?'L'+level:'diagnose')""")
    patch('state.mjs',"        case 'geography': if","        case 'biology': if(n.answers?.[k]?.correct===false)fail(k); break\n        case 'geography': if")
    patch('state.mjs',"        case 'geography':passed","        case 'biology':passed=n.exams?.[id]===true;break\n        case 'geography':passed")
    patch('package.py',"            elif group=='mathematics'", """            elif group=='biology' and path.suffix in ('.json','.txt'):yield path
            elif group=='mathematics'""")
    # Exercise the host packet parser against the submitted commit when available.
    sys.path.insert(0,str(src/'platform/tools'))
    import inventory
    if subprocess.check_output(['git','-C',bio.parent,'ls-tree','-r',sha,'--','biology/briefs']):
        p=Path('platform/inventory.json')
        data=json.loads(p.read_text())
        packet=inventory.scan(bio.parent,'biology',sha)
        assert len([packet,*packet['later']])==10
        for b in [packet,*packet['later']]:
            assert len(b['items'])==5 and not any(x['flags']for x in b['items']),b
        data['packets']['biology']=packet
        p.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')
        print('10 packets / 50 lessons parsed; last 3 kept separate')
def run():
    subprocess.run(['node','study/build.mjs','--write'],check=True,stdout=subprocess.DEVNULL)
    subprocess.run(['node','study/check.mjs'],check=True,stdout=subprocess.DEVNULL)
    subsection=next(x for x in json.loads(Path('study/data/index.json').read_text())if x['id']=='biology')
    assert subsection['exclusive']==53 and subsection['items']==378 and subsection['exams']==10
    subprocess.run(['node','biology/tests/check.mjs','study/contract.mjs'],check=True)
    subprocess.run(['node','--input-type=module','-e',"""
import {status} from './study/state.mjs'
import {makeSubject} from './biology/adapter.mjs'
import assert from 'node:assert/strict'
const s=makeSubject('f'.repeat(40))
const r=status({get(k){return k===s.storage?{answers:{'EPB001-L1':{correct:false}},exams:{ch2:true}}:{}}},s)
assert(r.pending.has('EPB001-L1')&&r.results.get('@ch2').passed&&r.passed===1)
"""],check=True)
    with tempfile.TemporaryDirectory() as dist:
        path=Path(dist)/'test.zip'
        subprocess.run([sys.executable,'-B','study/package.py',path],check=True,stdout=subprocess.DEVNULL)
        import zipfile
        with zipfile.ZipFile(path) as z:
            assert z.testzip() is None
            for f in ['index.html','book.js','labs.js','book.css','labs.css','data.js','lessons.json','requirements.json','textbook.json','examples.txt','questions1.txt','questions2.txt','questions3.txt','exams.txt']:
                assert 'biology/'+f in z.namelist(),f
            z.extractall(dist)
        os.chdir(dist)
        srv=ThreadingHTTPServer(('127.0.0.1',0),Handler)
        threading.Thread(target=srv.serve_forever,daemon=True).start()
        with sync_playwright()as pw:
            browser=pw.chromium.launch(executable_path=shutil.which('chromium'))
            for width in [390,1366]:
                p=browser.new_page(viewport={'width':width,'height':800})
                p.set_default_timeout(7000)
                errors=[]
                p.on('pageerror',lambda e:errors.append(str(e)))
                base=f'http://127.0.0.1:{srv.server_port}/study/'
                for route,target in [('EPB001','.prose'),('EPB006&q=EPB006-L0','#task'),('EPB044&q=EPB044-L5','.steps .cur'),('%40ch10&q=ch10-Q2','#Q2')]:
                    p.goto(base+'reader.html?s=biology&id='+route)
                    book=p.frame_locator('#lesson')
                    book.locator(target).first.wait_for()
                    if target=='.steps .cur':
                        assert '五级' in book.locator(target).inner_text()
                        book.locator('[data-pick="2"]').click()
                        book.locator('.feedback.retry').wait_for()
                    if target=='.prose':
                        p.locator('#back').click();p.wait_for_url(base+'**');p.wait_for_load_state("networkidle");p.locator("#results").wait_for()
                assert not errors,errors
                print('integrated reader passed at',width)
            browser.close()
        srv.shutdown()
        os.chdir(Path(dist).parent)
with tempfile.TemporaryDirectory()as root:
    os.chdir(root)
    for directory in ['platform','study',*json.loads((src/'study/lock.json').read_text())]:
        if directory!='biology':shutil.copytree(src/directory,directory)
    shutil.copytree(bio,'biology')
    connect()
    run()
