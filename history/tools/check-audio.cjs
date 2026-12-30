'use strict';
// Cue and first-answer boundaries are listening annotations for this exact MP3, not ASR.
const assert=require('node:assert/strict');
const {execFileSync,spawnSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const initial=require('../review/H01-fingerprints.json');
const revised=require('../review/H01-v2-fingerprints.json');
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
function check(dir,files){
  let hold=false;
  for(const [id,notes] of Object.entries(files)){
    const audio=resolve(dir,id+'.mp3'),script=resolve(dir,id+'.md');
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
  assert.deepEqual(Object.keys(initial),Object.keys(revised));
  for(const [id,row] of Object.entries(revised)){
    assert.equal(row.think,initial[id].think);
    assert.notEqual(row.audio,initial[id].audio);
    assert.notEqual(row.script,initial[id].script);
    assert(assess(row,[[row.endCue,row.firstAnswer]]));
    assert(!assess(row,[[row.endCue+1,row.firstAnswer+1]]));
  }
  console.log('7 original timing checks and 5 revised version pairs passed.');
}
if(process.argv[2]==='--test')test();
else if(process.argv[2]&&(!process.argv[3]||process.argv[3]==='--v2')){
  check(process.argv[2],process.argv[3]?revised:initial);
}
else throw Error('Usage: node tools/check-audio.cjs --test | DIRECTORY_WITH_7B01_TO_7B05 [--v2]');
