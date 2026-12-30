"""Verify original Drive MP3s and optionally build a *private* local reference player.
Usage: python3 check.py /path/to/V1 [--player /outside/repository/review.html]
FFmpeg and FFprobe must be on PATH. No ASR, generation, uploading or grading.
"""
import argparse
import base64
import hashlib
import html
import io
import json
from pathlib import Path
import subprocess
import wave

HERE = Path(__file__).resolve().parent
TIMES = (123.912, 122.472, 122.496, 141.912, 169.752)
CLIPS = [
    (4, 53.60, 60.12, '对照三次读数', '听最后一次“三”的尾韵，再与下一条对比。重点在 00:59.10–00:59.68。'),
    (4, 73.02, 78.35, '同一课的清楚读法', '这里的“正三”可作发音对照。'),
    (4, 101.57, 105.18, '思考停顿里的轻响', '01:43.36 附近可听到短促轻响，公布答案实际从约 01:44.02 开始。'),
    (4, 111.57, 124.54, '再取哪一个数的相反数', '已知 −a＝2，需明确 −(−a) 在这一步取 2 的相反数。'),
    (5, 60.32, 77.17, '三种边界', '对照下段，检查概括是否保留了前提。'),
    (5, 77.29, 87.57, '规则要限定正距离', '只有 d＞0 时，｜x｜＝d 才有正负两个候选。'),
    (5, 103.24, 113.42, '最后一问的条件', '删去方向限制后再问距离为零的情形。'),
    (3, 83.44, 91.90, '思考与答案的正确分界', '思考在 01:27.85–01:28.77。'),
    (3, 94.71, 100.21, '原校音记录误标的区间', '此处已在讲解 A 与 B 的位置。'),
    (1, 0, 8.08, '相对水位需要现场测量', '开头须明确 −8 cm 是水面处读数。'),
    (2, 90.04, 99.32, '抽核分数读法', '留意负四分之十二、七分之零与数值分类。'),
]
HEADER = """<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; media-src data:; script-src 'unsafe-inline'; style-src 'unsafe-inline'">
<title>数学 B01 · 原声核查</title>
<style>
*{box-sizing:border-box}body{margin:auto;max-width:840px;padding:28px 16px 60px;background:#f4f8f7;color:#153633;font:16px/1.6 system-ui,sans-serif}
h1,h2,p{margin:0 0 12px}h1{font-size:28px}h2{font-size:19px}p{color:#465f61}small{font:600 14px monospace;color:#036d60}
section{background:#fff;border:1px solid #d4e4df;border-radius:16px;padding:18px;margin-top:16px}
audio{display:block;width:100%;height:48px}button{font:inherit;border:1px solid #b9dbd2;padding:9px 13px;border-radius:12px;color:#085146;background:#edf8f5;margin-right:8px}
button[aria-pressed=true]{color:white;background:#006e61}b{color:#9e4223}output{font:15px monospace}
</style><main><small>数学 B01　/　V1 独立复听</small><h1>原声对照</h1><b>第 4、5 课待返修</b>
<p>仅供内部复听。这里是原音轨节选，按问题优先级排列。播放器下方显示原音轨时间。切换速度只影响本页回放。</p>
<button data-rate="1" aria-pressed="true">原速</button><button data-rate="0.8" aria-pressed="false">0.8 倍</button>"""
FOOTER = """</main><script>
const tracks=[...document.querySelectorAll('audio')], controls=[...document.querySelectorAll('button')]
for(const a of tracks){
  const show=()=>{let t=Math.round((+a.dataset.begin+a.currentTime)*100)
    const two=n=>String(n).padStart(2,'0')
    a.nextElementSibling.value=two(Math.floor(t/6000))+':'+two(Math.floor(t/100)%60)+'.'+two(t%100)
  }
  a.ontimeupdate=show
  a.onplay=()=>tracks.forEach(t=>{if(t!==a)t.pause()})
  show()
}
for(const b of controls)b.onclick=()=>{
  controls.forEach(c=>c.setAttribute('aria-pressed',String(c===b)))
  tracks.forEach(a=>a.playbackRate=+b.dataset.rate)
}
</script></html>"""

def stamp(sec):
    m,r=divmod(round(sec*100),6000)
    return f'{m:02d}:{r//100:02d}.{r%100:02d}'

def checked_files(directory):
    rows=(HERE/'SHA256SUMS').read_text().splitlines()
    if len(rows)!=5:
        raise ValueError('Expected five original checksums')
    tracks={}
    for index,row in enumerate(rows,1):
        digest,stem=row.split()
        if stem!=f'EPM{index:03d}.mp3':
            raise ValueError('Unexpected reference name')
        files=list(directory.glob(Path(stem).stem+'_*.mp3'))
        plain=directory/stem
        if plain.is_file():
            files.append(plain)
        if len(files)!=1:
            raise ValueError('Need exactly one original file for '+stem)
        filename=files[0]
        if hashlib.sha256(filename.read_bytes()).hexdigest()!=digest:
            raise ValueError('Not the reviewed V1 file '+stem)
        result=subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(filename)])
        streams=json.loads(result)['streams']
        if len(streams)!=1:
            raise ValueError('Unexpected stream count')
        info=streams[0]
        fields=info['codec_name'],info['sample_rate'],info['bit_rate'],info['channels']
        if fields!=('mp3','24000','160000',1) or abs(float(info['duration'])-TIMES[index-1])>.001:
            raise ValueError('Stream metadata does not match '+stem)
        tracks[index]=subprocess.check_output(['ffmpeg','-v','error','-xerror','-i',str(filename),'-map','0:a:0','-f','s16le','-'])
        if abs(len(tracks[index])/48000-TIMES[index-1])>.1:
            raise ValueError('Incomplete decode '+stem)
        print(stem,TIMES[index-1],fields,'SHA-256 and full decode OK')
    return tracks

def render(tracks,path):
    if path.suffix!='.html' or any((folder/'.git').is_file() or (folder/'.git'/'HEAD').is_file() for folder in path.resolve().parents):
        raise ValueError('Choose a new HTML path outside the repository')
    body=[HEADER]
    for n,begin,end,title,note in CLIPS:
        chunk=tracks[n][2*round(begin*24000):2*round(end*24000)]
        if len(chunk)!=round((end-begin)*48000) or not chunk:
            raise ValueError('Invalid segment')
        out=io.BytesIO()
        with wave.open(out,'wb') as wav:
            wav.setparams((1,2,24000,0,'NONE','not compressed'))
            wav.writeframes(chunk)
        data=base64.b64encode(out.getvalue()).decode('ascii')
        body.append(f'<section><small>EPM{n:03d}　{stamp(begin)}–{stamp(end)}</small><h2>{html.escape(title)}</h2>'
                    f'<p>{html.escape(note)}</p><audio aria-label="{html.escape(title)}" controls preload="metadata" '
                    f'data-begin="{begin}" src="data:audio/wav;base64,{data}"></audio><output></output></section>')
    body.append(FOOTER)
    with path.open('x',encoding='utf-8') as stream:
        stream.write(''.join(body))

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source',type=Path)
    parser.add_argument('--player',type=Path)
    args=parser.parse_args()
    pcm=checked_files(args.source)
    if args.player:
        render(pcm,args.player)
