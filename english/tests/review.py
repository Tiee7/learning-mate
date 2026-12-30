"""Test blocked states only. No audio or approval records are created."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from review import first_open, worksheet

items=list(worksheet())
assert len(items)==245
assert sum(i['book_status']=='候选待核' for i in items)==35
assert 'T-E-S-S' in items[2]['check']
assert first_open(items).startswith('B01 尚未')
for invalid in (items[:-1],list(reversed(items)),[dict(items[0],title='changed'),*items[1:]]):
    try:
        first_open(invalid)
    except ValueError:
        continue
    raise AssertionError('stale worksheet accepted')
print('PASS blank worksheet blocked, 35 candidate lessons, missing/reordered/stale entries rejected')
