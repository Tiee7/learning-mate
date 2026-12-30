"""Exercise the in-page numeric marking and the three synthesis labs without network assets."""


def run_workshop(page, base):
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.set_default_timeout(4500)
    page.goto(base)
    page.wait_for_selector("#model .plab")
    page.locator("#transfer").click()
    page.wait_for_selector("#work-score")
    for width in [320, 390, 881, 1091, 1360]:
        page.set_viewport_size({"width": width, "height": 810})
        problems = page.evaluate("""async width=>{
          const {chapterProblems,expected}=await import('./applied.js');
          const {scenarios}=await import('./transfer.js');
          const {link}=await import('./training.js');
          const failures=[];
          async function visit(hash) {
            if(location.hash!==hash) await new Promise(resolve=>{
              window.addEventListener('hashchange',resolve,{once:true});
              location.hash=hash;
            });
            await new Promise(resolve=>requestAnimationFrame(resolve));
          }
          function dimensions(target){
            if(document.documentElement.scrollWidth>innerWidth+1) failures.push([location.hash,width,'overflow']);
            const box=document.querySelector(target);
            for (const el of box.querySelectorAll('button,select,input,svg')){
              const r=el.getBoundingClientRect();
              if (r.width && (r.left< -1||r.right>innerWidth+1)) failures.push([location.hash,width,'clipping',el.outerHTML.slice(0,70)]);
            }
            if (/NaN|Infinity|undefined/.test(box.innerHTML)) failures.push([location.hash,width,'non-finite']);
            for(const el of box.querySelectorAll('svg text')){
              const node=el.getBBox();
              if(node.x< -1||node.x+node.width>337) failures.push([location.hash,'axis',el.textContent]);
            }
          }
          for(const q of chapterProblems){
            await visit(link(q.source,'exam'));
            const form=document.querySelector('#applied form');
            const unit=form.querySelector('select'),field=form.querySelector('input');
            const response=document.querySelector('#applied .work-reply');
            for(const index of [2,1,0]){
              unit.selectedIndex=index;
              unit.dispatchEvent(new Event('change',{bubbles:true}));
              const value=expected(q,index);
              field.value=value||'1';
              form.requestSubmit();
              if(response.dataset.tag!==(value?'ok':'dimension')) failures.push([q.key,index,response.textContent]);
              dimensions('.work-chapter');
            }
          }
          for(const s of scenarios){
            await visit(link(s.source,s.key));
            for(const c of s.controls){
              for(const v of c.values?[0,1,2]:[c.max,c.min,c.initial]){
                const control=document.querySelector('#work-desk [name="'+c.key+'"]');
                control.value=v;
                control.dispatchEvent(new Event('input',{bubbles:true}));
                dimensions('#project');
              }
            }
          }
          return failures;
        }""",width)
        assert not problems, problems
    print('23 numeric tests and 3 synthesis labs across 5 widths passed.',flush=True)

    page.set_viewport_size({"width": 320,"height": 730})
    page.goto(base+'#EPP073/exam')
    page.wait_for_selector('[data-work=D17]')
    form=page.locator('#applied')
    for value,tag in [('','empty'),('9.380','precision'),('40','method'),('9.37','round')]:
        form.locator('input').fill(value)
        form.locator('button').click()
        assert form.locator('.work-reply').get_attribute('data-tag')==tag
        if tag in ('empty','precision'):
            assert page.locator('#errors').inner_text()=='错题本 0'
    page.reload()
    page.locator('#errors').click()
    page.locator('[data-redo=D17]').click()
    page.wait_for_selector('#applied:focus')
    form.locator('input').fill('９。３８')
    form.locator('input').press('Enter')
    assert form.locator('.work-reply').get_attribute('data-state')=='good'
    assert page.locator('#errors').inner_text()=='错题本 0'

    def slide(name,value):
        page.locator(f'#work-desk [name="{name}"]').evaluate("""(input,value)=>{
            input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));
        }""",value)
    for name,route,nums,control in [
        ('heat','EPP077/heat',['12.0','4.1'],'mode'),
        ('water','EPP095/water',['480','64.000'],'motor'),
        ('light','EPP092/light',['0.667','0.054'],'panel')]:
        page.goto(base+'#'+route)
        page.wait_for_selector(f'[data-work="{name}1"]')
        for i in [1,4]:
            box=page.locator(f'[data-work="{name}{i}"]')
            for option in [2,1,0]:
                box.locator(f'[data-choice="{option}"]').click()
                assert box.locator('.work-reply').get_attribute('data-state')==('retry' if option else 'good')
        for i,value in enumerate(nums,2):
            box=page.locator(f'[data-work="{name}{i}"]')
            for trial in ('0',value):
                box.locator('input').fill(trial)
                box.locator('button').click()
                assert box.locator('.work-reply').get_attribute('data-state')==('retry' if trial=='0' else 'good')
        assert '4/5' in page.locator('#work-score').inner_text()
        page.locator('[data-jump=work-desk]').last.click()
        slide('time',0)
        page.locator('[data-step]').click()
        assert int(page.locator('[name=time]').input_value())>0
        slide('time',0)
        page.locator('[data-play]').click()
        page.wait_for_function("Number(document.querySelector('[name=time]').value)>0")
        page.locator('[data-play]').click()
        paused=page.locator('[name=time]').input_value()
        page.wait_for_timeout(250)
        assert page.locator('[name=time]').input_value()==paused
        page.locator('[data-reset]').click()
        page.locator('[data-log]').click()
        assert '已记录' in page.locator('.work-log').inner_text()
        select=page.locator(f'[name="{control}"]')
        select.select_option('0' if control=='motor' else '2')
        page.locator('[data-check]').click()
        assert page.locator('.work-design .work-reply').get_attribute('data-state')=='retry'
        select.select_option('1')
        if control=='motor':
            slide('time',64)
        page.locator('[data-check]').click()
        assert page.locator('.work-design .work-reply').get_attribute('data-state')=='good'
        page.reload()
        page.wait_for_selector('#work-score')
        assert '5/5' in page.locator('#work-score').inner_text()
        assert '已记录' not in page.locator('.work-log').inner_text()
        assert page.locator('#errors').inner_text()=='错题本 0'
    page.evaluate("""async()=>{
      const {readState,storageKey,extras}=await import('./training.js');
      const state=readState(localStorage.getItem(storageKey));
      if(extras.some(q=>!state.answers[q.key].correct)) throw Error('unsaved extension');
      if(state.answers.D17.errors!==7) throw Error('format-only feedback affected grade');
    }""")
    for lesson,key in [(10,'t'),(11,'q'),(12,'t')]:
        page.goto(base+f'#EPP{lesson:03}')
        page.wait_for_function("id=>document.querySelector('.line')?.textContent.includes(id)",arg=f'EPP{lesson:03}')
        selector=f'#model [name={key}]'
        value=page.locator(selector).input_value()
        page.locator('[data-action=scan]').click()
        page.wait_for_function("([sel,v])=>document.querySelector(sel).value!==v",arg=[selector,value])
        page.locator('[data-action=scan]').click()
    for width in (320, 1360):
        page.set_viewport_size({'width':width,'height':810})
        count=page.evaluate("""async()=>{
          const {lessons}=await import('./course.js');
          const {reportFor}=await import('./practical.js');
          let count=0;
          for(const l of lessons.filter(l=>reportFor(l).length)){
            await new Promise(resolve=>{
              window.addEventListener('hashchange',resolve,{once:true});
              location.hash='#'+l.code+'/notes';
            });
            const block=document.querySelector('.work-evidence');
            if(!block?.textContent.includes(reportFor(l)[0])) throw Error('missing lab '+l.code);
            block.querySelector('summary').click();
            if(!block.querySelector('details').open||document.documentElement.scrollWidth>innerWidth+1) throw Error('lab notes '+l.code);
            count++;
          }
          return count;
        }""")
        assert count==23
    print('23 lesson links for 21 practical prompts at 320 and 1360 px passed.',flush=True)
    assert not errors, errors
    page.close()
    print('All 38 additional tasks, retry flow, animations, reset and saved results passed.',flush=True)
