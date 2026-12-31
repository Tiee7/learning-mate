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
    def answer(text):
        page.get_by_text(text,exact=True).click()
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
    answer("先答应，等任务开始再说")
    assert "待订正" in page.locator("#study").inner_text()
    action("retry")
    answer("核对自己的时间后再承诺")
    assert "待订正" not in page.locator("#study").inner_text()
    action("step-3")
    assert "补齐" in page.locator("#workspace").inner_text()
    action("resume-1")
    answer("广播站下周会补录")
    page.reload()
    assert "混淆" in page.locator("#study").inner_text()
    page.locator("#browse").click()
    page.locator("#missed").check()
    assert page.locator("#contents a").count()==1
    page.locator("#contents a").first.click()
    action("fix-0")
    for i,choice in enumerate(["班级有新闻岗位空缺","尝试机会有不同渠道","参与一次班会筹备"]):
        answer(choice)
        action("level-"+str(i+1))
    action("reveal")
    assert "8" in page.locator("#notice").inner_text()
    attack="<b>不应存储或当成标记处理</b>"
    page.locator("#reason").fill(attack)
    page.locator("#detail").fill(attack+"。")
    action("reveal")
    assert "不能重复" in page.locator("#notice").inner_text()
    page.locator("#detail").fill("先核对练习机会和实际能否安排时间")
    action("reveal")
    assert page.locator("#detail").get_attribute("readonly") is not None
    assert page.locator("#reason").input_value()==attack
    action("assess")
    assert "核对" in page.locator("#notice").inner_text()
    action("edit")
    assert page.locator("#reason").input_value()==attack
    action("reveal")
    for i in range(2):
        if i:
            page.locator("#reason").fill("应结合新的情况寻找证据并说明判断理由")
            page.locator("#detail").fill("先找到具体的活动负责人确认岗位分工")
            action("reveal")
        for j in range(3):
            page.locator('[data-check="%d"]'%j).check()
        action("assess")
    assert "1/150" in page.locator("#overall").inner_text()
    assert "不应存储" not in page.evaluate("JSON.stringify(localStorage)")
    action("step-2")
    action("level-2")
    answer("保留两个无法履约的名额")
    action("retry")
    answer("参与一次班会筹备")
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
    page.locator('[data-lab="2"]').select_option(label="普通法律案")
    page.locator('[data-lab="1"]').select_option(label="150")
    assert "尚差 1 票" in page.locator("output").inner_text()
    page.locator('[data-lab="1"]').select_option(label="151")
    assert "达到表决门槛" in page.locator("output").inner_text()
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
          const samples=[1,2,11,12,13,14,15,16,17,18,19,20,29,45,48,58,80,88,91,100,104,111,126,129,134,140,148,150];
          for(const x of window.CIVICS.lessons){
            if(!all&&!samples.includes(x.n))continue;
            navigate(x);
            for(const [s,l] of [[0,0],[1,0],[2,0],[2,1],[2,2],[2,3],[2,4],[3,0]]){
              openStep(s,l);
              if(x.n>=11&&x.n<=20){
                const sources=document.querySelector('#study details:last-of-type');
                sources.open=true;
                const urls=Array.from(sources.querySelectorAll('li a'),a=>a.getAttribute('href'));
                if(urls.join('|')!==x.refs.map(k=>window.CIVICS.sources[k][1]).join('|')){
                  bad.push([x.id,s,l,'sources']);
                }
                const next=document.querySelector('#study .next');
                if(!next.textContent.includes(window.CIVICS.lessons[x.n].hook)){
                  bad.push([x.id,s,l,'preview']);
                }
              }
              if(document.documentElement.scrollWidth>innerWidth)bad.push([x.id,s,l]);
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
      const choose=label=>{
        const el=Array.from(document.querySelectorAll('.options span')).find(el=>el.textContent===label);
        if(!el)throw new Error(location.hash+' missing choice '+label);
        el.click();
      };
      for(const x of window.CIVICS.lessons){
        navigate(x);
        choose(x.pre?window.CIVICS.lessons[x.pre-1].action:'核对自己的时间后再承诺');
        if(!document.querySelector('.feedback'))throw new Error(x.id+' diag');
        click('step-1');click('demo-1');click('demo-2');click('step-2');
        for(let i=0;i<3;i++){
          click('level-'+i);
          const {fact,assumption,inference,unsound,challenge,correct,mistake}=x.card;
          if(i===2&&!document.querySelector('#workspace').textContent.includes(challenge))throw new Error(x.id+' variant');
          choose([assumption,unsound,mistake][i]);
          if(!document.querySelector('#workspace .warn'))throw new Error(x.id+' warning');
          click('retry');choose([fact,inference,correct][i]);
          if(!document.querySelector('.feedback'))throw new Error(x.id+' correct');
        }
        click('level-3');
        for(let i=0;i<2;i++){
          document.querySelector('#reason').value=i?x.key+'。请依据事实合理判断。':x.rule;
          document.querySelector('#detail').value='本题需要核实的条件与影响为'+x.card.fact;
          if(i&&!document.querySelector('#workspace').textContent.includes(x.card.probe))throw new Error(x.id+' followup');
          click('reveal');
          if(i&&!document.querySelector('.feedback').textContent.includes(x.card.explanation))throw new Error(x.id+' explanation');
          for(const box of document.querySelectorAll('[data-check]'))box.click();
          click('assess');
        }
        const ch=window.CIVICS.chapters[x.ch];
        if(x.n===ch.start+ch.count-1){
          choose(ch.bad);
          if(!document.querySelector('#workspace .warn'))throw new Error(x.id+' warn');
          if(document.querySelectorAll('.exam-sources a').length!==ch.refs.length)throw new Error(x.id+' exam refs');
          click('retry');choose(ch.ok);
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
    # Independent random pool, confidence and targeted retries.
    saved=page.evaluate("JSON.stringify(localStorage)")
    for width in [320,375,768,1024,1440]:
        page.set_viewport_size({"width":width,"height":820})
        page.goto(url.replace('index.html','blind.html'))
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        page.locator('#scope').select_option(value="九下")
        assert "2018" in page.locator("#scopeNote").inner_text()
        page.locator('#scope').select_option(value="project")
        assert page.locator("#count").input_value()=="3"
        page.locator('#scope').select_option(value="八下")
        page.locator('#count').select_option(value="5")
        page.locator('#setup button').click()
        if width==375:capture("blind-mobile")
        if width==1024:capture("blind-desktop")
        def blind(incorrect,uncertain):
            return page.evaluate("""([wrong,uncertain])=>{
              const q=document.querySelector('h1').textContent;
              const x=window.CIVICS.lessons.find(x=>x.card.challenge===q);
              if(!x||x.book!=='八下')throw new Error('wrong pool');
              const control=document.querySelector('[data-sure]');
              if(!control.disabled||document.querySelector('.feedback,.warn,details'))throw new Error('premature result');
              if(document.documentElement.scrollWidth>innerWidth)throw new Error('blind overflow');
              document.querySelector('.options button').click();
              const answer=wrong?x.card.mistake:x.card.correct;
              Array.from(document.querySelectorAll('.options span')).find(el=>el.textContent===answer).click();
              if(control.disabled)throw new Error('not enabled');
              document.querySelector(uncertain?'[data-sure=no]':'[data-sure=yes]').click();
              return x.id;
            }""",[incorrect,uncertain])
        ids=[blind(i==0,i==1) for i in range(5)]
        assert len(set(ids))==5
        assert "答对 4 / 5" in page.locator("h1").inner_text()
        assert page.locator("details[open]").count()==2
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        if width==375:capture("blind-review")
        page.locator("#again").click()
        assert set(blind(False,False) for _ in range(2))==set(ids[:2])
        assert page.locator('#again').count()==0
        assert "答对 2 / 2" in page.locator("h1").inner_text()
        assert saved==page.evaluate("JSON.stringify(localStorage)")
    print("Blinded sampling, delayed review, uncertain and wrong retries across all widths OK")
    page.goto(url)
    page.evaluate("""localStorage.clear();localStorage.setItem('learning-mate.civics.v1',JSON.stringify({last:104,passed:{'EPC001-0':true},miss:{},exams:{0:true}}))""")
    page.reload()
    assert "EPC104" in page.locator('#heading').inner_text()
    assert "0/150" in page.locator('#overall').inner_text()
    assert page.evaluate("JSON.parse(localStorage.getItem('learning-mate.civics.v1')).exams[0]")
    action("step-1")
    assert "不一致" in page.locator('output').inner_text()
    page.locator('[data-lab="1"]').select_option(value="1")
    assert "吻合" in page.locator('output').inner_text()
    page.evaluate("navigate(window.CIVICS.lessons[44])")
    action("step-1")
    assert "尚未施行" in page.locator('output').inner_text()
    page.locator('[data-lab="1"]').select_option(label="2026-08-15")
    assert "已施行" in page.locator('output').inner_text()
    page.locator("#study details summary").first.click()
    assert "教研对照资料" in page.locator('#study').inner_text()
    # Corrupted or disabled storage must not prevent learning.
    page.evaluate("localStorage.setItem('learning-mate.civics.v2','{')")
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
