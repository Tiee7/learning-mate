"""Make a blank private five-row listening ledger for an indexed packet."""
import argparse
import csv
import json
from pathlib import Path
import sys

FIELDS = ['学科','批次','课号','标题','资料SHA256','原件提交','版本','稿件SHA256','Gemini写稿经办代号',
          'Gemini TTS经办代号','音轨SHA256','Drive回执代号','交齐时间','独立复听人代号','复听时间',
          '多音字','口误漏读','断句重音','稿音一致','问题时码','应读与实读','退修记录','复验记录','结论']


def rows(snapshot,subject,batch):
    first=snapshot['packets'].get(subject)
    if not first:
        raise ValueError('该学科未收录首包')
    match=[b for b in [first,*first.get('later',[])] if Path(b.get('path','')).stem==batch]
    if len(match)!=1 or len(match[0]['items'])!=5:
        raise ValueError('未找到唯一的五课批次')
    packet=match[0]
    if packet['flags'] or any(r['flags'] for r in packet['items']):
        raise ValueError('本批有待核标记，请先对照原件')
    for item in packet['items']:
        # Do not allow a formula in a spreadsheet cell copied from an external branch.
        title=item['title']
        if title.lstrip().startswith(('=','+','-','@')):
            title="'"+title
        row=[subject,batch,item['id'],title,packet['sha256'],first['sha']]
        yield row+['']*(len(FIELDS)-len(row))


if __name__=='__main__':
    s=json.loads((Path(__file__).resolve().parents[1]/'inventory.json').read_text())
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('subject',choices=s['subjects'])
    parser.add_argument('batch')
    args=parser.parse_args()
    try:
        records=list(rows(s,args.subject,args.batch))
    except ValueError as exc:
        parser.error(str(exc))
    writer=csv.writer(sys.stdout,lineterminator='\n')
    writer.writerow(FIELDS)
    writer.writerows(records)
