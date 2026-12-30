"""B04. Cues and optional edits use times on the original Gemini audio."""
import array,hashlib,json,os,re,subprocess,wave
from pathlib import Path
CUES={
16:'0=0 2=3.6 3=6.92 4=9.22 5=10.72 6=13.55 7=15.37 8=17.45 9=20.92 10=23.51 11=25.41 12=27.38 13=30.2 14=32.49 15=35.26 16=39.32 17=41.79 18=43.5 19=45.56 20=48.29 21=50.32 22=52.54 23=54.83 24=56.39 25=58.04 26=59.64 27=61.31 28=67.03 29=68.14 30=70.36 31=73.30 32=76.14 33=77.69 35=80.75 36=83.06 37=85.99 38=90.68 39=92.47 41=94.66 42=96.1 44=98.33 45=100.12 46=101.5 47=102.85 48=105.45 49=108.64 50=110.20 51=112.69 53=115.77 54=117.76',
17:'0=0 1=3.35 2=4.81 3=8.11 4=10.64 5=12.11 6=14.5 7=17.79 8=20.87 9=22.84 10=25.05 12=27.78 15=34.74 16=36.38 17=37.82 18=39.63 19=41.77 20=44.08 21=47.75 22=50.45 23=52.03 25=54.25 26=56.09 27=57.36 28=60.46 29=61.47 30=63.9 31=66.21 32=67.07 33=69.38 34=71.25 35=72.57 36=75.47 37=77.63 39=83.52 40=84.64 41=85.77 42=88.01 43=90.41 44=92.49 45=93.42 47=95.89 48=96.66 49=97.63 50=99.53 51=102.60 52=105.43 54=108.74 55=111.63',
18:'0=0 1=2.79 2=3.98 3=6.45 4=8.14 5=11.11 6=12.82 7=16.52 8=19.26 9=20.83 10=22.33 11=25.15 12=27.42 13=29.85 14=32.17 15=34.26 16=35.94 17=39.29 18=42.25 19=44.33 20=47.58 21=50.4 22=52.12 23=53.72 24=55.93 25=57.06 26=62.76 27=63.73 28=67.25 29=70.69 30=72.81 31=73.83 32=75.82 33=77.37 34=78.38 35=80.89 36=83.54 37=85.56 38=86.7 39=90.44 40=91.71 41=93.32 42=95.56 43=98.48 45=101.55 46=103.22',
19:'0=0 1=1.49 2=3.33 3=6.38 4=10.57 5=12.83 6=14.24 7=18.36 8=21.53 9=24.81 10=26.27 11=28.59 12=30.81 13=32.96 14=36.65 15=38.34 17=41.90 18=43.92 19=46.33 21=48.46 23=51.52 24=53.07 25=56.62 26=58.35 27=62.13 28=63.03 29=63.98 30=66.25 31=67.87 32=68.89 33=70.53 34=72.16 35=73.70 36=76.53 37=78.1 38=80.75 39=81.33 40=84.93 41=86.22 42=88.01 43=91.49 44=92.46 45=95.14 46=96.41 47=98.37 48=101.95 50=105.65 51=107.63',
20:'0=0 1=4 2=6.92 3=10.02 5=13.12 6=16.12 7=19.23 8=22.1 9=25.13 11=28.33 12=33.11 13=35.61 14=36.5 15=39.69 16=42.32 17=45.32 18=50.04 19=52.93 20=57.81 21=60.07 22=61.84 23=62.94 24=67.61 25=69.06 26=73.78 27=75.62 28=79.57 29=80.75 30=83.72 31=85.72 32=87.02 33=89.48 34=91.93 35=93.11 36=94.34 37=96.59 38=98.92 41=101.4 44=110.29 46=113.55'}
CUT={17:(29.75,34.55,13,15),20:(104.40,109.80,42,44)}
GAPS={16:(61.984,67.026),17:(78.473,83.518),18:(57.702,62.763),19:(59.073,62.126),20:(76.445,79.571)}
TEXT={16: '9878167a57c8bff0fa5b29ee5c1955d5859528a8035dadae84993d98c9c63f5a', 17: '970e6aef5fd35050bb2979062af31d8ae61495551bb0a1675e19408078bd685c', 18: '165300aeaffd73fa713e429b7b6ddfcc3b0c77a53e1dc98ac5305aed849d3429', 19: '7ef7ba6a42f19a8fb10096d43ef1bac9c9cfa49cc5a1b0ded3061cc596ccda5f', 20: '76bc20946361a6eb40fa112dc91b98b498ec008db958d05f7d7aadc8338dac38'}
def stamp(t):
    m,s=divmod(round(t*1000),60000)
    return f'00:{m:02}:{s//1000:02},{s%1000:03}'
def prepare(n,source,out):
    ep=f'EPM{n:03}'
    mp3=source/f'{ep}.mp3'
    checksum=Path('../../reviews/B04-v1/SHA256SUMS').read_text().splitlines()[n-16].split()[0]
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
    if n==17:
        clauses[24]='下边一排 n 根，'
        clauses[32]=clauses[32].replace('先带','先代')
        clauses[33]=clauses[33].replace('再带','再代')
    if n==20:
        clauses[11]=clauses[11].replace('正负号一起','正负号啊，一起')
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
        if n==20 and i in (19,25):
            j=line.index('减')
            rows.extend([[t,line[:j]],[54.83 if i==19 else 71.33,line[j:]]])
        else:
            rows.append([t,line])
    rows.append([hold,''])
    rows.sort()
    assert all(len(s)<=26 for t,s in rows)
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
    for n in range(16,21): prepare(n,Path(os.environ['IN']),Path(os.environ['OUT']))
