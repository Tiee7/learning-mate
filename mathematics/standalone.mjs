// Export a single offline HTML file without a bundler, mirrors or remote dependencies.
import {readFileSync,writeFileSync} from 'node:fs'
import {Script} from "node:vm"
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const files=Object.fromEntries(['lessons','practice','exit','drills','feedback'].map(n=>[n,read(n+'.txt')]))
const modules=['course','progression','drawing','models','labs','app'].map(file=>{
  const js=read(file+'.mjs').replace(/^import .* from .*$/gm,'').replace(/^export \{.* from .*$/gm,'').replace(/^export /gm,'')
  return file==='app' ? js.replace(/const read=async name=>\{[\s\S]*?\n\}/,'const read=async name=>'+
    'data[name]') : js
})
const code='(async function(){\nconst data='+JSON.stringify(files)+';\n'+modules.join('\n')+'\n})()'
new Script(code, {filename:"math-standalone.js"})
const output=read('index.html')
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>')
  .replace('<script type="module" src="app.mjs"></script>',()=>'<script>'+code.replaceAll('</script','<\\/script')+'</script>')
const destination=process.argv[2]
if(!destination || !destination.endsWith('.html'))throw Error('请指定新的 .html 输出路径')
writeFileSync(destination,output,{flag:'wx'})
console.log(destination)
