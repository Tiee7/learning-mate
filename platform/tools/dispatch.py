"""Package pinned first briefs and blank review sheets, offline. Does not submit anything."""
import argparse
import csv
from hashlib import sha256
import io
import json
from pathlib import Path
import re
import zipfile

from inventory import SUBJECTS, git
from ledger import FIELDS, rows


def make(snapshot,repo):
    out=io.BytesIO()
    checks=[]
    with zipfile.ZipFile(out,'w',compression=zipfile.ZIP_DEFLATED) as z:
        for subject,first in snapshot['packets'].items():
            if subject not in SUBJECTS or not re.fullmatch('[a-f0-9]{40}',first['sha']):
                raise ValueError('invalid subject or commit')
            path=first.get('path','')
            if not re.fullmatch(subject+r'/(?:briefs|batches)/[A-Z]+01\.md',path):
                raise ValueError('expected a first packet: '+subject)
            source=git(repo,'show',first['sha']+':'+path).encode()
            if sha256(source).hexdigest()!=first['sha256']:
                raise ValueError('source changed: '+subject)
            batch=Path(path).stem
            sheet=io.StringIO()
            writer=csv.writer(sheet,lineterminator='\n')
            writer.writerow(FIELDS)
            writer.writerows(rows(snapshot,subject,batch))
            dest=subject+'/'+subject+'-'+batch+'.md'
            z.writestr(dest,source)
            z.writestr(subject+'/review-blank.csv',sheet.getvalue().encode('utf-8-sig'))
            checks.append(first['sha256']+'  '+dest)
        if not checks:
            raise ValueError('no first packets')
        z.writestr('SHA256SUMS','\n'.join(checks)+'\n')
        z.writestr('PACKETS.md',(Path(__file__).resolve().parents[1]/'PACKETS.md').read_bytes())
    result=out.getvalue()
    with zipfile.ZipFile(io.BytesIO(result)) as z:
        if z.testzip() or any(sha256(z.read(line[66:])).hexdigest()!=line[:64] for line in checks):
            raise ValueError('invalid archive')
    return result


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('repo',type=Path,help='local learning-mate checkout with all indexed commits')
    parser.add_argument('out',type=Path,help='new archive path outside Git')
    args=parser.parse_args()
    base=Path(__file__).resolve().parents[1]
    if args.out.resolve().is_relative_to(base.parent):
        parser.error('keep exported files outside the checkout')
    data=make(json.loads((base/'inventory.json').read_text()),args.repo)
    with args.out.open('xb') as f:
        f.write(data)
    print(len(data),'bytes, SHA-256',sha256(data).hexdigest())
