"""End-to-end text practice only. Never pass a real or simulated voice to the recorder."""
import re
from browser import ROOT, CHROMIUM, action, check_width, local_server, sync_playwright


def check_bank(bank):
    blind = (ROOT/'audit'/'reading-blind.psv').read_text().splitlines()
    assert len(blind) == len(bank) == 49
    labels, texts = [], set()
    for row, unit in zip(blind, bank):
        sid, single, pair = row.split('|')
        scene = unit['scene']
        refs = lambda key: ''.join(str(i+1) for i in scene[key]['refs'])
        assert sid == unit['id'] and single == refs('fact') and pair == refs('pair'), sid
        assert len(scene['lines']) == 4 and len(scene['turns']) == 2
        gap = scene['gap']
        assert re.fullmatch('[a-zA-Z]+',gap['word'])
        assert re.search(r'\b'+gap['word']+r'\b',scene['lines'][gap['index']]), sid
        texts.add(tuple(scene['lines']))
        display = ''
        for q in [unit['diagnosis'], *unit['levels'], *unit['exam']]:
            assert sorted(q['displayOrder']) == [0,1]
            display += 'AB'[q['displayOrder'].index(q['answer'])]
        assert 4 <= display.count('A') <= 5 and not re.search('AAAA|BBBB', display), sid
        assert len(set(display[-3:])) == 2
        labels += display
    assert len(texts) == 49
    print('PASS 49 different scenes, 98 blind evidence pairs/sets, 49 word gaps, 98 turns,',
          labels.count('A'),'A /',labels.count('B'),'B on screen')


SWEEP = r"""all => {
  const books = [...new Set(ENGLISH.map(u=>u.book))];
  const units = all ? ENGLISH : [ENGLISH[0],ENGLISH[25],ENGLISH[48]];
  for (const unit of units) {
    const s = unit.scene;
    document.querySelector('#catalog [data-act=book][data-value="'+books.indexOf(unit.book)+'"]').click();
    document.querySelector('#catalog [data-act=unit][data-value="'+ENGLISH.indexOf(unit)+'"]').click();
    document.querySelector('main [data-act=phase][data-value="1"]').click();
    document.querySelector('main [data-act=lesson][data-value="3"]').click();
    const lab = document.querySelector('english-workshop');
    const assert = (ok, tag) => {if (!ok) throw Error(unit.id+' step '+lab.step+' '+tag)};
    const pick = selector => lab.querySelector(selector);
    const start = JSON.stringify(localStorage);
    const act = (a,i) => pick('[data-lab="'+a+'"]'+ (i === undefined?'':'[data-index="'+i+'"]')).click();
    const has = text => pick('.lab-feedback').textContent.includes(text);
    const fill = value => {
      pick('.response').value = value;
      pick('.response').dispatchEvent(new Event('input',{bubbles:true}));
    };
    const width = () => {
      for (const el of [document.documentElement,lab,...lab.querySelectorAll('.strip,.recorder,.lab-feedback')])
        assert(el.scrollWidth <= el.clientWidth + 1, 'overflow '+el.className);
    };
    assert(lab.dataset.batch === unit.id && lab.step === 0, 'selection');
    for (let i=0; i<5; i++) {
      assert(lab.step === i, 'navigation');
      width();
      if (i===0 || i===2) {
        const q = i===0 ? s.fact : s.pair;
        const distractor = s.lines.findIndex((_,j)=>!q.refs.includes(j));
        act('ref',distractor); act('check');
        assert(has(s.lines[distractor]) && has('还缺 '+q.refs.length) && !has(q.why),'wrong text');
        assert(has(s.topics[distractor]) && q.refs.every(j=>has(s.topics[j])), 'line-specific clues');
        act('ref',distractor);
        if (i===2) {
          act('ref',q.refs[0]); act('check');
          assert(has('还缺 1') && !lab.state.done, 'partial');
          act('ref',q.refs[0]);
        }
        act('reveal');
        assert(has(q.why) && !lab.state.done,'reveal');
        q.refs.forEach(j=>act('ref',j)); act('check');
        assert(has(q.why) && lab.state.done && lab.querySelectorAll('.needed').length===q.refs.length, 'evidence');
      } else if (i===1) {
        const word = s.gap.word;
        assert(lab.querySelectorAll('.strip')[s.gap.index].textContent.includes('______'), 'mask');
        fill(word+'a'); act('check');
        assert(has('个字母') && !lab.state.done, 'length');
        fill('!'+word.slice(1)); act('check');
        assert(has('第 1 个字母'), 'character');
        fill(word.toUpperCase()); act('check');
        assert(has('还原成功') && has(s.lines[s.gap.index]) && lab.state.done, 'cloze');
      } else {
        const q = s.turns[i-3];
        assert(pick('.lab-prompt').textContent===q.ask, 'question');
        assert(!window.micRequests, 'unexpected permission');
        act('reveal');
        assert(has(q.example) && !lab.state.done, 'reference');
        fill('<b>mismatch</b>'); act('check');
        assert(has('可对照') && !lab.querySelector('b') && has(q.hint),'no execution');
        fill(q.example); act('check');
        assert(!has('可对照') && has('写到了') && has('未判断') && has(unit.sound), 'cues');
        assert(lab.state.done && !has('答对'), 'no grading');
      }
      width();
      act('next');
    }
    assert(lab.step===0 && lab.states.every(s=>s.done) && has(s.fact.why),'state');
    assert(JSON.stringify(localStorage)===start,'local content leaked');
    document.querySelector('main [data-act=lesson][data-value="2"]').click();
    const oral = document.querySelector('english-workshop');
    assert(oral.step===3 && oral.response.value==='', 'voice entry/reset');
  }
  return units.length;
}"""


def interaction(page, base):
    page.goto(base+'#EN003')
    lab = page.locator('english-workshop')
    status = lab.locator('.mic-note')
    before = page.evaluate('JSON.stringify(localStorage)')
    assert page.evaluate('micRequests') == 0
    lab.locator('[data-lab=record]').click()
    assert '未获取' in status.inner_text()
    assert page.evaluate('micRequests') == 1
    assert lab.locator('audio').is_hidden()
    # A late permission return after cancellation must release tracks. No media or audio stream.
    page.evaluate("""() => {
      window.closedTrackCount=0;
      navigator.mediaDevices.getUserMedia = () => new Promise(resolve => {
        window.release = () => resolve({getTracks:()=>[{stop(){window.closedTrackCount++}}]});
      });
    }""")
    for mode in ('cancel','open-dialog','navigate'):
        lab.locator('[data-lab=record]').click()
        assert lab.locator('[data-lab=record]').is_disabled()
        if mode=='cancel':
            lab.locator('[data-lab=discard]').click()
        elif mode=='open-dialog':
            action(page,'errors').click()
            action(page,'close').click()
        else:
            lab.locator('[data-lab=next]').click()
        page.evaluate('release()')
        assert lab.locator('audio').is_hidden()
        assert lab.locator('[data-lab=record]').is_enabled()
    assert page.evaluate('closedTrackCount') == 3
    lab.locator('summary').click()
    assert lab.locator('.strips').is_hidden()
    lab.locator('.response').fill('i i am testing xyz.')
    lab.locator('[data-lab=check]').click()
    assert '第一人称' in lab.locator('.lab-feedback').inner_text()
    assert '两次' in lab.locator('.lab-feedback').inner_text()
    assert before == page.evaluate('JSON.stringify(localStorage)')
    lab.locator('[data-lab=to][data-index="1"]').click()
    lab.locator('.response').fill('gate')
    lab.locator('.response').press('Enter')
    assert '还原成功' in lab.locator('.lab-feedback').inner_text()
    assert page.evaluate("""EnglishWorkshop.compare('noticeable notebook', [['notice'],['book']]).missing.length""") == 2
    action(page,'lesson',4,'main').click()
    page.locator('#draft').fill('hello world! i i like chess')
    action(page,'inspect-draft').click()
    assert all(t in page.locator('#draft-result').inner_text() for t in ('大写','两次','末尾','第 2'))
    page.locator('#draft').fill('I like chess.')
    assert not page.locator('#draft-result').inner_text()
    action(page,'inspect-draft').click()
    assert '暂未发现' in page.locator('#draft-result').inner_text()
    check_width(page)


def run():
    with local_server() as base, sync_playwright() as p:
        browser = p.chromium.launch(executable_path=CHROMIUM, headless=True)
        errors = []
        for w,h,zoom,full in [(320,680,1,True),(1280,850,1,True),(390,844,1,False),
                             (812,375,1,False),(1280,850,2,False)]:
            page = browser.new_page(viewport={'width':w,'height':h},has_touch=w<500)
            page.set_default_timeout(4000)
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.on('request', lambda req: None if req.url.startswith(base) else errors.append(req.url))
            page.add_init_script("""window.micRequests=0;
                Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:async()=>{
                  window.micRequests++; throw new DOMException('No microphone','NotAllowedError');
                }}});""")
            page.goto(base)
            if w==320:
                check_bank(page.evaluate('ENGLISH'))
                interaction(page, base)
                print('PASS input, Enter, cue boundaries, written feedback, permission denied, pending stream cancelled')
                page.reload()
            page.evaluate('(scale)=>document.body.style.zoom=scale',zoom)
            count=page.evaluate(SWEEP,full)
            assert not errors,errors
            print(f'PASS {w}x{h} zoom {zoom}, {count} chapters x 5 tasks')
            page.close()
        browser.close()

if __name__ == '__main__':
    run()
