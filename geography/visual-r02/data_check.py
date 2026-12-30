"""Compare every HTML datum with JMA's separate CSV export. Same publisher, different serialization."""
import csv,hashlib,json,sys
from pathlib import Path
data=Path(sys.argv[1])
cases=json.loads(Path(__file__).with_name('geo.json').read_text())
for case in cases:
 for site in case['sites']:
  path=data/(site['code']+'.csv')
  raw=path.read_bytes()
  rows=list(csv.reader(raw.decode('utf-8-sig').splitlines()))
  assert rows[1]==['Month','Mean Temp. Normal',' Precip. Normal']
  assert rows[2]==['','[degC]','[mm]']
  assert [int(r[0]) for r in rows[3:]]==list(range(1,13))
  assert [float(r[1]) for r in rows[3:]]==site['t']
  assert [float(r[2]) for r in rows[3:]]==site['p']
  print(site['code'],hashlib.sha256(raw).hexdigest(),rows[0][1])
