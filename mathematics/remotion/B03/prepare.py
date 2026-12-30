"""Verified B03 delivery. All cues and cuts below are on the source timeline."""
import array, hashlib, json, os, re, subprocess, wave
from pathlib import Path

CUES={
11:'0=0 2=3.63 3=6.4 4=9.76 5=12.06 7=16.73 9=20.71 11=23.36 14=30.45 15=32.16 16=35.22 17=39.45 18=41.61 20=43.62 21=45.67 22=48.11 23=50.3 25=52.8 26=56.06 27=57.99 29=61.39 30=62.34 31=67.94 32=69.09 34=71.32 35=72.81 36=75.83 37=79.68 38=80.93 40=83.52 41=85.11 42=86.65 43=88.19 44=89.72 45=91.42 47=94.5 48=96.32',
12:'0=0 1=1.72 2=4.88 4=9.58 5=13.43 6=16.17 7=18.29 9=22.96 10=25.51 11=27.27 13=30.94 14=33.63 16=37.29 17=40.45 18=42.15 19=44.12 20=46.14 23=49.83 24=52.47 25=54.14 26=56.52 27=59.04 28=60.28 29=65.95 30=67.18 31=69.31 32=71.07 33=72.49 34=74.63 35=76.18 36=77.62 37=79.25 39=81.87 41=84.94 42=86.42 43=87.63 44=89.61 45=91.75 47=94.94 48=97.54',
13:'0=0 1=3.96 2=6.26 3=8.53 4=11.55 5=15.36 7=17.4 9=21.3 10=25.27 12=27.99 14=30.22 15=33.01 16=36.72 17=39 18=41.55 19=45.06 20=47.83 21=50.85 22=52.77 23=54.3 24=56.09 25=58.09 26=60.95 28=63.14 29=64.1 30=67.17 31=70.02 32=72.65 33=78.24 34=78.93 36=83.37 37=85.21 38=88.70 39=92.12 40=93.24 41=94.89 42=96.85 43=98.68 44=101.01 45=103.6 47=107.81 48=109.22',
14:'0=0 1=3.27 2=5.31 3=8.25 4=9.29 5=13.18 6=14.64 7=18.05 8=20.46 9=22.47 10=24.69 11=27.16 12=28.36 13=30.64 14=33.49 15=38.2 16=39.47 17=42.67 18=44.95 19=46.88 20=49.25 21=51.68 22=54.29 24=58.19 25=60.91 26=64.3 27=66.21 28=69.38 29=70.50 30=74.18 31=75.36 32=77.12 33=79.15 35=81.84 36=84.42 37=85.7 39=88.44 40=90.42 41=91.80 42=94.11 45=97.74 46=100.19',
15:'0=0 2=3.72 4=6.91 5=9.23 6=11.36 7=13.73 9=17.08 13=21.48 15=25.34 19=28.76 20=30.97 21=34.25 22=36.97 24=40.54 31=50.98 32=53.47 34=56.12 35=57.78 37=61.09 38=66.75 39=67.69 40=69.39 41=71.83 42=72.98 43=74.61 44=76.67 45=79.09 46=80.74 47=83.41 48=84.49 51=87.86 52=89.87 53=91.33 54=93.86 55=95.37 56=97.26 57=99.61 58=100.73 60=103.26 61=105.25'}
CUT={11:(26.94,29.94,12,14),12:(6.43,9.43,3,4),15:(43.0,50.6,26,31)}
GAPS={11:(62.941,67.936),12:(60.956,65.948),13:(73.242,78.24),14:(71.186,74.182),15:(61.757,66.752)}
TEXT={11: 'fc37f9d764fd16d778c28cf4dc02b8012723aa5e8f602f6ef4c7a5dbd4472085', 12: 'a94e09afd655898a41c0fe33549ef55c0f0131fd5ad974952cafb235d2bf871e', 13: '21295d614b1e7a3303119fac5e61794e65eb6886f55016818405271a2cecc68f', 14: 'ad04bbaa3ec9830beac56ab63e86f0525ec73180e0710a35d5cfa50a7a403b4e', 15: '416cf1b6d47d53690886b33c74a1f340e1da050378594a77464bf851246011ab'}
def stamp(t):
    m,s=divmod(round(t*1000),60000)
    return f'00:{m:02}:{s//1000:02},{s%1000:03}'
def prepare(n,source,out):
    ep=f'EPM{n:03}'
    mp3=source/f'{ep}.mp3'
    checksum=Path('../../reviews/B03-v1/SHA256SUMS').read_text().splitlines()[n-11].split()[0]
    assert hashlib.sha256(mp3.read_bytes()).hexdigest()==checksum
    pcm=array.array('h',subprocess.check_output(['ffmpeg','-v','error','-xerror','-i',mp3,'-f','s16le','-']))
    text=(source/f'{ep}.txt').read_text().strip().replace('\n','')
    assert hashlib.sha256(text.encode()).hexdigest()==TEXT[n]
    clauses=re.split(r'(?<=[，。！？；：、])',re.sub(r'（题后停顿思考 [35] 秒）','',text))
    a,b,i,j=CUT.get(n,(0,0,0,0))
    if n in CUT:
        left,right=round(a*24000),round(b*24000)
        assert max(abs(pcm[left-1]),abs(pcm[right]))<140
        pcm=pcm[:left]+pcm[right:]
        clauses[i:j]=['']*(j-i)
    if n==13:
        # A 1 ms transient 59 ms before speech, independent of the speaking voice.
        # Use a 12 ms symmetric, tapered gain envelope on the pause only.
        centre=round(78.181*24000)
        assert max(map(abs,pcm[centre-144:centre+144]))==465
        for index in range(centre-144,centre+144):
            scale=max(0,abs(index-centre)-48)
            pcm[index]=round(pcm[index]*scale/96)
    if n==11: clauses[22]=clauses[22].replace('红线：','红线啊：')
    if n==14:
        clauses[5]='但在近似数里呀，'
        clauses[25]='用来告诉读者，你精确到了这一位。'
    if n==15: clauses[8]='只用零到九，十个数字，'
    def adjust(t):
        assert not a<t<b
        return round(t-(b-a) if t>=b else t,3)
    hold,end=map(adjust,GAPS[n])
    pcm.extend(array.array('h',[0])*18000)
    duration=len(pcm)/24000
    cues=[(int(k),adjust(float(v))) for k,v in (it.split('=') for it in CUES[n].split())]
    rows=[]
    for l,(i,t) in enumerate(cues):
        k=cues[l+1][0] if l+1<len(cues) else len(clauses)
        line=''.join(clauses[i:k]).rstrip('，；：。、')
        assert line and len(line)<=26,(n,t,line)
        rows.append([t,line])
    rows.append([hold,''])
    rows.sort()
    assert next(line for t,line in rows if t>=end-.01).startswith('公布答案')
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
    print(ep,len(lines),duration,hold,end)
if __name__=='__main__':
    for n in range(11,16): prepare(n,Path(os.environ['IN']),Path(os.environ['OUT']))
