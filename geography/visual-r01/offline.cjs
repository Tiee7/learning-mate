// Export an offline copy without requesting network access or publishing the page.
const fs=require('node:fs')
const path=require('node:path')
const {lessons}=require('./model.cjs')
const read=name=>fs.readFileSync(path.join('public',name),'utf8')
const pictures=Object.fromEntries(lessons.map(l=>[l.art,'data:image/png;base64,'+
  fs.readFileSync(path.join('public','art',l.art+'.png')).toString('base64')]))
const app=read('lib/app.js').replace(/<\/script/gi,'<\\/script')
const page=read('index.html')
  .replace("script-src 'self' file:","script-src 'unsafe-inline'")
  .replace('src="lib/app.js"','')
  .replace('<script defer ></script>','')
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>')
  .replace('</body>',()=>'<script>globalThis.geographyStills='+JSON.stringify(pictures)+';<\/script><script>'+app+'</script></body>')
  .replace('</html>',()=>'<\!--\n'+read('lib/NOTICE.txt').replaceAll('--','–')+'\n-->\n</html>')
const output=process.argv[2]
if(!output||!output.endsWith('.html'))throw Error('Supply a new output HTML file in your private working directory')
fs.writeFileSync(output,page,{flag:'wx'})
