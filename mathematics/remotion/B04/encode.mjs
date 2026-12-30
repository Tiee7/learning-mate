import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fps} from './plan.mjs'
import {size,id} from './time.mjs'
for(const n of process.argv.slice(2).map(Number)){
  const dir=process.env.OUT+'/'+id(n)
  const data=JSON.parse(readFileSync(dir+'/timing.json','utf8'))
  // Chromium's JPEGs are full range BT.601. Encode limited range HD explicitly.
  const args=['-loglevel','error','-xerror','-n','-f','concat','-safe','1','-i','frames/hold.txt','-i','track.wav','-map','0:v:0','-map','1:a:0',
    '-vf','fps='+fps+',scale=in_range=full:out_range=limited:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p',
    '-threads','2','-c:v','libx264','-preset','veryfast','-crf','17','-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
    '-c:a','aac','-ar','48000','-b:a','128k','-t',String(size(data)/fps),'-movflags','+faststart',data.ep+'-v1.mp4']
  const job=spawnSync('ffmpeg',args,{cwd:dir,stdio:'inherit'})
  if(job.status!==0)throw Error('Failed to encode '+n)
}
