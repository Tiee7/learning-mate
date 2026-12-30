"""Render a private B01 review sheet containing unmodified source MP3s. Never commit the generated page."""
import argparse
import base64
import csv
import hashlib
from html import escape
from pathlib import Path
import re
import zipfile

ROOT=Path(__file__).resolve().parent
def seconds(t):
    minute,s=t.split(':')
    return int(minute)*60+float(s)

def card(block,track,audio):
    assert hashlib.sha256(audio).hexdigest()==track['sha256']
    title=block.splitlines()[0].strip()
    assert title.startswith(track['ep']+'　')
    result=['<section id="'+track['ep']+'"><h2>'+escape(title)+'</h2>',
            '<audio controls preload="metadata" src="data:audio/mpeg;base64,'+base64.b64encode(audio).decode()+'"></audio>',
            '<p class="meta">报答 '+track['keyInScript']+'　·　思考静默 '+track['quietSeconds']+' 秒　·　全长 '+track['seconds']+' 秒</p>']
    for line in block.splitlines()[1:]:
        if not line.startswith('- '):continue
        line=escape(line[2:].replace('**',''))
        def button(m):
            start,stop=map(seconds,m.groups())
            if not (0<=start<stop<=float(track['seconds'])+.001):raise ValueError('Invalid review time')
            return f'<button data-from="{start}" data-to="{stop}">▶ {m[0]}</button>'
        line=re.sub(r'(\d\d:\d\d(?:\.\d+)?)–(\d\d:\d\d(?:\.\d+)?)',button,line)
        line=re.sub(r'\[([^]]+)\]\((https://[^ )]+)\)',r'<a href="\2" rel="noreferrer">\1</a>',line)
        result.append('<p>'+line+'</p>')
    return ''.join(result)+'</section>'

HEAD="""<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,">
<title>八上物理 B01 · 返修定位</title>
<style>
*{box-sizing:border-box}body{max-width:880px;margin:auto;padding:20px;background:#f1f6f6;color:#17313f;font:16px/1.76 system-ui,sans-serif}
nav{position:sticky;top:0;background:#f1f6f6;display:flex;justify-content:space-around;gap:4px;padding:8px 0;z-index:2}
nav a,button{border-radius:8px;text-decoration:none;color:#075852;background:#e1f3ef;padding:8px 10px;font-size:15px;font-weight:620;border:1px solid #b8dbd4}
a{color:#006462}button{cursor:pointer;min-height:42px}button[aria-pressed=true]{background:#075852;color:#fff}
section{padding:20px;border-radius:16px;background:white;margin:12px 0;border:1px solid #d6e3e4;scroll-margin-top:67px}
h1{font-size:25px;margin:0}h2{font-size:19px;margin:0 0 12px}p{margin:12px 0 0}audio{width:100%}
.meta{font-size:14px;color:#496576}p+p{border-top:1px solid #edf1f0;padding-top:12px}
@media(max-width:450px){body{padding:12px}section{padding:14px}nav a{font-size:14px;padding:8px 5px}}
</style>
<h1>物理八上 · 首批五课返修</h1>
<p>点时间码回听原声，前后各留半秒。播放器可独立播放全课。原声音频仅供内部复核，未做合成或替换。</p>
<nav>"""
END="""<script>
const sources=[...document.querySelectorAll('audio')];
let active=null;
function clear(){
  active?.setAttribute('aria-pressed','false');
  active=null;
}
for(const player of sources){
  player.onplay=()=>{ for(const other of sources)if(other!==player) other.pause(); };
  player.onpause=()=>{if(active?.closest('section')===player.parentNode)clear();};
  player.ontimeupdate=()=>{
    if(active?.closest('section')===player.parentNode && player.currentTime>=Number(active.dataset.to)+.5){
      player.pause();clear();
    }
  };
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b)return;
  const player=b.closest('section').querySelector('audio');
  if(active===b&&!player.paused){player.pause();clear();return;}
  clear();active=b;b.setAttribute('aria-pressed','true');
  player.currentTime=Math.max(0,Number(b.dataset.from)-.5);
  player.play().catch(()=>{clear();});
});
</script></html>"""

def build(src,out):
    if out.suffix!='.html' or out.resolve().is_relative_to(ROOT.parent.parent):
        raise ValueError('Choose a new private HTML file outside the repository')
    with (ROOT/'INDEX.csv').open(encoding='utf-8') as f:
        rows=list(csv.DictReader(f))[:5]
    if hashlib.sha256(src.read_bytes()).hexdigest()!=rows[0]['sourceZipSha256']:raise ValueError('Incorrect source archive')
    parts=(ROOT/'B01-repairs.md').read_text().split('\n## ')[1:6]
    menu=''.join('<a href="#'+r['ep']+'">'+r['ep']+'</a>' for r in rows)+'</nav>'
    with zipfile.ZipFile(src) as z:
        cards=''.join(card(block,r,z.read(r['mp3'])) for block,r in zip(parts,rows,strict=True))
    with out.open('x',encoding='utf-8') as f:f.write(HEAD+menu+cards+END)
if __name__=='__main__':
    cli=argparse.ArgumentParser()
    cli.add_argument('zip',type=Path)
    cli.add_argument('output',type=Path)
    args=cli.parse_args()
    build(args.zip,args.output)
