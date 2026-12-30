"""Validate a single completed film. Run from visuals with the private timeline present."""
import sys, os, hashlib, json, subprocess as sp, re
from pathlib import Path
import numpy as np

k=sys.argv[1]
assert k in ('01','04')
base=Path('output/r01v3')
source=Path(os.environ['CHEM_AUDIO'])/f'A{k}.mp3'
film=base/f'A{k}_v3.mp4'
batch=json.loads((base/'timeline.json').read_text())[k]
records=batch['caps']
fps=15
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
cmd=['ffmpeg','-nostdin','-hide_banner','-v','error','-xerror','-threads','1']
def samples(path):
 raw=sp.check_output(cmd+['-i',str(path),'-map','0:a:0','-ar','24000','-f','s16le','-'])
 return np.frombuffer(raw,dtype='<i2')
def gaps(file):
 r=sp.run(['ffmpeg','-nostdin','-hide_banner','-nostats','-xerror','-i',str(file),
           '-vn','-af','silencedetect=n=-45dB:d=1.45','-f','null','-'],capture_output=True,check=True,text=True)
 return [[float(x) for x in m] for m in re.findall(r'silence_start: ([\d.]+).*?silence_end: ([\d.]+) \| silence_duration: ([\d.]+)',r.stderr,re.S)]
def info(path):
 return json.loads(sp.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(path)]))['streams']

tracks=info(film)
assert len(tracks)==2
video,sound=tracks
assert (video['codec_name'],video['width'],video['height'],video['r_frame_rate'])==('h264',1280,720,'15/1')
assert (sound['codec_name'],sound['channels'],sound['sample_rate'])==('aac',1,'24000')
assert float(sound['start_time'])==float(video['start_time'])==0
a,b=map(samples,(source,film))
n=min(len(a),len(b))
similarity=float(np.corrcoef(a[:n],b[:n])[0,1])
assert abs(len(a)-len(b))<=1024 and similarity>.99
assert 0<float(video['duration'])-len(a)/24000<.70
sg,fg=map(gaps,(source,film))
assert len(sg)==len(fg)==1 and max(abs(s-t) for s,t in zip(sg[0],fg[0]))<.05
assert np.allclose(sg[0],batch['gap'],atol=.001)
start,end,_=sg[0]
quiz_start,quiz_end,answer=(77.09,102.04,1) if k=='01' else (101.95,131.92,2)
file=sp.Popen(cmd+['-i',str(film),'-map','0:v:0','-an','-vf','scale=640:360:flags=area,format=gray','-f','rawvideo','-'],stdout=sp.PIPE)
missing=[];edges=[];wrong=[];dark=[];frames=0;countdown=[];reveals=[];caps=set()
while True:
 data=file.stdout.read(640*360)
 if not data:break
 y=np.frombuffer(data,dtype=np.uint8).reshape((360,640))
 t=frames/fps
 expected=next(i for i in range(len(records)-1,-1,-1) if records[i][0]<=t)
 txt=records[expected][1]
 subtitle=y[314:355,:]
 bright=subtitle>170
 if bool(txt)!=(np.sum(bright)>45):missing.append(frames)
 if txt:caps.add(expected)
 if bright[:,:22].any() or bright[:,-22:].any() or bright[:2,:].any() or bright[-2:,:].any():edges.append(frames)
 if np.mean(y[:300])<50:dark.append(frames)
 if quiz_start<=t<quiz_end:
  active=[i for i in range(4) if y[140+(i//2)*61:155+(i//2)*61,39+(i%2)*289:42+(i%2)*289].mean()<125]
  reveal=active==[answer]
  if active and not reveal:wrong.append(frames)
  timer=np.mean(y[273:276,34:36])<175
  if reveal:reveals.append(frames)
  if timer:countdown.append(frames)
  if reveal!=(t>=end) or timer!=(start<=t<end):wrong.append(frames)
 frames+=1
assert file.wait()==0 and frames==int(video['nb_frames'])
result={'id':'A'+k,'source_sha256':sha(source),'mp4_sha256':sha(film),'mp4_bytes':film.stat().st_size,
 'codec':'H.264 + AAC mono 24 kHz','width':1280,'height':720,'fps':fps,'frames':frames,
 'source_pcm_seconds':round(len(a)/24000,6),'aac_duration':float(sound['duration']),
 'video_seconds':float(video['duration']),'source_silence':sg[0],'aac_silence':fg[0],
 'voice_correlation':round(similarity,7),'subtitle_count':len(caps),'subtitle_mismatch_frames':len(missing),
 'caption_edge_frames':len(edges),'unexpected_dark_frames':len(dark),
 'quiz_answer':'ABCD'[answer],'timer_frames':len(countdown),'answer_shown_frames':len(reveals),'timing_mismatches':len(wrong)}
print(json.dumps(result,indent=2,ensure_ascii=False))
assert not any((missing,edges,wrong,dark)),(missing[:10],edges[:10],wrong[:10],dark[:10])
assert len(caps)==sum(bool(label) for t,label in records)
assert countdown and reveals
(base/f'checks{k}.json').write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n')
