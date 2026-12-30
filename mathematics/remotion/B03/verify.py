"""Post-encode checks. Compare every decoded frame to its intended Remotion hold."""
from pathlib import Path
import hashlib, json, os, subprocess, sys
import numpy as np

def run(*args):
    return subprocess.check_output(list(map(str,args)))
def pcm(f):
    return np.frombuffer(run('ffmpeg','-v','error','-xerror','-i',f,'-vn','-ac','1','-ar','24000','-f','s16le','-'),dtype='<i2').astype(np.float64)
def pictures(folder):
    colour='scale=in_range=full:out_range=limited:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p,' if '-f' in folder else ''
    return np.frombuffer(run('ffmpeg','-v','error','-xerror','-threads','2',*folder,'-an','-vf',colour+'scale=160:90:flags=area,format=gray','-fps_mode','passthrough','-f','rawvideo','-'),dtype=np.uint8).reshape(-1,90,160)
def check(n,source,root):
    ep=f'EPM{n:03}'
    f=root/ep/f'{ep}-v1.mp4'
    data=json.loads((f.parent/'timing.json').read_text())
    meta=json.loads(run('ffprobe','-v','error','-show_streams','-of','json',f))
    video,voice=meta['streams']
    assert (video['codec_name'],video['width'],video['height'],video['r_frame_rate'],video['pix_fmt'])==('h264',1600,900,'25/1','yuv420p')
    assert (voice['codec_name'],voice['channels'],voice['sample_rate'])==('aac',1,'48000')
    assert abs(float(video['duration'])-float(voice['duration']))<.041
    assert abs(float(voice['duration'])-data['duration'])<.002
    # Independently check both the release master and the source, without ASR.
    a,b,master=pcm(source/(ep+'.mp3')),pcm(f),pcm(f.parent/'track.wav')
    start,end=round(data['hold']*24000), round(data['end']*24000)
    expected_gap=3 if n==14 else 5
    assert abs((end-start)/24000-expected_gap)<.02
    assert max(abs(b[start+1000:end-1000]))<450
    # Compare the master against only the approved source spans, sample for sample.
    cuts={11:(646560,718560),12:(154320,226320),15:(1032000,1214400)}
    left,right=cuts.get(n,(0,0))
    expected=np.r_[a[:left],a[right:]]
    if n==13:
        indices=np.arange(1876200,1876488)
        assert max(abs(expected[indices]))==465
        expected[indices]=np.rint(expected[indices]*np.clip((abs(indices-1876344)-48)/96,0,1))
    assert len(expected)==len(master)-18000
    assert np.array_equal(master[:len(expected)],expected) and max(abs(master[len(expected):]))==0
    assert (video['color_space'],video['color_range'])==('bt709','tv')
    assert abs(len(b)-len(master))<1024
    corr=float(np.corrcoef(master,b[:len(master)])[0,1])
    assert corr>.98,corr
    expected=sorted(int(path.stem) for path in (f.parent/'frames').glob('*.jpg'))
    intended=pictures(['-f','concat','-safe','1','-i',f.parent/'frames/hold.txt'])
    decoded=pictures(['-i',f])
    assert len(decoded)==int(video['nb_frames'])
    assert len(intended)==len(expected)+1
    worst=[0,0]
    for i,start in enumerate(expected):
        stop=expected[i+1] if i+1<len(expected) else len(decoded)
        diffs=abs(decoded[start:stop].astype('i2')-intended[i]).mean(axis=(1,2))
        if max(diffs)>worst[0]: worst=[float(max(diffs)),int(start+np.argmax(diffs))]
    assert worst[0]<2.0,worst
    result=dict(episode=ep,sha256=hashlib.sha256(f.read_bytes()).hexdigest(),size=f.stat().st_size,frames=len(decoded),distinct_inputs=len(expected),
        duration=float(video['duration']),audio=float(voice['duration']),source=len(a)/24000,cut=[left/24000,right/24000] if right else None,correlation=round(corr,6),worst_mean_luma_error=round(worst[0],6),worst_frame=worst[1],hold=data['hold'],end=data['end'],captions=len(data['rows'])-1)
    print(result,flush=True)
    (f.parent/'qc.json').write_text(json.dumps(result,indent=2)+'\n')
if __name__=='__main__':
    for i in (list(map(int,sys.argv[1:])) or range(11,16)): check(i,Path(os.environ['IN']),Path(os.environ['OUT']))
