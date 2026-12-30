"""Validate the integration worktree against immutable subject commits. No network or git writes."""
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
os.chdir(ROOT)
sys.path.insert(0,str(ROOT/'platform/tools'))
import inventory
from guard import reasons

lock=json.loads(Path('study/lock.json').read_text())
def git(*args):
    return subprocess.check_output(['git',*args]).decode().strip()

# These full-size QA captures are linked in the upstream README and excluded from the integration.
excluded={'history/review/7B01-1366.png','history/review/7B01-390.png','history/review/9B10-390.png','history/review/8A02-390.png','history/review/8B24-390.png','history/review/9B09-1366.png'}
reviewed={'history/river.png':'8e9b7c71decfcbee42a1a1aebf39424195ffcf5a'}
def check():
    count=0
    for name,row in lock.items():
        sha=row['sha']
        assert name in inventory.SUBJECTS and re.fullmatch(r'[0-9a-f]{40}',sha)
        assert row['branch']=='edu/20261231-'+inventory.BRANCH.get(name,name)
        tracked=set(git('ls-files','--',name).splitlines())
        for line in git('ls-tree','-r',sha,'--',name).splitlines():
            meta,path=line.split('\t',1)
            if path in excluded: continue
            mode,kind,blob=meta.split()
            assert path in tracked and kind=='blob' and mode in ['100644','100755'],path
            assert git('hash-object','--',path)==blob and git('rev-parse',':'+path)==blob,path
            tracked.remove(path)
            count+=1
            if reviewed.get(path)==blob: continue
            data=Path(path).read_bytes()
            flags=set(reasons(path,data))
            if path=='english/course.js' and blob=='a47312632d3622f7d262b550361a0d5e87946054':
                # The pinned original, build-checked teaching text is 532,137 bytes.
                assert len(data)==532137
                flags.discard('over 512 KiB, review separately')
            if Path(path).suffix in ['.cjs','.tsv','.psv','.svg']:
                flags.discard('review file type')
                assert not re.search(br'<script|onload=|javascript:',data,re.I) or not path.endswith('.svg')
            assert not flags,(path,flags)
        assert not tracked,tracked
    changes=git('diff','--name-only','371d1358','--').splitlines()
    assert all(path.split('/')[0] in {*lock,'platform','study'} for path in changes)
    print(f'{len(lock)} subject snapshots, {count} exact Git blobs verified')
def update():
    path=Path('platform/inventory.json')
    index=json.loads(path.read_text())
    index['packets']={k:inventory.scan(ROOT,k,lock[k]['sha']) for k in inventory.SUBJECTS if k in lock}
    content=json.dumps(index,ensure_ascii=False,separators=(',',':'))+'\n'
    if '--write' in sys.argv: path.write_text(content)
    else: assert content==path.read_text(),'stale inventory'
    packets=subprocess.check_output([sys.executable,'-B','platform/tools/index_packets.py'])
    if '--write' in sys.argv: Path('platform/PACKETS.md').write_bytes(packets)
    else: assert Path('platform/PACKETS.md').read_bytes()==packets,'stale packet links'
if __name__=='__main__':
    if not __debug__: raise SystemExit('Run with assertions enabled')
    check()
    update()
