"""Ephemeral loopback-only fixture. Requires Python Playwright and system Chromium."""
import os
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright


class LocalFixture(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


path = Path(__file__).resolve().parents[1]
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(LocalFixture, directory=str(path)))
Thread(target=server.serve_forever, daemon=True).start()
url = "http://127.0.0.1:%d/index.html" % server.server_port
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM", "/usr/bin/chromium"), headless=True)
    page = browser.new_page(viewport={"width": 375, "height": 800})
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("requestfailed", lambda req: errors.append(req.url))
    page.set_default_timeout(4000)
    page.goto(url)
    def action(name):
        page.locator('[data-go="%s"]' % name).first.click()
    def capture(name):
        if os.getenv("SCREENSHOTS"):
            page.screenshot(path=str(Path(os.environ["SCREENSHOTS"])/(name+".png")))
    assert page.locator('h1').inner_text().endswith("？")
    capture("mobile")
    page.set_viewport_size({"width": 1180, "height": 820})
    action("step-1")
    action("demo-2")
    capture("desktop")
    # A learner follows both wrong and right paths using the actual rendered controls.
    page.set_viewport_size({"width": 320, "height": 720})
    action("step-0")
    action("answer-1")
    assert "待订正" in page.locator("#study").inner_text()
    action("retry")
    action("answer-0")
    assert "待订正" not in page.locator("#study").inner_text()
    action("step-3")
    assert "补齐" in page.locator("#workspace").inner_text()
    action("resume-1")
    action("answer-2")
    page.reload()
    assert "混淆" in page.locator("#study").inner_text()
    page.locator("#browse").click()
    page.locator("#missed").check()
    assert page.locator("#contents a").count()==1
    page.locator("#contents a").first.click()
    action("fix-0")
    for i in range(3):
        action("answer-0")
        action("level-"+str(i+1))
    action("reveal")
    assert "8" in page.locator("#notice").inner_text()
    attack="<b>不应存储或当成标记处理</b>"
    page.locator("#reason").fill(attack)
    action("reveal")
    assert page.locator("#reason").input_value()==attack
    action("assess")
    assert "核对" in page.locator("#notice").inner_text()
    action("edit")
    assert page.locator("#reason").input_value()==attack
    action("reveal")
    for i in range(2):
        if i:
            page.locator("#reason").fill("应结合新的情况寻找证据并说明判断理由")
            action("reveal")
        for j in range(3):
            page.locator('[data-check="%d"]'%j).check()
        action("assess")
    assert "1/150" in page.locator("#overall").inner_text()
    assert "不应存储" not in page.evaluate("JSON.stringify(localStorage)")
    action("step-2")
    action("level-2")
    action("answer-1")
    action("retry")
    action("answer-0")
    page.locator("#workspace [data-go=step-3]").click()
    action("resume-2")
    assert page.url.endswith("EPC002")
    page.locator("#browse").click()
    page.locator("#query").fill("EPC080")
    page.locator("#contents a").first.click()
    action("step-1")
    assert "尚差 10" in page.locator("output").inner_text()
    page.locator('[data-lab="1"]').select_option(label="199")
    assert "尚差 1 票" in page.locator("output").inner_text()
    page.locator('[data-lab="1"]').select_option(label="200")
    assert "达到表决门槛" in page.locator("output").inner_text()
    page.locator('[data-lab="0"]').select_option(label="240")
    assert "达到表决门槛" in page.locator("output").inner_text()
    page.locator('[data-lab="0"]').select_option(label="300")
    assert "碰巧相同" in page.locator("output").inner_text()
    page.locator(".lab").scroll_into_view_if_needed()
    capture("lab")
    action("step-2")
    action("level-4")
    assert "全体300人" in page.locator("#workspace").inner_text()
    page.go_back()
    page.wait_for_function("location.hash==='#EPC002' && document.title.includes('一周')")
    page.go_forward()
    page.wait_for_function("location.hash==='#EPC080' && document.title.includes('门槛')")
    print("Navigation, error recovery, open responses, local privacy, voting thresholds OK")
    # Every lesson at the narrowest width and a cross-section on other screens.
    for width in [320,375,768,1024,1440]:
        page.set_viewport_size({"width":width,"height":820})
        problems=page.evaluate("""all=>{
          const bad=[];
          const samples=[1,2,29,48,58,80,88,91,100,111,126,129,134,140,148,150];
          for(const x of window.CIVICS.lessons){
            if(!all&&!samples.includes(x.n))continue;
            navigate(x);
            for(const s of [0,1,2,3]){
              openStep(s);
              if(document.documentElement.scrollWidth>innerWidth)bad.push([x.id,s]);
              if(s===1&&window.civicsLabs.has(x.n)&&!document.querySelector('output').textContent)bad.push([x.id,'lab']);
            }
          }
          return bad;
        }""",width==320)
        assert not problems,(width,problems)
    print("Widths 320,375,768,1024,1440 px OK")
    page.evaluate("localStorage.clear()")
    page.reload()
    # No external calls. Exercise all 150 lesson and 68 chapter paths by DOM click.
    result=page.evaluate("""()=>{
      const click=name=>{
        const el=document.querySelector('[data-go="'+name+'"]');
        if(!el||el.disabled)throw new Error(location.hash+' missing '+name);
        el.click();
      };
      for(const x of window.CIVICS.lessons){
        navigate(x);
        click('answer-0');
        if(!document.querySelector('.feedback'))throw new Error(x.id+' diag');
        click('step-1');click('demo-1');click('demo-2');click('step-2');
        for(let i=0;i<3;i++){
          click('level-'+i);
          click('answer-1');
          if(!document.querySelector('#workspace .warn'))throw new Error(x.id+' warning');
          click('retry');click('answer-0');
          if(!document.querySelector('.feedback'))throw new Error(x.id+' correct');
        }
        click('level-3');
        for(let i=0;i<2;i++){
          document.querySelector('#reason').value=i?x.key+'。请依据事实合理判断。':x.rule;
          click('reveal');
          for(const box of document.querySelectorAll('[data-check]'))box.click();
          click('assess');
        }
        const ch=window.CIVICS.chapters[x.ch];
        if(x.n===ch.start+ch.count-1){
          click('answer-1');click('retry');click('answer-0');
          if(!document.querySelector('#workspace').textContent.includes('本章通关'))throw new Error(x.id+' exam');
        }else if(!document.querySelector('#workspace').textContent.includes('先完成'))throw new Error(x.id+' gate');
      }
      return document.querySelector('#overall').textContent;
    }""")
    assert "150/150" in result and "68/68" in result, result
    page.reload()
    assert page.locator("#overall").inner_text()==result
    assert "下一课" not in page.locator("#study").inner_text()
    assert not errors,errors[:5]
    # Corrupted or disabled storage must not prevent learning.
    page.evaluate("localStorage.setItem('learning-mate.civics.v1','{')")
    page.reload()
    assert "0/150" in page.locator("#overall").inner_text()
    page.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw Error('disabled')}})")
    page.reload()
    action("answer-0")
    assert "未允许保存" in page.locator("#storage").inner_text()
    assert not errors, errors[:5]
    print(result, "· persistence, disabled storage and chapter gates OK")
    browser.close()
server.shutdown()
