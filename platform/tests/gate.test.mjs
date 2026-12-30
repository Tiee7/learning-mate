import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { test } from 'node:test'
import { audit,components,packet,subjects } from '../gate.mjs'

const example = JSON.parse(readFileSync(new URL('../examples/demo.json',import.meta.url)))
const hash = i => i.toString(16).padStart(64,'0')
const at = i => '2026-01-01T00:'+String(i).padStart(2,'0')+':00Z'

// Synthetic metadata in memory only. No script, audio, video or delivery records are generated.
function fixture() {
  const c=structuredClone(example)
  c.mode='course'
  c.subject='chinese'
  c.sources.forEach(s => Object.assign(s,{url:'https://example.org/source',verified:true,evidence:'mock'}))
  c.lessons.forEach((l,i) => {
    l.script={version:c.version,provider:'Gemini',skill:'@oral-script-anti-hedge',operator:'writer',at:at(0),sha256:hash(i+1)}
    l.audio={operator:'speaker',at:at(1),provider:'Gemini TTS',scriptSha256:l.script.sha256,noBgm:true,sha256:hash(i+10)}
    l.drive={at:at(2),receipt:'private',audioSha256:l.audio.sha256,scriptSha256:l.script.sha256}
    l.review={at:at(3),reviewer:'listener',record:'audit',audioSha256:l.audio.sha256,
      polyphones:true,slips:true,phrasing:true,alignment:true,passed:true}
    l.digital={...Object.fromEntries(Object.keys(components).map(k=>[k,'test-'+k])),
      levels:['a','b','c','d','e'],author:'editor',reviewer:'qa',passed:true}
    l.video={at:at(4),audioSha256:l.audio.sha256,sha256:hash(i+20),version:'v1',oldPreserved:true,
      path:'chinese/episodes/'+l.id+'/clip-v1.mp4',noBgm:true,decode:'ok',timecodes:'csv',subtitles:'srt',visualReview:'ok'}
  })
  return c
}

test('snapshot preserves legacy order and subject-qualified IDs',()=>{
  const s=JSON.parse(readFileSync(new URL('../inventory.json',import.meta.url)))
  assert.deepEqual(Object.keys(s.subjects),subjects)
  const ids=s.legacy.map(l=>[l.subject,l.kind,l.id].join('/'))
  assert.equal(new Set(ids).size,106)
  const geo=s.legacy.filter(l=>l.subject==='geography' && l.kind==='video')
  assert.deepEqual(geo.slice(5,10).map(l=>l.id),['EPG009','EPG006','EPG007','EPG010','EPG008'])
  assert.equal(s.legacy.filter(l=>l.kind==='draft').reduce((n,l)=>n+l.points,0),257)
  assert.equal(s.legacy.filter(l=>l.kind==='interactive').reduce((n,l)=>n+l.points,0),76)
  for (const [key,p] of Object.entries(s.packets)) {
    assert.equal(key,p.subject)
    assert.ok(p.path.startsWith(key+'/'))
    const batches=[p,...p.later]
    const ids=batches.flatMap(b=>b.items.map(i=>i.id))
    assert.equal(ids.length,new Set(ids).size)
    for (const b of batches) {
      assert.equal(b.items.length,5)
      assert.ok(b.items.every(i=>i.term && i.chapter && i.line>0))
      if (key==='english' && b.items[0].term==='九下') assert.ok(b.flags.includes('候选待核，禁配音'))
    }
    assert.match(p.sha256,/^[a-f0-9]{64}$/)
  }
})
test('example cannot pass or be dispatched',()=>{
  assert.ok(Object.values(audit(example)[0].ready).every(v=>!v))
  assert.throws(()=>packet(example,1))
  const status=spawnSync(process.execPath,['tools/check.mjs','examples/demo.json','--stage','brief'],{
    cwd:new URL('../',import.meta.url)
  })
  assert.equal(status.status,1)
})
test('complete records pass, writing brief excludes receipts and operators',()=>{
  const c=fixture()
  assert.ok(Object.values(audit(c)[0].ready).every(Boolean))
  const doc=packet(c,1)
  assert.equal(doc.match(/原创新题/g).length,5)
  assert.doesNotMatch(doc,/private|listener|speaker|writer|example\.com/)
})
test('duplicate or invalid IDs, empty input and extra batches fail closed',()=>{
  for(const x of [null,{}, {...fixture(),lessons:[]}, {...fixture(),lessons:[{id:'..'}]}])
    assert.throws(()=>audit(x))
  const c=fixture()
  c.lessons[4].id=c.lessons[0].id
  assert.throws(()=>audit(c))
  assert.throws(()=>packet(fixture(),0))
})
for(const [reason,mutate,stage] of [
  ['missing evidence',c=>delete c.sources[1].evidence,'brief'],
  ['pending book',c=>c.sources[0].verified=false,'brief'],
  ['coverage used as book',c=>c.sources[0].url='https://github.com/x/cn-math-taxonomy','brief'],
  ['cycle',c=>c.lessons[0].prerequisites.push('D02'),'brief'],
  ['broken preview',c=>c.lessons[3].preview.id='D03','brief'],
  ['truncated packet',c=>c.lessons.pop(),'brief'],
  ['no opening',c=>c.lessons[0].opening='第一课','brief'],
  ['copied exercise',c=>c.lessons[1].exercise.original=false,'brief'],
  ['skill mismatch',c=>c.lessons[0].script.skill='other','audio'],
  ['stale version',c=>c.version='v2','audio'],
  ['provider mismatch',c=>c.lessons[1].audio.provider='other','audio'],
  ['duplicate files',c=>c.lessons[1].script.sha256=c.lessons[0].script.sha256,'audio'],
  ['late upload',c=>c.lessons[4].drive.at=at(4),'audio'],
  ['no Drive receipt',c=>delete c.lessons[2].drive.receipt,'audio'],
  ['approval for other file',c=>c.lessons[2].review.audioSha256=hash(19),'audio'],
  ['self approval',c=>c.lessons[1].review.reviewer='Speaker','audio'],
  ['polyphones',c=>delete c.lessons[0].review.polyphones,'audio'],
  ['pause issues',c=>c.lessons[4].review.phrasing=false,'audio'],
  ['one reject',c=>c.lessons[2].review.slips=false,'audio'],
  ['video too early',c=>c.lessons[4].review.at=at(6),'video'],
  ['BGM',c=>c.lessons[0].video.noBgm=false,'video'],
  ['old filename',c=>c.lessons[1].video.path='chinese/episodes/D02/final.mp4','video'],
  ['different subject',c=>c.subject='civics','video'],
  ['archive previous cut',c=>c.lessons[0].video.oldPreserved=false,'video'],
  ['five distinct levels',c=>c.lessons[2].digital.levels.fill('same'),'digital'],
  ['independent review',c=>c.lessons[2].digital.reviewer='editor','digital']
]) test(reason,()=>{
  const c=fixture()
  mutate(c)
  const {ready}=audit(c)[0]
  assert.equal(ready[stage],false)
  if(stage==='brief'||stage==='audio') assert.equal(ready.video,false)
})
test('a failed batch blocks the next audio batch while digital work continues',()=>{
  const c=fixture()
  c.lessons[4].preview={id:'D06',question:'下一课？'}
  for(let i=6;i<=10;i++){
    const row=structuredClone(c.lessons[0])
    row.id='D'+String(i).padStart(2,'0')
    row.preview=i===10?null:{id:'D'+String(i+1).padStart(2,'0'),question:'下一课？'}
    c.lessons.push(row)
  }
  assert.ok(audit(c)[1].ready.brief)
  c.lessons[0].review.passed=false
  assert.equal(audit(c)[1].ready.brief,false)
  assert.throws(()=>packet(c,2))
  assert.ok(audit(c).every(b=>b.ready.digital))
})
