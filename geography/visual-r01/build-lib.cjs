const {buildSync}=require('esbuild')
const {readFileSync,writeFileSync,mkdirSync}=require('node:fs')
const dest='public/lib'
mkdirSync(dest,{recursive:true})
buildSync({entryPoints:['app.jsx'],bundle:true,minify:true,platform:'browser',
   outfile:dest+'/app.js',legalComments:'eof',define:{'process.env.NODE_ENV':'"production"'}})
const names=['react','react-dom','scheduler','d3-geo','d3-array','internmap']
writeFileSync(dest+'/NOTICE.txt',names.map(n=>n+'\n'+readFileSync('node_modules/'+n+'/LICENSE','utf8')).join('\n\n'))
