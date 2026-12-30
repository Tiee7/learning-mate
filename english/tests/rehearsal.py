"""Exercise real DOM controls at all 245 lesson URLs. No capture or generated audio."""
from collections import Counter
import re
from browser import CHROMIUM, action, local_server, sync_playwright


def audit(bank):
    lessons = [lesson for unit in bank for lesson in unit['lessons']]
    assert len(lessons) == 245
    lab = {l['id']: l['rehearsal'] for l in lessons}
    assert len(lab)==245
    for key in ('text','cue','frame','blank','tip','why','chunks'):
        assert len({str(q[key]) for q in lab.values()})==245
    for key in ('phoneticSide','grammarSide'):
        assert sorted(Counter(q[key] for q in lab.values()).values()) == [122,123]
        for unit in bank:
            assert sum(l['rehearsal'][key] for l in unit['lessons']) in (2,3)
    # Tokenize diphthongs and affricates as single segments.
    symbols = re.compile(r'dʒ|tʃ|aɪ|eɪ|oʊ|ɔɪ|aʊ|[iɑɝɔu]ː|[æɪʌʊebdfɡhjklmnprstvwzðŋʃθ]')
    for lid,q in lab.items():
        a,b=map(symbols.findall,q['ipa'])
        assert [''.join(a),''.join(b)]==q['ipa'],(lid,q['ipa'])
        assert len(a)==len(b) and [[x,y] for x,y in zip(a,b) if x!=y]==[q['sounds']],lid
        assert q['frame'].count('___')==q['blank'].count('___')==1
        assert q['word'] in q['text'] and q['focus'] in q['text']
        assert q['aim'] != q['trap'] and q['fill'] != q['error']
        assert sorted(q['order'])==list(range(len(q['chunks'])))!=q['order']
    assert len({tuple(sorted(q['ipa'])) for q in lab.values()}) == 245
    for lid,ipa in [(2,'biː'),(4,'θæŋks'),(11,'ʃiːp'),(19,'lɪv'),(39,'riːd'),(74,'riːd'),(119,'red'),
                    (132,'riːd'),(162,'red'),(172,'lɪv'),(245,'hæt')]:
        assert lab[f'EN{lid:03}']['ipa'][0]==ipa,lid
    assert lab['EN001']['guide']=='MORN-ing'
    assert lab['EN005']['guide']=='to-MOR-row'
    print('PASS 245 sequences, 1225 activity IDs, 245 single-segment contrasts,',
          len({tuple(q['ipa']) for q in lab.values()}),'ordered IPA pairs,',
          len({tuple(sorted(q['ipa'])) for q in lab.values()}),'unordered pairs,',
          len({q['guide'] for q in lab.values()}- {''}),'stress guides')


SWEEP = r"""full => {
  const books = [...new Set(ENGLISH.map(u=>u.book))];
  const units = full ? ENGLISH : [ENGLISH[0],ENGLISH[25],ENGLISH[48]];
  const seen = new Set();
  const click = (action, i, root=document) => root.querySelector('[data-act="'+action+'"][data-value="'+i+'"]').click();
  for (const unit of units) {
    click('book',books.indexOf(unit.book),document.querySelector('#catalog'));
    click('unit',ENGLISH.indexOf(unit),document.querySelector('#catalog'));
    click('phase',1);
    unit.lessons.forEach((lesson, idx) => {
      click('lesson',idx,document.querySelector('main .chips'));
      const r=document.querySelector('english-rehearsal'), q=lesson.rehearsal;
      const assert=(ok, msg) => {if(!ok) throw Error(lesson.id+': '+msg)};
      const act=(key,i)=>r.querySelector('[data-oral="'+key+'"]'+(i==null?'':'[data-index="'+i+'"]')).click();
      const input=value=>{
        const box=r.querySelector('textarea');
        box.value=value;
        box.dispatchEvent(new Event('input',{bubbles:true}));
      };
      const result=()=>r.querySelector('.oral-result').textContent;
      const before=JSON.stringify(localStorage);
      const check=step=>{
        const active=r.dataset.activity;
        assert(active===lesson.id+'-R'+step && !seen.has(active),'activity');
        seen.add(active);
        assert(!r.textContent.includes('undefined'),'missing field/phoneme cue');
        assert(document.documentElement.scrollWidth<=document.documentElement.clientWidth+1 &&
          r.scrollWidth<=r.clientWidth+1, 'overflow '+step);
      };
      act('pick',1-q.phoneticSide);
      assert(!r.done.size && q.ipa.every(x=>result().includes(x)) && result().includes(q.other),'minimal pair');
      act('pick',q.phoneticSide);
      assert(r.done.has(0) && result().includes(q.word),'word');
      const pressed=getComputedStyle(r.querySelector('[aria-pressed=true]'));
      assert(pressed.color==='rgb(255, 255, 255)' && pressed.backgroundColor==='rgb(18, 57, 52)', 'selected contrast');
      check(1);
      act('next');
      const words=[...r.buttons.children].map(el=>el.textContent.replace(/[^a-z']/gi,''));
      act('pick',words.findIndex(word=>word!==q.focus));
      assert(!r.done.has(1) && result().includes(q.focus),'wrong focus');
      act('pick',words.indexOf(q.focus));
      assert(r.done.has(1) && result().includes(q.guide) && result().includes(q.prompt),'stress');
      check(2);
      act('next');
      act('pick',1-q.grammarSide);
      assert(!r.done.has(2) && result().includes(q.why),'wrong word');
      act('pick',q.grammarSide);
      assert(r.done.has(2) && result().includes(q.blank.replace('___',q.fill)),'word choice');
      check(3);
      act('next');
      act('check');
      assert(result().includes('还差'),'empty');
      act('chunk',1); act('check');
      assert(result().includes('第 1 块') && !r.done.has(3),'order mismatch');
      act('undo',1); act('show');
      assert(!r.done.has(3) && result().includes(q.chunks.join(' ')),'reveal');
      q.chunks.forEach((_,i)=>act('chunk',i));
      act('check');
      assert(r.done.has(3),'ordered');
      check(4);
      act('next');
      assert(!r.querySelector('audio').hasAttribute('src'),'audio');
      act('check');
      assert(!r.done.has(4) && result().includes('一句英文'),'empty transfer');
      act('show');
      assert(!r.done.has(4) && result().includes(q.tip),'tip');
      input(q.frame.replace('___',q.trap)); act('check');
      assert(result().includes('条件不符') && result().includes(q.aim) && result().includes(q.tip),'targeted correction');
      input('I have an alternative answer.');
      assert(!r.done.has(4) && !result(),'cleared');
      act('check');
      assert(result().includes('其他说法') && !result().includes('答错'),'other answer');
      const example=q.frame.replace('___', q.aim);
      input(example); act('check');
      assert(result().includes('主要用词') && r.done.size===5,'sample');
      assert(!EnglishRehearsal.grammar(example).length,'false hint in reference');
      check(5);
      act('next');
      assert(r.step===0 && r.done.size===5 && !r.querySelector('textarea'),'repeat');
      assert(before===JSON.stringify(localStorage) && !window.requests,'privacy');
    });
  }
  return seen.size;
}"""


def privacy(page,base):
    page.goto(base+'#EN002')
    for letter,ipa in zip('ABCDEFGHIJKLMNOPQRSTUVWXYZ','eɪ biː siː diː iː ef dʒiː eɪtʃ aɪ dʒeɪ keɪ el em en oʊ piː kjuː ɑːr es tiː juː viː ˈdʌbəljuː eks waɪ ziː'.split()):
        action(page,'letter',letter).click()
        assert page.locator('#sounds').inner_text().startswith(letter+' /'+ipa+'/')
    page.goto(base+'#EN003')
    r=page.locator('english-rehearsal')
    r.locator('[data-oral=level][data-index="4"]').click()
    assert not page.evaluate('requests')
    r.locator('[data-lab=record]').click()
    assert '未获取' in r.locator('.mic-note').inner_text()
    assert page.evaluate('requests')==1
    page.evaluate("""() => {
        window.stopped = 0;
        window.waiting = [];
        navigator.mediaDevices.getUserMedia = () => new Promise(resolve => waiting.push(resolve));
        window.release = () => waiting.shift()({getTracks:()=>[{stop(){window.stopped++}}]});
    }""")
    # A concurrent request in the unit workshop must invalidate the lesson request.
    r.locator('[data-lab=record]').click()
    w=page.locator('english-workshop')
    w.locator('[data-lab=record]').click()
    page.evaluate('release()')
    assert r.locator('[data-lab=record]').is_enabled()
    w.locator('[data-lab=discard]').click()
    page.evaluate('release()')
    assert page.evaluate('stopped')==2
    for index,exit_mode in enumerate(('level','dialog','pagehide','lesson'),3):
        r.locator('[data-lab=record]').click()
        if exit_mode=='level':
            r.locator('[data-oral=next]').click()
            r.locator('[data-oral=level][data-index="4"]').click()
        elif exit_mode=='dialog':
            action(page,'errors').click()
            action(page,'close').click()
        elif exit_mode=='pagehide':
            page.evaluate("window.dispatchEvent(new Event('pagehide'))")
        else:
            action(page,'lesson',1,'main').click()
            r.locator('[data-oral=level][data-index="4"]').click()
        page.evaluate('release()')
        assert page.evaluate('stopped')==index
        assert r.locator('audio').is_hidden()
    r.locator('[data-oral=next]').click()
    r.locator('.oral-mic summary').click()
    r.locator('[data-lab=record]').click()
    r.locator('.oral-mic summary').click()
    page.wait_for_function("!document.querySelector('english-rehearsal local-recorder').pending")
    page.evaluate('release()')
    assert page.evaluate('stopped')==7
    r.locator('[data-oral=level][data-index="4"]').click()
    assert page.evaluate("""() => ['She are ready.', 'Did you went?', 'It can plays.',
        'It will be send.', 'Do you know where is she?', 'We have went.', 'two pen.']
        .every(text=>EnglishRehearsal.grammar(text).length)""")
    r.locator('textarea').fill('She can plays. <img src=x onerror=alert(1)>')
    r.locator('[data-oral=check]').press('Enter')
    assert '动词原形' in r.locator('.oral-result').inner_text()
    assert not r.locator('img').count()
    assert 'onerror' not in page.evaluate('JSON.stringify(localStorage)')
    page.evaluate("Object.defineProperty(navigator,'mediaDevices',{value:undefined})")
    r.locator('[data-oral=next]').click()
    r.locator('[data-oral=level][data-index="4"]').click()
    assert r.locator('[data-lab=record]').is_disabled()
    assert '此处无法录音' in r.locator('.mic-note').inner_text()
    print('PASS unsupported and denied microphone, seven late authorizations, cross-panel cancellation, keyboard and safe text')


if __name__=='__main__':
    with local_server() as base, sync_playwright() as p:
        browser=p.chromium.launch(executable_path=CHROMIUM,headless=True)
        for w,h,zoom,full in [(320,680,1,True),(1280,850,1,True),(390,844,1,False),
                              (812,375,1,False),(1280,850,2,False)]:
            page=browser.new_page(viewport={'width':w,'height':h},has_touch=w<500)
            page.set_default_timeout(5000)
            errors=[]
            page.on('pageerror',lambda error:errors.append(str(error)))
            page.on('request',lambda req:None if req.url.startswith(base) else errors.append(req.url))
            page.add_init_script("""window.requests=0;
              Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async()=>{
                window.requests++; throw new DOMException('Denied','NotAllowedError');
              }}});""")
            page.goto(base)
            if w==320:
                audit(page.evaluate('ENGLISH'))
                privacy(page,base)
                page.reload()
            page.evaluate('(scale)=>document.body.style.zoom=scale',zoom)
            count=page.evaluate(SWEEP,full)
            assert count==(1225 if full else 75)
            assert not errors,errors
            print(f'PASS {w}x{h} zoom {zoom} — {count} activities, no page errors or external requests')
            page.close()
        browser.close()
