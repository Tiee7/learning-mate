"""Compare authored words to an external CMUdict, without copying dictionary data into the app."""
from collections import defaultdict
from pathlib import Path
import argparse
import hashlib
import re

SOURCE = Path(__file__).resolve().parents[1] / 'practice'
PIN = '81917843c7f44ce2b094ac63873c2c7a4cf802040792c455ba3ca406891c3d22'
IPA = dict(zip(
    'AA AE AH AO AW AY B CH D DH EH ER EY F G HH IH IY JH K L M N NG OW OY P R S SH T TH UH UW V W Y Z ZH'.split(),
    'ɑː æ ʌ ɔː aʊ aɪ b tʃ d ð e ɝː eɪ f ɡ h ɪ iː dʒ k l m n ŋ oʊ ɔɪ p r s ʃ t θ ʊ uː v w j z ʒ'.split()
))


def audit(path):
    content = path.read_bytes()
    assert hashlib.sha256(content).hexdigest() == PIN, 'Wrong dictionary version, see practice/ORAL.md.'
    phone, accent = defaultdict(set), defaultdict(set)
    for line in content.decode().splitlines():
        word, *phones = line.partition('#')[0].split()
        key = word.partition('(')[0]
        word_stress = ''.join(re.findall(r'\d', ' '.join(phones)))
        # The authored contrasts use monosyllables. Keep every possible stressed vowel.
        if word_stress in ('1', '2'):
            phone[key].add(''.join(IPA[p.rstrip('012')] for p in phones))
        for n, strength in enumerate(word_stress):
            if strength == '1':
                accent[key].add(n)
    pairs = []
    for line in (SOURCE/'pairs.txt').read_text().splitlines():
        lid, first, second, template = line.split()
        for idx, word in enumerate((first,second)):
            ipa = re.sub(r'\[(.+?)/(.+?)\]',lambda m:m[idx+1],template)
            pairs.append((word.split('.')[0].lower(),ipa))
    diff = {(w,v):phone[w] for w,v in pairs if v not in phone[w]}
    assert len(pairs)==490 and diff=={('maths','mæθs'):set()}, diff
    print(len(pairs), 'word slots,',len(set(pairs)),'unique word/reading pairs, deviations',diff)
    diff_stress = {}
    for line in (SOURCE/'stress.txt').read_text().splitlines():
        word,guide=line.split()
        pos = next(i for i,part in enumerate(guide.split('-')) if part.isupper())
        if pos not in accent[word.lower()]:
            diff_stress[word]=accent[word.lower()]
    assert diff_stress=={'practising':set()} and 0 in accent['practicing'], diff_stress
    print('stress deviations',diff_stress)


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('dictionary', type=Path)
    audit(cli.parse_args().dictionary)
