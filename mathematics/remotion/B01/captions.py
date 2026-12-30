"""Time the supplied native document paragraphs against the decoded V2 speech."""
import json, pathlib, re, os, hashlib
from array import array
from subprocess import check_output
import wave

# Pairs are the clause index and cue-in seconds on the *original* take.
CUES = [
'0=0 2=4.9 4=8.12 7=14.6 9=17.15 11=19.1 13=22.96 14=25 16=28.3 17=31.1 19=34.6 20=37.7 21=39.92 23=44.69 24=48.66 25=51.21 27=55.91 29=58.32 31=62.12 32=64.94 33=67.17 35=69.48 36=72.85 37=74.63 38=77.26 39=79.75 40=82.13 42=86.62 43=89.36 45=91.76 46=93.39 47=95 49=98.46 50=100.3 52=103.25 53=104.97 55=107.72 56=109.29 58=112.56 61=115.86 62=118.55 64=120.45',
'0=0 1=2.47 2=4.94 3=7.71 5=12.1 6=13.13 7=15.23 9=18.75 10=20.72 12=24.32 13=26.75 15=31.67 16=33.41 17=35.34 19=39.34 21=41.49 23=43.85 24=46.27 25=49.38 26=50.91 29=54.52 32=59.07 33=60.78 36=64.64 37=66.26 39=69.42 42=74.67 43=76.44 45=78.79 48=81.88 50=84.05 51=85.62 53=89.58 54=91.21 56=93.37 57=95.72 59=98.41 60=100.56 62=103.46 63=105.62 65=109.19 67=111.69 71=116.37 73=118.86',
'0=0 2=4.08 3=6.73 5=11.84 6=12.89 10=16.99 12=21.09 14=24.5 15=26.8 16=29.79 17=33.63 18=35.47 21=40 22=42.08 23=43.48 24=46.27 26=48.8 28=51 29=54.52 30=56.58 31=59.64 32=64.2 34=68.3 35=72.7 36=74.32 38=78.21 39=80.99 40=83.6 43=87.21 44=88.77 45=90.07 46=92.21 47=94.85 48=97.64 49=100.27 50=102.94 52=106.11 53=109.08 55=113.29 57=116.8 58=117.75 59=120.86',
'0=0 1=2.11 2=4.5 5=7.71 7=9.91 8=13.12 9=14.75 10=18.1 11=20.25 13=23.76 15=28.45 17=32.1 19=36.17 21=39.27 23=42.34 24=45.06 26=47.36 27=50.16 29=53.49 31=56.97 33=60.85 34=64.28 36=67.84 37=70.94 38=74.46 39=76.4 41=79.53 42=82.26 43=84.42 45=88.56 46=91.48 48=95.8 50=99.34 51=101.63 52=102.86 53=104.56 55=107.92 56=109.45 57=112.06 59=116.37 60=118.66 61=121.64 63=125.88 64=130.33 66=133.13 67=135.75 68=138.28 69=140.74 70=143.08 72=145.74 73=149.2 74=152.99',
'0=0 1=2.65 2=5.29 4=8.88 5=9.83 6=12.57 7=15.1 9=17.94 11=22.14 12=24.73 13=26.27 14=28.77 16=33.62 17=35.9 18=37.95 19=39.79 20=42.7 22=45.64 23=48.43 25=51.4 26=54.69 28=57.42 29=59.83 32=63.42 34=65.8 37=69.39 38=70.78 39=72.95 41=77.1 42=80.45 44=83.94 46=87.03 47=89.01 49=93.01 50=96.34 51=98.82 52=100.93 53=104.07 54=106.01 55=109.18 56=112.15 57=113.88 58=114.88 59=117.1 60=120.06 61=121.65 62=124.04 63=125.93 65=129.12 66=133.66 68=137.4 69=140.83 70=142.89 72=145.28 73=148.89 74=151.9 75=155.46 76=159.26 78=162.96 81=166.8 82=169.49']
GAPS=[(92.38,93.39),(90.25,91.215),(87.86,88.77),(100.07,101.63),(112.75,113.87)]
def stamp(t):
    m,s=divmod(round(t*1000),60000)
    return f'00:{m:02}:{s//1000:02},{s%1000:03}'

def make(n,text):
    c=re.split(r'(?<=[，。！？；：、])',text.replace('（停顿思考）','').replace('\n','').strip())
    if n==1:
        c[0]=c[0].replace('写着','写着啊，')
        c[2]='哎，'+c[2]
        c[3]=c[3].replace('而且','而且啊，')
        c[27]='而且啊，'
        c[31]=c[31].replace('读数','读数啊，')
        c[46]='好，'+c[46]
    if n==3: c[32]='每个有理数啊，'
    times=[(int(k),float(v)) for k,v in (w.split('=') for w in CUES[n-1].split())]
    start,end=GAPS[n-1]
    middle=round((start+end)/2,2)
    rows=[]
    for j,(i,t) in enumerate(times):
        k=times[j+1][0] if j+1<len(times) else len(c)
        line=''.join(c[i:k]).rstrip('，；：。、')
        assert line and len(line)<=27,(n,t,line)
        rows.append([round(t+(5 if t>middle else 0),3),line])
    rows.append([start,''])
    return sorted(rows),middle

def prepare(n,source,dest):
    ep=f'EPM{n:03}'
    file=source/f'{ep}.mp3'
    digests=pathlib.Path('../../reviews/B01-v2/SHA256SUMS').read_text().splitlines()
    assert hashlib.sha256(file.read_bytes()).hexdigest()==digests[n-1].split()[0]
    rows,m=make(n,(source/f'{ep}.txt').read_text().strip())
    pcm=array('h',check_output(['ffmpeg','-v','error','-xerror','-i',file,'-ac','1','-ar','24000','-f','s16le','-']))
    start,end=GAPS[n-1]
    a,b=round((start+.08)*24000),round((end-.08)*24000)
    assert max(map(abs,pcm[a:b]))<330
    if n in [4,5]:
        for i in range(a,b):
            pcm[i]=round(pcm[i]*max(0,1-min(i-a,b-1-i)/480))
    cut=round(m*24000)
    pcm[cut:cut]=array('h',[0])*120000
    pcm.extend(array('h',[0])*19200)
    root=dest/ep
    root.mkdir(parents=True,exist_ok=True)
    with wave.open(str(root/'track.wav'),'wb') as w:
        w.setparams((1,2,24000,0,'NONE','not compressed'))
        w.writeframes(pcm.tobytes())
    duration=len(pcm)/24000
    sub=''; seq=0
    for (t,line),(next_t,_) in zip(rows,rows[1:]+[[duration-.55,'']]):
        if line:
            seq+=1
            sub+=f'{seq}\n{stamp(t)} --> {stamp(next_t)}\n{line}\n\n'
    (root/'subtitles-v2.srt').write_text(sub)
    (root/'timing.json').write_text(json.dumps(dict(n=n,ep=ep,rows=rows,duration=duration,hold=m),ensure_ascii=False))
    print(ep,seq,duration)
if __name__=='__main__':
    for n in range(1,6): prepare(n,pathlib.Path(os.environ['IN']),pathlib.Path(os.environ['OUT']))
