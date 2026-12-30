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
        errors = []

        def fresh(width):
            page = browser.new_page(viewport={"width": width, "height": 860},
                                    is_mobile=width < 500, has_touch=width < 500)
            page.set_default_timeout(5000)
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("requestfailed", lambda r: errors.append(r.url))
            page.goto(url)
            assert page.title().startswith("雨后的窗前"), errors
            assert page.evaluate("innerWidth") == width
            return page

        for width in (1280, 390):
            page = fresh(width)
            if width == 1280:
                capture(page, "chinese-desktop")
            else:
                page.click('[data-do=step][data-val="2"]')
                capture(page, "chinese-mobile")
            decision_checks(page)
            exercise(page, url)
            page.close()
            page = fresh(width)
            complete_course(page)
            print(f"{width}px fresh context completed")
            page.close()

        page = fresh(320)
        test_upgrade(page, url)
        page.close()
        page = fresh(320)
        reading_and_search(page)
        sweep(page)
        assert not errors, errors
        browser.close()


def decision_checks(page):
    previous = page.inner_text(".score")
    page.locator(".case-entry button").click()
    # Independently pinned positions and evidence from the subject review.
    keys = ((0, 2, 1), (1, 2, 1), (0, 2, 0), (1, 2, 0), (1, 2, 0))
    highlights = (
        ("风", "窗", "竹帘"), ("滑到", "爬上", "鞠了一躬"),
        ("雨点", "雨声", "好像"), ("《天净沙·秋思》与《次北固山下》", "暮雨", "又数了一遍空座"),
        ("断了", "云层裂开，阳光照满窗台", "墙背后的小猫在梳毛"),
    )
    for topic, row in enumerate(keys):
        for i, key in enumerate(row):
            assert not page.locator(".case-text mark").count()
            page.locator("[data-do=interpret]").nth((key+1) % 3).click()
            assert "再对照一下" in page.inner_text(".response")
            assert not page.locator(".case-text mark").count()
            page.locator("[data-do=interpret]").nth(key).click()
            assert page.inner_text(".case-text mark") == highlights[topic][i]
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            if topic == 1 and i == 2:
                capture(page, "chinese-focal-" + str(page.viewport_size["width"]))
            page.locator(".response [data-do=scenario]").click()
    assert page.inner_text(".score") == previous
    page.get_by_role("button", name="返回精练").click()
    page.locator('[data-do=lesson][data-val="4"]').click()
    page.locator(".case-entry button").click()
    assert "两篇放在一起" in page.inner_text("#desk")
    page.locator('[data-do=step][data-val="0"]').click()
    page.reload()
    print("15 contextual contrasts, feedback and independent practice checks OK")


def test_upgrade(page, url):
    page.evaluate("""() => {
      const record = {passed: {diagnostic:true,exit:true},seen:3,checks:[true,true,true],
        draft:"车站门前的路变得很宽。",revision:"旧车站旁，两排新栽的树还支着木架。"};
      for(let id=11;id<=15;id++){
        for(let n=1;n<=(id===15?5:1);n++)record.passed["EPC0"+id+"-"+n]=true;
      }
      localStorage.setItem("learning-mate.chinese.v1.B03",JSON.stringify(record));
    }""")
    page.goto(url+"#B03")
    page.reload()
    assert "9 / 25" in page.inner_text("#heading")
    assert "保留了旧习作" in page.inner_text("#storage")
    page.click('[data-do=step][data-val="3"]')
    assert "旧车站旁" in page.input_value("#revision")
    assert not page.locator("[data-check]:checked").count()
    page.click('[data-do=step][data-val="4"]')
    assert "精练通过 9 / 25" in page.inner_text("#desk")
    print("Previous edition B03 retained drafts and nine practice answers, no stale pass")


def exercise(page, url):
    def click(command, val=None):
        query = f'[data-do="{command}"]'
        if val is not None:
            query += f'[data-val="{val}"]'
        page.locator(query).first.click()

    def select_unit(batch):
        if page.locator("#unitList").is_visible():
            page.select_option("#unitList", batch)
        else:
            click("unit", batch)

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
    page.fill("#revision", "“雨停了，街面上非常非常安静<em>。")
    assert "成对" in page.inner_text("#warnings") and "试着精简" in page.inner_text("#warnings")
    assert not page.locator("#after em").count()
    assert "找材料" in page.inner_text("#advice")
    page.fill("#revision", "雨刚停，水滴从车铃滑下来，在石板上碎开。")
    assert "石板" in page.inner_text("#after")
    assert "雨刚停" in page.inner_text("#comparison")
    for i, checkbox in enumerate(page.locator("[data-check]").all()):
        checkbox.check()
        assert ["连理由", "再推敲", "已完成三项"][i] in page.inner_text("#advice")
    capture(page, "chinese-writing-" + str(page.viewport_size["width"]))
    with page.expect_download() as transfer:
        click("download")
    saved = transfer.value.path().read_text()
    assert "特别安静" in saved and "石板" in saved and "自评单" in saved and saved.count("✓") == 3
    click("step", 4)
    choose("强调“棚顶”")
    click("step", 4)
    assert "已通关" in page.inner_text("#desk")
    click("again")
    assert "单元通关" in page.inner_text("#desk")
    page.reload()
    assert "已通关" in page.inner_text("#desk")
    page.locator("#review").click()
    page.get_by_role("button", name="回到学习").click()
    assert "已通关" in page.inner_text("#desk")
    page.locator("#evidence").click()
    page.get_by_role("button", name="返回本单元").click()
    assert "已通关" in page.inner_text("#desk")
    click("step", 3)
    assert "车铃" in page.locator("#revision").input_value()
    page.fill("#revision", "屋檐还在滴水，窗前的小草直起了身。")
    click("step", 4)
    assert "完成两稿" in page.inner_text("#desk")
    select_unit("B02")
    assert "家人没说出口的话" in page.title()
    click("step", 2)
    page.locator("#desk summary").click()
    click("prereq", 2)
    assert "白雾" in page.inner_text("#desk")
    page.go_back()
    assert "B02" in page.url
    click("book", 5)
    assert "待核版本" in page.inner_text("#heading")
    select_unit("B36")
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
    page.reload()
    assert "谁在说话" in page.inner_text("#desk")
    page.locator("#lookup").click()
    page.fill("#query", "《三峡》")
    assert page.locator("#results button").count() == 1
    page.keyboard.press("Escape")
    assert not page.locator("#catalog").is_visible()
    solutions_by_unit = """
        246 326 462 246 236 236
        463 146 452 235 236 624
        145 246 145 524 245 235
        462 456 135 235 235 423
        362 346 256 613 453 235
        256 345 236 524 451 135
    """.split()
    assert len(solutions_by_unit) == 36
    for index_unit, solutions in enumerate(solutions_by_unit):
        batch = f"B{index_unit+1:02}"
        if index_unit % 6 == 0:
            page.locator(f'[data-do=book][data-val="{index_unit//6}"]').click()
        page.select_option("#unitList", batch)
        page.locator("#evidence").click()
        progress = page.inner_text(".score")
        assert batch in page.inner_text("#desk")
        for index, solution in enumerate(map(int, solutions)):
            page.locator(".sentence").nth(solution % 6).click()
            assert page.locator(".sentence.wrong").count() == 1
            assert "再找一处证据" in page.inner_text(".response")
            assert not page.locator(".sentence mark").count()
            page.locator(".sentence").nth(solution - 1).click()
            assert page.locator(".sentence.correct").count() == 1
            assert page.locator(".sentence.correct mark").inner_text()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            if index < 2:
                page.locator('[data-do=reading]').click()
            else:
                assert "延伸练笔" in page.inner_text("#desk")
        assert page.inner_text(".score") == progress
        if batch == "B10":
            capture(page, "chinese-close-reading")
    print("Search, keyboard dismissal, 36 passages, 108 pinned evidence questions OK")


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
        if(document.documentElement.scrollWidth>innerWidth+1) throw Error("Choice overflow "+item.question);
        answer.click();
        if(document.documentElement.scrollWidth>innerWidth+1) throw Error("Feedback overflow "+item.question);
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
    assert results == {"questions": 972, "complete": 36}, results
    print("DOM event paths and successful chapter checks", results)


if __name__ == "__main__":
    start_browser()
