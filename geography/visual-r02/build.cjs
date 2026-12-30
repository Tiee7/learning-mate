const fs=require('node:fs')
const path=require('node:path')
process.chdir(__dirname)
fs.mkdirSync('public/lib',{recursive:true})
require('esbuild').buildSync({entryPoints:['app.jsx'],bundle:true,platform:'browser',minify:true,legalComments:'eof',define:{'process.env.NODE_ENV':'"production"'},outfile:'public/lib/app.js'})
const read=file=>fs.readFileSync(file,'utf8')
const notices=['react','react-dom','scheduler'].map(n=>n+'\n'+read('node_modules/'+n+'/LICENSE')).join('\n\n')
fs.writeFileSync('public/lib/NOTICE.txt',notices)
if(process.argv[2]){
 const js=read('public/lib/app.js').replaceAll('platypus.png','data:image/png;base64,'+fs.readFileSync('public/platypus.png').toString('base64')).replaceAll('</script','<\\/script')
 const html=read('public/index.html').replace('<link rel="stylesheet" href="lab.css">',()=>'<style>'+read('public/lab.css')+'</style>')
  .replace('<script src="lib/app.js"></script>',()=>'<script>'+js+'</script>\n<!-- '+notices.replaceAll('--','—')+' -->')
 fs.writeFileSync(path.resolve(process.argv[2]),html)
}
