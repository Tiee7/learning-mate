"""Use a temporary loopback server and a clean, headless Chromium profile."""
import functools
import http.server
import os
import pathlib
import shutil
import threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[1]
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

def run(browser, url):
    errors = []
    page = browser.new_page(viewport={"width": 1366, "height": 900})
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.goto(url + "#EPM003")
    page.wait_for_selector(".choice")
    assert "三小格" in page.inner_text("h1")
    page.locator(".choice").filter(has_text="3/4").last.wait_for()
    page.locator(".choice").evaluate_all("buttons=>buttons.find(b=>b.lastChild.textContent==='−3').click()")
    assert page.inner_text("#errors b") == "1"
    page.reload()
    page.wait_for_selector(".choice")
    page.click("#errors")
    page.click("#list button")
    page.locator(".choice").evaluate_all("buttons=>buttons.find(b=>b.lastChild.textContent==='−3/4').click()")
    assert page.inner_text("#errors b") == "0"
    page.click("[data-tab=exit]")
    assert "先完成" in page.inner_text("#question")
    page.click("#question .cta")
    assert page.locator("#levels button:disabled").count() == 4
    page.fill("form input", "1/0")
    page.click("form button")
    assert page.locator("form input:invalid").count() == 1
    page.fill("form input", "8/2")
    page.click("form button")
    assert page.locator(".feedback.good").count() == 1
    page.click("#question .cta")
    page.fill("form input", "−8")
    page.click("form button")
    assert page.locator(".feedback.bad").count() == 1
    page.click("#errors")
    page.click("#list button")
    page.fill("form input", "８")
    page.click("form button")
    assert page.inner_text("#errors b") == "0"
    page.fill("#search", "EPM122")
    page.click("#results button")
    assert "动点" in page.inner_text("h1")
    for width in (320, 375, 768, 1100, 1440):
        page.set_viewport_size({"width":width,"height":820})
        page.locator("#scene").scroll_into_view_if_needed()
        box=page.locator("#scene").bounding_box()
        page.mouse.move(box["x"]+box["width"]*.35,box["y"]+box["height"]*.25)
        page.mouse.down()
        page.mouse.move(box["x"]+box["width"]*.95,box["y"]+box["height"]*.25,steps=6)
        page.mouse.up()
        assert page.locator("input[type=range]").input_value() == "10"
        assert "25" in page.inner_text("#numbers")
        page.click("#reset")
        assert page.locator("input[type=range]").input_value() == "3"
    page.locator("#modes button").nth(1).click()
    page.click("#play")
    page.wait_for_function("document.querySelector('input[type=range]').valueAsNumber > 0")
    page.click("#play")
    assert page.inner_text("#play")=="播放"
    page.locator("input[type=range]").evaluate("el=>{el.value=15;el.dispatchEvent(new Event('input'))}")
    assert "面积 25" in page.inner_text("#numbers")
    page.locator("input[type=range]").press("End")
    assert "面积 0" in page.inner_text("#numbers")
    print("PASS moving point play, pause, area and terminal value")
    print("PASS search, error book, reload, number validation, gates, direct drag and reset")
    for width in (320, 390, 768, 1366):
        page.set_viewport_size({"width":width, "height":770})
        result=page.evaluate(r"""async () => {
          const data = await (await fetch('./lessons.txt')).text()
          const rows=data.trim().split(/\r?\n/).filter(r=>!r.startsWith('#'))
          for(let n=1;n<=rows.length;n++){
            const id='EPM'+String(n).padStart(3,'0')
            history.replaceState(null,'','#'+id)
            dispatchEvent(new HashChangeEvent('hashchange'))
            const [section,title,question,answer]=rows[n-1].split('|')
            const get=s=>document.querySelector(s)
            if(get('h1').textContent!==title || get('#question h2').textContent!==question) return id+' prompt'
            if(document.documentElement.scrollWidth>innerWidth+1)return id+' overflow'
            if(!get('#scene').children.length || /NaN|undefined|Infinity/.test(get('#numbers').textContent))return id+' scene'
            if(innerWidth===320 || innerWidth===1366){
              for(const slider of document.querySelectorAll('#controls input')){
                for(const value of [slider.min,slider.max,slider.value]){
                  slider.value=value
                  slider.dispatchEvent(new Event('input'))
                  for(const node of document.querySelectorAll('#scene text')){
                    const {x,y,width,height}=node.getBBox()
                    if(x<0 || y<0 || x+width>440 || y+height>242)return [id,'clipped SVG text',node.textContent]
                  }
                }
              }
            }
            if(innerWidth===390){
              const choice=[...document.querySelectorAll('.choice')].find(btn=>btn.lastChild.textContent===answer)
              if(!choice)return id+' choice'
              choice.click()
              if(!get('.feedback.good') || document.documentElement.scrollWidth>innerWidth+1) return id+' feedback'
            }
          }
          return rows.length
        }""")
        assert result==200,(width,result)
        print(f"PASS {result} lessons at {width}px")
    result=page.evaluate(r"""async () => {
      const lines=async file=>(await (await fetch(file+'.txt')).text()).trim().split(/\r?\n/)
      const exits=await lines('exit'), practice=(await lines('practice')).filter(l=>!l.startsWith('#'))
      const get=s=>document.querySelector(s)
      for(let c=0;c<34;c++){
        document.querySelectorAll('#books button')[Math.floor(c/6)].click()
        document.querySelectorAll('#chapters button')[c%6].click()
        get('[data-tab=train]').click()
        for(let i=0;i<6;i++){
          if(i<5)document.querySelectorAll('#levels button')[i].click()
          else get('[data-tab=exit]').click()
          const row=(i===5?exits[c]:practice[c*5+i]).split('|')
          if(get('#question h2').textContent!==row[0]) return [c,i,'wrong question']
          get('form input').value=row[1]
          get('form').requestSubmit()
          if(!get('.feedback.good'))return [c,i,'wrong key']
        }
      }
      return get('#done').value
    }""")
    assert result==34,result
    page.reload()
    page.wait_for_selector(".choice")
    assert page.inner_text("#count")=="34 / 34 章通关"
    page.click("[data-tab=train]")
    page.locator("#levels button").first.click()
    page.fill("form input","123")
    page.click("form button")
    assert page.inner_text("#count")=="33 / 34 章通关"
    page.click("[data-tab=exit]")
    assert "先完成" in page.inner_text("#question")
    print("PASS all 170 levels and 34 exits, persistence and re-lock")
    for n in [1,2,3,122,127,148,156,170,194]:
        page.goto(url+f"#EPM{n:03d}")
        page.wait_for_function("id=>document.querySelector('#intro').textContent.includes(id)",arg=f"EPM{n:03d}")
        for slider in page.locator("[type=range]").all():
            slider.press("Home")
            slider.press("End")
            assert not any(x in page.inner_text("#numbers") for x in ("NaN","Infinity","undefined"))
    page.goto(url+"#EPM156")
    page.wait_for_selector("#scene polyline")
    page.locator("input[type=range]").last.evaluate("el=>{el.value=0;el.dispatchEvent(new Event('input'))}")
    assert page.locator("#scene polyline").count()==2
    assert "无定义" in page.inner_text("#numbers")
    assert not errors,errors[:10]
    print("PASS keyboard, x=0, no HTTP failures or JS errors")

if __name__=="__main__":
    handler=functools.partial(Quiet,directory=str(ROOT))
    with http.server.ThreadingHTTPServer(("127.0.0.1",0),handler) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM") or shutil.which("chromium"))
        try:
            run(browser,f"http://127.0.0.1:{server.server_port}/")
        finally:
            browser.close()
            server.shutdown()
