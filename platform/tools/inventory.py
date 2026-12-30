"""Build a metadata-only snapshot from local files and Git refs, never from lesson bodies."""
import argparse
import csv
import hashlib
import json
from pathlib import Path
import re
import subprocess

SUBJECTS = {
    'chinese': '语文', 'mathematics': '数学', 'english': '英语', 'physics': '物理',
    'chemistry': '化学', 'biology': '生物', 'geography': '地理', 'history': '历史', 'civics': '道德与法治'
}
BRANCH = {'mathematics':'math', 'civics':'morality-law'}
BASE = '371d1358d472dbe91912e9311b3ae434d46ab80e'
ARCHIVE = '522dfffeccebf8eb6860fe92d85edcc921db0ca3'


def git(repo, *args):
    return subprocess.check_output(['git','-C',str(repo),*args]).decode('utf-8')


def legacy(mr, repo):
    # Original app indexes each point by day and within-day position.
    src = git(repo, 'show', BASE+':data.js')
    app = git(repo, 'show', BASE+':app.js')
    units = re.search(r'const units=\[(.+?)\]',app)[1].replace("'",'').split(',')
    ends = [int(n) for n in re.search(r'unit=\[([0-9,]+)\]',app)[1].split(',')]
    entries = []
    for day,row in enumerate(src.split('`')[1].splitlines(),1):
        name,*parts = row.split('|')
        unit = units[next(i for i,end in enumerate(ends) if day <= end)]
        entries.append(dict(subject='geography',id=f'geo-{day}-1',title=name,term='七上',
                            chapter=unit,kind='interactive',points=len(parts),
                            path=f'../index.html#geo-{day}-1'))
    with (mr/'geography/episode-chapter-map.csv').open(encoding='utf-8-sig') as rows:
        for r in csv.DictReader(rows):
            key = r['video_id']
            path = f'geography/episodes/{key}/brief.md'
            title = (mr/path).read_text().splitlines()[0].split('｜')[1]
            entries.append(dict(subject='geography',id=key,title=title,term='七上',
                                chapter=r['chapter']+' · '+r['section'],kind='video',path=path))
    for r in json.loads((mr/'history/episodes.json').read_text()):
        entries.append(dict(subject='history',id=r['id'],title=r['title'],term='七上',
                            chapter=r['era']+' · '+r['chapters'][0]['source'].split('，')[0],
                            kind='video',path=f"history/episodes/{r['id']}/brief.md"))
    index=(mr/'biology/curriculum/COURSE-INDEX.md').read_text()
    for line in index.splitlines():
        if not line.startswith('| [EPB'):
            continue
        name, pre, points, position, _ = map(str.strip, line.strip('|').split('|'))
        key = name[1:7]
        term = '、'.join(dict.fromkeys(re.findall('[七八九][上下]',position)))
        entries.append(dict(subject='biology',id=key,title=name.split(') ')[1],term=term,
                            chapter=position,kind='draft',points=len(points.split()),
                            requires=re.findall('EPB[0-9]+',pre),path='biology/ALL-NARRATION.md#'+key))
    # Check the actual MP4 paths. An index or old "planned" status isn't proof of media.
    if (mr/'tree.json').exists():
        tree = json.loads((mr/'tree.json').read_text())
        if tree['sha'] != ARCHIVE or tree['truncated']:
            raise ValueError('wrong or partial tree')
        paths = [i['path'] for i in tree['tree'] if i.get('size',0)>0]
    else:
        if git(mr,'rev-parse','HEAD').strip() != ARCHIVE or git(mr,'status','--porcelain').strip():
            raise ValueError('use a clean archive checkout at the pinned revision')
        paths = git(mr,'ls-tree','-r','--name-only','HEAD').splitlines()
    for e in entries:
        if e['kind']=='video':
            folder = e['path'].removesuffix('brief.md')
            match, = [p for p in paths if p.startswith(folder) and p.endswith('.mp4')]
            e['media'] = match.split('/')[-1]
    return entries


# Light structural lint only. It cannot judge the validity of a source or the quality of teaching.
HEADER = re.compile(r'^##+\s+([A-Z0-9-]*[A-Z][A-Z0-9-]*\d+)[ ｜·　|]+(.+)$', re.M)
def packet(md):
    headers = list(HEADER.finditer(md))
    checks = [('技能','@oral-script-anti-hedge'),('配音','Gemini TTS'),('网盘','Drive'),
              ('独立复听','独立|另一位'),('来源链接','https://'),('课标','课标|课程标准')]
    flags = [label for label, pattern in checks if not re.search(pattern,md)]
    items = []
    if len(headers)!=5:
        flags.append('五课标题')
    for i, m in enumerate(headers):
        key,title = m.groups()
        body = md[m.end():headers[i+1].start() if i+1<len(headers) else len(md)]
        checks = [('开头问题',r'[？?]'),('新题','新题|自测|练习|原创题'),
                  ('答案',r'答|参考解|参考判断|参考示例|参考要点'),('素材','素材|板书|画面|图示|路程标记')]
        issues = [name for name, rx in checks if not re.search(rx,body)]
        preview = re.search(r'(?:下(?:一)?[课节]|衔接|预告)[^\n]+',body)
        if not preview or i+1<len(headers) and not any(s in preview[0] for s in headers[i+1].groups()):
            issues.append('下课衔接')
        items.append(dict(id=key,title=title.strip(),line=1+md.count('\n',0,m.start()),flags=issues))
    if len({x['id'] for x in items}) != len(items):
        flags.append('重复编号')
    return dict(flags=flags,items=items,sha256=hashlib.sha256(md.encode()).hexdigest())


def scan(repo, subject, ref):
    sha = git(repo,'rev-parse','--verify',ref+'^{commit}').strip()
    files = git(repo,'ls-tree','-r','--name-only',sha,'--',subject+'/').splitlines()
    briefs = [f for f in files if re.search('/(batches|briefs)/[^/]*01[^/]*\\.md$',f,re.I)]
    data = dict(sha=sha,subject=subject)
    if len(briefs)!=1:
        return dict(**data,flags=['首包路径待查'],items=[])
    md = git(repo,'show',sha+':'+briefs[0])
    return dict(**data,path=briefs[0],**packet(md))


def build(repo, mr, lock=None):
    refs = set(git(repo,'for-each-ref','--format=%(refname:short)','refs/remotes').splitlines())
    packets = {}
    for subject in SUBJECTS:
        ref = 'origin/edu/20261231-'+BRANCH.get(subject,subject)
        if lock:
            if subject not in lock['packets']:
                continue
            ref = lock['packets'][subject]['sha']
        elif ref not in refs:
            continue
        packets[subject] = scan(repo,subject,ref)
    return dict(base=BASE,archive=ARCHIVE,subjects=SUBJECTS,legacy=legacy(mr,repo),packets=packets)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('repo',type=Path,help='learning-mate, with origin/edu/* refs')
    parser.add_argument('mr',type=Path,help='clean mrcloud checkout, or verified metadata with tree.json')
    parser.add_argument('--lock',type=Path,help='reuse the subject commits from a previous snapshot')
    args=parser.parse_args()
    snapshot=build(args.repo,args.mr,json.loads(args.lock.read_text()) if args.lock else None)
    print(json.dumps(snapshot,ensure_ascii=False,indent=2))
