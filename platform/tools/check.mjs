import { readFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { audit, packet, stages } from '../gate.mjs'

try {
  const {positionals,values} = parseArgs({allowPositionals:true,options:{
    stage:{type:'string'},batch:{type:'string'},packet:{type:'boolean'},json:{type:'boolean'}
  }})
  const n = Number(values.batch)
  if (positionals.length !== 1 || (values.batch !== undefined && (!Number.isSafeInteger(n) || n<1)) ||
      (values.stage !== undefined && !Object.hasOwn(stages,values.stage)) ||
      (values.packet && (!n || values.json || values.stage)))
    throw Error('node tools/check.mjs 清单.json [--batch 1] [--stage brief|digital|audio|video] [--json] 或 --batch 1 --packet')
  const course = JSON.parse(readFileSync(positionals[0],'utf8'))
  const all = audit(course), batches = n ? all.filter(b => b.number === n) : all
  if (!batches.length) throw Error('批次不存在')
  if (values.packet) console.log(packet(course,n))
  else {
    const stage = values.stage || 'video'
    if (values.json) console.log(JSON.stringify(batches,null,2))
    else for (const b of batches) {
      console.log('第 '+b.number+' 批　'+Object.keys(stages).map(k => stages[k]+(b.ready[k]?' ✓':' ×')).join('  '))
      if (stage !== 'digital') for (const error of b.errors) console.log('  '+error)
      for (const row of b.rows) {
        const fields = stage === 'digital' ? ['digital'] : ['brief','audio','video'].slice(0,{brief:1,audio:2,video:3}[stage])
        const issues = fields.flatMap(k => row[k])
        if (issues.length) console.log('  '+row.id+'　'+issues.join(' / '))
      }
    }
    if (!batches.every(b => b.ready[stage])) process.exitCode=1
  }
} catch (e) {
  console.error(e.message)
  process.exitCode=2
}
