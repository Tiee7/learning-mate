"""Compare frozen R9 to nine mrcloud trees. Hash only the 16 incremental MP4s."""
import csv, hashlib, io, json, re, subprocess, sys
from collections import Counter
from pathlib import Path

root = Path(__file__).resolve().parents[1]
archive = Path(sys.argv[1]).resolve()
baseline = '59a606f78f1089d4c09b28e3371900e25ff25ae4'
pins = json.loads((root/'data/archives.json').read_text())
old = json.loads(subprocess.check_output(['git','-C',root,'show',baseline+':study/data/films.json']))
assert len(old)==102 and sum('file' in f for f in old)==64
rows = {}
def git(*args):
    return subprocess.check_output(['git','-C',archive,*args])
def tree(h,s):
    return {k.split('\t')[1]:k.split('\t')[0].split()[-1] for k in git('ls-tree','-r',h,s).decode().splitlines()}
def read(path):
    return git('show',pins[path.split('/')[0]]+':'+path)
def table(path):
    return list(csv.DictReader(io.StringIO(read(path).decode('utf-8-sig'))))
def add(s,code,version,proof,source,digest,ms,size,*,file=None,scope='lesson',**extra):
    f=dict(subject=s,id=code,version=version,sha=pins[s],scope=scope,proof=proof,source=source,
           bytes=size,digest=digest,durationMs=ms,verification='hash' if file else 'ledger',**extra)
    assert proof in trees[s] and source in trees[s]
    if file:
        data=read(file)
        assert len(data)==size and hashlib.sha256(data).hexdigest()==digest,file
        f['file']=file
    if (s,code) in rows:
        assert code in ('EPB019','EPB020','EN013')
        assert all(rows[s,code][k]==f[k] for k in ['digest','durationMs','bytes'])
    rows[s,code]=f

trees={s:tree(h,s) for s,h in pins.items()}
prior={(f['subject'],f['sha']) for f in old}
original={(s,h):tree(h,s) for s,h in prior}
for f in old:
    s=f['subject']
    for k in ('source','proof','file'):
        if k not in f: continue
        path=f[k]
        if path=='physics/episodes/grade8a-v2/README.md' and k=='proof':
            assert path in trees[s]
        else:
            assert trees[s][path]==original[s,f['sha']][path],path
    rows[s,f['id']]=dict(f,sha=pins[s],verification='prior-decode' if 'file' in f else 'ledger')

for s,ed in [('chinese','grade7a-b03-v1'),('english','B03-v1.1'),('biology','grade7b-b02v3')]:
    base=f'{s}/episodes/{ed}/'
    source=base+'manifest.json'
    delivered=json.loads(read(source))['delivered']
    tests=table(base+'validation.csv')
    assert len(delivered)==len(tests)==5
    for x in delivered:
        code=x['id']
        [t]=[t for t in tests if t.get('id',t.get('课号')) in (code,code[-3:])]
        if s=='english':
            assert t['mp4_byte_match']==t['srt_byte_match']=='True' and t['bgm']=='False'
        else:
            assert x['video_sha256']==t['MP4_SHA256'] and int(t['时长ms'])==x['duration_ms']
        add(s,code,ed+' · '+x['origin'],base+'README.md',source,x['video_sha256'],x['duration_ms'],x['bytes'])

base='physics/episodes/grade8a-v2/'
source=base+'B04-v2.csv'
for x in table(source):
    add('physics','EPP0'+x['ep'][2:],'B04 v2',base+'B04-v2.md',source,x['mp4_sha256'],
        round(float(x['video_seconds'])*1000),int(x['mp4_bytes']),file=base+x['file'],alias=x['ep'])
base='chemistry/episodes/grade9a-r02-v2/'
source=base+'validation.csv'
for x in table(source):
    a=x['id']
    code={'A06':'2.2','A07':'2.3','A08':'A08','A09':'3.1','A10':'3.2'}[a]
    add('chemistry',code,'R02 v2',base+'README.md',source,x['sha256'],round(float(x['seconds'])*1000),
        int(x['bytes']),file=base+'EPC0'+a[1:]+'-v2/'+a+'_v2.mp4',scope='activity' if a=='A08' else 'section',
        alias=a,title=x['title'])
source='civics/remotion/B03-v2/verified.json'
[x]=json.loads(read(source))
assert x['id']=='CIVICS-EPC014'
base='civics/episodes/CIVICS-EPC014/'
add('civics','EPC014','B03 · v1.0',base+'acceptance-v1.0.md',source,x['video_sha256'],
    round(x['video_seconds']*1000),x['video_bytes'],file=base+'CIVICS-EPC014-v1.0.mp4')
for v in ['v1','v2']:
    base='history/seven-lower/H02-'+v+'/'
    proof=base+'README.md'
    source=base+'SHA256SUMS'
    lines=read(proof).decode().splitlines()
    for row in read(source).decode().splitlines():
        if not row.endswith('.mp4'): continue
        digest,path=row.split()
        [line]=[t for t in lines if path in t]
        m,sec=re.search(r'(\d+):(\d\d\.\d{3})',line).groups()
        add('history',Path(path).stem.split('-')[0],'H02 '+v,proof,source,digest,
            int(m)*60000+round(float(sec)*1000),int(git('cat-file','-s',pins['history']+':'+base+path)),file=base+path)
films=sorted(rows.values(),key=lambda f:(list(pins).index(f['subject']),f.get('alias',f['id'])))
assert len(films)==len(set(f['digest'] for f in films))==130
assert Counter(f['subject'] for f in films)==dict(zip(pins,[15,20,15,20,10,20,5,10,15]))
assert Counter(f['verification'] for f in films)=={'prior-decode':64,'hash':16,'ledger':50}
assert Counter(f['scope'] for f in films)=={'lesson':115,'crosswalk':5,'section':8,'intro':1,'activity':1}
target=root/'data/films.json'
if '--write' in sys.argv:
    target.write_text(json.dumps(films,ensure_ascii=False,separators=(',',':'))+'\n')
assert json.loads(target.read_text())==films
print('130 unique digests. 102 inherited, 16 MP4 bytes + SHA-256, 12 additional ledger rows. No new decode.')
