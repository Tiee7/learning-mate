// Exit 0 for a reproducible snapshot. --full additionally requires full per-lesson coverage.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {subjects} from '../platform/gate.mjs'
import {snapshot} from '../platform/snapshot.mjs'
import {validate,inspect,release} from './contract.mjs'
import './build.mjs'
import {audit,sources} from './audit.mjs'
import {review,labels} from './review-model.mjs'
const read=file=>JSON.parse(readFileSync(new URL(file,import.meta.url)))
const index=read('data/index.json')
assert.deepEqual(index.map(r=>r.id),subjects)
let full=true
for(const row of index){
  const s=read('data/'+row.id+'.json')
  validate(s)
  const a=inspect(s)
  assert.deepEqual(row,{id:s.id,sha:s.sha,...a})
  assert.equal(snapshot[s.id].sha,s.sha)
  const missing=release(s)
  if(missing.length)full=false
  console.log(s.name+'　'+(missing.join('，')||'结构齐备，保留学科人工审核'))
}
const rows=review(sources,audit,read('data/films.json'))
const expected={gap:14,sets:22,pair:70,films:130,edition:179,risk:22,matrix:1189}
for(const [kind,count] of Object.entries(expected)){
  const group=rows.filter(r=>r.kind===kind)
  assert.equal(group.length,count,labels[kind]+' 范围需重新评审')
  console.log(labels[kind],count)
}
for(const key of new Set(rows.flatMap(r=>r.path.map(p=>r.s.id+'/'+p.split('#')[0])))){
  assert(readFileSync(new URL('../'+key,import.meta.url)).length>0,'证据缺失 '+key)
}
if(rows.some(r=>r.kind!=='matrix'))full=false
console.log('课程快照校验通过。全覆盖检查'+(full?'通过':'未通过')+'。纸书及教师验收尚未完成。本命令不授权音视频制作。')
if(process.argv.includes('--full')&&!full)process.exitCode=1
