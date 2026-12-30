"""Read-only check of the pinned remote tree, the player and its textbook mapping."""
import json, os, re, subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[1]
repo=Path(os.environ['MRCLOUD_GEO']).parent
pin='522dfffeccebf8eb6860fe92d85edcc921db0ca3'
def git(*args):
    return subprocess.check_output(['git','-C',str(repo),*args],text=True)
tasks=json.loads(subprocess.check_output(['node','-p',"JSON.stringify(require('./catalog.js').course)"],cwd=root))
assert git('rev-parse','HEAD').strip()==pin
files=set(git('ls-tree','-r','--name-only',pin,'geography').splitlines())
media={p.removeprefix('geography/') for p in files if re.search(r'\.(mp4|mov|mkv|webm|avi|m4v|wav|flac|m4a|mp3)$',p,re.I)}
player=git('show',pin+':geography/index.html')
sources=re.findall(r'<source\s+src="([^"]+\.mp4)"',player)
movies={f"episodes/{r['id']}/{r['movie']}" for r in tasks if r.get('movie')}
assert len(movies)==len(sources)==15 and movies==media==set(sources)
assert not any('EPG016' in p for p in files)
def toc(rows):return {int(r['toc'][-3:]) for r in rows if r['toc'].startswith('TOC-')}
book=[r for r in tasks if r['book']=='七年级上册']
present=[r for r in book if r.get('movie')]
open_items=[r for r in book if not r.get('movie')]
assert toc(present)==set(range(1,11))
assert toc(open_items)==set(range(11,23))
assert [r['id'] for r in open_items]==[f'G{i:02}' for i in range(1,15)]
for r in present:
    version=r['movie'].split('-')[1].removesuffix('.mp4')
    prefix='geography/episodes/'+r['id']+'/'
    for filename in ['subtitles-'+version+'.srt','acceptance-'+version+'.md','coverage-'+version+'.csv']:
        assert prefix+filename in files
print('Player = 15 MP4s = 15 catalog links. 10 archived TOC rows + map supplement. 12 rows / 14 digital tasks without linked video.')
