"""Cross-check task references with mrcloud's own detail identifiers. No third-party data imported."""
import csv, json, os, re, subprocess, sys
from pathlib import Path
from collections import defaultdict
path=Path(os.environ['MRCLOUD_GEO'])
project=Path(__file__).resolve().parents[1]
pin='522dfffeccebf8eb6860fe92d85edcc921db0ca3'
assert subprocess.check_output(['git','-C',str(path),'rev-parse','HEAD'],text=True).strip()==pin
tasks=json.loads(subprocess.check_output(['node','-p',"JSON.stringify(require('./catalog.js').course)"],cwd=project))
paragraphs=defaultdict(set)
for task in tasks:
    for span,_,_ in task['refs']:
        first,*last=map(int,span.split('-'))
        for n in range(first,(last or [first])[0]+1):
            paragraphs[task['toc']+'-P'+str(n).zfill(2)].add(task['id'])
by_task=defaultdict(list)
details={}
with (path/'ALL-NARRATION-coverage.csv').open(encoding='utf-8-sig') as f:
    for row in csv.DictReader(f):
        identifier=row['item_id']
        if not re.fullmatch(r'(?:K7[A-D]|C[23])-\d{3}',identifier): continue
        assert identifier not in details
        refs=[p.strip() for p in row['paragraph_ids'].split(';')]
        assert all(p in paragraphs for p in refs), (identifier,refs)
        # If a paragraph belongs to two tasks, prefer the one covering all listed paragraphs.
        owners=set.intersection(*(paragraphs[p] for p in refs))
        if not owners: owners=set.union(*(paragraphs[p] for p in refs))
        if identifier=='K7A-039':
            # P06 contains tropical monsoon/desert material. P10 actually addresses mountains.
            assert refs==['TOC-018-P06','TOC-018-P10']
            owners=paragraphs['TOC-018-P10'].copy()
            assert owners=={'G06'}
        details[identifier]=owners
        for owner in sorted(owners): by_task[owner].append(identifier)
assert len(details)==410
url='https://github.com/Tiee7/mrcloud/blob/'+pin+'/geography/'
lines=['# 细查点回查表','',
       '本表用 [mrcloud 自有细查表]('+url+'ALL-NARRATION-coverage.csv)的标识回查 [统一资料稿]('+url+'ALL-NARRATION.md)。只关联项目细查号，不搬运外部图谱字段或题库。配合[任务树](TASKS.md)查看教材章、节、目录起页和前置关系。','',
       '共 410 个不同细查号。第二章 37、第三章 62、七上其余章节 49、七下 89、八上 80、八下 93。按每点所列段号找到包含这些段落的任务。若只能分段归入多课，则并列。段号命中表示可以追查，不能证明内容深度或成片逐点通过。第一章在原表没有同系列细查号，另列对应旧片点位表。','',
       '人工校正一处关联。原表 K7A-039 指向 TOC-018 的 P06 与 P10，P06 是热带季风和沙漠分布，P10 才是高原山地垂直变化。本表只把该点列入 G06。K7A-041 跨两课，共用 P04，各批核对时只计一个不同标识。第一章的 6、6、8 条单集点位另查，不与这 410 项直接相加。','',
       '| 学习任务 | 细查号或旧片点位表 | 对应资料段 |','|---|---|---|']
for task in tasks:
    i=task['id']
    matches='、'.join(by_task[i])
    if not matches:
        assert i in {'EPG001','EPG002','EPG003'},i
        matches='[第一章单集点位]('+url+'episodes/'+i+'/coverage-v1.2.csv)'
    where='、'.join('['+task['toc']+' P'+span+']('+url+'ALL-NARRATION.md#L'+str(a)+'-L'+str(b)+')' for span,a,b in task['refs'])
    lines.append('| '+i+' '+task['title']+' | '+matches+' | '+where+' |')
body='\n'.join(lines)+'\n'
if '--check' in sys.argv:
    assert (project/'POINTS.md').read_text()==body
    print('410 detail IDs, 85 task rows verified')
else: print(body,end='')
