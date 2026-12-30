import {build} from 'esbuild';
import {scenes,formats,fps,motion,settle,compositionId} from '../src/cues.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
const {outputFiles}=await build({entryPoints:['src/preview.jsx'],bundle:true,write:false,
  outdir:'dist',minify:true,define:{'process.env.NODE_ENV':'"production"'},
  loader:{'.png':'dataurl'},legalComments:'eof',supported:{'inline-script':false,'inline-style':false}});
const resource=ext=>outputFiles.find(f=>f.path.endsWith(ext)).text;
export const html='<!doctype html><html lang="zh-CN"><meta charset="utf-8">'+
  '<meta name="viewport" content="width=device-width,initial-scale=1">'+
  '<title>化学 · 观察室</title><style>'+resource('.css')+'</style>'+
  '<body><div id="root"></div><script>'+resource('.js').replace(/<\/script/gi,'<\\/script')+'</script></body></html>';
await mkdir('dist',{recursive:true});
await writeFile('dist/chemistry-visuals.html',html);
console.log('dist/chemistry-visuals.html · '+Buffer.byteLength(html)+' bytes');

// Local frame numbers are for editorial review only, independent of any narration.
const manifest={
  fps,formats,source:'chemistry/interactive/investigations.js',
  purpose:'无声素材检查。以数字教材 CH 编号为准，未关联口播或音频。',
  entries:scenes.map(s=>({
    id:'CH'+s.id,chapter:s.reference,title:s.title,limit:s.limit,
    asset:s.photo?'public/'+s.photo+'.png':null,
    durationFrames:s.duration,
    compositions:Object.keys(formats).map(name=>compositionId(s.id,name)),
    cues:s.stops.map(({frame,note},k)=>({
      from:frame,stableFrom:k?frame+motion:frame,reviewAt:frame+settle,
      toExclusive:s.stops[k+1]?.frame??s.duration,note,
    })),
  })),
};
await writeFile('dist/cuepoints.json',JSON.stringify(manifest,null,2)+'\n');
