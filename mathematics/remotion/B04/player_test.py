"""Smoke-test the portable local copy using a clean, isolated headless process."""
from pathlib import Path
import json, sys, os, threading, http.server, mimetypes, subprocess
from playwright.sync_api import sync_playwright
root=Path(sys.argv[1]).resolve()/'mathematics/episodes/B04-v1'
manifest=json.loads((root/'manifest.json').read_text())
assert len(manifest)==5
class Archive(http.server.BaseHTTPRequestHandler):
    def log_message(self,*args): pass
    def do_GET(self):
        file=(root.parent/self.path.lstrip('/')).resolve()
        if not file.is_relative_to(root.parent) or not file.is_file():
            return self.send_error(404)
        start=0
        body=file.read_bytes()
        req=self.headers.get('Range','')
        if req.startswith('bytes='):
            start=int(req.removeprefix('bytes=').split('-')[0] or 0)
        self.send_response(206 if req else 200)
        self.send_header('Accept-Ranges','bytes')
        if req:self.send_header('Content-Range',f'bytes {start}-{len(body)-1}/{len(body)}')
        self.send_header('Content-Length',str(len(body)-start))
        self.send_header('Content-Type',mimetypes.guess_type(file)[0] or 'application/octet-stream')
        self.end_headers()
        try:self.wfile.write(body[start:])
        except (BrokenPipeError,ConnectionResetError):pass
with http.server.ThreadingHTTPServer(('127.0.0.1',0),Archive) as server, sync_playwright() as p:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    browser=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/chromium'),headless=True,args=['--no-sandbox'])
    scenes=json.loads(subprocess.check_output(['node','--input-type=module','-e',
        "import {scenes} from './plan.mjs';console.log(JSON.stringify(scenes))"]))
    texts=[]
    for i,lesson in enumerate(manifest,16):
        ep=lesson['episode']
        for t,k,h,f,*_ in scenes[str(i)]:
            texts.append([('下一课　' if k=='next' else '')+h,54 if len(h)>19 else 61,700,'Serif',1440])
            texts.append([f,39 if len(f)>26 else 46,700,'Sans',1420])
        captions=(root.parent/ep/'narration-v1.txt').read_text().splitlines()
        assert len(captions)==lesson['captions']
        texts.extend([line,43,500,'Sans',1480] for line in captions)
    probe=browser.new_page()
    overflow=probe.evaluate("""items=>{
      const ctx=document.createElement('canvas').getContext('2d');
      return items.filter(([s,size,weight,face,max])=>{
        ctx.font=weight+' '+size+'px "Noto '+face+' CJK SC"'
        return ctx.measureText(s).width>max
      })
    }""",texts)
    assert not overflow,overflow
    print(len(texts),'headers, notes and subtitles fit the frame')
    probe.close()
    for width,height in [(360,780),(1440,960)]:
        page=browser.new_page(viewport=dict(width=width,height=height))
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(f'http://127.0.0.1:{server.server_port}/B04-v1/index.html')
        for i,lesson in enumerate(manifest):
            page.locator('nav button').nth(i).click()
            video=page.locator('video')
            page.wait_for_function("document.querySelector('video').readyState>=1")
            assert lesson['episode'] in video.evaluate('(v)=>v.src')
            assert abs(video.evaluate('(v)=>v.duration')-lesson['duration'])<.05
            assert page.locator('h1').inner_text()==lesson['title']
            ep=lesson['episode']
            for name,target in [('mp4',ep+'-v1.mp4'),('srt','subtitles-v1.srt'),('spoken','narration-v1.txt')]:
                href=page.locator('#'+name).get_attribute('href')
                assert href=='../'+ep+'/'+target and (root/href).stat().st_size>0
            assert page.locator('nav [aria-current=true]').count()==1
            assert page.evaluate('document.documentElement.scrollWidth')<=width
            for j,t in enumerate(lesson['marks']):
                page.locator('#links button').nth(j).click()
                page.wait_for_function("""s=>{const v=document.querySelector('video')
                return !v.seeking&&v.readyState>=2&&Math.abs(v.currentTime-s)<1}""",arg=t,timeout=5000)
                video.evaluate('(v)=>v.pause()')
            assert not page.locator('[role=status]').inner_text()
            assert not errors,errors
        print(width,height,'5 titles, 5 MP4, 25 seeks, no page errors or horizontal overflow')
        page.close()
    browser.close()
    server.shutdown()
