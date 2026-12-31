"""Reconcile fixed, reviewed mrcloud records. Read bytes only for archived MP4s, never private media."""
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess as sp,sys,csv,json,hashlib,io,re
from functools import lru_cache
root=Path(__file__).resolve().parents[1]
repo=Path(sys.argv[1])
# Historical decoder must never overwrite a later catalogue.
frozen=sp.check_output(['git','-C',root,'show','59a606f78f1089d4c09b28e3371900e25ff25ae4:study/data/films.json']).decode()
pins=dict(chinese='73349cc84ed9cfa4d8a74977f4622cd6ba9cb3cb',english='ba7432dcf8aabe598c7ce1d121f5e2abea8eaff5',
          biology='02b020202e6ef8edc3f1b1517d93d73b979b77bf',mathematics='700e29453a4d2214268ec8a451604732936315fc',
          geography='60b09065286220d16f701bc8118990b0b4d33137',
          physics='3bdec8ac56a98d5886fcd35a958695ed5de37537',chemistry='322bd5093abd1807d46908c184a49a41c8551143',
          history='24fe1c640377aaee5a88c9481094f6d8cae622d2',civics='977b7760c9df0c93f0debe9240f5491701cccef6')
def get(path):
    return sp.check_output(['git','-C',str(repo),'show',pins[path.split('/')[0]]+':'+path])
@lru_cache(None)
def read(path):return get(path).decode('utf-8-sig')
def csvrows(path):return list(csv.DictReader(io.StringIO(read(path))))
def checksum(data):return hashlib.sha256(data).hexdigest()
items=[]
def add(sub,lesson,ver,proof,source,size,digest,ms,path='',frames=None,alias='',scope='lesson',audio=None):
    assert int(size)>0 and int(ms)>0 and re.fullmatch('[a-f0-9]{64}',digest)
    assert read(proof) and read(source)
    row=dict(subject=sub,id=lesson,version=ver,sha=pins[sub],scope=scope,
             proof=proof,source=source,bytes=int(size),digest=digest,durationMs=int(ms))
    if alias:row['alias']=alias
    if path:
        data=get(path)
        assert checksum(data)==digest and len(data)==int(size),path
        with TemporaryDirectory() as d:
            f=Path(d)/'check.mp4'
            f.write_bytes(data)
            v,a=json.loads(sp.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(f)]))['streams']
            assert v['codec_name']=='h264' and a['codec_name']=='aac'
            assert not frames or int(v['nb_frames'])==int(frames),path
            assert abs(float(v['duration'])-int(ms)/1000)<.08,path
            tail=float(v['duration'])-float(a['duration'])
            if audio is not None:
                # The physics and chemistry exports hold a final board for half a second.
                assert abs(float(a['duration'])-float(audio))<.025 and abs(tail-.5)<1/15,path
                row['tailMs']=round(tail*1000)
            else:assert abs(tail)<.16,path
            sp.run(['ffmpeg','-nostdin','-threads','2','-v','error','-xerror','-i',str(f),'-map','0:v:0','-map','0:a:0','-f','null','-'],check=True)
            row['file']=path
            print(sub,lesson,'decoded',v['width'],v['height'],v['nb_frames'],digest,flush=True)
    else:print(sub,lesson,'ledger only',digest,flush=True)
    items.append(row)
def ledgers():
    assert __debug__
    for sub,ed,n in [('chinese','grade7a-v4',5),('chinese','grade7a-b02-v3',5),('english','B01-v1.1',5),('english','B02-v1.1',5),('english','B03-v1.0',1),('biology','grade7a-v5',15),('biology','grade7b-b02v2',2)]:
        base=f'{sub}/episodes/{ed}/'
        source=base+'manifest.json'
        doc=json.loads(read(source))
        rows=csvrows(base+'validation.csv')
        assert len(rows)==len(doc['delivered'])==n and not doc.get('bgm')
        for x in doc['delivered']:
            name=x['id']
            proof=base+'README.md'
            if sub=='english':
                r=next(r for r in rows if r['id']==name)
                assert r['bgm']=='False' and r['mp4_byte_match']==r['srt_byte_match']=='True'
                if ed=='B03-v1.0':
                    assert name=='EN013' and doc['withheld']==['EN011','EN012','EN014','EN015']
                    assert x['video_and_caption_download_verified'] and not x['bgm'] and not doc['next_batch_open']
                if ed=='B01-v1.1' and name!='EN005':proof='english/episodes/B01-v1.0/README.md'
            else:
                r=next(r for r in rows if r['课号'] in [name,name[-3:]])
                assert r['MP4_SHA256']==x['video_sha256'] and int(r['时长ms'])==x['duration_ms']
                if ed=='grade7a-b02-v3':
                    assert x['private_drive_verified'] and r['云端字节比对']=='一致'
                    if name!='EPC010':
                        prior='chinese/episodes/grade7a-b02-v2/'
                        old=next(t for t in json.loads(read(prior+'manifest.json'))['delivered'] if t['id']==name)
                        assert all(old[a]==x[a] for a in ('bytes','video_sha256','duration_ms','origin'))
                        proof=prior+'README.md'
                    else:assert x['origin']=='v3' and '完整复听 EPC010' in read(proof)
                if ed=='grade7b-b02v2':
                    assert doc['status']=='partial' and [h['id'] for h in doc['held']]==['EPB016','EPB017','EPB018']
                    assert all(h['status']=='audio_revision_required' for h in doc['held'])
                    assert name in ['EPB019','EPB020'] and '无配乐' in read(proof) and '听完四份新录音' in read(proof)
                    if name=='EPB020':
                        old=json.loads(read('biology/episodes/grade7b-b02/manifest.json'))['delivered'][0]
                        assert all(old[a]==x[a] for a in ('id','bytes','video_sha256','duration_ms'))
                        proof='biology/episodes/grade7b-b02/README.md'
                        assert '云端已核对' in read(proof)
                    else:assert x['duration_ms']==185895 and x['origin']=='B02v2'
                if ed=='grade7a-v5' and x['origin']!='v5':proof='biology/episodes/grade7a-v4/README.md'
            if (sub,name) in [('chinese','EPC009'),('english','EN008')]:
                previous='grade7a-b02-v1' if sub=='chinese' else 'B02-v1.0'
                old=json.loads(read(f'{sub}/episodes/{previous}/manifest.json'))['delivered'][0]
                assert all(old[a]==x[a] for a in ('id','bytes','video_sha256','duration_ms','origin'))
                proof=f'{sub}/episodes/{previous}/README.md'
            assert '听' in read(proof),proof
            add(sub,name,ed+' · '+x['origin'],proof,source,x['bytes'],x['video_sha256'],x['duration_ms'])
    assert len(items)==38 and len({row['digest'] for row in items})==38

def physics():
    base='physics/episodes/grade8a-v2/'
    for tail in ('','-EP04-v3'):
        source=base+'validation'+tail+'.csv'
        for x in csvrows(source):
            k='EPP0'+x['ep'][2:]
            add('physics',k,'v3' if tail else 'v2',base+'README.md',source,x['mp4_bytes'],x['mp4_sha256'],
                round(float(x['video_seconds'])*1000),base+x['file'],x['checked_frames'],x['ep'],audio=x['source_seconds'])
    source=base+'B02-v2.csv'
    checks=csvrows(base+'B02-checks.csv')
    assert len(checks)==22 and all(x['result']=='pass' for x in checks)
    proof=base+'B02-v2.md'
    assert '复听' in read(proof) and '5/5 通过' in read(proof)
    for x in csvrows(source):
        k='EPP0'+x['ep'][2:]
        assert int(x['resolved'])==sum(c['ep']==x['ep'] for c in checks)
        add('physics',k,'B02 v2',proof,source,x['mp4_bytes'],x['mp4_sha256'],
            round(float(x['video_seconds'])*1000),base+x['file'],x['checked_frames'],x['ep'],audio=x['source_seconds'])

    source=base+'B03-v2.csv'
    checks=csvrows(base+'B03-checks.csv')
    assert len(checks)==21 and all(x['result']=='pass' for x in checks)
    proof=base+'B03-v2.md'
    assert '复听' in read(proof) and '5/5 通过' in read(proof)
    for x in csvrows(source):
        k='EPP0'+x['ep'][2:]
        assert int(x['resolved'])==sum(c['ep']==x['ep'] for c in checks)
        add('physics',k,'B03 v2',proof,source,x['mp4_bytes'],x['mp4_sha256'],
            round(float(x['video_seconds'])*1000),base+x['file'],x['checked_frames'],x['ep'],audio=x['source_seconds'])

def geography():
    base='geography/region-r01-v2/'
    source=base+'audit.json'
    proof=base+'README.md'
    assert all(x in read(proof) for x in ['人教版','湘教','全程复听','没有重配或混入音乐'])
    sums={file:digest for digest,file in (line.split() for line in read(base+'SHA256SUMS').splitlines())}
    audit=json.loads(read(source))
    assert len(audit)==5
    for i,x in enumerate(audit,1):
        key=f'R01-{i:02}'
        assert x['file']==key+'-v2.1.mp4' and x['id']=='q70'+str(i)
        assert sums[x['file']]==x['sha']
        srt=x['file'].replace('.mp4','.srt')
        assert checksum(get(base+srt))==sums[srt]
        path=base+x['file']
        add('geography',key,'人教七下 R01 v2.1',proof,source,len(get(path)),x['sha'],
            round(float(x['vduration'])*1000),path,x['vframes'],scope='crosswalk')
        items[-1].update(title=x['lesson'],reference=x['scope'])

def chemistry_v4():
    base='chemistry/episodes/grade9a-r01-v4/'
    proof,source=base+'README.md',base+'validation.csv'
    assert '通过复听' in read(proof) and '无配乐' in read(proof)
    rows=csvrows(source)
    assert [x['id'] for x in rows]==['A01','A02','A03','A04','A05']
    for inherited in rows[:4]:
        row=next(r for r in items if r['subject']=='chemistry' and r['alias']==inherited['id'])
        assert row['digest']==inherited['mp4_sha256'] and row['bytes']==int(inherited['mp4_bytes'])
    x=rows[-1]
    path=base+'EPC005-v4/'
    check=json.loads(read(path+'checks.json'))
    assert check['mp4_sha256']==x['mp4_sha256'] and check['id']=='A05'
    assert '第二单元课题 1' in read(path+'brief.md')
    add('chemistry','2.1','R01 v4',proof,source,x['mp4_bytes'],x['mp4_sha256'],round(float(x['video_seconds'])*1000),
        path+'A05_v4.mp4',x['frames'],'A05','section',check['source_pcm_seconds'])

def late_files():
    base='mathematics/episodes/B04-v1/'
    source=base+'manifest.json'
    proof=base+'README.md'
    assert '完整复听' in read(proof) and '无背景音乐' in read(proof)
    data=json.loads(read(source))
    assert checksum(get(source))=='3d3b363929ca6c3da5b1268dba31a76c5ca4ddd422b58092e8a8ce26fe8841bc'
    assert {x['episode'] for x in data if x['cut']}=={'EPM017','EPM020'}
    for x in data:
        k=x['episode']
        add('mathematics',k,'B04 v1',proof,source,x['size'],x['sha256'],round(x['duration']*1000),
            f'mathematics/episodes/{k}/{k}-v1.mp4',x['frames'])
    source='civics/remotion/B03/verified.json'
    data=json.loads(read(source))
    assert sorted(x['id'][-3:] for x in data)==['011','012','013','015']
    assert '014 的分工结论待修' in read('civics/README.md')
    for x in data:
        k=x['id']
        proof=f'civics/episodes/{k}/acceptance-v1.0.md'
        assert all(t in read(proof) for t in ('全量复听','无配乐',x['video_sha256']))
        add('civics',k.split('-')[1],'B03 · v1.0',proof,source,x['video_bytes'],x['video_sha256'],
            round(x['video_seconds']*1000),f'civics/episodes/{k}/{k}-v1.0.mp4',x['frames'])

def run():
    ledgers()
    if '--ledgers' in sys.argv:
        assert items==[x for x in json.loads(frozen) if 'file' not in x]
        print('Verified all 38 private ledger rows. This mode does not re-decode MP4s.')
        return
    for version,pack in [('v2','B01'),('v1','B02'),('v1','B03')]:
        base=f'mathematics/episodes/{pack}-{version}/'
        source=base+'manifest.json'
        data=json.loads(read(source))
        if pack=='B03':
            assert '完整复听' in read(base+'README.md') and '无背景音乐' in read(base+'README.md')
            assert {x['episode'] for x in data if x['cut']}=={'EPM011','EPM012','EPM015'}
        assert data==json.loads((root.parent/f'mathematics/reviews/{pack}-{version}/manifest.json').read_text())
        for x in data:
            k=x['episode']
            add('mathematics',k,pack+' '+version,base+'README.md',source,x['size'],x['sha256'],round(x['duration']*1000),
                f'mathematics/episodes/{k}/{k}-{version}.mp4',x['frames'])
    for pack in ('B01','B01-v2','B02','B02-v2'):
        base=f'civics/remotion/{pack}/'
        source=base+'verified.json'
        for x in json.loads(read(source)):
            k=x['id']
            if pack=='B02-v2':
                assert k in ['CIVICS-EPC006','CIVICS-EPC009','CIVICS-EPC010']
                assert '全量复听' in read(base+'README.md') and '不混配乐' in read(base+'README.md')
                assert x['video_sha256'] in read(f'civics/episodes/{k}/acceptance-v1.0.md')
            add('civics',k.split('-')[1],pack+' · v1.0',base+'README.md',source,x['video_bytes'],x['video_sha256'],
                round(x['video_seconds']*1000),f'civics/episodes/{k}/{k}-v1.0.mp4',x['frames'])
    physics()
    base='chemistry/episodes/grade9a-r01-v2/'
    source=base+'validation.csv'
    for x in csvrows(source):
        k=x['id']
        path=base+'EPC0'+k[1:]+'-v2/'
        section={'A02':'1.1','A03':'1.2'}[k]
        assert '课题 '+section[-1] in read(path+'brief.md')
        add('chemistry',section,'R01 v2',base+'README.md',source,x['bytes'],x['sha256'],round(float(x['s'])*1000),
            path+k+'_v2.mp4',x['frames'],k,'section',json.loads(read(path+'checks.json'))['source_pcm_seconds'])
    base='chemistry/episodes/grade9a-r01-v3/'
    source=base+'validation.csv'
    assert '独立复听通过' in read(base+'README.md') and '无配乐' in read(base+'README.md')
    for x in csvrows(source):
        k=x['id']
        path=base+'EPC0'+k[1:]+'-v3/'
        code,scope,topic={'A01':('A01','intro','绪论'),'A04':('1.2-ops','section','课题 2')}[k]
        assert topic in read(path+'brief.md')
        check=json.loads(read(path+'checks.json'))
        assert check['mp4_sha256']==x['mp4_sha256'] and check['id']==k
        add('chemistry',code,'R01 v3',base+'README.md',source,x['mp4_bytes'],x['mp4_sha256'],round(float(x['video_seconds'])*1000),
            path+k+'_v3.mp4',x['frames'],k,scope,check['source_pcm_seconds'])
    chemistry_v4()
    base='history/seven-lower/H01-v3/'
    source=base+'SHA256SUMS'
    for line in read(source).splitlines():
        digest,file=line.split()
        if not file.endswith('.mp4'):continue
        k=Path(file).stem.split('-')[0]
        info=next(t for t in read(base+'README.md').splitlines() if file in t).split('|')
        m,s=info[2].strip().split(':')
        add('history',k,'H01 v3',base+'README.md',source,info[-2].strip(),digest,round((int(m)*60+float(s))*1000),base+file)
    base='history/seven-lower/H01-v4/'
    source=base+'SHA256SUMS'
    proof=base+'README.md'
    assert '独立听审' in read(proof) and '无背景音乐' in read(proof)
    added=[]
    for line in read(source).splitlines():
        digest,file=line.split()
        k=Path(file).stem.split('-')[0]
        info=next(t for t in read(proof).splitlines() if t.startswith('|'+k+'|')).split('|')
        assert file=='films/'+k+'-v4.mp4' and int(info[3])>0
        add('history',k,'H01 v4',proof,source,info[-2],digest,round(int(info[3])*1000/24),base+file,info[3])
        added.append(k)
    assert added==['7B01','7B05']
    geography()
    late_files()
    assert len(set(x['digest'] for x in items))==len(items)==102
    assert sum('file' in x for x in items)==64
    print('64 decoded MP4s, 38 ledger-only, 5 geography crosswalks, 4 chemistry by section only, one standalone introduction')
    output=json.dumps(items,ensure_ascii=False,separators=(',',':'))+'\n'
    assert frozen==output
if __name__=='__main__':run()
