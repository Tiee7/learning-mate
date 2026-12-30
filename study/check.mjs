// Exit 0 for a reproducible snapshot. --full additionally requires full per-lesson coverage.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {subjects} from '../platform/gate.mjs'
import {snapshot} from '../platform/snapshot.mjs'
import {validate,inspect,release} from './contract.mjs'
import './build.mjs'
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
console.log('课程快照校验通过。全覆盖检查'+(full?'通过':'未通过')+'。纸书及教师验收尚未完成。本命令不授权音视频制作。')
if(process.argv.includes('--full')&&!full)process.exitCode=1
