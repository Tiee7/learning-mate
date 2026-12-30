"""Run only in a fresh headless browser, using an ephemeral loopback server."""
import os
import shutil
import threading
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@contextmanager
def site():
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=str(ROOT))) as server:
        worker = threading.Thread(target=server.serve_forever, daemon=True)
        worker.start()
        try:
            yield f"http://127.0.0.1:{server.server_port}/"
        finally:
            server.shutdown()
            worker.join()


def capture(page, filename):
    if location := os.getenv("CAPTURES"):
        page.evaluate("window.scrollTo(0,0)")
        page.screenshot(path=str(Path(location) / f"{filename}.png"), full_page=True)


def start_browser():
    with site() as url, sync_playwright() as p:
        browser = p.chromium.launch(executable_path=shutil.which("chromium"), headless=True)
        page = browser.new_page(viewport={"width": 1280, "height": 930})
        page.set_default_timeout(4000)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("requestfailed", lambda r: errors.append(r.url))
        page.goto(url)
        assert page.title().startswith("雨后的窗前"), errors
        capture(page, "chinese-desktop")
        page.set_viewport_size({"width": 360, "height": 800})
        page.click('[data-do=step][data-val="2"]')
        capture(page, "chinese-mobile")
        exercise(page, url)
        reading_and_search(page)
        sweep(page)
        complete_course(page)
        assert not errors, errors
        browser.close()


def exercise(page, url):
    def click(command, val=None):
        query = f'[data-do="{command}"]'
        if val is not None:
            query += f'[data-val="{val}"]'
        page.locator(query).first.click()

    def choose(text):
        page.locator(".choice").filter(has_text=text).click()

    click("step", 4)
    assert "还有这些环节" in page.inner_text("#desk")
    click("step", 0)
    choose("敲窗")
    assert "再看一处线索" in page.inner_text("#desk")
    click("retry")
    choose("雨点")
    click("step", 1)
    assert page.locator("#desk mark").first.inner_text() == "风"
    click("demo", 2)
    assert page.locator("#desk mark").first.inner_text() == "窗"
    assert "甲" in page.locator(".passage").first.inner_text()
    assert "乙" in page.locator(".passage").last.inner_text()
    page.locator("#desk summary").click()
    click("phrase", 2)
    assert "再想一想" in page.inner_text(".comment")
    click("phrase", 0)
    assert "正确" in page.inner_text(".comment")
    click("grammar")
    click("phrase", 3)
    assert "接收者" in page.inner_text(".comment")

    click("step", 2)
    choose("纠正“门”时突出“风”")
    page.locator("#review").click()
    assert "待订正" in page.inner_text("#desk")
    click("jump", "EPC001-1")
    # Manually keyed answer fragments avoid using the program's answer field in this flow.
    answer_keys = [
        "突出“窗”", "明天", "小岚", "老师／正在", "突出“一本”",
        "移动的过程", "掠", "速度和力度", "放在空地", "缓缓铺向岸边",
        "前者比喻", "豆子的形态", "只是推测", "偷偷缝写成", "还要看是否",
        "结合诗中其他线索", "夜深、只剩", "可能在期待", "最热的汤", "后句写出迎接",
        "檐角还在滴水", "鞋尖", "透出一小块蓝", "墙后", "湿土的气味"
    ]
    for i, fragment in enumerate(answer_keys):
        choose(fragment)
        assert "判断正确" in page.inner_text("#desk"), fragment
        if i < 24:
            page.locator('.response [data-do="jump"]').click()
    assert "25 / 25" in page.inner_text("#heading")
    click("step", 3)
    page.fill("#draft", "雨后的街道特别安静，特别美。")
    click("copy")
    assert page.locator("[data-check]").first.is_disabled()
    page.fill("#revision", "雨刚停，水滴从车铃滑下来，在石板上碎开。")
    for checkbox in page.locator("[data-check]").all():
        checkbox.check()
    with page.expect_download() as transfer:
        click("download")
    saved = transfer.value.path().read_text()
    assert "特别安静" in saved and "石板" in saved
    click("step", 4)
    choose("强调“棚顶”")
    click("step", 4)
    assert "已通关" in page.inner_text("#desk")
    click("again")
    assert "单元通关" in page.inner_text("#desk")
    page.reload()
    assert "已通关" in page.inner_text("#desk")
    click("step", 3)
    assert "车铃" in page.locator("#revision").input_value()
    page.fill("#revision", "屋檐还在滴水，窗前的小草直起了身。")
    click("step", 4)
    assert "完成两稿" in page.inner_text("#desk")
    page.select_option("#unitList", "B02")
    assert "家人没说出口的话" in page.title()
    click("step", 2)
    page.locator("#desk summary").click()
    click("prereq", 2)
    assert "白雾" in page.inner_text("#desk")
    page.go_back()
    assert "B02" in page.url
    click("book", 5)
    assert "待核版本" in page.inner_text("#heading")
    page.select_option("#unitList", "B36")
    click("step", 2)
    click("lesson", 180)
    page.locator("#desk summary").click()
    assert "本系列收束" in page.inner_text("#desk")
    page.evaluate('localStorage.setItem("learning-mate.chinese.v1.B36", "{bad JSON")')
    page.reload()
    assert "储存不可用" in page.inner_text("#storage")
    assert "诊断" in page.inner_text("#desk")
    page.goto(url)
    print("B01 manual answer path, feedback, grammar, export, recovery, prerequisites, final lesson OK")



def reading_and_search(page):
    page.set_viewport_size({"width": 320, "height": 740})
    page.locator("#lookup").click()
    assert page.locator("#results button").count() == 180
    page.fill("#query", "EPC009")
    assert page.locator("#results button").count() == 1
    page.locator("#results button").first.click()
    assert "谁在说话" in page.inner_text("#desk")
    page.locator("#lookup").click()
    page.fill("#query", "《三峡》")
    assert page.locator("#results button").count() == 1
    page.keyboard.press("Escape")
    assert not page.locator("#catalog").is_visible()
    for book, solutions in enumerate(((3,2,6),(2,3,5),(1,4,5),(4,5,6),(3,4,6),(1,3,5))):
        page.locator(f'[data-do=book][data-val="{book}"]').click()
        page.locator("#evidence").click()
        progress = page.inner_text(".score")
        for index, solution in enumerate(solutions):
            page.locator(".sentence").nth(solution % 6).click()
            assert page.locator(".sentence.wrong").count() == 1
            page.locator(".sentence").nth(solution - 1).click()
            assert page.locator(".sentence.correct").count() == 1
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            if index < 2:
                page.locator('[data-do=reading]').click()
            else:
                assert "延伸练笔" in page.inner_text("#desk")
        assert page.inner_text(".score") == progress
        if book == 1:
            capture(page, "chinese-close-reading")
    print("Search, keyboard dismissal, 6 passages, 18 manually keyed evidence questions OK")


def sweep(page):
    for width in [320, 390, 768, 1024, 1440]:
        page.set_viewport_size({"width": width, "height": 800})
        problems = page.evaluate("""() => {
          const bad = [];
          const check = (u,i) => {
            if (document.documentElement.scrollWidth > innerWidth+1 ||
                document.getElementById('desk').scrollWidth > document.getElementById('desk').clientWidth+2 ||
                !document.querySelector('#desk h2')) bad.push([u.batch,i]);
          };
          for (const u of Chinese.units) {
            document.querySelector('[data-do=book][data-val="'+Math.floor(u.index/6)+'"]').click();
            document.querySelector('[data-do=unit][data-val="'+u.batch+'"]').click();
            for(let i=0;i<5;i++){
              document.querySelector('[data-do=step][data-val="'+i+'"]').click();
              check(u,i);
              if (i===2) {
                for (const t of u.tasks) {
                  document.querySelector('[data-do=lesson][data-val="'+t.id+'"]').click();
                  check(u,t.code);
                  if (!document.getElementById('desk').innerText.includes(t.code)) bad.push([t.code,"task"]);
                }
              }
            }
          }
          return bad;
        }""")
        assert not problems, (width, problems)
        print(f"{width}px × 36 units × (5 activity views + 5 lesson selections) OK")



def complete_course(page):
    # Exercise browser handlers for every loaded item. This is an integration check,
    # separate from the manually keyed B01 answers used in exercise().
    results = page.evaluate("""() => {
      const totals = {questions:0, complete:0};
      const click = (action,val) => {
        const button=document.querySelector('[data-do="'+action+'"][data-val="'+val+'"]');
        if(!button || button.disabled) throw Error(action+" "+val);
        button.click();
      };
      const correct = item => {
        const answer = [...document.querySelectorAll(".choice span")].find(s=>s.textContent===item.answer);
        if (!answer) throw Error("Missing answer for "+item.question);
        answer.click();
        if(!document.querySelector(".response:not(.caution)")) throw Error(item.question);
        totals.questions++;
      };
      for (const unit of Chinese.units) {
        click("book",Math.floor(unit.index/6));
        click("unit",unit.batch);
        click("step",0);
        correct(unit.diagnostic);
        click("step",1);
        click("demo",2);
        click("step",2);
        const tasks=Study.activities(unit);
        for(let i=0;i<tasks.length;i++){
          const item=tasks[i];
          if(item.level === 1) click("lesson",item.task.id);
          if(document.querySelector('.levels [data-val="'+item.key+'"]')) click("jump",item.key);
          correct(item);
        }
        click("step",3);
        for (const name of ["draft","revision"]) {
           const e=document.getElementById(name);
           e.value=name==="draft" ? "严格依据现场记录核实每一处说法。" : "根据当天的现场记录，补充两个细节。";
           e.dispatchEvent(new Event("input",{bubbles:true}));
        }
        for(const input of document.querySelectorAll("[data-check]")) input.click();
        click("step",4);
        correct(unit.exit);
        click("step",4);
        if(!document.querySelector("#desk h2").textContent.includes("已通关")) throw Error(unit.batch);
        totals.complete++;
      }
      return totals;
    }""")
    assert results == {"questions": 428, "complete": 36}, results
    print("DOM event paths and successful chapter checks", results)


if __name__ == "__main__":
    start_browser()
