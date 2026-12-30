// Export review lists to a new external directory. No browser state or answers are used.
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {resolve,relative,isAbsolute} from 'node:path'
import {fileURLToPath} from 'node:url'
import {audit,sources} from '../audit.mjs'
import {review,labels,csv} from '../review-model.mjs'
const root=fileURLToPath(new URL('../../',import.meta.url))
const target=resolve(process.argv[2]||'.'),rel=relative(root,target)
if(!rel.startsWith('..'+'/')&&!isAbsolute(rel))throw Error('指定仓库外的新目录')
mkdirSync(target)
const rows=review(sources,audit,JSON.parse(readFileSync(new URL('../data/films.json',import.meta.url))))
for(const kind of Object.keys(labels)){
  const list=rows.filter(r=>r.kind===kind)
  const name='study-'+kind+'-'+list.length+'.csv'
  writeFileSync(resolve(target,name),csv(list),{flag:'wx'})
  console.log(name,list.length)
}
