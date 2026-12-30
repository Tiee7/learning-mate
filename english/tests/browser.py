"""Headless Chromium regression. Serve only the six static app files on loopback."""
from contextlib import contextmanager
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import os
import shutil
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
CHROMIUM = os.environ.get('CHROMIUM_PATH') or shutil.which('chromium')
FILES = {
    '/': ('index.html', 'text/html'),
    '/style.css': ('style.css', 'text/css'),
    '/app.js': ('app.js', 'text/javascript'),
    '/workshop.js': ('workshop.js', 'text/javascript'),
    '/oral.js': ('oral.js', 'text/javascript'),
    '/course.js': ('course.js', 'text/javascript'),
}


class Static(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        if self.path not in FILES:
            self.send_error(404)
            return
        name, mime = FILES[self.path]
        content = (ROOT / name).read_bytes()
        self.send_response(200)
        self.send_header('Content-Type', mime + '; charset=utf-8')
        self.send_header('Content-Length', str(len(content)))
        self.end_headers()
        self.wfile.write(content)


@contextmanager
def local_server():
    with ThreadingHTTPServer(('127.0.0.1', 0), Static) as server:
        worker = Thread(target=server.serve_forever, daemon=True)
        worker.start()
        try:
            yield f'http://127.0.0.1:{server.server_port}/'
        finally:
            server.shutdown()
            worker.join()

def action(page, name, value=None, scope=''):
    suffix = '' if value is None else f'[data-value="{value}"]'
    return page.locator(f'{scope} [data-act="{name}"]{suffix}').first


def answer(page, q, act, correct=True, scope='main'):
    confirm = action(page, act, scope=scope)
    assert confirm.is_disabled(), q['id']
    index = q['answer'] if correct else 1 - q['answer']
    page.locator(scope + f' .choice:has(input[value="{index}"])').click()
    assert confirm.is_enabled(), q['id']
    confirm.click()


def check_width(page):
    assert page.evaluate("""() => {
      const root = document.documentElement;
      return root.scrollWidth <= root.clientWidth + 1 &&
        [...document.querySelectorAll('dialog[open], #study, #step, .panel')].every(
          el => el.scrollWidth <= el.clientWidth + 1);
    }"""), (page.url, page.viewport_size)


def journey(page, base, bank):
    unit = bank[0]
    page.set_viewport_size({'width': 320, 'height': 680})
    page.goto(base + '#B01')
    check_width(page)
    action(page, 'phase', 3).click()
    assert '先完成五级练习' in page.locator('main').inner_text()
    action(page, 'phase', 0).click()
    answer(page, unit['diagnosis'], 'diagnose', False)
    assert page.locator('#count').inner_text() == '1'
    assert unit['diagnosis']['trap'] in page.locator('.feedback').inner_text()
    page.reload()
    assert page.locator('.feedback.bad').count() == 1
    action(page, 'errors').click()
    check_width(page)
    action(page, 'review').click()
    answer(page, unit['diagnosis'], 'check-review', scope='dialog')
    assert page.locator('#count').inner_text() == '0'
    action(page, 'close').click()

    action(page, 'lesson', 0, 'main .actions').click()
    assert page.url.endswith('#EN001')
    action(page, 'time', 1).click()
    assert page.locator('#phrase').inner_text() == 'Good evening!'
    action(page, 'intent', 1).click()
    assert page.locator('#phrase').inner_text() == 'Good night!'
    assert action(page, 'judge').is_disabled()
    action(page, 'add', 0).click()
    action(page, 'remove', 0).click()
    assert page.locator('[data-act="remove"]').count() == 0
    for index in reversed(range(len(unit['demo']))):
        action(page, 'add', index).click()
    action(page, 'judge').click()
    assert page.locator('#demo .bad').count() == 1
    action(page, 'reset-demo').click()
    for index in range(len(unit['demo'])):
        action(page, 'add', index).click()
    action(page, 'judge').click()
    assert unit['demoNote'] in page.locator('#demo .feedback').inner_text()
    action(page, 'read').click()
    action(page, 'letter', 'J').click()
    assert 'A H J K' in page.locator('#sounds').inner_text()
    action(page, 'read').click()
    page.locator('#spell').fill('Tes')
    action(page, 'spell').click()
    assert '再核对' in page.locator('#spelling').inner_text()
    page.locator('#spell').fill('Tess')
    action(page, 'spell').click()
    assert '拼写正确' in page.locator('#spelling').inner_text()
    action(page, 'read').click()
    marker = page.locator('.passage button', has_text='again')
    marker.click()
    assert 'again' in page.locator('#evidence').inner_text()
    marker.click()
    assert '还未选词' in page.locator('#evidence').inner_text()
    action(page, 'read').click()
    for i in [2, 0, 1]:
        action(page, 'turn', i).click()
    assert '顺序正确' in page.locator('#sequence').inner_text()
    page.locator('#draft').fill('Tess & Kai </textarea><em>hello</em>')
    page.locator('[data-check=spoken]').check()
    page.locator('[data-check=written]').check()
    action(page, 'lesson', 3).click()
    action(page, 'lesson', 4).click()
    assert page.locator('em').count() == 0
    assert '<em>' in page.locator('#draft').input_value()
    page.reload()
    assert page.locator('[data-check=written]').is_checked()
    assert page.locator('#draft').input_value() == ''
    check_width(page)
    action(page, 'read').click()
    assert action(page, 'level', 1).is_disabled()
    answer(page, unit['levels'][0], 'practice', False)
    assert page.locator('.feedback.bad').count() == 1
    action(page, 'level', 0, 'main .actions').click()
    for i, q in enumerate(unit['levels']):
        answer(page, q, 'practice')
        check_width(page)
        assert q['why'] in page.locator('.feedback').inner_text()
        page.locator('main .actions .primary').click()
    assert page.locator('#count').inner_text() == '0'
    for i, q in enumerate(unit['exam']):
        if i == 1:
            page.reload()
        assert page.locator('.feedback').count() == 0
        assert q['prompt'] == page.locator('legend').text_content()
        answer(page, q, 'submit', i != 0)
    assert '本次未通过' in page.locator('main').inner_text()
    assert page.locator('#count').inner_text() == '1'
    action(page, 'restart').click()
    for q in unit['exam']:
        answer(page, q, 'submit')
    assert '本次通关成功' in page.locator('main').inner_text()
    check_width(page)
    page.reload()
    assert '已通关' in page.locator('.hero').inner_text()
    action(page, 'unit', 1, 'main').click()
    assert page.locator('h1').inner_text() == bank[1]['title']
    action(page, 'catalog').click()
    books = page.locator('dialog .books button')
    books.last.click()
    check_width(page)
    page.locator('dialog .units button').last.click()
    assert page.locator('h1').inner_text() == bank[-1]['title']
    assert page.locator('.hero .warning').count() == int(bank[-1]['pending'])
    action(page, 'settings').click()
    check_width(page)
    action(page, 'confirm-clear').click()
    action(page, 'settings', scope='dialog').click()
    assert '1 / ' in page.locator('dialog').inner_text()
    action(page, 'confirm-clear').click()
    action(page, 'clear').click()
    assert page.locator('#count').inner_text() == '0'
    assert page.locator('main fieldset :checked').count() == 0
    assert '已通关' not in page.locator('.hero').inner_text()


# Exercise each rendered unit and lesson, including the actual question key and
# remediation view. Use DOM activation for breadth after the pointer-driven flow.
SWEEP = """all => {
  const button = (name, value, parent = document) => {
    const selector = '[data-act="' + name + '"]' +
        (value === undefined ? '' : '[data-value="' + value + '"]');
    const el = parent.querySelector(selector);
    if (!el || el.disabled) throw Error('Missing/disabled: ' + selector + ' at ' + location.hash);
    el.click();
  };
  const verify = (id, text) => {
    const root = document.documentElement;
    const main = document.querySelector('main');
    if (!main.textContent.includes(text)) throw Error(id + ' did not render ' + text);
    if (root.scrollWidth > root.clientWidth + 1 || main.scrollWidth > main.clientWidth + 1)
      throw Error(id + ' overflow at ' + root.clientWidth);
  };
  const solve = (q, kind) => {
    verify(q.id, q.prompt);
    const choices = [...document.querySelectorAll('main input[type=radio]')];
    if (choices.map(x => +x.value).join() !== q.displayOrder.join()) throw Error(q.id + ' order');
    choices.find(x => +x.value === q.answer).click();
    button(kind);
  };
  const books = [...new Set(ENGLISH.map(u => u.book))];
  const subset = all ? ENGLISH : [ENGLISH[0], ENGLISH.at(-1)];
  for (const unit of subset) {
    button('book', books.indexOf(unit.book), document.querySelector('#catalog'));
    button('unit', ENGLISH.indexOf(unit), document.querySelector('#catalog'));
    button('phase', 0);
    solve(unit.diagnosis, 'diagnose');
    verify(unit.id, unit.diagnosis.why);
    button('phase', 1);
    unit.lessons.forEach((l, i) => {
      button('lesson', i, document.querySelector('.chips'));
      verify(l.id, l.ask);
      verify(l.id, l.point);
      verify(l.id, l.next);
      if (i === 1) {
        unit.demo.forEach((word, j) => button('add', j));
        button('judge');
        verify(l.id, unit.demoNote);
        if (unit.drill.length !== 5) throw Error(unit.id + ' needs five typed drills');
        unit.drill.forEach((q, i) => {
          button('drill-to', i, document.querySelector('#drill .chips'));
          verify(unit.id, q.prompt);
          const lang = q.accept.some(v => /[一-龥]/.test(v)) ? 'zh-CN' : 'en';
          if (document.querySelector('#fill').lang !== lang) throw Error(unit.id + ' input language');
          const fill = text => {
            const input = document.querySelector('#fill');
            input.value = text;
            input.dispatchEvent(new Event('input', { bubbles: true }));
            button('drill-check');
          };
          fill('zzz_unmatched');
          verify(unit.id, q.hint);
          for (const accepted of q.accept) {
            fill(accepted);
            verify(unit.id, q.why);
          }
        });
        verify(unit.id, '已答对 5 / 5');
      }
      if (i === 3) button('mark');
      if (i === 4) verify(l.id, unit.task);
    });
    button('phase', 2);
    unit.levels.forEach((q, i) => {
      button('level', i, document.querySelector('.chips'));
      solve(q, 'practice');
      verify(q.id, q.why);
    });
    button('phase', 3);
    unit.exam.forEach(q => solve(q, 'submit'));
    verify(unit.id, '本次通关成功');
    for (const q of unit.exam) verify(q.id, q.why);
  }
  return subset.length;
}"""


def keyboard_and_navigation(page, base, bank):
    page.goto(base + '#B03')
    q = bank[2]['diagnosis']
    option = page.locator(f'input[type=radio][value="{1 - q["answer"]}"]')
    option.focus()
    page.keyboard.press('Space')
    action(page, 'diagnose').focus()
    page.keyboard.press('Enter')
    assert page.locator('.feedback.bad').count() == 1
    target = bank[2]['lessons'][0]['requires'][0]
    page.locator(f'main a[href="#{target}"]').click()
    page.wait_for_url(base + '#' + target)
    assert target in page.locator('main').inner_text()
    page.go_back()
    page.wait_for_url(base + '#B03')
    assert q['trap'] in page.locator('main').inner_text()
    action(page, 'redo-diagnosis').click()
    answer(page, q, 'diagnose')
    action(page, 'settings').click()
    page.keyboard.press('Escape')
    assert not page.locator('dialog').is_visible()
    # Labels and long strings supplied by a future editorial update remain text.
    page.evaluate("""() => {
      const current = ENGLISH[0];
      current.lessons[0].example = '<em>Hi</em>' + 'W'.repeat(250);
      current.prereq = 'A'.repeat(320);
      current.title = 'B'.repeat(80);
    }""")
    page.set_viewport_size({'width': 320, 'height': 640})
    page.evaluate("location.hash = '#EN001'")
    page.locator('.example').first.wait_for()
    assert page.locator('main em').count() == 0
    check_width(page)


def drill_controls(page, base):
    page.set_viewport_size({'width': 320, 'height': 680})
    page.goto(base + '#B02')
    # A one-page fixture keeps normalization checks independent of future wording.
    page.evaluate("""() => {
      ENGLISH[0].drill = Array.from({length: 5}, (_, i) => ({
        prompt: (i + 1) + '. They ___ here.',
        accept: ["aren't staying", "are not staying"],
        hint: 'Check the contraction.',
        why: 'A negative verb is needed.'
      }));
      ENGLISH[0].drill[2] = {prompt: '用中文填入 if 的含义 ___', accept: ['是否'], hint: '这里引导宾语从句。', why: '表示疑问。'};
      location.hash = '#EN002';
    }""")
    fill = page.locator('#fill')
    fill.wait_for()
    before = page.evaluate("JSON.stringify(localStorage)")
    fill.fill('  ！。， ')
    assert action(page, 'drill-check').is_disabled()
    fill.fill('arent staying')
    fill.press('Enter')
    assert 'Check the contraction.' in page.locator('#fill-result').inner_text()
    assert '撇号' in page.locator('#fill-result').inner_text()
    for entry, clue in [("staying aren't", '词序'), ("aren'tstaying", '空格')]:
        fill.fill(entry)
        fill.press('Enter')
        assert clue in page.locator('#fill-result').inner_text()
    assert '0 / 5' in page.locator('#drill-progress').inner_text()
    fill.fill('  “AREN’T   staying!”   ')
    fill.press('Enter')
    assert '填对了' in page.locator('#fill-result').inner_text()
    assert '首字母' in page.locator('#fill-result').inner_text()
    assert '1 / 5' in page.locator('#drill-progress').inner_text()
    page.get_by_role('button', name='下一题', exact=True).click()
    assert fill.input_value() == ''
    action(page, 'drill-answer').click()
    assert 'are not staying' in page.locator('#fill-result').inner_text()
    assert '1 / 5' in page.locator('#drill-progress').inner_text()
    action(page, 'drill-retry').click()
    assert fill.input_value() == ''
    fill.fill('Are Not Staying.')
    action(page, 'drill-check').click()
    assert '2 / 5' in page.locator('#drill-progress').inner_text()
    page.get_by_role('button', name='上一题', exact=True).click()
    assert 'AREN’T' in fill.input_value()
    action(page, 'drill-to', 2, '#drill .chips').click()
    assert fill.get_attribute('lang') == 'zh-CN'
    fill.fill('“是否”')
    fill.press('Enter')
    assert '填对了' in page.locator('#fill-result').inner_text()
    action(page, 'drill-to', 4, '#drill .chips').click()
    assert fill.get_attribute('lang') == 'en'
    assert page.get_by_role('button', name='下一题', exact=True).is_disabled()
    fill.fill('"><em>123</em>')
    action(page, 'drill-check').click()
    assert page.locator('#drill em').count() == 0
    assert fill.input_value() == '"><em>123</em>'
    assert before == page.evaluate("JSON.stringify(localStorage)")
    check_width(page)
    action(page, 'phase', 3).click()
    assert '先完成五级练习' in page.locator('main').inner_text()
    page.reload()
    assert page.locator('#count').inner_text() == '0'


def old_storage(page, base, bank):
    # Build the original v1 record; audit/score.py separately compares all 441 IDs and indices.
    index = next(i for i,u in enumerate(bank) if u['diagnosis']['displayOrder']==[1,0])
    unit = bank[index]
    q = unit['diagnosis']
    wrong = 1 - q['answer']
    records = [{} for _ in bank]
    records[index] = dict(diag=wrong, solved=[True]*5, exam=[q['answer'] for q in unit['exam']],
                          read=[True]*5, spoken=True, written=True, assembled=True)
    page.goto(base)
    page.evaluate("""data => localStorage.setItem('learning-mate.english.v1',JSON.stringify(data))""",
                  dict(current=index, records=records, errors={q['id']:dict(last=wrong,fixed=False)}))
    page.reload()
    assert '已通关' in page.locator('.hero').inner_text()
    assert page.locator('#count').inner_text() == '1'
    assert page.locator('main .choice').nth(q['answer']).locator('input').is_checked()
    assert q['options'][wrong] in page.locator('main .wrong').inner_text()
    action(page,'errors').click()
    action(page,'review',q['id']).click()
    answer(page,q,'check-review',True,'dialog')
    assert page.locator('#count').inner_text() == '0'
    action(page,'close').click()
    action(page,'phase',3).click()
    assert '本次通关成功' in page.locator('main').inner_text()


def run():
    with local_server() as base, sync_playwright() as p:
        browser = p.chromium.launch(executable_path=CHROMIUM, headless=True)
        faults = []

        def new_page():
            page = browser.new_page()
            page.set_default_timeout(5000)
            page.on('pageerror', lambda e: faults.append(str(e)))
            page.on('request', lambda r: None if r.url.startswith(base) else faults.append(r.url))
            return page

        page = new_page()
        page.goto(base)
        bank = page.evaluate('ENGLISH')
        legacy = new_page()
        old_storage(legacy, base, bank)
        print('PASS v1 storage, permuted choices, old diagnosis, exam and errors')
        legacy.close()
        journey(page, base, bank)
        print('PASS pointer, remediation, persistence, independent test, reset')
        page.close()
        page = new_page()
        keyboard_and_navigation(page, base, bank)
        print('PASS keyboard, prerequisite links, back navigation, untrusted text and narrow layout')
        page.close()
        page = new_page()
        drill_controls(page, base)
        print('PASS typed drills, punctuation and contractions, hints, answers, navigation, independent in-memory state')
        page.close()
        for w, h, zoom, all_units in [
            (320, 680, 1, True), (390, 844, 1, False), (812, 375, 1, False),
            (1280, 850, 1, True), (1280, 850, 2, False),
        ]:
            page = new_page()
            page.set_viewport_size({'width': w, 'height': h})
            page.goto(base)
            page.evaluate('(zoom) => document.body.style.zoom = zoom', zoom)
            n = page.evaluate(SWEEP, all_units)
            print(f'PASS {w}x{h}, CSS zoom {zoom}x, {n} units, {n * 5} lessons, {n * 9} choices, {n * 5} typed drills')
            page.close()

        page = new_page()
        page.goto(base + '#' + bank[-1]['lessons'][-1]['id'])
        assert bank[-1]['lessons'][-1]['ask'] in page.locator('main').inner_text()
        page.evaluate("localStorage.setItem('learning-mate.english.v1', '{bad')")
        page.goto(base)
        page.reload()
        assert page.locator('h1').inner_text() == bank[0]['title']
        page.add_init_script("""Object.defineProperty(window, 'localStorage', {
            get() { throw new DOMException('Blocked', 'SecurityError') }
        });""")
        page.reload()
        assert page.locator('#notice').is_visible()
        answer(page, bank[0]['diagnosis'], 'diagnose')
        assert bank[0]['diagnosis']['why'] in page.locator('main').inner_text()
        assert not faults, faults
        print('PASS deep links, malformed/blocked storage fallback, no page errors or external requests')
        browser.close()


if __name__ == '__main__':
    run()
