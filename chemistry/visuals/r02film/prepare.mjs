// Use only the accepted recordings and the time-coded transcription of their audio.
// Match each transcription to the delivered recording.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
const source=process.env.CHEM_AUDIO;
if(!source)throw Error('Set CHEM_AUDIO to the private R02 v2 folder');
import {programmes} from './program.mjs';
const metadata=JSON.parse(await readFile('r02film/approved.json','utf8'));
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
  const p=programmes[id];
  const q=p.cards.findIndex(c=>c[1]==='quiz');
  data[id]={caps,duration,gap,id,quiz:[p.cards[q][0],p.cards[q+1][0],p.answer]};
}
await mkdir('output/r02film',{recursive:true});
await writeFile('output/r02film/timeline.json',JSON.stringify(data,null,1));
