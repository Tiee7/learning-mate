"""Reconcile fixed, reviewed mrcloud records. Read bytes only for archived MP4s, never private media."""
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess as sp,sys,csv,json,hashlib,io,re
from functools import lru_cache
root=Path(__file__).resolve().parents[1]
repo=Path(sys.argv[1])
pins=dict(chinese='b9008dc8f346ebaab4e5337fb4824a85e6c8b23a',english='48377995f6c1eb5e183f05de9da91d8990e8b802',
          biology='2be0547b2eb1deac6a22596adfd75b0403b2c5dc',mathematics='1b25aa6799a158001c46dd12b6b0b66da1b7dc2d',
          physics='3557c9d7ca75953681ffa3c55d007019e2ea8d01',chemistry='ade815737fbd1394fa7c945ec0c525e78e2fe59f',
          history='9b7c5739b1693d8b569a8b8ca3a91e20b2cbc127',civics='ab6a2a5ca222144d7b782cd99367d0618740bc46')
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
    for sub,ed,n in [('chinese','grade7a-v4',5),('chinese','grade7a-b02-v2',4),('english','B01-v1.1',5),('english','B02-v1.1',5),('biology','grade7a-v5',15),('biology','grade7b-b02',1)]:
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
                if ed=='B01-v1.1' and name!='EN005':proof='english/episodes/B01-v1.0/README.md'
            else:
                r=next(r for r in rows if r['课号'] in [name,name[-3:]])
                assert r['MP4_SHA256']==x['video_sha256'] and int(r['时长ms'])==x['duration_ms']
                if ed=='grade7a-b02-v2':
                    assert x['private_drive_verified'] and r['云端字节比对']=='一致'
                if ed=='grade7b-b02':assert name=='EPB020' and '无配乐' in read(proof) and '云端已核对' in read(proof)
                if ed=='grade7a-v5' and x['origin']!='v5':proof='biology/episodes/grade7a-v4/README.md'
            if (sub,name) in [('chinese','EPC009'),('english','EN008')]:
                previous='grade7a-b02-v1' if sub=='chinese' else 'B02-v1.0'
                old=json.loads(read(f'{sub}/episodes/{previous}/manifest.json'))['delivered'][0]
                assert all(old[a]==x[a] for a in ('id','bytes','video_sha256','duration_ms','origin'))
                proof=f'{sub}/episodes/{previous}/README.md'
            assert '听' in read(proof),proof
            add(sub,name,ed+' · '+x['origin'],proof,source,x['bytes'],x['video_sha256'],x['duration_ms'])
    assert len(items)==35 and len({row['digest'] for row in items})==35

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

def run():
    ledgers()
    if '--ledgers' in sys.argv:
        assert items==[x for x in json.loads((root/'data/films.json').read_text()) if 'file' not in x]
        print('Verified all 35 private ledger rows. This mode does not re-decode MP4s.')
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
    base='history/seven-lower/H01-v3/'
    source=base+'SHA256SUMS'
    for line in read(source).splitlines():
        digest,file=line.split()
        if not file.endswith('.mp4'):continue
        k=Path(file).stem.split('-')[0]
        info=next(t for t in read(base+'README.md').splitlines() if file in t).split('|')
        m,s=info[2].strip().split(':')
        add('history',k,'H01 v3',base+'README.md',source,info[-2].strip(),digest,round((int(m)*60+float(s))*1000),base+file)
    assert len(set(x['digest'] for x in items))==len(items)==77
    assert sum('file' in x for x in items)==42
    print('42 decoded MP4s, 35 ledger-only, 3 chemistry by section only, one standalone introduction')
    output=json.dumps(items,ensure_ascii=False,separators=(',',':'))+'\n'
    dst=root/'data/films.json'
    if '--write' in sys.argv:dst.write_text(output)
    else:assert dst.read_text()==output
if __name__=='__main__':run()
