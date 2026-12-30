// Use only the accepted recordings and the time-coded transcription of their audio.
// The private SRTs deliberately do not use the divergent draft documents.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
const source=process.env.CHEM_AUDIO;
if(!source)throw Error('Set CHEM_AUDIO to the private R01 v2 folder');
const metadata={
  '02':[140.760,[112.141958,115.262667,3.120708],'533ee747d3ee99e1747e2f332723328a015a44a16719d3579d11238ef1c6d81f'],
  '03':[169.680,[144.104667,149.180833,5.076167],'1b01409d6b8bd21f18f3e551c479d61006b30dbf50d8c82499240f88377cf605'],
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
await mkdir('output/r01',{recursive:true});
await writeFile('output/r01/timeline.json',JSON.stringify(data,null,1));
