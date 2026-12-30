"""Compare every indexed question against r5 and prove the origin of the two corrections."""
from pathlib import Path
import json,subprocess as sp
root=Path(__file__).resolve().parents[2]
def git(*args):
    return sp.check_output(['git',*args],cwd=root)
def read(path,rev=None):
    return json.loads(git('show',rev+':'+path) if rev else (root/path).read_bytes())
old='70fe5379497e598343ad003c97aab9a75ea1002a'
commits={'history':'674b1dec0170172bc0e16560e9a5755e17458fb4','english':'54052a7bea4ed1eb15c22bcf364675d269036916'}
updated={'history':{'8B03-2-B','8B05-2-B','8B08-2-B','9B18-1','9B18-1-B','9B19-1','9B19-1-B'},'english':{'EN036-R3','EN187-R3'}}
lock=read('study/lock.json')
assert __debug__ and len(lock)==9
old_pin=read('study/lock.json',old)
for name,pin in lock.items():
    sha=pin['sha']
    path='study/data/'+name+'.json'
    a,b=read(path,old),read(path)
    assert a['sha']==old_pin[name]['sha'] and b['sha']==sha and a['lessons']==b['lessons']
    if name in commits:
        git('merge-base','--is-ancestor',commits[name],sha)
        paths=['english/course.js','english/practice/oral.psv'] if name=='english' else ['history/exercises.js','history/connections.js','history/g8.js','history/g9.js']
        git('diff','--quiet',commits[name],sha,'--',*paths)
        print(name,'correction ancestor and native source match',commits[name],sha)
    for row,key in [('tasks','key'),('groups','id')]:
        first={q[key]:q for q in a[row]}
        second={q[key]:q for q in b[row]}
        assert len(first)==len(a[row]) and len(second)==len(b[row]) and first.keys()<=second.keys()
        changes={key for key in first if first[key]!=second[key]}
        additions=second.keys()-first.keys()
        assert changes==(updated.get(name,set()) if row=='tasks' else set())
        assert additions==(({'T28','T29'} if row=='tasks' else {'@T28','@T29'}) if name=='history' else set())
        print(name,row,'revised',sorted(changes),'added',sorted(additions))
print('All original lessons retained. Seven native and two integrated question revisions, two new topics. No other indexed task changes.')
