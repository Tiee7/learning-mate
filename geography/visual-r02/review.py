"""Make a private, file-only cut review page from a validated private edit list. No network or audio exports."""
import json,sys
from pathlib import Path
source=Path(sys.argv[1])
rows=json.loads(source.read_text())
assert [q['id'] for q in rows]==['q706','q707','q708','q709','q710']
seen=set()
for q in rows:
 assert len(q['sha'])==64 and Path(q['filename']).name==q['filename']
 assert q['rows'][0]['a']==0 and q['rows'][-1]['b']==q['duration']
 pos=0
 for z in q['rows']:
  assert z['kind'] in ('保留','必修','待核')
  assert z['a']==pos<z['b'] and z['key'] not in seen
  assert z['kind']=='保留' or z['suggest']
  pos=z['b'];seen.add(z['key'])
rendered=Path(__file__).with_name('review.html').read_text().replace('__PRIVATE_EDITS__',json.dumps(rows,ensure_ascii=False).replace('<','\\u003C'))
Path(sys.argv[2]).write_text(rendered)
print('Validated continuous, nonoverlapping spans:',len(seen))
