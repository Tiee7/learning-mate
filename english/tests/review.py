"""Test blocked states only. No audio or approval records are created."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from review import first_open, worksheet, DETAILS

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

# Deliberately invalid test data, no approval entries or media.
blocked=[dict(row) for row in items]
blocked[0].update({field:'fail' for field in DETAILS})
blocked[0].update(producer='test producer',reviewer='test reviewer')
check=first_open(blocked)
assert '复听退修 · EN001。' in check and '尚未完成独立复听记录 · EN002' in check
assert '暂缓下一批' in check
for invalid in ({'reviewer':' TEST PRODUCER '},{'drive_version':' '},{'english_heard':'unknown'}):
    bad=[{**blocked[0],**invalid},*blocked[1:]]
    assert '尚未完成独立复听记录 · EN001' in first_open(bad)
print('PASS distinguish failed audio from missing, invalid or self-reviewed records')
