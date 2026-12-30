// 单文件交付。只允许本地打包，不产生网络请求。
const fs=require('node:fs')
const path=require('node:path')
function bundle(){
  const read=file=>fs.readFileSync(path.resolve(__dirname,'..',file),'utf8')
  const scripts=[]
  let html=read('index.html').replace(/<script defer src="([^"]+)"><\/script>/g,(_,file)=>{
    const script=read(file)
    if(/<\/script/i.test(script))throw Error('Unexpected closing script tag')
    scripts.push('<script>\n'+script+'\n</script>')
    return ''
  }).replace(/<link rel="stylesheet" href="([^"]+)">/,(_,file)=>'<style>\n'+read(file)+'\n</style>')
  if(scripts.length!==4||/src=|href=/.test(html))throw Error('Check external references')
  return html.replace('</body>',()=>scripts.join('\n')+'\n</body>')
}
module.exports=bundle
if(require.main===module)process.stdout.write(bundle())
