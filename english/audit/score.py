"""Compare independent blind responses against the exact pre-audit revision."""
import json
from pathlib import Path
import re
import subprocess

BASE='fea1571aa08b32a912b2038c2a4f84a4e5627b7d'
here=Path(__file__).resolve().parent


def get_bank():
    js=subprocess.check_output(['git','show',BASE+':english/course.js'],cwd=here,text=True)
    return json.loads(js.split('window.ENGLISH = ',1)[1].strip().removesuffix(';'))


def score():
    units=get_bank()
    rows=(here/'initial-blind.psv').read_text().strip().splitlines()
    assert len(units)==len(rows)==49
    for g in '七八九':
        choice_errors=[]
        drill_errors=[]
        count=0
        keys=''
        for unit,line in zip(units,rows):
            if unit['book'][0]!=g:
                continue
            count+=1
            batch,letters,*fills=line.split('|')
            assert batch==unit['id'] and len(fills)==5 and re.fullmatch('[AB]{9}',letters)
            for q,letter in zip([unit['diagnosis'],*unit['levels'],*unit['exam']],letters):
                keys+='AB'[q['answer']]
                if letter!=keys[-1]:
                    choice_errors.append(q['id'])
            for q,s in zip(unit['drill'],fills):
                if s.casefold() not in [a.casefold() for a in q['accept']]:
                    drill_errors.append(q['id'])
        print(g,count*9-len(choice_errors),'/',count*9,'choices',count*5-len(drill_errors),'/',count*5,
              'typed','A',keys.count('A'),'B',keys.count('B'),'disagreements',choice_errors+drill_errors)


def compare_revision():
    baseline=get_bank()
    current=json.loads((here.parent/'course.js').read_text().split('window.ENGLISH = ',1)[1].strip().removesuffix(';'))
    assert len(baseline)==len(current)==49
    changed=[]
    for old,new in zip(baseline,current):
        assert old['id']==new['id']
        def questions(u):
            return [u['diagnosis'],*u['levels'],*u['exam']]
        for a,b in zip(questions(old),questions(new)):
            assert (a['id'],a['answer'])==(b['id'],b['answer'])
            if any(a[k]!=b[k] for k in a):
                changed.append(a['id'])
        for a,b in zip(old['drill'],new['drill']):
            assert a['id']==b['id']
            if a!=b:
                changed.append(a['id'])
    print('PASS 441 stable question IDs and canonical choices. Edited exercises:',len(changed))
    print(', '.join(changed))


if __name__=='__main__':
    score()
    compare_revision()
