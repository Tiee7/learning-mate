"""Read the 28-lesson G8.1 media archive. Never extract to the repo or write back."""
import argparse
import csv
import hashlib
import io
import json
from pathlib import Path
import re
import subprocess
import zipfile

ROOT=Path(__file__).resolve().parents[1]
HEADER=re.compile(r"^## (EP\d\d)｜第[一二三四五六]章 (\S+) (\d+\.\d+) (.+?)（\x60(cnp_\d{3})\x60）\s*$",re.M)
FIELDS=['sourceZipSha256','ep','sourceID','lesson','batch','chapter','page','subject','mp3','size','sha256',
        'sampleRate','channels','seconds','pauseTarget','quietStart','quietEnd','quietSeconds','keyInScript','suggestedCard','review']

def analyze(mp3):
    probe=subprocess.run(['ffprobe','-v','error','-show_streams','-of','json','pipe:0'],
                         input=mp3,capture_output=True,check=True)
    streams=json.loads(probe.stdout)['streams']
    if len(streams)!=1 or streams[0]['codec_name']!='mp3':
        raise ValueError('Expected one MP3 stream')
    rate=int(streams[0]['sample_rate'])
    channels=streams[0]['channels']
    # Use a seekable private temporary file for gapless MP3 decoding.
    import tempfile
    with tempfile.TemporaryDirectory() as folder:
        src=Path(folder)/'check.mp3'
        src.write_bytes(mp3)
        proc=subprocess.run(['ffmpeg','-nostdin','-xerror','-hide_banner','-i',str(src),
                             '-af','silencedetect=noise=-42dB:d=1.5','-f','s16le','pipe:1'],
                            capture_output=True,check=True)
    seconds=len(proc.stdout)/(2*channels*rate)
    if seconds<=0: raise ValueError('No audio samples')
    quiet=[(float(b)-float(d),float(b),float(d)) for b,d in
           re.findall(r'silence_end: ([0-9.]+) \| silence_duration: ([0-9.]+)',proc.stderr.decode())]
    return rate,channels,seconds,quiet

def inspect(archive):
    data=archive.read_bytes()
    fingerprint=hashlib.sha256(data).hexdigest()
    courses=json.loads(subprocess.check_output(['node','--input-type=module','-e',
        "import {lessons} from './course.js'; console.log(JSON.stringify(lessons.slice(0,28)))"],cwd=ROOT))
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        files=[f for f in z.infolist() if not f.is_dir()]
        if len(files)!=29 or len(set(f.filename for f in files))!=29 or sum(f.file_size for f in files)>500_000_000:
            raise ValueError('Unexpected number, duplicates or size')
        if z.testzip(): raise ValueError('Archive CRC failed')
        md,=[f for f in files if f.filename.endswith('.md')]
        script=z.read(md).decode('utf-8-sig')
        headings=list(HEADER.finditer(script))
        if len(headings)!=28: raise ValueError('Missing lesson headings')
        seen=set()
        for i,(header,lesson) in enumerate(zip(headings,courses,strict=True),1):
            ep,chapter,section,title,code=header.groups()
            if (ep,section,code)!=(f'EP{i:02}',f"{lesson['chapter']}.{lesson['section']}",f'cnp_{i:03}'):
                raise ValueError('Unexpected chapter or ID '+ep)
            if chapter not in lesson['locator']: raise ValueError('Chapter mismatch '+ep)
            path,=[f.filename for f in files if Path(f.filename).name==ep+'_'+title+'.mp3']
            content=script[header.end():headings[i].start() if i<28 else len(script)]
            if '### 口播正文' not in content or '### 画面提示表' not in content:
                raise ValueError('Missing text or cues '+ep)
            key,=re.findall('正确答案是 ([A-D])。',content)
            pause,=re.findall(r'【停顿 ([35]) 秒',content)
            cues=re.findall(r'^\| (\d\d:\d\d) \|',content,re.M)
            mp3=z.read(path)
            digest=hashlib.sha256(mp3).hexdigest()
            if digest in seen: raise ValueError('Duplicate track '+ep)
            seen.add(digest)
            rate,channels,seconds,gaps=analyze(mp3)
            times=[';'.join(f'{row[k]:.3f}' for row in gaps) for k in range(3)]
            yield [fingerprint,ep,code,lesson['code'],lesson['batch'],section,
                   lesson['locator'].split('p.')[-1],title,path,len(mp3),digest,rate,channels,
                   f'{seconds:.3f}',pause,*times,key,cues[-1] if cues else '', 'technical-only']

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('archive',type=Path)
    p.add_argument('report',type=Path)
    args=p.parse_args()
    rows=list(inspect(args.archive))
    with args.report.open('x',encoding='utf-8-sig',newline='') as f:
        writer=csv.writer(f)
        writer.writerow(FIELDS)
        writer.writerows(rows)
    print(len(rows),'files verified, technical inventory only')
