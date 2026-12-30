"""Export B04 as a schema-1 bank, optionally adding an authorised local Unit 1 bank."""
import argparse
import json
import os
from pathlib import Path
import sys

COURSE = Path(__file__).resolve().parents[1] / 'course.js'
PENDING = 'pending_primary_text_check'
# Keys are stable course IDs. The existing picker compares BOTH point and group.
LINKS = {
    'B04-D':  ('identity_question', 'identity_question', '确认姓名拼写'),
    'B04-L1': ('name_parts', 'name_parts', '从栏位辨认姓和名'),
    'B04-L2': ('be_subject', 'be_plural_head', '复数名词作主语'),
    'B04-L3': ('be_question', 'be_short_reply_person', '简答的人称转换'),
    'B04-L4': ('profile_reading', 'profile_reading', '从简介定位来源'),
    'B04-L5': ('class_expression', 'class_expression', '区分班级和年级'),
    'B04-T1': ('be_subject', 'be_pronoun_agreement', '代词与 be 搭配'),
    'B04-T2': ('identity_question', 'identity_question', '询问来源'),
    'B04-T3': ('possessive', 'possessive', '用物主限定词修饰名词'),
}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def new_questions():
    # course.js contains a JSON assignment. Never evaluate JS or load executable inputs.
    data = COURSE.read_text(encoding='utf-8').split('window.ENGLISH = ', 1)
    require(len(data) == 2, '请先用 build.py 生成 course.js。')
    units = json.loads(data[1].strip().removesuffix(';'))
    matches = [u for u in units if u['id'] == 'B04']
    require(len(matches) == 1, '课程中需有且仅有一个 B04。')
    unit = matches[0]
    require((unit['book'], unit['unit'], unit['title']) == ('七上', 'Unit 1', 'You and Me'),
            'B04 教材映射已变，请重新核对。')
    rows = [unit['diagnosis'], *unit['levels'], *unit['exam']]
    require([q['id'] for q in rows] == list(LINKS), 'B04 题号或顺序已变，请复核知识点。')
    result = []
    for row in rows:
        code = row['id']
        point, group, label = LINKS[code]
        require(len(row['options']) == 2 and row['answer'] in (0, 1), 'B04 题型已变。')
        options = [
            dict(id=letter, text=text, explanation=row['why'] if index == row['answer'] else row['trap'])
            for index, (letter, text) in enumerate(zip('AB', row['options']))
        ]
        result.append(dict(
            id=code, unitId='u1', type='single_choice', knowledgePoint=label,
            knowledgePointId=point, variantGroupId=group, variantQuestionIds=[],
            prompt=row['prompt'], options=options, answerId=options[row['answer']]['id'],
            explanation=row['why'], origin='original', alignmentStatus=PENDING, tags=['B04'],
        ))
    return result


def validate(questions):
    def valid(s):
        return isinstance(s, str) and s and s == s.strip()

    ids = set()
    for i, q in enumerate(questions, 1):
        error = f'第 {i} 题缺字段、题型不支持或 ID 重复。'
        require(isinstance(q, dict) and q.get('unitId') == 'u1' and not q.get('variant'), error)
        for key in ('id', 'knowledgePoint', 'knowledgePointId', 'variantGroupId', 'prompt', 'explanation'):
            require(valid(q.get(key)), error)
        require(q['id'] not in ids, error)
        ids.add(q['id'])
        choices = q.get('options')
        require(isinstance(choices, list) and len(choices) >= 2, error)
        for item in choices:
            require(isinstance(item, dict) and all(valid(item.get(k)) for k in ('id', 'text', 'explanation')), error)
        keys = {item['id'] for item in choices}
        require(len(keys) == len(choices) and valid(q.get('answerId')) and q['answerId'] in keys, error)
    for q in questions:
        refs = q.get('variantQuestionIds', [])
        require(isinstance(refs, list) and all(valid(ref) and ref in ids and ref != q['id'] for ref in refs),
                '存在无效变式引用。')


def bank(base=None):
    fresh = new_questions()
    initial = [q['id'] for q in fresh]
    old = []
    if base is not None:
        require(isinstance(base, dict) and base.get('schemaVersion') == 1
                and isinstance(base.get('metadata'), dict) and base['metadata'].get('unitId') == 'u1'
                and isinstance(base.get('questions'), list) and len(base['questions']) == 68,
                '请提供原型可导入的 Unit 1、schemaVersion 1、68 题 JSON。')
        old = base['questions']
        validate(old)
        require(not set(initial).intersection(q['id'] for q in old), '题号与 B04 冲突。')
        require(not {q['prompt'] for q in old}.intersection(q['prompt'] for q in fresh), '发现重复题干。')
        # Add a distinct topic. The new be items already supply "not" and test agreement.
        extra = next((q for q in old if q['knowledgePointId'] == 'be_negative'
                      and q['variantGroupId'] == 'be_negative_order'), None)
        require(extra is not None, '外置库缺少否定语序组。')
        initial.append(extra['id'])
    for q in fresh:
        peers = [item['id'] for item in old + fresh if q['id'] != item['id']
                 and q['knowledgePointId'] == item['knowledgePointId']
                 and q['variantGroupId'] == item['variantGroupId']]
        if old:
            require(any(ref not in initial for ref in peers), '外置库缺少可关联的未见变式。')
        q['variantQuestionIds'] = peers
    validate(old + fresh)
    # Do not extend source-specific review claims, private notes, or old counts to a new set.
    return dict(schemaVersion=1, title='七上 Unit 1 · B04' + (' 本地合练' if old else ' 新题'),
                metadata=dict(unitId='u1', unitTitle='You and Me', alignmentStatus=PENDING,
                              initialQuestionIds=initial, roundSize=len(initial)),
                questions=old + fresh)


def write_new(path, payload):
    """Create a private file with no overwrite, including symlinks and worktrees."""
    parent = path.parent.resolve(strict=True)
    for folder in (parent, *parent.parents):
        marker = folder / '.git'
        # Some managed sandboxes reserve an empty read-only .git in the temp root.
        require(not (marker.is_file() or marker.is_symlink()
                    or (marker.is_dir() and any(marker.iterdir()))
                    or ((folder / 'HEAD').is_file() and (folder / 'objects').is_dir())),
                '请将题库保存到 Git 仓库以外的私有目录。')
    dest = parent / path.name
    with open(dest, 'x', encoding='utf-8', opener=lambda name, flags: os.open(name, flags, 0o600)) as stream:
        stream.write(payload)


def main(argv=None):
    parser = argparse.ArgumentParser(description='转换七上 Unit 1 的九道 B04 题，不联网。')
    parser.add_argument('--base', type=Path, help='本机已有、获准使用的原型 68 题导入版 JSON')
    parser.add_argument('-o', '--output', type=Path, help='已有私有目录中的新文件，不能位于 Git 仓库')
    args = parser.parse_args(argv)
    if args.base and not args.output:
        parser.error('本地合练必须指定 -o，不能输出私有题库到终端。')
    try:
        base = json.loads(args.base.read_text(encoding='utf-8-sig')) if args.base else None
        if args.base:
            require(base is not None, '外置题库不能为空。')
        payload = json.dumps(bank(base), ensure_ascii=False, indent=2) + '\n'
        if args.output:
            write_new(args.output, payload)
        else:
            sys.stdout.write(payload)
    except (OSError, ValueError, KeyError, TypeError) as exc:
        parser.error(str(exc))


if __name__ == '__main__':
    main()
