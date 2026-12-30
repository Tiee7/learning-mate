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
def hints(subject, heading, body, intro=''):
    # Only index an explicit term in the lesson header or local context.
    position = ''
    term = ''
    if subject=='english':
        position = heading.split(' · ',1)[-1]
    elif subject=='geography':
        position = next((x.split(' · TOC-')[0] for x in body.splitlines() if 'TOC-' in x),'')
    elif subject=='physics':
        position = next((x.split('，')[0][2:] for x in body.splitlines() if re.match(r'- [八九][上下全] ',x)),'')
    elif subject=='chemistry':
        position = next((x.split('教材与课标')[-1].split(' · ')[0].strip() for x in body.splitlines() if '教材与课标' in x),'')
    elif subject=='biology':
        line=re.search(r'^([七八][上下] · 第 [0-9]+ 章 · [^。]+)',body,re.M)
        position=line[1] if line else ''
    elif subject=='chinese':
        match=re.search(r'《语文》([七八九]年级[上下]册第[一二三四五六]单元)',intro)
        position=match[1] if match else ''
    elif subject=='history':
        match=re.search(r'^教材　(.+?)[。](第[0-9]+单元第[0-9]+课)',body,re.M)
        if match:
            position=match[1].split(' · ')[0]+' · '+match[2]
        elif '前置与取材' in body:
            position='跨册原创专题'
    elif subject=='mathematics':
        match=re.search(r'\[([七八九]年级[上下]册 · [^\]]+)\]',body)
        position=match[1] if match else ''
    elif subject=='civics':
        position=next((x.split('。')[1] for x in body.splitlines() if x.startswith('- 统编六三制') and '。' in x),'')
    term_match = re.search(r'([七八九])(?:年级)?([上下全])',position or heading)
    if term_match:
        term = ''.join(term_match.groups())
    elif '跨册实践' in body or '跨册原创' in position:
        term = '跨册'
    elif re.search(r'\b[A-Z]+01\b',heading):
        term = {'history':'七下','geography':'七上','english':'七上','chinese':'七上',
                'civics':'七上','mathematics':'七上'}.get(subject,'')
    pre = re.search(r'(?:先修|前置)([^。\n]+)',body)
    refs = re.findall(r'(?<![A-Z])(?:EP[A-Z]+|EN|CH|G|[789][AB])\d+',pre[1]) if pre else []
    if '前置与取材' in body:
        refs.extend(re.findall(r'^([789][AB]\d+) ',body,re.M))
    result=dict(term=term or '待核',chapter=position or heading)
    if refs:
        result['requires']=refs
    return result


def linked(lines, head, intro):
    return any(head['id'] in line or head['title'].removesuffix('（跨册原创专题，无教材课号）') in line or
               ('下课问题' in line and line.split('·')[-1].strip() in intro)
               for line in lines)



def packet(md,subject=''):
    headers = list(HEADER.finditer(md))
    checks = [('技能','@oral-script-anti-hedge'),('配音','Gemini TTS'),('网盘','Drive'),
              ('独立复听','独立|另一位'),('来源链接','https://'),('课标','课标|课程标准')]
    flags = [label for label, pattern in checks if not re.search(pattern,md)]
    items = []
    if '候选待核，禁止提交正式配音' in md:
        flags.append('候选待核，禁配音')
    if subject=="geography" and "禁止整包投产" in md:
        flags.append("跨册禁整包送制")
    elif subject=="geography" and "禁止重配" in md:
        flags.append("旧稿音禁重配")
    if '暂不按新版录制' in md:
        flags.append('新版待核')
    if len(headers)!=5:
        flags.append('五课标题')
    for i, m in enumerate(headers):
        key,title = m.groups()
        body = md[m.end():headers[i+1].start() if i+1<len(headers) else len(md)]
        checks = [('开头问题',r'[？?]'),('新题','新题|自测|练习|原创题'),
                  ('答案',r'答|参考解|参考判断|参考示例|参考要点'),('素材','素材|板书|画面|图示|路程标记')]
        issues = [name for name, rx in checks if not re.search(rx,body)]
        if '目录待正式核对' in body or '修订教学目录暂编' in body and key.startswith('9B'):
            issues.append('目录待核')
        if '旧版过渡' in body:
            issues.append('旧版过渡')
        if '素材' in issues and re.search(r'板书|素材',md[:headers[0].start()]):
            issues.remove('素材')
        previews = re.findall(r'(?:下(?:一)?[课节步]|衔接|预告|收束|结课回看|EPC\d+《)[^\n]+',body)
        if i+1<len(headers):
            h=headers[i+1]
            if not linked(previews,dict(zip(['id','title'],h.groups())),md[h.end():].split('## ')[0]):
                issues.append('下课衔接')
        elif not previews:
            issues.append('下课衔接')
        items.append(dict(id=key,title=title.strip(),line=1+md.count('\n',0,m.start()),flags=issues,
                          **hints(subject,md.splitlines()[0].lstrip('# '),body,md[:headers[0].start()])))
    if len({x['id'] for x in items}) != len(items):
        flags.append('重复编号')
    return dict(flags=flags,items=items,sha256=hashlib.sha256(md.encode()).hexdigest())


def scan(repo, subject, ref):
    sha = git(repo,'rev-parse','--verify',ref+'^{commit}').strip()
    files = git(repo,'ls-tree','-r','--name-only',sha,'--',subject+'/').splitlines()
    briefs = sorted([f for f in files if re.search('/(batches|briefs)/[BH][0-9]+\\.md$',f)],
                    key=lambda f:int(re.search(r'(\d+)\.md$',f)[1]))
    data = dict(sha=sha,subject=subject)
    if not briefs or not re.search(r'01\.md$',briefs[0]):
        return dict(**data,flags=['首包路径待查'],items=[])
    batches=[]
    for path in briefs:
        md=git(repo,'show',sha+':'+path)
        batch=dict(path=path,**packet(md,subject))
        batches.append(batch)
    for current, following in zip(batches,batches[1:]):
        if not current['items'] or not following['items']:
            continue
        head=following['items'][0]
        tail=git(repo,'show',sha+':'+current['path']).splitlines()[current['items'][-1]['line']:]
        links=[l for l in tail if re.search(r'下(?:一)?[课节步]|衔接|预告|EPC\d+《',l)]
        next_intro=git(repo,'show',sha+':'+following['path']).splitlines()[head['line']:head['line']+3]
        if not linked(links, head, '\n'.join(next_intro)):
            current['items'][-1]['flags'].append('跨批预告')
    seen = set()
    for idx, batch in enumerate(batches,1):
        if int(re.search(r'(\d+)\.md$',batch['path'])[1]) != idx:
            batch['flags'].append('批次顺序')
        for item in batch['items']:
            if item['id'] in seen:
                item['flags'].append('跨批重复编号')
            if any(x not in seen and not x.startswith(('EPG','7A')) for x in item.get('requires',[])):
                item['flags'].append('前置顺序')
            seen.add(item['id'])
    if subject=='biology' and 'biology/briefs/TAIL.md' in files:
        tail='biology/briefs/TAIL.md'
        extra=packet(git(repo,'show',sha+':'+tail),subject)
        assert [i['id'] for i in extra['items']]==['EPB051','EPB052','EPB053']
        extra['flags']=['不足五课，禁送制' if f=='五课标题' else f for f in extra['flags']]
        data['tail']=dict(path=tail,**extra)
    return dict(**data,**batches[0],later=batches[1:])


def build(repo, mr, lock=None):
    refs = set(git(repo,'for-each-ref','--format=%(refname:short)','refs/remotes').splitlines())
    packets = {}
    for subject in SUBJECTS:
        ref = 'origin/edu/20261231-'+BRANCH.get(subject,subject)
        if lock:
            if subject not in lock['packets']:
                continue
            ref = lock['packets'][subject]['sha']
            if not re.fullmatch('[a-f0-9]{40}',ref):
                raise ValueError('expected a locked commit ID')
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
    print(json.dumps(snapshot,ensure_ascii=False,separators=(',',':')))
