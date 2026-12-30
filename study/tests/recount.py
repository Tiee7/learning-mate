"""Recount the searchable exercise positions without the JS builder or its statistics routines."""
from collections import Counter, defaultdict
import json, re, unicodedata
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def load(path):
    return json.loads((ROOT/path).read_text())
def normalize(value):
    return re.sub('[，、,。！？!?；;：:“”‘’「」"\\s]', '', unicodedata.normalize('NFKC',value).lower())
def signature(t):
    return (normalize(t['prompt']),normalize(t.get('context','')))
def run():
    indexes=load('data/index.json')
    locks=load('lock.json')
    duplicate_map={r['id']:r for r in load('data/duplicates.json')}
    assert len(indexes)==len(locks)==9
    total=Counter()
    overlay=load('data/review.json')
    whole_count=0
    expected_pairs=[]
    affected=[]
    gaps=[]
    refs=set()
    for lesson in load('../biology/lessons.json'):
        for point in lesson['points']:refs.update(point['ref'].split())
    assert refs==set(overlay['sections']) and len(refs)==64
    for row in indexes:
        sub=row['id']
        data=load('data/'+sub+'.json')
        assert data['sha']==row['sha']==locks[sub]['sha']==duplicate_map[sub]['sha']
        unique=defaultdict(list)
        groups=defaultdict(list)
        items=data['tasks']
        lessons={l['id'] for l in data['lessons']}
        assert len(lessons)==len(data['lessons']) and not any(l['kind']=='draft' for l in data['lessons'])
        units={g['id'] for g in data['groups'] if g['kind']!='topic'}
        exams=[t for t in items if t['kind']=='exam']
        assert units=={t['owner'] for t in exams}
        for t in items:
            unique[signature(t)].append(t['key'])
            if t['kind']=='level':groups[t['owner'],t.get('track')].append(t)
        assert all(sorted(t['level'] for t in track)==[1,2,3,4,5] and len({signature(t) for t in track})==5 for track in groups.values())
        assert [keys for keys in unique.values() if len(keys)>1]==duplicate_map[sub]['repeated']
        local={owner for owner,_ in groups if owner in lessons}
        assert local==lessons
        clean={k for (k,_),track in groups.items() if k in local and all(len(unique[signature(t)])==1 for t in track)}
        shared=[k for k,_ in groups if k not in local]
        held=[l for l in data['lessons'] if l['hold']]
        assert all(l['book']=='九下' or sub=='biology' for l in held)
        counts=dict(lessons=len(lessons),holds=len(held),raw=len(items),stems=len({p for p,c in unique}),
                    items=len(unique),exclusive=len(clean),local=len(local),localSets=len(groups)-len(shared),
                    shared=len(shared),sharedOwners=len(set(shared)),exams=len(units),examItems=len({signature(t) for t in exams}))
        assert overlay['pins'][sub]==row['sha']
        assert all(overlay['focus'][sub+'/'+k] for k in lessons)
        expected_pairs.extend((sub,keys[0],k) for keys in unique.values() for k in keys[1:])
        all_sets=set()
        for (owner,track),ts in groups.items():
            fingerprint=tuple(sorted(map(signature,ts)))
            assert fingerprint not in all_sets,(sub,owner,track)
            all_sets.add(fingerprint)
            whole_count+=1
            hits=[t['key'] for t in ts if len(unique[signature(t)])>1]
            if hits:affected.append((sub,owner+'/'+(track or 'base'),hits))
        gaps.extend(sub+'/'+k for k in local-clean)
        for name,num in counts.items():assert row[name]==num,(sub,name,row[name],num)
        print(sub,counts,'no fully unique track',sorted(local-clean))
        total.update(counts)
    print('Verified totals',dict(total))
    assert expected_pairs==[(p['subject'],p['left'],p['right']) for p in overlay['pairs']]
    assert affected==[(x['subject'],x['key'],x['hits']) for x in overlay['sets']]
    assert sorted(gaps)==sorted(overlay['gaps'])
    assert (len(expected_pairs),whole_count,len(affected),len(gaps))==(77,1551,22,4)
    print('Verified 77 extra positions, 1551 sets, no five-item clones, 22 affected sets, 4 lessons with no clean set',sorted(gaps))
if __name__=='__main__':
    if not __debug__:raise SystemExit('Assertions required')
    run()
