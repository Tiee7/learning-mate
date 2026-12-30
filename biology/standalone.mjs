// node standalone.mjs /tmp/biology.html — embeds the same app and sources, for offline use.
import {sources} from './adapter.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const data=JSON.stringify(sources()).replaceAll('<','\\u003c')
const html=read('index.html')
 .replace(/<link rel="stylesheet" href="(.*?)">/g,(_,file)=>'<style>'+read(file)+'</style>')
 .replace(/<script src="(.*?)"><\/script>/g,(_,file)=>'<script>'+(file==='data.js'?'window.bioSource='+data+';\n':'')+read(file)+'</script>')
writeFileSync(process.argv[2]||'biology-offline.html',html)
