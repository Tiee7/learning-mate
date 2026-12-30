"""Read-only technical QA. Requires ffmpeg and ffprobe. Give the private export directory and optionally its reel."""
import subprocess as sp, sys, json, hashlib, pathlib
root=pathlib.Path(sys.argv[1])
def audit(p,n):
    meta=json.loads(sp.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(p)]))
    assert len(meta['streams'])==1,p
    stream=meta['streams'][0]
    assert (stream['codec_type'],stream['codec_name'],stream['width'],stream['height'],stream['avg_frame_rate'])==('video','h264',1280,720,'24/1')
    assert int(stream['nb_frames'])==624*n and abs(float(stream['duration'])-26*n)<.01
    # Decode the full stream and sample every second to check for blank or missing major phases.
    raw=sp.check_output(['ffmpeg','-v','error','-xerror','-nostdin','-threads','2','-i',str(p),'-vf','fps=1,scale=160:90,format=gray','-f','rawvideo','-'])
    frames=[raw[i:i+14400] for i in range(0,len(raw),14400)]
    assert len(frames)==26*n and all(max(frame)-min(frame)>100 for frame in frames)
    for at in range(0,len(frames),26):
        sections=[frames[at+off] for off in [1,6,17,23]]
        assert all(sum(abs(a-b) for a,b in zip(left,right))/14400>3 for left,right in zip(sections,sections[1:]))
    print(p.name,stream['nb_frames'],stream['duration'],hashlib.sha256(p.read_bytes()).hexdigest(),flush=True)
for i in range(1,6):audit(root/f'R01-0{i}.mp4',1)
if len(sys.argv)>2:audit(pathlib.Path(sys.argv[2]),5)
