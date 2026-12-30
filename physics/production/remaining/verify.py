"""Run against the unpacked private project and separately supplied original MP3 folder."""
from pathlib import Path
import argparse,shutil,hashlib
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
class Local(SimpleHTTPRequestHandler):
 def log_message(self,*args):
  pass

from playwright.sync_api import sync_playwright
arg=argparse.ArgumentParser()
arg.add_argument('project',type=Path)
arg.add_argument('audio',type=Path)
arg.add_argument('--zip',type=Path)
arg.add_argument('--captures',type=Path)
args=arg.parse_args()
errors=[]
def run(base):
 with sync_playwright() as api:
  b=api.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
  page=b.new_page(viewport={'width':1344,'height':992})
  page.set_default_timeout(5000)
  from time import monotonic
  def wait(predicate,arg=None,timeout=5000):
   deadline=monotonic()+timeout/1000
   while monotonic()<deadline:
    if page.evaluate(predicate,arg):return
    page.wait_for_timeout(25)
   raise AssertionError((predicate,arg,errors,page.inner_text('#match'),page.inner_text('#clock')))
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('request',lambda r:errors.append(r.url) if not r.url.startswith((base,'blob:','data:')) else None)
  page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
  page.goto(base+'index.html')
  lessons=page.evaluate("window.lessons")
  assert len(lessons)==23 and not errors,errors
  for width in [320,390,1344]:
   page.set_viewport_size({'width':width,'height':992})
   for i,r in enumerate(lessons):
    page.select_option('#ep',str(i))
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(i,width)
    assert page.locator('#issues button').count()==len(r['issues'])
    assert page.locator('#cue option').count()==len(r['cues'])+1
    assert page.locator('#repeat').is_disabled()
    page.locator('#points button').nth(6).evaluate('(el)=>el.click()')
    assert '思考时间' in page.inner_text('#subtitle')
    assert page.evaluate("document.querySelector('canvas').getContext('2d').getImageData(1,1,1,1).data[3]===255")
    assert page.evaluate("""async ()=>{let i=new Image();i.src=document.querySelector('#art').style.backgroundImage.split('"')[1];await i.decode();return i.width===1536&&i.height===1024}""")
    if args.captures and (width==1344 or i==3 and width==320):
     args.captures.mkdir(exist_ok=True)
     if i in (0,3,10,15,16,21):
      page.screenshot(path=args.captures/f"{width}-{r['ep']}.png",full_page=True)
     if width==1344:page.locator('canvas').screenshot(path=args.captures/f"model-{r['ep']}.png")
   print(width,'px OK')
  page.select_option('#ep','0')
  page.locator('#run').click()
  wait("Number(document.getElementById('pos').value)<200")
  page.locator('#run').click()
  page.locator('#reset').click()
  assert page.locator('#pos').input_value()=='400'
  page.set_input_files('#files',{'name':lessons[0]['file'],'mimeType':'audio/mpeg','buffer':b'test wrong sha'})
  wait("document.getElementById('match').innerText.includes('未匹配 1')")
  assert page.locator('#repeat').is_disabled()
  mp3s=[args.audio/r['file'] for r in lessons]
  page.set_input_files('#files',mp3s)
  wait("document.getElementById('match').innerText.includes('23 / 23')")
  count=cues=0
  for i,r in enumerate(lessons):
   page.select_option('#ep',str(i))
   wait("document.querySelector('audio').readyState>=1")
   assert abs(page.evaluate("document.querySelector('audio').duration")-r['length'])<.12
   assert hashlib.sha256(mp3s[i].read_bytes()).hexdigest()==r['sha256']
   for k,pt in enumerate(r['times']):
    page.locator('#points button').nth(k).evaluate('(el)=>el.click()')
    assert abs(page.evaluate('document.querySelector("audio").currentTime')-pt)<.02
   cues+=len(r['cues'])
   page.evaluate("""items=>{let e=document.getElementById('cue');for (let i=0;i<items.length;i++){e.value=String(i);e.dispatchEvent(new Event('change'));if(document.querySelector('#subtitle').textContent!==items[i][2])throw Error('caption '+i)}}""",r['cues'])
   for j,flag in enumerate(r['issues']):
    page.locator('#issues button').nth(j).evaluate('(el)=>el.click()')
    t=max(0,flag['start']-.65)
    wait("""(t)=>{const a=document.querySelector('audio');return !a.seeking&&!a.paused&&a.currentTime>=t&&a.currentTime<t+.8}""",arg=t)
    page.evaluate('document.querySelector("audio").pause()')
    count+=1
  page.select_option('#ep','0')
  page.locator('#repeat').click()
  wait('document.querySelector("audio").paused',timeout=6500)
  assert abs(page.evaluate('document.querySelector("audio").currentTime')-lessons[0]['issues'][0]['end']-.65)<.05
  if args.zip:
   page.reload()
   page.set_input_files('#files',{'name':'wrong.zip','mimeType':'application/zip','buffer':b'invalid'})
   wait("document.getElementById('match').innerText.includes('未匹配 1')")
   assert page.locator('#repeat').is_disabled()
   page.set_input_files('#files',args.zip)
   wait("document.getElementById('match').innerText.includes('23 / 23')",timeout=25000)
   for i,r in enumerate(lessons):
    page.select_option('#ep',str(i))
    wait("document.querySelector('audio').readyState>=1")
    assert abs(page.evaluate("document.querySelector('audio').duration")-r['length'])<.12
   print('Verified original ZIP / 23 exact MP3 ranges / wrong ZIP rejected')
  assert not errors,errors
  assert (count,cues)==(90,993)
  print('23 MP3 identities + durations / 1 wrong hash rejected / 184 anchors /',count,'playback seeks /',cues,'cue seeks / clip stop / no external requests')
  b.close()
with ThreadingHTTPServer(('127.0.0.1',0),partial(Local,directory=str(args.project))) as server:
 Thread(target=server.serve_forever,daemon=True).start()
 try:
  run('http://127.0.0.1:%d/'%server.server_port)
 finally:
  server.shutdown()
