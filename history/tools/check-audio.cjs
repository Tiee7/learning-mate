'use strict';
// Cue and first-answer boundaries are listening annotations for this exact MP3, not ASR.
const assert=require('node:assert/strict');
const {execFileSync,spawnSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const initial=require('../review/H01-fingerprints.json');
const revised=require('../review/H01-v2-fingerprints.json');
const v3=require('../review/H01-v3-fingerprints.json');
const v4=require('../review/H01-v4-fingerprints.json');
const h02=require('../review/H02-fingerprints.json');
const h02v2=require('../review/H02-v2-fingerprints.json');
const h02frozen=['7B07','7B08','7B09'];
const frozen=['7B02','7B03','7B04'];
const sha=file=>createHash('sha256').update(readFileSync(file)).digest('hex');
function assess({think,endCue,firstAnswer},pauses){
  // Allow for decoded MP3 frame edges and annotation rounding. The silence must
  // occupy the answer window. A correctly sized gap later in the file is useless.
  const adjacent=pauses.filter(([s,e])=>Math.abs(s-endCue)<=0.1&&Math.abs(e-firstAnswer)<=0.1);
  return adjacent.length===1&&Math.abs(adjacent[0][1]-adjacent[0][0]-think)<=0.1;
}
function measure(file){
  const info=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries',
    'stream=codec_name,bit_rate,sample_rate,channels:format=duration,size','-of','json',file]));
  const result=spawnSync('ffmpeg',['-nostdin','-nostats','-hide_banner','-xerror','-i',file,
    '-af','silencedetect=noise=-40dB:d=1.35','-f','null','-'],{encoding:'utf8'});
  if(result.status!==0)throw result.error||Error(result.stderr);
  const starts=[...result.stderr.matchAll(/silence_start: ([\d.]+)/g)];
  const ends=[...result.stderr.matchAll(/silence_end: ([\d.]+)/g)];
  assert.equal(starts.length,ends.length);
  return {stream:info.streams[0],duration:+info.format.duration,bytes:+info.format.size,
    pauses:starts.map((x,i)=>[+x[1],+ends[i][1]])};
}
function check(dir,files,frozenDir,frozenIds=frozen){
  let hold=false;
  for(const [id,notes] of Object.entries(files)){
    const base=frozenDir&&frozenIds.includes(id)?frozenDir:dir;
    const audio=resolve(base,id+'.mp3'),script=resolve(base,id+'.md');
    const match=sha(audio)===notes.audio&&sha(script)===notes.script;
    const {stream,duration,bytes,pauses}=measure(audio);
    const timing=match?assess(notes,pauses):null;
    if(!timing)hold=true;
    console.log(id,duration+'s',bytes+'B',stream.codec_name,stream.sample_rate+'Hz',
      stream.channels+'ch',stream.bit_rate/1000+'kbps',JSON.stringify(pauses),
      !match?'文件已换，须重新标记首答':timing?'留白位置符合':'未在首答前完整留白');
  }
  console.log('该命令只查版本与留白位置，不会自动放行听审。');
  if(hold)process.exitCode=2;
}
function test(){
  const files=initial;
  const cue=files['7B05'];
  assert.equal(assess(cue,[[126.786,129.809]]),false);
  assert.equal(assess(files['7B02'],[[125.046,128.084]]),true);
  assert.equal(assess(files['7B01'],[[162.3716,167.4257]]),true);
  assert.equal(assess({...cue,firstAnswer:127.46},[[124.46,127.46]]),true);
  assert.equal(assess({...cue,firstAnswer:126.46},[[124.46,126.46]]),false);
  assert.equal(assess(cue,[]),false);
  assert.equal(assess(cue,[[100,103]]),false);
  for(const [prev,next] of [[initial,revised],[revised,v3]]){
    assert.deepEqual(Object.keys(prev),Object.keys(next));
    for(const [id,row] of Object.entries(next)){
      assert.equal(row.think,prev[id].think);
      assert.notEqual(row.audio,prev[id].audio);
      assert.notEqual(row.script,prev[id].script);
      assert(assess(row,[[row.endCue,row.firstAnswer]]));
      assert(!assess(row,[[row.endCue+1,row.firstAnswer+1]]));
    }
  }
  assert.deepEqual(Object.keys(v4),['7B01','7B05']);
  assert.deepEqual(Object.keys(v3).filter(id=>!v4[id]),frozen);
  for(const [id,row] of Object.entries(v4)){
    assert.equal(row.think,v3[id].think);
    assert.notEqual(row.audio,v3[id].audio);
    assert.notEqual(row.script,v3[id].script);
    assert(assess(row,[[row.endCue,row.firstAnswer]]));
    assert(!assess(row,[[row.endCue-1,row.firstAnswer-1]]));
  }
  assert.deepEqual(Object.keys(h02),['7B06','7B07','7B08','7B09','7B10']);
  assert.deepEqual(Object.values(h02).map(r=>r.think),[5,3,3,5,5]);
  for(const row of Object.values(h02)){
    assert.match(row.audio,/^[0-9a-f]{64}$/);
    assert.match(row.script,/^[0-9a-f]{64}$/);
    const {endCue:s,firstAnswer:e}=row;
    assert(assess(row,[[37.5,39.1],[s,e]]));
    assert(!assess(row,[[s-0.25,e-0.25]]));
    assert(!assess(row,[[s,e-0.5],[e+5,e+5+row.think]]));
  }
  assert.deepEqual(Object.keys(h02v2),['7B06','7B10']);
  assert.deepEqual(Object.keys(h02).filter(id=>!h02v2[id]),h02frozen);
  for(const [id,row] of Object.entries(h02v2)){
    const prev=h02[id];
    assert.notEqual(row.audio,prev.audio);
    assert.notEqual(row.script,prev.script);
    assert.equal(row.think,prev.think);
    assert(Math.abs((row.firstAnswer-prev.firstAnswer)-(row.endCue-prev.endCue))<.002);
    assert(assess(row,[[row.endCue,row.firstAnswer]]));
    assert(!assess(row,[[prev.endCue,prev.firstAnswer]]));
  }
  console.log('H01 and H02 source revisions, timing and frozen lesson lists passed.');
}
if(process.argv[2]==='--test')test();
else if(process.argv[2]&&process.argv[3]==='--h02-v2'){
  check(process.argv[2],process.argv[4]?{...h02,...h02v2}:h02v2,process.argv[4],h02frozen);
}
else if(process.argv[2]&&process.argv[3]==='--h02')check(process.argv[2],h02);
else if(process.argv[2]&&process.argv[3]==='--v4'){
  // The v4 delivery contains two lessons only. The three approved v3 lessons stay in place.
  check(process.argv[2],process.argv[4]?{...v3,...v4}:v4,process.argv[4]);
}
else if(process.argv[2]&&[undefined,'--v2','--v3'].includes(process.argv[3])){
  check(process.argv[2],process.argv[3]==='--v3'?v3:process.argv[3]?revised:initial);
}
else throw Error('Usage: node tools/check-audio.cjs --test | DIRECTORY [--h02|--h02-v2 [FROZEN_H02_DIRECTORY]|--v2|--v3|--v4 [FROZEN_V3_DIRECTORY]]');
