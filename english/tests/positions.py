"""Recount the English positions with the r5 prompt and context rule."""
from collections import defaultdict
from pathlib import Path
import json
import re
import unicodedata

def positions(bank):
    for u in bank:
        for q in [u['diagnosis'],*u['levels'],*u['exam'],*u['drill']]:
            yield q['id'],q['prompt'],''
        s=u['scene']
        for n,q in enumerate([s['fact'],s['gap'],s['pair'],*s['turns']],1):
            yield f"{u['id']}-W{n}",q.get('prompt') or q.get('ask') or q['hint'],s['title']
        for lesson in u['lessons']:
            key=lesson['id']+'-R'
            r=lesson['rehearsal']
            yield key+'1','先读整句。'+r['word']+' 在这里怎么读？',r['text']+' · '+r['other']
            yield key+'2','如果想'+r['prompt']+'，试着点出最想突出的词，再读整句。',r['text']
            yield key+'3',r['blank'],''
            yield key+'4','按原句大小写和标点排好词块，连成一句读出来。',' / '.join(sorted(r['chunks']))
            yield key+'5',r['cue'],r['frame']

def normalize(value):
    return re.sub(r'[，、,。！？!?；;：:“”‘’「」"\s]', '', unicodedata.normalize('NFKC',value).lower())

def recount(tasks):
    groups=defaultdict(list)
    for key,prompt,context in tasks:
        groups[normalize(prompt),normalize(context)].append(key)
    return sorted(sorted(v) for v in groups.values() if len(v)>1)

if __name__=='__main__':
    source=(Path(__file__).resolve().parents[1]/'course.js').read_text()
    bank=json.loads(source.split('window.ENGLISH = ',1)[1].strip().removesuffix(';'))
    tasks=list(positions(bank))
    assert len(tasks)==len({k for k,*_ in tasks})==2156
    hits=recount(tasks)
    assert not hits,hits
    assert sum(k.endswith('-R3') for k,*_ in tasks)==245
    items={q['id']:q['options'][q['answer']] for u in bank for q in u['levels']}
    items.update({l['id']+'-R3':l['rehearsal']['fill'] for u in bank for l in u['lessons']})
    expected={'B08-L1':'join','EN036-R3':'us','B38-L2':'the box is','EN187-R3':'whether'}
    for k,v in expected.items():
        assert items[k]==v,k
    print('PASS 2156 unique English prompt/context pairs and four distinct keyed responses')
