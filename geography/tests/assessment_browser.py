"""Local browser regression. Chapter answers use a separate solved key, never the app's registry."""
from browser import environment,route,width_check,click_option,set_input
from pathlib import Path
import json,os
key=json.loads(Path(__file__).with_name('chapter-key.json').read_text())

def capture(page,name):
    if os.getenv('CAPTURE'):
        page.screenshot(path=str(Path(os.environ['CAPTURE'])/(name+'.png')),full_page=True)

def answer(card,text):
    if card.locator('input').count():
        card.locator('input').fill(text)
    else:
        card.get_by_text(text,exact=True).click()

def no_reveal(page):
    assert page.locator('.correct,.incorrect,.answer-card,.result,.success,.retry,.feedback,.warning,details').count()==0
    assert '正确答案' not in page.locator('main').inner_text()

def exams(page):
    route(page,'exams')
    assert page.locator('.entry').count()==18
    capture(page,'index-320')
    for i,(cid,answers) in enumerate(key.items()):
        w=[320,1280,375,390,768,1440][i%6]
        page.set_viewport_size({'width':w,'height':840})
        page.locator(f'a[href="#exam/{cid}"]').click()
        cards=page.locator('.exam-item')
        cards.first.wait_for()
        assert cards.count()==len(answers)
        width_check(page)
        no_reveal(page)
        if i==0:
            page.locator('#submit-exam').click()
            assert '第 1 题' in page.locator('#completion').inner_text()
            cards.nth(3).locator('input').fill('2e1')
            assert cards.nth(3).locator('input').get_attribute('aria-invalid')=='true'
            answer(cards.first,answers[0])
            position=cards.first.locator('.choice').all_inner_texts()
            page.reload()
            assert cards.first.locator('.choice').all_inner_texts()==position
            assert answers[0] in cards.first.locator('[aria-pressed=true]').inner_text()
            answer(cards.nth(3),'２．４０')
            page.reload()
            assert cards.nth(3).locator('input').input_value()=='2.4'
            capture(page,'draft-320')
        for j,text in enumerate(answers):
            answer(cards.nth(j),text)
        no_reveal(page)
        assert page.locator('#completion').inner_text().endswith(str(len(answers))+' / '+str(len(answers)))
        page.locator('#submit-exam').click()
        assert page.locator('.answer-card.right').count()==len(answers),cid
        width_check(page)
        if i==1:capture(page,'result-desktop')
        assert page.locator('#nwrong').inner_text()==''
        page.locator('[data-nav=exams]').click()
        page.wait_for_selector('.entry')
        assert '最高' in page.locator(f'a[href="#exam/{cid}"]').inner_text()
    print('18 chapter exams passed via 98 independent answers including 36 numeric responses and 6 widths')

def revisit(page):
    page.set_viewport_size({'width':390,'height':844})
    route(page,'exam/c01')
    page.locator('#retake').click()
    cards=page.locator('.exam-item')
    for j,value in enumerate(['地面坡度','土壤入渗','地形图','24','西南']):
        answer(cards.nth(j),value)
    page.locator('#submit-exam').click()
    assert '本次答对 3 / 5' in page.locator('.result').inner_text()
    assert '最高 5 / 5' in page.locator('.result').inner_text()
    assert page.locator('.wrong').count()==2
    page.reload()
    assert page.locator('#nwrong').inner_text()=='2'
    route(page,'review')
    assert page.locator('.review-list').inner_text().count('答错 1 次')==2
    click_option(page,'排水设施')
    page.locator('.feedback button').click()
    page.locator('input.numeric').fill('2.4')
    page.locator('.number-form button').click()
    page.locator('.feedback button').click()
    assert '暂无' in page.locator('.finish').inner_text()
    print('Retest, best score, refresh without double counting, independent review of wrong choice and decimal passed')

def stages(page):
    route(page,'book')
    assert page.locator('.chapter-head a').count()==6
    page.locator('a[href="#lesson/EPG003"]').click()
    page.locator('a[href="#practice/EPG003"]').click()
    page.wait_for_selector('[data-level]')
    assert page.locator('[data-level]:disabled').count()==4
    click_option(page,'图例')
    page.locator('.feedback button').click()
    click_option(page,'注记')
    page.locator('.feedback button').click()
    page.reload()
    assert page.locator('[aria-current=step]').inner_text()=='应用'
    page.locator('.number-form button').click()
    assert '填写数字' in page.locator('.feedback').inner_text()
    page.locator('.numeric').fill('80')
    page.locator('.number-form button').click()
    assert '800' in page.locator('.feedback').inner_text()
    assert page.locator('[data-level]:disabled').count()==2
    page.locator('.feedback button').click()
    page.locator('.numeric').fill('８００')
    page.locator('.number-form button').click()
    page.locator('.feedback button').click()
    capture(page,'practice-390')
    route(page,'review')
    page.locator('.numeric').fill('800')
    page.locator('.number-form button').click()
    page.locator('.feedback button').click()
    assert '暂无' in page.locator('.finish').inner_text()
    page.evaluate('localStorage.clear()')
    page.reload()
    for width in [320,1280]:
        page.set_viewport_size({'width':width,'height':844})
        # This part targets UI wiring only. The independent exam path above never reads keys from the app.
        out=page.evaluate('''() => {
          let count=0
          for(const r of course) {
            const pack=assessment.packs.get(r.id)
            practicePage(pack)
            for(const [i,k] of pack.variants.entries()){
              const item=registry.get(k)
              if(document.querySelector('#quiz h3').innerText!==item.prompt||
                document.querySelectorAll('.levels button:disabled').length!==4-i)throw Error('level '+k)
              if(document.documentElement.scrollWidth>innerWidth)throw Error('overflow '+k)
              if(item.options)Array.from(document.querySelectorAll('.choice')).find(b=>b.querySelector('b').textContent===item.correct).click()
              else{
                document.querySelector('.numeric').value=item.correct
                document.querySelector('.number-form button').click()
              }
              if(!document.querySelector('.success')||document.documentElement.scrollWidth>innerWidth)throw Error('feedback '+k)
              document.querySelector('.feedback button').click()
              count++
            }
            if(!document.querySelector('.finish'))throw Error('finish '+r.id)
          }
          return count
        }''')
        assert out==425
        page.reload()
        assert page.evaluate('Object.keys(state.passed).length')==425
        page.evaluate('localStorage.clear()')
        page.reload()
    print('425 generated view paths at both 320 and 1280 passed, five levels, reload, locked progression and retries')

def boundary(page):
    route(page,'lab/grid')
    for lon,expected in [(-21,'西半球'),(-20,'东西分界'),(-19,'东半球'),(159,'东半球'),(160,'东西分界'),(161,'西半球'),(-180,'西半球'),(180,'西半球')]:
        set_input(page,'lon',lon)
        assert expected in page.locator('dl').inner_text()
    for lat in [-90,90]:
        set_input(page,'lat',lat)
        assert page.locator('.plot .highlight').count()==0
        assert '汇聚' in page.locator('.legend').inner_text()
    route(page,'lab/spin')
    for lon,expected in [(180,'次日 0:00'),(-180,'0:00')]:
        set_input(page,'lon',lon)
        assert page.locator('dd').first.inner_text()==expected
        assert '法定日期' in page.locator('.note').inner_text()
    print('Longitude edges, pole rendering and signed day offsets passed')

if __name__=='__main__':
    with environment() as page:
        page.set_viewport_size({'width':320,'height':780})
        boundary(page)
        exams(page)
        revisit(page)
        stages(page)
