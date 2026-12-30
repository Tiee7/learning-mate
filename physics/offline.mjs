// Create a self-contained browser document using native import maps.
// Runtime modules have relative, single-line static imports and no external dependencies.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const read = path => readFileSync(new URL(path,import.meta.url),'utf8');
const imports={};
function collect(file) {
  const key='physical-lab/'+file;
  if(Object.hasOwn(imports,key))return key;
  imports[key]='';
  const js=read(file).replace(/^(import .+? from )['"]\.\/([\w-]+\.js)['"]/gm,
    (_,pre,imported)=>pre+JSON.stringify(collect(imported)));
  if (/from\s*['"]\.\//.test(js)) throw new Error('Unresolved import in '+file);
  imports[key]='data:text/javascript;charset=utf-8;base64,'+Buffer.from(js).toString('base64');
  return key;
}
const entry=collect('app.js');
const html=read('index.html')
  .replace(/<link rel="stylesheet" href="([\w-]+\.css)">/g,(_,file)=>'<style>\n'+read(file)+'</style>')
  .replace('<script type="module" src="app.js"></script>',()=>
    '<script type="importmap">'+JSON.stringify({imports})+'</script>\n'+
    '<script type="module">import "'+entry+'";</script>');
if(html.includes('src="app.js"')||html.includes('rel="stylesheet"')) throw new Error('External resource in offline build');
const output = resolve(process.argv[2] || 'physics-offline.html');
if(!output.endsWith('.html') || output.endsWith('/index.html')) throw new Error('Choose a new .html file name');
writeFileSync(output,html,{flag:'wx'});
console.log(output);
