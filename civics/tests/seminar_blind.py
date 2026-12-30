"""Export question-only version of the seminar or compare recorded readings."""
from argparse import ArgumentParser
from hashlib import sha256
from itertools import permutations
import json
from pathlib import Path
from random import Random

root = Path(__file__).resolve().parents[1]
cases = json.loads((root / 'seminar/cases.json').read_text(encoding='utf-8'))
rng = Random(324142)
questions, expected = [], {}
for c in cases:
    order = rng.sample(range(4), 4)
    routes = rng.sample(c['routes'], 3)
    item = dict(n=c['n'], 材料甲乙丙=c['materials'], 判断=[r[0] for r in c['claims']],
                最少材料=c['proof'][0], 可行做法=[r[0] for r in routes], 任务=c['mission'],
                排序=[c['steps'][n] for n in order], 迁移=c['change'])
    questions.append(item)
    valid = []
    for seq in permutations('1234'):
        original = [str(order[int(v)-1]+1) for v in seq]
        if all(original.index(a)<original.index(b) for a,b in c['edges']):
            valid.append(''.join(seq))
    expected[str(c['n'])] = ' '.join([''.join(v for _,v,_ in c['claims']), c['proof'][1],
        ''.join(str(i) for i,(_,v,_) in enumerate(routes, 1) if v=='可'), '/'.join(valid)])

content = '\n'.join(json.dumps(q, ensure_ascii=False) for q in questions) + '\n'
parser = ArgumentParser()
parser.add_argument('--replay', action='store_true')
args = parser.parse_args()
if not args.replay:
    print(content, end='')
else:
    record = json.loads((root / 'tests/seminar-review.json').read_text(encoding='utf-8'))
    assert record['sha256'] == sha256(content.encode()).hexdigest(), 'Recheck changed questions'
    assert sorted(expected)==sorted(record['answers'])
    issues = [n for n,ans in expected.items() if ans!=record['answers'][n]]
    assert not issues, 'Review unresolved cases ' + ', '.join(issues)
    print(len(expected), 'recorded readings agree with current keys and all accepted orders')
