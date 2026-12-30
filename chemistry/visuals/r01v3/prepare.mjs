// Use only the accepted recordings and the time-coded transcription of their audio.
// Match each transcription to the delivered recording.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
const source=process.env.CHEM_AUDIO;
if(!source)throw Error('Set CHEM_AUDIO to the private R01 v3 folder');
const metadata={
  '01':[123.84,[97.645792,100.672375,3.026583],'ecf0702dd72c35f31125cd13ecf4a9fb6a56939b5b9be1da64129a0779545467'],
  '04':[160.944,[126.990458,130.119417,3.128958],'65f35f50a8328a38800a149fb311f8f67a4d1ad29e1bc536c7a6151cf8c49429'],
};
const seconds=s=>{
  const [h,m,t]=s.replace(',','.').split(':').map(Number);
  return Math.round((3600*h+60*m+t)*1000)/1000;
};
const data={};
for(const [id,[duration,gap,digest]] of Object.entries(metadata)){
  const srt=await readFile(path.join(source,'A'+id+'.srt'));
  if(createHash('sha256').update(srt).digest('hex')!==digest)throw Error('Check revision of SRT '+id);
  const caps=[];
  let end=0;
  for(const block of srt.toString('utf8').trim().split('\n\n')){
    const [,timing,txt]=block.split('\n');
    const [a,b]=timing.split(' --> ').map(seconds);
    if(a>end)caps.push([end,'']);
    if(a<end||a>=b||!txt||b>duration)throw Error('Invalid caption timing');
    caps.push([a,txt]);
    end=b;
  }
  caps.push([end,'']);
  data[id]={caps,duration,gap,id};
}
await mkdir('output/r01v3',{recursive:true});
await writeFile('output/r01v3/timeline.json',JSON.stringify(data,null,1));
