"""Headless Chromium, isolated temporary profile, loopback only."""
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import argparse,os,shutil,tempfile,threading
from functools import partial
from playwright.sync_api import sync_playwright
parser=argparse.ArgumentParser()
parser.add_argument('--offline',type=Path)
parser.add_argument('--screens',type=Path)
args=parser.parse_args()
if args.screens:args.screens.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
temp=tempfile.TemporaryDirectory()
path=Path(__file__).parent/'public'
if args.offline:
 path=Path(temp.name)
 shutil.copyfile(args.offline,path/'index.html')
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(path)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/'
def fit():
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(w,p.url)
 assert p.evaluate('Array.from(document.querySelectorAll("button,nav a")).every(x=>x.getBoundingClientRect().height>=44)'),(w,p.url)
 assert p.evaluate('Array.from(document.querySelectorAll("svg text")).every(t=>{const b=t.getBoundingClientRect(),r=t.ownerSVGElement.getBoundingClientRect();return b.x>=r.x-1&&b.y>=r.y-1&&b.right<=r.right+1&&b.bottom<=r.bottom+1})'),(w,p.url)
def slide(sel,n,key):
 r=p.locator(sel).nth(n);r.focus();r.press(key)
def click(sel,k=0):
 p.locator(sel).nth(k).click()
def content(sel):return p.locator(sel).inner_text()
keys=[(0,2),(1,0),(2,1),(0,2),(1,0)]
names=['俄罗斯','西亚','欧洲西部','撒哈拉以南非洲','澳大利亚']
answers=['16.4','132.7','167.6','7.7','首都堪培拉']
errors=[]
def check_request(route):
 if route.request.url.startswith(base):route.continue_()
 else:errors.append(route.request.url[:120]);route.abort()
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
 for w in [320,390,768,1024,1440]:
  context=browser.new_context(viewport={'width':w,'height':930},has_touch=w<800)
  context.route('**/*',check_request)
  p=context.new_page()
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(base+'#q706');p.locator('h1').wait_for(timeout=7000)
  if args.offline:context.set_offline(True)
  for i,ans in enumerate(keys):
   if i:click('nav a',i)
   p.locator('header small').filter(has_text=names[i]).wait_for(timeout=4000)
   assert p.url.endswith(f'#q7{6+i:02}')
   assert p.locator('svg').count()==2 and answers[i] in content('article'),i
   assert not p.locator('audio,video,iframe').count()
   assert p.locator('.sites button').count()==[2,1,2,2,3][i]
   assert p.locator('tbody tr').count()==12
   assert p.locator('footer a[target=_blank]').count()==[2,1,2,2,3][i]
   if i==4:
    p.wait_for_function('document.querySelector("figure img")?.naturalWidth===1536',timeout=4000)
   fit()
   if args.screens and w in [390,1440]:
    p.screenshot(path=str(args.screens/f'{i}-{w}.png'),full_page=True)
   click('.sites button',-1)
   assert p.locator('.sites button').last.get_attribute('aria-pressed')=='true'
   for k in [0,1]:
    click('.head button',k)
    slide('#month',0,'Home')
    assert content('.row label')=='1 月'
    assert ['℃','mm'][k] in content('.values')
    fit()
    slide('#month',0,'End')
    assert content('.row label')=='12 月'
   click('summary'); fit()
   assert p.locator('tbody tr[aria-current=true] th').inner_text()=='12'
   if i==0:
    click('.explore button',1);assert '1.7' in content('.result')
   elif i==1:
    for j,a in enumerate(['信息不足','可以比较','绕行好望角']):
     click('.explore button',j);assert a in content('.result')
   elif i==2:
    assert '230.1' in content('.result')
    click('.explore button',1);assert '230.1' not in content('.result')
   elif i==3:
    assert content('.result strong')=='80'
    slide('.explore input',1,'End');assert content('.result strong')=='20'
    slide('.explore input',0,'Home');assert content('.result strong')=='100'
   click('.mode')
   p.locator('.sums').wait_for(state='detached',timeout=3000)
   assert not p.locator('article>p,.explore').count()
   for k in ans:
    click('.options button',(k+1)%3)
    assert '再想' in content('.practice p')
    click('.options button',k)
    assert '答对' in content('.practice p')
    fit()
    click('.practice>button')
   assert '1 / 2' in content('.practice small')
   click('.mode')
   assert answers[i] in content('article')
  click('.next');p.locator('header small').filter(has_text='俄罗斯').wait_for(timeout=3500)
  p.go_back();p.locator('header small').filter(has_text='澳大利亚').wait_for(timeout=3500)
  context.close()
  print('passed',w,flush=True)
 browser.close()
server.shutdown()
assert not errors,errors
