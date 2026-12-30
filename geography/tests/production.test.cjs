const {test}=require('node:test')
const assert=require('node:assert/strict')
const {mkdtempSync,readFileSync,writeFileSync,existsSync,symlinkSync,rmSync}=require('node:fs')
const {join}=require('node:path')
const {tmpdir}=require('node:os')
const {createHash}=require('node:crypto')
const {blank,validate,verifiedFile}=require('../production/check.cjs')
const {prepare}=require('../production/prepare.cjs')
const {frames,frameState}=require('../production/timing.cjs')

// In-memory unit-test data only. This fixture contains no source recordings and never enters a bundle.
const hash=s=>createHash('sha256').update(s).digest('hex')
function fixture(group='R01'){
  const b=blank(group)
  b.releaseReceipt='unit-test-only'
  for(const [i,s] of b.lessons.entries()){
    const graphic={kind:'quantitative',unit:'mm',heading:'test',credit:'test',note:'test',
      series:[{label:'a',value:0},{label:'b',value:12}]}
    Object.assign(s,{revision:'test',title:'test',question:'test?',next:'test',ms:9456,
      sceneLabel:'test',scenes:[[0,1000],[1000,8300],[8300,9456]].map(([start,end])=>({...graphic,start,end})),
      cues:[[0,800],[2300,3890],[7001,8250],[8300,9456]].map(([start,end])=>({text:'test',start,end})),
      quiz:{start:2200,pauseAt:4001,answerAt:7001,end:8300,prompt:'?',choices:['a','b','c','d'],correct:'C'}})
    s.voice.sha256=hash('test-voice-'+i)
    s.script.sha256=hash('test-script-'+i)
    s.review={approved:true,reviewer:'test-reviewer',producer:'test-producer',voiceHash:s.voice.sha256,
      scriptHash:s.script.sha256,record:'test'}
  }
  return b
}
test('Question, thinking interval, answer and closing follow half-open boundaries',()=>{
  const b=fixture()
  validate(b)
  const s=b.lessons[0]
  const state=f=>frameState(s,f)
  assert.equal(state(0).scene.start,0)
  assert.equal(state(65).visible,false)
  assert.equal(state(66).visible,true)
  assert.equal(state(120).remaining,null)
  assert.equal(state(121).remaining,3)
  for(let f=0;f<=210;f++)assert.equal(state(f).reveal,false)
  assert.equal(state(210).remaining,1)
  assert.equal(state(210).caption,'')
  assert.equal(state(211).reveal,true)
  assert.equal(state(211).remaining,null)
  assert.equal(state(248).reveal,true)
  assert.equal(state(249).visible,false)
  assert.equal(state(249).scene.start,8300)
  assert.equal(state(frames(s.ms)-1).progress,1)
  for(let f=0;f<frames(s.ms);f++)assert.ok(state(f).scene)
})
test('Reject a pending or mismatched revision, self-review, wrong slots and unreleased batches',()=>{
  for(const [change,error] of [
    [b=>b.lessons[4].review.approved=false,/full review/],
    [b=>b.lessons[2].review.reviewer='test-producer',/Self/],
    [b=>b.lessons[2].voice.sha256=hash('another version'),/Unreviewed audio/],
    [b=>b.lessons[2].script.sha256=hash('another script'),/Unreviewed script/],
    [b=>b.lessons[1].slot=b.lessons[0].slot,/order/],
    [b=>b.lessons.pop(),/Five/],[b=>b.releaseReceipt='',/Dispatch/],
    [b=>{const s=b.lessons[2];s.review.voiceHash=s.voice.sha256=b.lessons[0].voice.sha256},/Repeated voice/]
  ]){
    const b=fixture()
    change(b)
    assert.throws(()=>validate(b),error)
  }
  assert.throws(()=>validate(fixture('R02')),/Previous batch/)
  assert.throws(()=>validate(blank('R09')),/tail/)
  assert.throws(()=>blank('B01'),/Unknown/)
})
test('Reject captions during pauses, overlapping cues and unreviewed pictures or borders',()=>{
  for(const [change,error] of [
    [s=>s.cues[1].end=4200,/inside thinking/],
    [s=>s.cues[0].end=3000,/overlapping/],
    [s=>s.scenes[0].end=999,/Blank/],
    [s=>s.scenes[2].start=s.scenes[1].end=8500,/transition/],
    [s=>s.cues.pop(),/closing caption/],
    [s=>s.quiz.choices[3]='a',/Duplicate/],
    [s=>s.quiz.pauseAt=4002,/thinking time/],
    [s=>s.scenes[1].series[1].value=-1,/Bar/],
    [s=>s.scenes[1].kind='generated',/visual checksum/],
    [s=>Object.assign(s.scenes[0],{kind:'map',checked:true,asset:{sha256:hash('test')},provenance:'test'}),/Map boundary/],
    [s=>s.cues[1].text='字'.repeat(55),/Caption exceeds/]
  ]){
    const b=fixture()
    change(b.lessons[2])
    assert.throws(()=>validate(b),error)
  }
})
test('Source changes, path traversal and symlinks fail. Missing sign-off leaves no workspace',t=>{
  const root=mkdtempSync(join(tmpdir(),'geography-check-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const path=join(root,'input.txt')
  writeFileSync(path,'test')
  const asset={file:'input.txt',sha256:hash('test')}
  const verify=file=>verifiedFile(root,{...asset,file},/\.txt$/)
  assert.equal(verify('input.txt'),path)
  symlinkSync('input.txt',join(root,'related.txt'))
  assert.throws(()=>verify('related.txt'),/regular file/)
  assert.throws(()=>verify('../input.txt'),/local filename/)
  writeFileSync(path,'changed')
  assert.throws(()=>verify('input.txt'),/Source file changed/)
  const file=join(root,'hold.json')
  writeFileSync(file,JSON.stringify(blank('R01')))
  assert.throws(()=>prepare(file,join(root,'out')),/Dispatch/)
  assert.ok(!existsSync(join(root,'out')))
  const source=readFileSync(join(__dirname,'../production/index.jsx'),'utf8')
  assert.equal((source.match(/<Audio /g)||[]).length,1)
  assert.ok(source.includes('src={staticFile(lesson.voice)}'))
})
