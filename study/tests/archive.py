"""Read-only verification of published ledger rows and archived math and civics video bytes."""
import csv, hashlib, json, re, subprocess, sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
CIVICS='40d79011649e4773b598d2b9ac9f230333056958'
MATH='ae1d0fb7450492cf966901b0fe9e022e02ff9437'
BIO='d435faeaf841a0599706d46fb01d766c619f8620'
def source(repo,ref,name):
    return subprocess.check_output(['git','-C',str(repo),'show',ref+':'+name])
def run(repo):
    rows=json.loads((ROOT/'civics/curriculum/B01-review.json').read_text())
    assert rows['revision']==CIVICS
    passed={'CIVICS-'+item['id'] for item in rows['episodes'] if item['status']=='pass'}
    records=json.loads(source(repo,CIVICS,'civics/remotion/B01/verified.json'))
    assert {r['id'] for r in records}==passed=={'CIVICS-EPC001','CIVICS-EPC003'}
    print('mrcloud',CIVICS)
    book='mathematics/episodes/B01-v2/'
    math=json.loads(source(repo,MATH,book+'manifest.json'))
    assert math==json.loads((ROOT/'mathematics/reviews/B01-v2/manifest.json').read_text())
    assert [m['episode'] for m in math]==['EPM00'+str(i) for i in range(1,6)]
    print('mrcloud',MATH)
    for r in records+math:
        if 'id' in r:
            name=r['id']
            prefix='civics/episodes/'+name+'/'
            sha=CIVICS
            version='v1.0'
        else:
            name=r['episode']
            prefix='mathematics/episodes/'+name+'/'
            sha=MATH
            version='v2'
            r=dict(**r,video_bytes=r['size'],video_sha256=r['sha256'],subtitles=r['captions'],video_seconds=r['duration'])
        data=source(repo,sha,prefix+name+'-'+version+'.mp4')
        digest=hashlib.sha256(data).hexdigest()
        assert len(data)==r['video_bytes'] and r['video_sha256']==digest
        if sha==CIVICS:
            assert digest in source(repo,CIVICS,prefix+'acceptance-v1.0.md').decode()
        else:
            assert digest in source(repo,MATH,book+'SHA256SUMS').decode()
        srt=source(repo,sha,prefix+'subtitles-'+version+'.srt').decode('utf-8-sig')
        cues=re.findall(r'(?m)^(\d+)\r?\n(\d+:\d+:\d+,\d+) --> (\d+:\d+:\d+,\d+)',srt)
        assert len(cues)==r['subtitles']
        def seconds(t):
            h,m,s=t.replace(',','.').split(':')
            return int(h)*3600+int(m)*60+float(s)
        end=0
        for i,(number,left,right) in enumerate(cues,1):
            assert int(number)==i and end<=seconds(left)<seconds(right)<=r['video_seconds']+.04
            end=seconds(right)
        # Use a seekable file for MP4s with metadata at the end.
        from tempfile import NamedTemporaryFile
        with NamedTemporaryFile(suffix='.mp4') as f:
            f.write(data);f.flush()
            info=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',f.name]))
            video,audio=info['streams']
            width,height=(1600,900) if sha==MATH else (1920,1080)
            assert [video[k] for k in ['width','height','r_frame_rate','codec_name']]==[width,height,'25/1','h264']
            assert audio['codec_name']=='aac' and int(video['nb_frames'])==r['frames']
            assert abs(float(audio['duration'])-float(video['duration']))<.1
            subprocess.run(['ffmpeg','-nostdin','-threads','2','-v','error','-xerror','-i',f.name,'-map','0:v:0','-map','0:a:0','-f','null','-'],check=True)
        print(name,digest,width,height,len(cues),'subtitles, full decode and timings checked',flush=True)
    print('mrcloud',BIO)
    editions=[]
    for label in ('v3','v4'):
        data=source(repo,BIO,'biology/episodes/grade7a-'+label+'/validation.csv').decode('utf-8-sig')
        records=list(csv.DictReader(data.splitlines()))
        by_lesson={r['课号']:r['MP4_SHA256'] for r in records}
        assert len(by_lesson)==len(records) and all(re.fullmatch('[a-f0-9]{64}',d) for d in by_lesson.values())
        print(label,len(records),'ledger rows',*by_lesson)
        editions.append(by_lesson)
    old,new=editions
    reused=[l for l in old if old[l]==new.get(l)]
    print('Matched previous file hashes:',*reused)
    print('Unique recorded hashes across versions:',len(set(old.values())|set(new.values())))
    print('No biology video bytes or new audio approval inferred from ledger rows.')
if __name__=='__main__':
    if not __debug__:raise SystemExit('Assertions required')
    run(Path(sys.argv[1]))
