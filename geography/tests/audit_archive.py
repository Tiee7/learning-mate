"""Read-only, optional. Check locally fetched MP4s against pinned mrcloud acceptance records."""
import hashlib, json, os, re, subprocess, sys
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
root=Path(os.environ['MRCLOUD_GEO']).resolve()
pin='522dfffeccebf8eb6860fe92d85edcc921db0ca3'
assert subprocess.check_output(['git','-C',str(root),'rev-parse','HEAD'],text=True).strip()==pin
movies=sorted((root/'episodes').glob('EPG*/*.mp4'))
assert len(movies)==15
def inspect(movie):
    name=movie.stem
    ep,version=name.split('-')
    report=movie.with_name('acceptance-'+version+'.md').read_text()
    digest=hashlib.sha256(movie.read_bytes()).hexdigest()
    assert digest in report,ep
    args=['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(movie)]
    meta=json.loads(subprocess.check_output(args))
    video,audio=meta['streams']
    assert (video['codec_name'],video['width'],video['height'],audio['codec_name'])==('h264',1920,1080,'aac')
    assert abs(float(audio['duration'])-float(video['duration']))<1,(name,'A/V duration')
    subprocess.run(['ffmpeg','-nostdin','-v','error','-xerror','-threads','2','-i',str(movie),'-map','0:v:0','-map','0:a:0','-f','null','-'],check=True)
    return '| '+name+' | '+meta['format']['duration']+' | '+audio['sample_rate']+' | '+digest+' |'
with ThreadPoolExecutor(max_workers=2) as pool:
    rows=list(pool.map(inspect,movies))
result='''# 旧片只读复核

以 mrcloud 的固定修订 ['''+pin[:9]+'''](https://github.com/Tiee7/mrcloud/tree/'''+pin+'''/geography/episodes) 为准。逐片读取 MP4，核对同目录同版验收单中的 SHA-256。ffprobe 检查到每片均为 1920×1080 H.264 视频和 AAC 音频，音视频流时长差均小于一秒。ffmpeg 完整解码两条流，通过后才输出此表。原文件未写入本仓。

技术复核不证明音字一致、完成逐句听审或没有背景音乐。保留原片和字幕，仅用于排重。文件与验收单见[任务树](TASKS.md)。本次没有制作新片。

| 编号与版本 | 容器时长（秒） | 采样率（Hz） | SHA-256 |
|---|---:|---:|---|
'''+'\n'.join(rows)+'\n'
if '--check' in sys.argv:
    assert (Path(__file__).resolve().parents[1]/'ARCHIVE.md').read_text()==result
    print('Verified',len(rows),'archive files')
else:
    print(result,end='')
