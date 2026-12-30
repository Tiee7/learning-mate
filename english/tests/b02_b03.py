"""Verify the B02 evidence ledger and B03 knowledge handoff without copying private media."""
import argparse
import csv
import hashlib
import re
from pathlib import Path
import subprocess
import sys
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from build import compile_course

def check_report(source=None,revision=False):
    report=(ROOT/'audit'/('B02-LISTENING-v2.md' if revision else 'B02-LISTENING.md')).read_text()
    table=re.findall(r'^\|(EN\d+)\|([0-9,]+)\|([\d.]+)\|([\d.]+)–([\d.]+)\|([\d.]+)\|(PASS|FAIL)\|$',report,re.M)
    files=re.findall(r'^([a-f0-9]{64})  ((?:EN\d+|notes)\.(?:md|mp3))$',report,re.M)
    expected=[f'EN{x:03}' for x in range(6,11) if not (revision and x==8)]
    assert [r[0] for r in table]==expected
    assert [r[0] for r in table if r[-1]=='PASS']==(expected if revision else ['EN008'])
    assert len(files)==len({x[0] for x in files})==len(expected)*2+1
    if revision:
        qa=re.findall(r'^\|(EN\d{3})\|(\d+)\|(\d+)\|(\d+)\|(\d+)\|(\d+)\|$',report,re.M)
        assert sorted(expected+['EN008'])==[line[0] for line in qa]
        assert [sum(int(line[k]) for line in qa) for k in (1,2,3)]==[12408,234,969]
        assert all(int(line[4])<1000/24 for line in qa)
        for id,_,_,_,end,*_ in table:
            answer=next(line[-1] for line in qa if line[0]==id)
            assert 0<=int(answer)-float(end)*24<1
    assert {f for _,f in files}=={'notes.md'}|{id+'.'+ext for id,*_ in table for ext in ['mp3','md']}
    for id,size,sec,a,b,gap,result in table:
        assert 0<float(a)<float(b)<float(sec) and abs(float(b)-float(a)-float(gap))<.002
        assert float(gap)>=(5 if id=='EN009' else 3)
        if source:
            audio=source/(id+'.mp3')
            assert audio.stat().st_size==int(size.replace(',',''))
            decode=subprocess.run(['ffmpeg','-hide_banner','-xerror','-i',audio,'-af','silencedetect=n=-55dB:d=1.4','-f','s16le','-'],capture_output=True,check=True)
            spans=re.findall(r'silence_(?:start|end|duration): ([0-9.]+)',decode.stderr.decode())
            assert len(spans)==3 and all(abs(float(x)-float(y))<.001 for x,y in zip([a,b,gap],spans))
            assert abs(len(decode.stdout)/48000-float(sec))<.001
    if source:
        notes=(source/'notes.md').read_text()
        for sha,f in files:
            assert hashlib.sha256((source/f).read_bytes()).hexdigest()==sha
            if f.endswith('.mp3'):assert sha in notes
    print('v2' if revision else 'v1','PASS B02 decisions, timing and fingerprints'+(' with full MP3 decode and silence measurement' if source else ' (ledger only)'))

def check_packet():
    text=(ROOT/'briefs/B03-HANDOFF.md').read_text()
    assert '@oral-script-anti-hedge' in text and 'Gemini TTS' in text and 'B02 五课全部复听通过后' in text
    assert '鸭 13，树 30' in text and 'Thirteen ducks' in text and 'Thirty trees' in text
    cards=re.split(r'^## EN',text,flags=re.M)[1:]
    refs={r[0]:r[9] for r in csv.reader((ROOT/'audit/legacy24/by-course.csv').open()) if len(r)>9}
    unit=compile_course()[2]
    assert len(cards)==5 and unit['id']=='B03'
    for item,lesson,q in zip(cards,unit['lessons'],unit['levels']):
        assert ('EN'+item).startswith(lesson['id']+' · '+lesson['title'])
        for token in [lesson['ask'],lesson['example'],lesson['next'],q['prompt'],*q['options'],'答案 **'+q['options'][q['answer']]+'**']:
            assert token in item,(lesson['id'],token)
        assert item.index(lesson['ask'])<item.index('原创新题')<item.index('下课问题')
        assert '净留白至少 '+('5' if lesson['id']=='EN014' else '3')+' 秒' in item
        for part in refs[lesson['id']].split(' / '):
            if part!='—':assert part in item,(lesson['id'],part)
    print('PASS B03 5 lessons, 5 keyed choices, 5 preview links and legacy cross-references')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--source',type=Path,help='private B02 v1 mirror with short file names')
    parser.add_argument('--revision',type=Path,help='private B02 v2 mirror with short file names')
    args=parser.parse_args()
    check_report(args.source)
    check_report(args.revision,True)
    check_packet()
