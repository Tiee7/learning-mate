"""Compile original authoring sheets into an offline lesson bank and production index."""
from pathlib import Path
import argparse, json, random, re
from oral import sequences

ROOT = Path(__file__).resolve().parent
BOOKS = dict(zip(('七上','七下','八上','八下','九上','九下'),('7s','7x','8s','8x','9s','9x')))
FOCUS = ('词汇与语音','语言结构','听说交流','阅读证据','写作迁移')
START = ('问候语用','字母与语音','拼读交流','话轮理解','写作迁移')
BASE = 'https://www.pep.com.cn/zslth/yyptzy/czyy/'
STANDARD = 'https://www.moe.gov.cn/srcsite/A26/s8001/202204/W020220420582349487953.pdf'
INTRO = 'https://www.pep.com.cn/xw/zt/hd/12/xjcjs/cz/202510/t20251024_2004130.html'
# Earlier skills to revisit, not hard locks. Unit entry remains open.
PREVIOUS = [
    (), (), (6,7), (3,4), (16,17), (7,17), (22,23), (32,), (22,23), (42,43),
    (11,22,32), (37,), (16,43), (12,48), (17,22), (42,72), (17,22,42), (82,84),
    (82,87), (37,57), (22,52), (102,), (67,), (42,72), (27,117), (32,122),
    (37,117), (97,), (32,127), (107,), (72,82), (87,137), (82,87), (162,),
    (82,162,167), (132,156), (18,32), (18,182), (22,82,162), (122,192), (17,182), (17,22),
    (32,137), (37,142), (132,177), (137,187), (82,122,152,162), (87,222), (217,239)
]

def heading(book, unit, title):
    return f'{book} · {unit} {title}'

def eid(n):
    return f'EN{n:03}'

def question(key, row):
    prompt, correct, wrong, why, trap = row
    assert correct != wrong, key
    answer = random.Random(key).randrange(2)
    return dict(id=key, prompt=prompt, options=[wrong,correct] if answer else [correct,wrong],
                answer=answer, why=why, trap=trap)

def source_rows():
    for grade in (7,8,9):
        path = ROOT/'curriculum'/f'g{grade}.txt'
        for block in re.split(r'\n\s*\n', path.read_text().strip()):
            fields = [[v.strip().replace('\\n','\n') for v in line.split('|')] for line in block.splitlines()]
            assert list(map(len, fields)) == [4,4,2]+[4]*5+[5]*9, (path, fields[0],list(map(len, fields)))
            assert all(v for line in fields for v in line), fields[0]
            yield fields

def typed_drills():
    groups = {}
    for grade in (7,8,9):
        for line in (ROOT/'practice'/f'g{grade}.tsv').read_text().splitlines():
            if not line.strip():
                continue
            bid, prompt, answers, hint, why = line.split('\t')
            accept = [item.strip() for item in answers.split('|')]
            assert all([prompt, hint, why, *accept]) and '___' in prompt, line
            group = groups.setdefault(bid, [])
            group.append(dict(id=f'{bid}-K{len(group)+1}',prompt=prompt,accept=accept,hint=hint,why=why))
    assert set(groups)=={f'B{i:02}' for i in range(1,50)}
    assert all(len(drills)==5 for drills in groups.values())
    return groups

def workshops():
    scenes={}
    raw=(ROOT/'practice'/'scenes.psv').read_text()
    notes=(ROOT/'practice'/'evidence.psv').read_text().strip().splitlines()
    assert len(notes)==49
    for i, block in enumerate(re.split(r'\n\s*\n', raw.strip()), 1):
        fields = [[part.strip() for part in row.split('|')] for row in block.splitlines()]
        assert list(map(len, fields)) == [6,3,3,3,4,4] and all(v for row in fields for v in row), fields[0]
        (bid,title,*lines),fact,gap,pair,*dialogue = fields
        batch,*topics=notes[i-1].split('|')
        assert batch==bid and len(set(topics))==len(topics)==4 and all(topics), batch
        assert bid == f'B{i:02}' and len(set(lines)) == 4, bid
        def evidence(row, count):
            prompt, refs, why = row
            assert len(set(refs)) == len(refs) == count and set(refs)<=set('1234'), row
            return dict(prompt=prompt, refs=sorted(int(r)-1 for r in refs), why=why)
        ref, word, hint=gap
        mask=int(ref)-1
        assert 0 <= mask < 4 and lines[mask].count(word)==1, gap
        turns = []
        for ask,example,groups,hint_text in dialogue:
            cues=[g.split('/') for g in groups.split(',')]
            assert len(cues)>=2 and all(all(g) for g in cues), groups
            assert all(any(c.lower() in example.lower() for c in g) for g in cues), (bid, example, cues)
            turns.append(dict(ask=ask,example=example,cues=cues,hint=hint_text))
        scenes[bid]=dict(title=title,lines=lines,topics=topics,fact=evidence(fact,1),pair=evidence(pair,2),
                         gap=dict(index=mask,word=word,hint=hint),turns=turns)
    assert len(scenes)==49
    return scenes

def layout(qs, n):
    # Stable stored indices preserve v1 progress. Shuffle only the display labels.
    rng=random.Random('display-'+str(n))
    target=list('AABBABAB'+('B' if n%2 else 'A'))
    while True:
        rng.shuffle(target)
        if not re.search(r'A{4}|B{4}', ''.join(target)) and len(set(target[-3:]))==2:
            break
    for q, side in zip(qs,target):
        q['displayOrder']=[0,1] if 'AB'[q['answer']]==side else [1,0]

def compile_course():
    practice = sequences()
    scenes=workshops()
    drills = typed_drills()
    units = []
    for n, rows in enumerate(source_rows(),1):
        book, unit, title, prereq = rows[0]
        bid = f'B{n:02}'
        speak, listen, sound, task = rows[1]
        demo, note = rows[2]
        lessons = []
        for index,(label, ask, point, example) in enumerate(rows[3:8]):
            num = (n-1)*5+index+1
            assert ask.endswith(('？','?')), (bid,ask)
            refs = [eid(i) for i in PREVIOUS[n-1]] if index==0 else [eid(num-1)]
            if n==1 and index in (3,4):
                refs = ['EN001','EN003'] if index==3 else [eid(i) for i in range(1,5)]
            lessons.append(dict(id=eid(num),title=label,focus=(START if n==1 else FOCUS)[index],
                                 ask=ask,point=point,example=example,requires=refs,rehearsal=practice[eid(num)]))
        qs = [question(f'{bid}-{name}', row) for name,row in zip(('D','L1','L2','L3','L4','L5','T1','T2','T3'),rows[8:])]
        layout(qs, n)
        units.append(dict(id=bid,scene=scenes[bid],book=book,unit=unit,title=title,pending=book=='九下',prereq=prereq,
                          task=task,speak=speak,listen=listen,sound=sound,demo=demo.split('~'),demoNote=note,
                          lessons=lessons,drill=drills[bid],diagnosis=qs[0],levels=qs[1:6],exam=qs[6:]))
    all_lessons = [l for u in units for l in u['lessons']]
    for i,l in enumerate(all_lessons):
        l['next'] = all_lessons[i+1]['ask'] if i+1<len(all_lessons) else ''
    return units

def sources(u):
    code=BOOKS[u['book']]
    link = f'[人教配套目录]({BASE}{code}/)' if not u['pending'] else f'[人教新教材结构]({INTRO})（只证实数量和选学性质）'
    return link + f'、[辅助定位](https://www.easethework.com/book/RJG{code.upper()}book.html)'

def generate_brief(u):
    book=u['book']
    heading_line = heading(book,u['unit'],u['title'])
    guard = '候选待核，禁止提交正式配音。九下题名及顺序仅按二手线索暂列。' if u['pending'] else '仅在上批五课已上传 Drive 且独立逐句复听通过后提交。'
    out=[f"# 英语 {u['id']} · {heading_line}",'',f"**{guard}**",'',
         '交 Gemini 使用 @oral-script-anti-hedge 分五课独立创作。每课以核心疑问开篇，呈现场景，给思考停顿，讲清证据，换条件再试，收尾接下一课。知识卡不是逐字稿，不念编号、音标、出处、答案标签或画面说明。禁用教材正文、歌曲、BGM 与合成替代音。只用 Gemini TTS。每课单独交 Drive，独立复听前不进下批和视频。','',
         f"人民教育出版社《义务教育教科书 英语》新修订六册系列 · {heading_line}。{sources(u)}。版权页印次、逐页对应待核。自拟拆课，非原教材课时。[课标三级]({STANDARD}#page={dict(七=34,八=35,九=37)[book[0]]})，另参照印刷页 19–23。",'',
         f"前置 · {u['prereq']}。口头任务 · {u['speak']}。听辨目标 · {u['listen']}。写作成果 · {u['task']}。",'',
         f"复听重点 · {u['sound']}。核对中英切换、专名、数字、时态词尾、多音字和意群。板书仅逐步显示下列必要例句、词块与证据，配图另用实际生图模型，文字后排。",'']
    for l,q in zip(u['lessons'],u['levels']):
        a=q['options'][q['answer']]
        b=q['options'][1-q['answer']]
        ending='下课问题 · '+l['next'] if l['next'] else '结课回看 · 交给同伴试演，按台词证据和舞台效果修订剧本。全套到此结束。'
        out += [f"## {l['id']} · {l['title']}（{l['focus']}）",'',
            f"- 开头问题 · {l['ask']}",f"- 前置 · {', '.join(l['requires']) or u['prereq']}",
            f"- 讲解与边界 · {l['point']}",f"- 原创示例 · {l['example']}",
            f"- 原创新题 · {q['prompt'].replace(chr(10),' / ')} 备选 “{a}” 与 “{b}”",
            f"- 答案 “{a}”。{q['why']} 易错处 · {q['trap']}", f"- {ending}",'']
    return '\n'.join(out)

def generate_index(units):
    out=['# 英语 · 六册课程任务树','',
         '每行是一批五课。课号可从同目录的静态服务直达。点资料包查看各课疑问、知识边界、例题、复听要求和下一课。电子版完整字段见 [course.js](../course.js)。前置建议仅用于补学。','',
         '每批均已编写五张知识卡、一次前置诊断、一次词块演示、五道键入变式、一篇原创短文及五级读说练习、五级选择练习与三道通关题，含错因与口笔任务。另有逐课独立[口语五级活动](../practice/ORAL.md)。[B01 前四课](../audit/B01-LISTENING-v2.md)与 [EN005 第三版](../audit/EN005-v3-listening.md)完成独立模型听审、字幕、无 BGM 视频与时间码归档。[B02 返修复听](../audit/B02-LISTENING-v2.md)后，五课无背景音乐视频均已交付。[B03 返修复听](../audit/B03-LISTENING-v2.md)通过，五课已交付，保留 EN013 首版。[B04 备料](../briefs/B04-HANDOFF.md)待总调度安排。全套待正式印次核实与教师终审。另见[24 课语法语音旧稿双向表](../audit/legacy24/)。口笔表达为自评，不以选择题代替听说验收。','']
    for book in BOOKS:
        out += [f'## {book}', '', '九下仅有数量获官方证实。所有标题、对应关系和次序待核，暂缓送配音。' if book=='九下' else '单元顺序按出版社配套目录。细目为自拟教学路径。','',
                '|批次与资料|教材位置|前置与诊断|单元交付|','|---|---|---|---|']
        for u in [u for u in units if u['book']==book]:
            bid=u['id']
            out += [f"|[{bid}](../briefs/{bid}.md)|[{u['unit']} {u['title']}](../index.html#{bid})|{u['prereq']}|{u['task']}|"]
        out += ['','|课号|知识点|建议前置|开场问题|下一课|','|---|---|---|---|---|']
        for u in [u for u in units if u['book']==book]:
            for l in u['lessons']:
                next_id=eid(int(l['id'][2:])+1) if l['next'] else '结课'
                out.append(f"|[{l['id']}](../index.html#{l['id']})|{l['title']}|{'、'.join(l['requires']) or '小学衔接'}|{l['ask']}|{next_id}|")
        out.append('')
    return '\n'.join(out)

def outputs(units):
    yield ROOT/'course.js', '// Generated by build.py from curriculum/g*.txt and practice sheets\nwindow.ENGLISH = '+json.dumps(units,ensure_ascii=False,indent=2)+';\n'
    for u in units[1:]:
        yield ROOT/'briefs'/f"{u['id']}.md", generate_brief(u)
    yield ROOT/'curriculum'/'INDEX.md', generate_index(units)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--check',action='store_true',help='fail when generated files differ')
    args=parser.parse_args()
    units=compile_course()
    assert len(units)==49
    for path, content in outputs(units):
        if args.check:
            assert path.read_text()==content, f'Outdated {path}'
        else:
            path.write_text(content)
