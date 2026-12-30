"""Smoke-test the portable local copy using a clean, isolated headless process."""
from pathlib import Path
import json, sys, os, threading, http.server, mimetypes
from playwright.sync_api import sync_playwright
root=Path(sys.argv[1]).resolve()/'mathematics/episodes/B01-v2'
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
    for width,height in [(360,780),(1440,960)]:
        page=browser.new_page(viewport=dict(width=width,height=height))
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(f'http://127.0.0.1:{server.server_port}/B01-v2/index.html')
        for i,lesson in enumerate(manifest):
            page.locator('nav button').nth(i).click()
            video=page.locator('video')
            page.wait_for_function("document.querySelector('video').readyState>=1")
            assert lesson['episode'] in video.evaluate('(v)=>v.src')
            assert abs(video.evaluate('(v)=>v.duration')-lesson['duration'])<.05
            assert page.locator('h1').inner_text()==lesson['title']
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
