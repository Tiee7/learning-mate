"""Compile one speaking sequence per lesson, independent of the unit reading tasks."""
from pathlib import Path
import random
import re

ROOT = Path(__file__).resolve().parent / 'practice'
CHOICE = re.compile(r'\[([^\[\]/]+)/([^\[\]/]+)\]')
FOCUS = re.compile(r"(?:\^|\*)[A-Za-z']+")
SOUNDS = set('b d f ɡ h j k l m n p r s t v w z ð ŋ ʃ θ dʒ tʃ æ ɑː aɪ e eɪ iː oʊ uː ɔː ɪ ʊ ʌ'.split())


def parts(line):
    """The contrast marker may coexist with stage directions and phonetic slashes."""
    [(target, distractor)] = CHOICE.findall(line)
    assert target != distractor and target.strip() and distractor.strip(), line
    return CHOICE.sub('___', line), target, distractor


def dictionary(name, size):
    data = {}
    for line in (ROOT/name).read_text().splitlines():
        key, *fields = line.split()
        assert len(fields) == size and key not in data, line
        data[key] = fields
    return data


def sequences():
    pairs = dictionary('pairs.txt', 3)
    stress = dictionary('stress.txt', 1)
    hints = []
    for n, line in enumerate((ROOT/'tips.txt').read_text().splitlines(), 1):
        batch, *notes = line.split('|')
        assert int(batch) == n and len(notes) == 5 and all(notes)
        hints.extend(notes)
    assert len(set(hints)) == len(hints) == 245

    # Random but repeatable. Each binary activity has a near-even spread of answer positions.
    rng = random.Random('english-oral-1')
    sides = [[], []]
    for batch in range(49):
        for index, positions in enumerate(sides):
            block = [0, 1, 0, 1, (index + batch) % 2]
            rng.shuffle(block)
            positions.extend(block)

    result, sounds, accents, contrasts = {}, set(), set(), set()
    for n, line in enumerate((ROOT/'oral.psv').read_text().splitlines(), 1):
        lid, marked, prompt, cloze, why, phrase, cue, transfer = line.split('|')
        assert lid == f'{n:03}' and all(line.split('|')), lid
        word, = re.findall(r"\*([A-Za-z']+(?:\.past)?)", marked)
        focus, = re.findall(r"\^([A-Za-z']+)", marked)
        key, other, pair = pairs[lid]
        assert key == word, (lid, key, word)
        stem, first, second = parts(pair)
        assert {first, second} <= SOUNDS and word != other, pair
        sounds.update([first, second])
        text = marked.replace('.past', '').replace('*', '').replace('^', '')
        assert not re.search(r'[\^*]', text) and len(FOCUS.findall(marked)) == 2
        words = re.findall(r"[A-Za-z']+", text)
        assert words.count(focus) == 1, (lid, focus)
        if focus in stress:
            accents.add(focus)
            guide, = stress[focus]
            assert guide.lower().replace('-', '') == focus.lower(), guide
            assert sum(p.isupper() for p in guide.split('-')) == 1
        else:
            guide = ''
        blank, fill, error = parts(cloze)
        frame, aim, trap = parts(transfer)
        chunks = phrase.split('~')
        assert len(set(chunks)) == len(chunks) >= 3 and all(chunks), phrase
        order = list(range(len(chunks)))
        while order == sorted(order):
            rng.shuffle(order)
        ipa = [stem.replace('___', symbol) for symbol in (first, second)]
        assert tuple(sorted(ipa)) not in contrasts, (lid, ipa)
        contrasts.add(tuple(sorted(ipa)))
        result['EN'+lid] = dict(
            text=text, word=word.split('.')[0], other=other, sounds=[first, second],
            ipa=ipa,
            phoneticSide=sides[0][n-1], focus=focus, prompt=prompt, guide=guide,
            blank=blank, fill=fill, error=error, why=why, grammarSide=sides[1][n-1],
            chunks=chunks, order=order, cue=cue, frame=frame, aim=aim, trap=trap,
            tip=hints[n-1])
    assert len(result) == len(pairs) == 245 and accents == stress.keys() and sounds == SOUNDS
    for key in ('text', 'blank', 'why', 'chunks', 'cue', 'frame'):
        seen = set()
        for lid, item in result.items():
            stem = item[key] if key != 'chunks' else ' '.join(item[key])
            normalized = re.sub(r'\W', '', stem.casefold())
            assert normalized not in seen, (lid, key, stem)
            seen.add(normalized)
    return result
