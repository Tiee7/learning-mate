import {build} from 'esbuild';
import {mkdir,writeFile} from 'node:fs/promises';
import {formats,fps,hold,lessons} from './models.mjs';
const {outputFiles}=await build({entryPoints:['r02/preview.jsx'],bundle:true,write:false,
  outdir:'dist/r02',minify:true,define:{'process.env.NODE_ENV':'"production"'},
  loader:{'.png':'dataurl'},legalComments:'eof',supported:{'inline-script':false,'inline-style':false}});
const resource=ext=>outputFiles.find(f=>f.path.endsWith(ext)).text;
const html='<!doctype html><html lang="zh-CN"><meta charset="utf-8">'+
  '<meta name="viewport" content="width=device-width,initial-scale=1">'+
  '<title>化学九上 · R02 无声交互预演</title><style>'+resource('.css')+'</style>'+
  '<body><div id="root"></div><script>'+resource('.js').replace(/<\/script/gi,'<\\/script')+'</script></body></html>';
await mkdir('dist/r02',{recursive:true});
await writeFile('dist/r02/chemistry-r02.html',html);
const timeline={purpose:'仅作无声教学预演，帧号与旧录音无关。',formats,fps,
  lessons:lessons.map(({code,ref,title,duration,crop,steps,photo})=>({code,ref,title,duration,
    comps:Object.keys(formats).map(f=>'R02-'+code+'-'+f),
    asset:crop?'observations.png':'helium.png',crop,photo,
    cues:[null,...steps].map((params,i)=>({from:i*hold,review:i*hold+3*fps,toExclusive:(i+1)*hold,params}))
  }))};
await writeFile('dist/r02/timeline.json',JSON.stringify(timeline,null,2));
console.log('dist/r02/chemistry-r02.html',Buffer.byteLength(html));
