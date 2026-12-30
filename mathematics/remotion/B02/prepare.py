"""Match the reviewed Charon recordings to timed captions. No speech synthesis."""
import array, hashlib, json, os, re, subprocess, wave
from pathlib import Path

# Cues are numbered from the first clause of the supplied final text.
# Lesson 7 question uses the corrected question times. All other times are original.
CUES={
6:'0=0 2=3.79 4=7.61 5=10.63 7=14.94 8=17.41 10=20.62 11=23.16 12=26.26 13=27.94 15=31.85 17=35.02 21=40.64 22=44.74 23=46.86 25=50.18 27=52.54 28=55.28 30=58.8 32=61.81 33=65.48 35=68.12 37=72.88 38=74.95 39=76.42 40=78.81 41=82.31 43=85.66 44=88.02 46=90.76 47=92.59',
7:'0=0 2=2.92 3=4.33 5=6.98 6=9.33 7=11.08 8=13.65 9=16.17 10=18.47 11=20.61 12=22.08 13=25.24 15=29.46 16=31.11 17=34.51 18=36.21 19=39.26 20=40.85 21=44 23=48.06 24=50.35 25=52.36 26=54.70 28=57.60 31=61.34 32=62.87 33=64.47 35=67.44 36=69.39 37=75.04 38=76.11 39=78.42 40=80.97 42=83.93 43=85.13 44=86.81 46=89.61 48=93.02 49=95.03 50=96.9 51=100.41 53=103.59 56=107.37 57=109.21',
8:'0=0 1=3.3 3=6.68 4=8.11 5=11.76 6=14.82 7=17.21 9=21.05 10=23.32 12=27.61 14=30.69 15=34.04 16=36.35 18=39.87 19=41.04 20=44.98 21=46.65 22=48.52 23=50.86 25=54.62 26=56.54 27=59.83 28=61.13 32=64.22 33=65.47 34=71.09 36=73.8 37=77.64 38=80.11 39=83.36 40=85.34 41=88.23 42=90.18 44=93.47 45=96.42 47=99.63 48=101.63',
9:'0=0 2=3.06 3=6.63 5=9.23 6=11.98 7=15.59 8=18.30 9=21.29 11=24.74 13=27.02 14=30.47 16=33.61 18=36.79 19=38.16 21=43.67 22=47.39 24=49.93 25=52.85 27=55.49 29=58.89 30=63.25 31=64.63 32=67.65 33=69.71 34=75.36 35=76.49 36=79.15 37=81.38 38=84 39=85.03 40=88.28 42=91.14 43=92.95 44=95.80 45=98.37 46=101.55 48=104.5 49=106.98',
10:'0=0 2=4.17 3=8.19 5=12.32 7=15.54 8=18.57 10=20.96 12=24.18 14=28.65 15=30.65 18=34.10 19=35.32 22=39.04 23=41.22 25=46.08 27=48.78 29=51.60 30=54.34 31=55.37 34=59.61 35=61.49 38=65.02 39=66.39 40=71.98 42=74.14 46=77.84 47=80.06 50=84.52 51=86.04 53=89.32 55=92.49 56=95.09 58=98.22 60=101.90 61=103.76'}
# Hash of the original spoken section, excluding line breaks.
TEXT={
    6:'6c0053f5e537af5267c09e34fe72e825a39f87119b88052ae3dad042acac7c1e',
    7:'c72cd5deb66607e8fafde6967d1f4367b81be39ee9fa57b5a266a525582a83f8',
    8:'e9f2b9e1695f98c8e2e584d66e9d7e6fbd1d84b00b5b4a4d089a602cd55e7c60',
    9:'b7c9cf3feb7cf53ab92c6e1d8ff200ec68f3c0976686d94f2ed36f01fd47db97',
    10:'84bed1ebb7bb91cab828a8832363cdb3fd0cf8b970b5c6ae6b01514b66c82a28',
}
GAPS={6:(62.482,65.477),7:(70.040,75.044),8:(66.098,71.093),9:(70.363,75.361),10:(66.993,71.980)}
SECTIONS={6:('来检验一道题','下一课《反向走完'),7:('来算一道题','下一课《换个顺序'),8:('来练一道题','下一课《气温'),9:('来算一道新题','下一课《负因数'),10:('来做一道题检验一下','下一课《除以分数')}
def stamp(t):
    m,s=divmod(round(t*1000),60000)
    return f'00:{m:02}:{s//1000:02},{s%1000:03}'
def prepare(n,source,out):
    ep=f'EPM{n:03}'
    mp3=source/f'{ep}.mp3'
    checksum=Path('../../reviews/B02-v1/SHA256SUMS').read_text().splitlines()[n-6].split()[0]
    assert hashlib.sha256(mp3.read_bytes()).hexdigest()==checksum
    pcm=array.array('h',subprocess.check_output(['ffmpeg','-v','error','-xerror','-i',mp3,'-f','s16le','-']))
    if n==7:
        # Relocate 4.356 s of the original quiet interval. Never move voiced samples.
        a,b,c=[round(s*24000) for s in (62.362,66.718,74.701)]
        assert max(map(abs,pcm[a:b]))==96
        pcm=pcm[:a]+pcm[b:c]+pcm[a:b]+pcm[c:]
    hold,end=GAPS[n]
    assert max(map(abs,pcm[round((hold+.01)*24000):round((end-.01)*24000)]))<420
    pcm.extend(array.array('h',[0])*18000)
    duration=len(pcm)/24000
    text=(source/f'{ep}.txt').read_text().strip().replace('\n','')
    assert hashlib.sha256(text.encode()).hexdigest()==TEXT[n], ep+" spoken text differs from reviewed version"
    clauses=re.split(r'(?<=[，。！？；：、])',re.sub(r'（停顿思考 [35] 秒）','',text))
    if n==7:
        assert clauses[17]=='而终点落在零的哪一侧，'
        clauses[17]='而终点落在哪一侧，'
    if n==8: clauses[38]=clauses[38].replace('前面的加号','前面那加号')
    cues=[(int(k),float(v)) for k,v in (it.split('=') for it in CUES[n].split())]
    rows=[]
    for j,(i,t) in enumerate(cues):
        k=cues[j+1][0] if j+1<len(cues) else len(clauses)
        line=''.join(clauses[i:k]).rstrip('，；：。、')
        assert line and len(line)<=26,(n,t,line)
        rows.append([t,line])
    rows.append([hold,''])
    rows.sort()
    r=[s for t,s in rows if t>=end-.009]
    assert r[0].startswith('公布答案')
    assert all(part in text for part in SECTIONS[n])
    root=out/ep
    root.mkdir(parents=True,exist_ok=True)
    with wave.open(str(root/'track.wav'),'wb') as w:
        w.setparams((1,2,24000,0,'NONE','not compressed'))
        w.writeframes(pcm.tobytes())
    lines=[]
    for (t,line),(next_t,_) in zip(rows,rows[1:]+[[duration-.53,'']]):
        if line:
            assert t<next_t
            lines.append(f'{len(lines)+1}\n{stamp(t)} --> {stamp(next_t)}\n{line}')
    (root/'subtitles-v1.srt').write_text('\n\n'.join(lines)+'\n')
    (root/'timing.json').write_text(json.dumps(dict(ep=ep,n=n,hold=hold,end=end,duration=duration,rows=rows),ensure_ascii=False))
    print(ep,len(lines),duration,round(end-hold,3))
if __name__=='__main__':
    for n in range(6,11): prepare(n,Path(os.environ['IN']),Path(os.environ['OUT']))
