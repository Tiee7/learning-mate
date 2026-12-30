"""Offline checks. Optional --catalogs DIR compares the five original PEP index pages."""
from collections import Counter
from pathlib import Path
import argparse
import hashlib
import html
import json
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import build

# SHA-256 of newline-joined, HTML-unescaped display titles in publisher order.
CATALOGS = {
    '7s':'31aa3a8311c390adcab237af9aa80671251b1b728afd07b11721740b30477aac',
    '7x':'22c7c6949b6ceb436ebc3b38ad75b163c7ff8ae3e3b75a23f7b5eb61b81ae9ed',
    '8s':'c7a471b73abf9f8f5525a1e4b98c804d8eaa3fc50f709b91f6e5cd311b0ae76b',
    '8x':'a96e9ed28f302cf5180adbd47005681b5691c092772159df4a1bdc6084e4b820',
    '9s':'0640cf77b0dff8a9d71da576e902987014a240f78ee4332b3175352d9cd46677'
}

def verify(catalog_dir=None):
    js = (ROOT/'course.js').read_text()
    units = json.loads(js.split('window.ENGLISH = ',1)[1].removesuffix(';\n'))
    assert units == build.compile_course()
    assert Counter(u['book'] for u in units) == dict(zip(build.BOOKS,[10,8,8,8,8,7]))
    for book, course in build.BOOKS.items():
        if course not in CATALOGS:
            continue
        labels = [u['unit']+' '+u['title'] for u in units if u['book']==book]
        if catalog_dir:
            page=(catalog_dir/f'{course}.html').read_text()
            titles=re.findall(r'<span>((?:Starter )?Unit [0-9] .+?)</span>',page)
            assert labels==list(map(html.unescape,titles)), (course, titles, labels)
        assert hashlib.sha256('\n'.join(labels).encode()).hexdigest()==CATALOGS[course], course
    print('PASS 42 titles in publisher order', 'from supplied HTML' if catalog_dir else 'against recorded digests')
    for path, content in build.outputs(units):
        assert path.read_text()==content, path
    lessons=[l for u in units for l in u['lessons']]
    questions=[]
    assert len(lessons)==245
    assert len({l['ask'] for l in lessons})==245
    for n,l in enumerate(lessons,1):
        assert l['id']==build.eid(n)
        assert all(t<l['id'] and t in {v['id'] for v in lessons} for t in l['requires'])
        assert l['next']==(lessons[n]['ask'] if n<245 else '')
        assert l['ask'].endswith(('？','?'))
        assert all(l[k].strip() for k in ('focus','example','point','title'))
    for n,u in enumerate(units,1):
        assert u['id']==f'B{n:02}' and u['pending']==(n>42)
        assert len(u['lessons'])==len(u['levels'])==5 and len(u['exam'])==3
        assert 3<=len(u['demo'])<=7 and all(x.strip() for x in u['demo'])
        assert all(u[k].strip() for k in ('task','listen','sound','speak','prereq','demoNote'))
        qs=[u['diagnosis'],*u['levels'],*u['exam']]
        questions.extend(qs)
        for q in qs:
            assert len(set(q['options']))==len(q['options'])==2 and q['answer'] in (0,1)
            assert all(q[k].strip() for k in ('prompt','why','trap')) and q['why']!=q['trap']
        brief=(ROOT/'briefs'/f"{u['id']}.md").read_text()
        assert '@oral-script-anti-hedge' in brief and 'Gemini TTS' in brief
        assert ('候选待核，禁止提交正式配音' in brief)==u['pending']
        assert brief.count('## EN')==5 and u['title'] in brief
        for l,q in zip(u['lessons'],u['levels']):
            assert l['ask'] in brief and l['next'] in brief and l['title'] in brief, l['id']
            if n>1:
                assert q['prompt'].replace('\n',' / ') in brief
                assert '答案 “'+q['options'][q['answer']]+'”' in brief
    assert len(set(q['id'] for q in questions))==len(questions)==441
    assert len(set(q['prompt'] for q in questions))==441
    typed = [q for u in units for q in u['drill']]
    assert len({q['id'] for q in typed})==len(typed)==245
    assert len({q['prompt'] for q in typed+questions})==686
    assert all(len(u['drill'])==5 for u in units)
    for q in typed:
        assert q['prompt'].count('___')==1 and len(set(q['accept']))==len(q['accept']),q
        assert all(any(ch.isalnum() for ch in a) for a in q['accept']), q
        assert q['hint'].strip()!=q['why'].strip()
    print('PASS 49 groups of 5 typed transformations, 245 unique prompts')
    print('PASS 49 batches, 245 opening questions,',sum(len(x['requires']) for x in lessons),
          'prerequisites, 244 previews, 441 unique questions and all handoff packets')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--catalogs',type=Path)
    verify(parser.parse_args().catalogs)
