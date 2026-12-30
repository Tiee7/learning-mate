const path=require('node:path')
const http=require('node:http')
const fs=require('node:fs')
const publicFiles=['index.html','interactive/book.css','interactive/book.js','interactive/models.js','interactive/investigations.js','practice/variants.js','practice/review.js','curriculum/lessons.js']
const server=http.createServer((req,res)=>{
  const file=req.url.slice(1)||'index.html'
  if(!publicFiles.includes(file)){res.writeHead(404);res.end();return}
  res.setHeader('Content-Type',({'.html':'text/html','.css':'text/css','.js':'text/javascript'})[path.extname(file)]+'; charset=UTF-8')
  res.end(process.env.CHEM_BUNDLE&&file==='index.html'?require('./bundle.cjs')():fs.readFileSync(path.resolve(__dirname,'..',file)))
})
module.exports=server
