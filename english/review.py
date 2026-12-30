"""Create a private listening worksheet, or check its completeness. No TTS, uploads or automatic scoring."""
import argparse
import csv
from pathlib import Path
import sys
from build import ROOT, compile_course

BASE = ['batch','lesson','title','check','book_status']
DETAILS = ['drive_version','producer','reviewer','timecodes','english_heard','chinese_heard',
           'meaning_pauses','no_bgm','decision','notes']
START = ['hello 后一音节重读，morning 收 /ŋ/，晚间见面与告别不混',
         'B /biː/、P /piː/、G /dʒiː/、J /dʒeɪ/、K /keɪ/ 分别读字母名',
         'Tess 单词与 T-E-S-S 拼读分开，两个 S 都能听见，不念横线',
         'thanks 的起音 /θ/、末尾 /ks/，And you? 回问语气，近况与姓名不混',
         'Max 与 M-A-X 分开，拼写为三个字母，结尾衔接一支笔、两支笔']
FIELDS = BASE + DETAILS

def worksheet():
    for u in compile_course():
        for i,l in enumerate(u['lessons']):
            yield dict(batch=u['id'], lesson=l['id'], title=l['title'],
                       check=START[i] if u['id']=='B01' else u['sound']+' · '+l['example'],
                       book_status='候选待核' if u['pending'] else '已核单元目录')

def first_open(rows):
    official = list(worksheet())
    if len(rows) != len(official):
        raise ValueError('课数不符，请核对源表版本')
    for n, (row, expected) in enumerate(zip(rows,official)):
        if any(row.get(k)!=expected[k] for k in BASE):
            raise ValueError('课号、目录或核听点变更，请核对 '+expected['lesson'])
    for i in range(0,len(rows),5):
        batch = rows[i:i+5]
        if batch[0]['book_status']=='候选待核':
            return batch[0]['batch']+' 题名和细目待一手教材复核，暂缓送配音'
        errors=[]
        revisions=[]
        for row in batch:
            identify=lambda k: (row.get(k) or '').strip().casefold()
            if (not all(identify(k) for k in DETAILS)
                or identify('producer')==identify('reviewer')
                or any(identify(k) not in ('pass', 'fail') for k in DETAILS[4:9])):
                errors.append(row['lesson'])
            elif any(identify(k)=='fail' for k in DETAILS[4:9]):
                revisions.append(row['lesson'])
        if errors or revisions:
            message=[]
            if errors:
                message.append('尚未完成独立复听记录 · '+', '.join(errors))
            if revisions:
                message.append('复听退修 · '+', '.join(revisions))
            return (batch[0]['batch']+' '+'。'.join(message)+
                    '。暂缓下一批。未通过的课不能制片，已通过的课须有总调度明确授权方可单独制片。')
    return '所有批次记录齐备。请由总调度核对实物与独立复听证据。'

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    group=parser.add_mutually_exclusive_group()
    group.add_argument('--template', action='store_true')
    group.add_argument('--check',type=Path)
    args=parser.parse_args()
    if args.template:
        writer=csv.DictWriter(sys.stdout,fieldnames=FIELDS,lineterminator='\n')
        writer.writeheader()
        writer.writerows(worksheet())
    elif args.check:
        with args.check.open(encoding='utf-8-sig',newline='') as f:
            reader=csv.DictReader(f)
            if reader.fieldnames!=FIELDS:
                parser.error('表头与模板不符')
            print(first_open(list(reader)))
    else:
        parser.print_help()
