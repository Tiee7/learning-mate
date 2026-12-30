"""Print shuffled, unlabeled review questions. No data is sent or written.
python3 tests/blind.py transfer > /tmp/civics-blind.txt
python3 tests/blind.py transfer --check 'AB BA ...'
"""
import argparse
import hashlib
import json
from pathlib import Path
from random import Random


def draw(pool, seed):
    root = Path(__file__).resolve().parents[1]
    def rows(file):
        return [line.split("|") for line in (root/file).read_text(encoding='utf-8').splitlines() if '|' in line]
    cases = rows("curriculum/cases.txt")
    cards = rows("practice/contrasts.txt")
    items = []
    for n, (case, card) in enumerate(zip(cases, cards, strict=True), 1):
        assert n == int(card[0])
        if pool == 'transfer':
            items.append((f'EPC{n:03d}', *card[5:8]))
        elif pool == 'evidence':
            items.append((f'EPC{n:03d}.1', case[5]+"。哪项能从材料直接确认？", *card[1:3]))
            items.append((f'EPC{n:03d}.2', case[5]+"。哪项判断更有依据？", *card[3:5]))
        elif pool == 'cases':
            items.append((f'EPC{n:03d}.0', case[5]+"。哪种判断更恰当？", *case[6:8]))
    if pool == 'transfer':
        for n, check in enumerate(rows('practice/checkpoints.txt'), 1):
            items.append((f'C{n:02d}', *check[1:4]))
    rnd = Random(seed)
    rnd.shuffle(items)
    for i, (code, q, ok, bad) in enumerate(items, 1):
        reversed_order = rnd.randrange(2)
        a, b = (bad, ok) if reversed_order else (ok, bad)
        yield code, 'AB'[reversed_order], f'{i} {q} A. {a} B. {b}'


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('pool', choices=['transfer', 'evidence', 'cases'])
    parser.add_argument('--seed', type=int, default=613812)
    result = parser.add_mutually_exclusive_group()
    result.add_argument('--replay', action='store_true', help='Verify fixed input and recorded independent answers')
    result.add_argument('--check', help='Review answers in order. Use ? for an indeterminate response.')
    args = parser.parse_args()
    questions = list(draw(args.pool, args.seed))
    if args.replay:
        log = json.loads(Path(__file__).with_name('review-log.json').read_text(encoding='utf-8'))
        record = log[args.pool]
        content = "".join(line+"\n" for _, _, line in questions)
        if log['seed'] != args.seed or hashlib.sha256(content.encode()).hexdigest() != record['reviewedSHA256']:
            parser.error('The item bank or seed changed. Re-review before reporting blind results.')
        answers = list(record['first'].replace(' ', ''))
        for key in ['second', 'last']:
            for i, answer in record[key].items():
                answers[int(i)-1] = answer
        args.check = ''.join(answers)
    if args.check:
        answers = ''.join(args.check.upper().split())
        if len(answers) != len(questions) or set(answers)-set('AB?'):
            parser.error(f'Expected {len(questions)} A/B/? answers, got {len(answers)}')
        total = 0
        for (code, key, line), actual in zip(questions, answers):
            if key != actual:
                print(f'{code} expected {key}, received {actual} | {line}')
            else:
                total += 1
        print(f'{total}/{len(answers)} matched. Check ambiguity separately.')
        raise SystemExit(int(total != len(questions)))
    for _, _, line in questions:
        print(line)
