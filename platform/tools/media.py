"""Read-only QA for an episode folder. No network, publishing or speech generation."""
import argparse
import hashlib
import json
import re
import subprocess
import unicodedata
from pathlib import Path

STAMP = r'(\d{2,}):([0-5]\d):([0-5]\d),(\d{3})'
TIMES = re.compile(STAMP + r'\s+-->\s+' + STAMP)


def ms(parts):
    h, m, s, milli = map(int, parts)
    return ((h * 60 + m) * 60 + s) * 1000 + milli


def normalized(text):
    return ''.join(c for c in unicodedata.normalize('NFC', text)
                   if not c.isspace() and not unicodedata.category(c).startswith('P'))


# Only this exact, standalone mrcloud editing instruction is non-spoken.
PAUSE = re.compile(r'^\[随堂题后停顿 (\d+) 秒，随后接解析。\]$', re.MULTILINE)


def captions(srt, script, duration=None):
    gaps, offset = {}, 0
    errors, lines, end = [], [], 0
    cues = re.split(r'\n[ \t]*\n+', srt.replace('\r\n', '\n').strip())
    for number, block in enumerate(cues, 1):
        parts = block.splitlines()
        span = TIMES.fullmatch(parts[1]) if len(parts) >= 3 else None
        if not span or parts[0] != str(number) or not ''.join(parts[2:]).strip():
            errors.append(f'cue {number}: format, numbering or text')
            continue
        start, stop = ms(span.groups()[:4]), ms(span.groups()[4:])
        if start < end or stop <= start:
            errors.append(f'cue {number}: overlapping or reversed')
        if duration is not None and stop > duration:
            errors.append(f'cue {number}: ends {stop-duration} ms beyond media')
        gaps[offset] = start - end
        offset += len(normalized(''.join(parts[2:])))
        end = stop
        lines.extend(parts[2:])
    pauses = []
    for mark in PAUSE.finditer(script):
        before = normalized(PAUSE.sub('', script[:mark.start()]))
        gap = gaps.get(len(before))
        expected = int(mark[1]) * 1000
        if gap is None or abs(gap - expected) > 42:
            errors.append(f'pause expected {expected} ms at offset {len(before)}, got {gap}')
        pauses.append(gap)
    reference, actual = normalized(PAUSE.sub('', script)), normalized(''.join(lines))
    if not reference or reference != actual:
        pos = next((i for i, (a,b) in enumerate(zip(reference, actual)) if a != b),
                   min(len(reference),len(actual)))
        errors.append(f'text mismatch at normalized offset {pos}')
    return dict(cues=len(cues), endMs=end, pausesMs=pauses, errors=errors)


def probe(path):
    output = subprocess.check_output([
        'ffprobe', '-v', 'error', '-show_entries',
        'format=duration,size:stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate',
        '-of', 'json', str(path)])
    data = json.loads(output)
    result = dict(durationMs=round(float(data['format']['duration'])*1000),
                  bytes=int(data['format']['size']), streams=data['streams'])
    with path.open('rb') as f:
        result['sha256'] = hashlib.file_digest(f, 'sha256').hexdigest()
    return result


def inspect(folder, require_video=False, decode=False):
    subs, videos = sorted(folder.glob('*.srt')), sorted(folder.glob('*.mp4'))
    if len(subs) != 1 or len(videos) > 1:
        raise ValueError('select a single version of the SRT/MP4 pair')
    result = {'episode': folder.name}
    if videos:
        result.update(probe(videos[0]))
    result.update(captions(subs[0].read_text(encoding='utf-8-sig'),
                           (folder/'narration.txt').read_text(encoding='utf-8-sig'),
                           result.get('durationMs')))
    if videos:
        streams = {s['codec_type'] for s in result['streams']}
        if not {'video','audio'} <= streams:
            result['errors'].append('missing picture or audio track')
        if decode:
            subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-xerror', '-threads', '2',
                            '-i', str(videos[0]), '-map', '0:v', '-map', '0:a',
                            '-f', 'null', '-'], check=True)
            result['decoded'] = True
    elif require_video or decode:
        result['errors'].append('missing MP4')
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folders', type=Path, nargs='+')
    parser.add_argument('--decode', action='store_true', help='also require and decode the whole MP4')
    parser.add_argument('--require-video', action='store_true')
    args = parser.parse_args()
    failed = False
    for folder in args.folders:
        try:
            row = inspect(folder, args.require_video, args.decode)
        except (ValueError, OSError, subprocess.CalledProcessError) as exc:
            row = {'episode':folder.name, 'errors':[str(exc)]}
        print(json.dumps(row, ensure_ascii=False), flush=True)
        failed |= bool(row['errors'])
    raise SystemExit(int(failed))
