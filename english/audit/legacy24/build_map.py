"""Read manually reviewed line references, produce reciprocal maps and verify a private original."""
from pathlib import Path
import hashlib,sys,re,csv,io,json,argparse
from collections import Counter,defaultdict

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
EXPECTED='6e1e5679c1dd496aee20b6175ea9e8d190ba0116f1feb30d88f7698a08e42337'

def tables():
    bank=json.loads((ROOT/'course.js').read_text().split('window.ENGLISH = ',1)[1].strip().removesuffix(';'))
    meta={}
    for i,row in enumerate((HERE/'notes.psv').read_text().splitlines(),1):
        number,start,title,key,action,age,keep,fix,sound,refs=row.split('|')
        assert number==f'{i:02}' and re.fullmatch('[ABCD][35]',key)
        meta['G'+number]=(int(start),title,key,action,age,keep,fix,sound,refs)
    assert len(meta)==24
    groups=[x.split('|') for x in (HERE/'links.psv').read_text().splitlines()]
    assert len(bank)==len(groups)==49
    records=[]; inverse=defaultdict(list)
    for u,(bid,*mappings) in zip(bank,groups):
        assert u['id']==bid and len(mappings)==5
        for i,(lesson,mapping) in enumerate(zip(u['lessons'],mappings)):
            id=lesson['id']
            assert id==f'EN{len(records)+1:03}'
            ptr,reason=mapping.split(' ',1)
            mode='无直接段' if ptr=='—' else '支架' if ptr.startswith('~') else '同点'
            refs=defaultdict(list)
            if mode!='无直接段':
                for num in map(int,ptr.lstrip('~').split(',')):
                    anchor=max(k for k,r in meta.items() if r[0]<num)
                    refs[anchor].append(num)
                for g,numbers in refs.items():
                    inverse[g].append((id,mode,numbers))
            show=' / '.join(g+' L'+','.join(map(str,ns)) for g,ns in refs.items())
            lessonref=f"english/briefs/{bid}.md"
            r=lesson['rehearsal']
            records.append([id,bid,u['book'],u['unit']+' '+u['title'],'九下候选，暂停送配音' if u['pending'] else '已核单元目录，印次待核',lesson['title'],lesson['focus'],lesson['point'],mode,show or '—',reason,lessonref,id+'-R3',r['blank'].replace('___',r['fill']),bid+'-L'+str(i+1),u['levels'][i]['prompt'],u['scene']['title'],u['task']])
    assert len(records)==245 and len({x[0] for x in records})==245
    assert set(meta)==set(inverse)
    assert sum(x[4].startswith('九下') for x in records)==35
    return meta,records,inverse

def verify_source(path,meta,inverse):
    src=path.read_bytes()
    assert len(src)==97935 and hashlib.sha256(src).hexdigest()==EXPECTED
    text=src.decode('utf-8'); lines=text.splitlines()
    assert len(lines)==991
    starts=[i+1 for i,l in enumerate(lines) if l.startswith('### 第 ')]
    assert starts==[r[0] for r in meta.values()]
    cover=text.split('## 知识点')[1].split('## V2')[0]
    ids=lambda x:re.findall(r'cne_j\d+',x)
    numbering=ids(cover)
    assert len(numbering)==len(set(numbering))==88
    screen_total=0
    for j,(g,data) in enumerate(meta.items()):
        start,title,key,*_=data
        section='\n'.join(lines[start-1:starts[j+1]-1 if j<23 else 991])
        assert f'第 {j+1} 课' in section.splitlines()[0]
        assert re.findall('正确答案是 ([A-D])',section)==[key[0]]
        assert re.findall(r'停顿 (\d) 秒',section.split('#### 屏显')[0])==[key[1]]
        hdr=ids(re.search('<!-- topics:(.*?)-->',section)[1])
        entry=next(l for l in cover.splitlines() if l.startswith(f'| 第 {j+1} 课 |'))
        screen=section.split('#### 屏显')[1]
        assert hdr==ids(entry) and set(hdr)<=set(ids(screen))
        screen_total+=len(re.findall(r'^\| \d+ \|',screen,re.M))
        for id,mode,nums in inverse[g]:
            for n in nums:
                assert lines[n-1].strip() and lines[n-1][0] not in '|#<[>' and n<start+len(section.split('#### 随堂题')[0].splitlines()),(g,id,n)
    print('PASS source fingerprint, 991 lines, 24 lesson boundaries, 24 keys and pause labels, 88 distinct internal IDs,',screen_total,'screen notes')

def to_csv(rows):
    out=io.StringIO();csv.writer(out,lineterminator='\n').writerows([[str(cell).replace('\n',' / ') for cell in row] for row in rows]);return out.getvalue()

def render(meta,records,inverse):
    header='课号|批次|册|单元|版本边界|课名|任务|当前知识点|复用关系|旧稿锚点|复用依据与缺口|知识包路径|口语选词号|核对用正确填入|对应单元级别|该级题面|单元读说材料|单元交付'.split('|')
    yield 'by-course.csv',to_csv([header,*records])
    reverse=['旧稿号|起始行|主题|原题键|标注秒数|复核动作|适用建议|可提取内容|问题与修订范围|录制前后应核|依据索引|同点课|支架课|对应原稿行号'.split('|')]
    index=['# 24 课旧稿逐课复核与反查','','按原稿逻辑行计数，包含空行。原题键只记录源稿选择，括号内是标注停顿。正文位置、可取部分、需改原因和建议复听点分列。**下列均未获原声验收。** [复核范围与来源编号](README.md) · [按当前 245 课反查](by-course.csv) · [按旧课筛选](by-script.csv)','']
    for g,(start,title,key,action,age,keep,fix,sound,refs) in meta.items():
        direct=' '.join(k for k,m,n in inverse[g] if m=='同点') or '—'
        support=' '.join(k for k,m,n in inverse[g] if m=='支架') or '—'
        loci=' / '.join(k+' L'+','.join(map(str,n)) for k,m,n in inverse[g])
        reverse.append([g,start,title,key[0],key[1],action,age,keep,fix,sound,refs,direct,support,loci])
        index += [f'## {g} · {title}', '',f'原稿 L{start} 起 · 原键 {key[0]}（{key[1]} 秒） · {action} · {age}。', '',f'- **可提取**　{keep}',f'- **复核**　{fix}',f'- **待听**　{sound}',f'- **依据**　{refs}',f'- **同点课**　{direct}',f'- **支架课**　{support}','']
    yield 'by-script.csv',to_csv(reverse)
    yield 'review.md','\n'.join(index)
    inbound={(e[0],k,e[8],tuple(map(int,x.split(',')))) for e in records for k,x in re.findall(r'(G\d+) L([\d,]+)',e[9])}
    outbound={(id,g,mode,tuple(ns)) for g,rows in inverse.items() for id,mode,ns in rows}
    assert inbound==outbound
    print(len(inbound),'reciprocal pairs',dict(Counter(e[8] for e in records)),dict(Counter(x[3] for x in meta.values())))
    print('pauses',Counter(x[2][1] for x in meta.values()))

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--source',type=Path)
    parser.add_argument('--check',action='store_true')
    opts=parser.parse_args()
    data=tables()
    if opts.source:verify_source(opts.source,data[0],data[2])
    for name,body in render(*data):
        path=HERE/name
        if opts.check:
            assert path.read_bytes()==body.encode(),name
        else:
            path.write_bytes(body.encode())
