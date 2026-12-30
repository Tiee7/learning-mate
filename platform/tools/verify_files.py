"""Verify a locally supplied five-lesson handoff against its v1 evidence manifest."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import sys

from media import inspect, probe


def file_digest(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f,'sha256').hexdigest()


def verify(lesson, root, video):
    folder=root/lesson['id']
    script=folder/'narration.txt'
    problems=[]
    if not script.read_text(encoding='utf-8-sig').strip() or file_digest(script)!=lesson['script']['sha256']:
        problems.append('稿件为空或摘要不符')
    audio,=[f for f in folder.iterdir() if f.suffix.lower() in {'.wav','.flac','.m4a','.mp3','.ogg','.aac'}]
    result=probe(audio)
    if result['sha256']!=lesson['audio']['sha256']:
        problems.append('音轨摘要不符')
    if result['durationMs'] <= 0 or [s['codec_type'] for s in result['streams']].count('audio')!=1:
        problems.append('检查音轨数量与时长')
    subprocess.run(['ffmpeg','-nostdin','-v','error','-xerror','-i',str(audio),'-map','0:a','-f','null','-'],check=True)
    if video:
        movie=inspect(folder,require_video=True,decode=True)
        problems.extend(movie['errors'])
        if movie.get('sha256')!=lesson['video']['sha256']:
            problems.append('成片摘要不符')
        if not (folder/Path(lesson['video']['path']).name).is_file():
            problems.append('成片文件名不符')
    return {'id':lesson['id'],'durationMs':result['durationMs'],'errors':problems}


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('manifest',type=Path)
    parser.add_argument('folder',type=Path,help='private directory with one subfolder per ID')
    parser.add_argument('--batch',type=int,required=True)
    parser.add_argument('--video',action='store_true')
    args=parser.parse_args()
    gate=Path(__file__).with_name('check.mjs')
    # Fail on bad IDs or a blocking review before opening any artifact paths.
    check=subprocess.run(['node',str(gate),str(args.manifest.resolve()),'--batch',str(args.batch),
                          '--stage','video' if args.video else 'audio'])
    if check.returncode:
        sys.exit(check.returncode)
    course=json.loads(args.manifest.read_text())
    start=(args.batch-1)*5
    failed=False
    for lesson in course['lessons'][start:start+5]:
        try:
            row=verify(lesson,args.folder,args.video)
        except (ValueError,OSError,subprocess.CalledProcessError) as exc:
            row={'id':lesson['id'],'errors':[str(exc)]}
        print(json.dumps(row,ensure_ascii=False))
        failed|=bool(row['errors'])
    sys.exit(int(failed))
