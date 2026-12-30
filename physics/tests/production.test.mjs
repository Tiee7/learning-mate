import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {lessons} from '../course.js';
const content=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
function rows(file){
  // These generated fields do not include ASCII commas or quoted lines.
  const [first,...entries]=content(file).trim().split(/\r?\n/);
  const keys=first.split(',');
  return entries.map(line=>{
    const row=line.split(',');
    assert.equal(row.length,keys.length);
    return Object.fromEntries(keys.map((k,i)=>[k,row[i]]));
  });
}

test('G8.1 media matches archive, chapter, file stem, page, script and declared pauses',()=>{
  const tracks=rows('production/INDEX.csv');
  assert.equal(tracks.length,28);
  assert.equal(new Set(tracks.map(r=>r.sha256)).size,28);
  assert.equal(new Set(tracks.map(r=>r.sourceZipSha256)).size,1);
  assert.equal(tracks.filter(r=>r.pauseTarget==='3').length,16);
  assert.equal(tracks.filter(r=>r.pauseTarget==='5').length,12);
  for(const [n,t] of tracks.entries()){
    const l=lessons[n];
    assert.equal(t.ep,'EP'+String(n+1).padStart(2,'0'));
    assert.equal(t.sourceID,'cnp_'+l.code.slice(3));
    assert.equal(t.mp3,'音频_MP3/'+t.ep+'_'+t.subject+'.mp3');
    assert.equal(t.lesson,l.code);
    assert.equal(t.batch,l.batch);
    assert.equal(t.chapter,l.chapter+'.'+l.section);
    assert.ok(l.locator.endsWith('p.'+t.page));
    assert.ok(Number(t.quietStart)>0&&Number(t.quietEnd)<Number(t.seconds));
    assert.ok(Number(t.quietSeconds)>=Number(t.pauseTarget));
    assert.ok(Math.abs(t.quietEnd-t.quietStart-t.quietSeconds)<.002);
    assert.match(t.sha256,/^[a-f0-9]{64}$/);
  }
  assert.equal(Math.round(tracks.reduce((sum,t)=>sum+Number(t.seconds),0)*100),392328);
});
test('B01 timecodes correspond to full raw tracks, no automated or unrepaired release',()=>{
  const tracks=rows('production/INDEX.csv'),review=rows('REVIEW.csv');
  const fixes=content('production/B01-repairs.md').split('\n## ').slice(1,6);
  const seconds=v=>Number(v.split(':')[0])*60+Number(v.split(':')[1]);
  let windows=0;
  for(const [n,t] of tracks.entries()){
    const r=review[n];
    assert.equal(r.lesson,t.lesson);
    assert.ok(r.tts_version.includes(t.sha256.slice(0,12)));
    assert.equal(t.review,n<5?'repair':'matched-only');
    if(n<5){
      assert.ok(fixes[n].startsWith(t.ep+'　'+t.subject));
      for(const [,s,e] of fixes[n].matchAll(/(\d\d:\d\d(?:\.\d+)?)–(\d\d:\d\d(?:\.\d+)?)/g)){
        assert.ok(seconds(s)<seconds(e)&&seconds(e)<=Number(t.seconds)+.001);
        windows++;
      }
    }
    if(r.decision==='repair')assert.ok(r.timecodes&&r.reviewer&&r.readings&&!r.video_archive);
    if(r.decision==='matched-only')assert.ok(!r.reviewer&&!r.timecodes&&!r.video_archive);
    if(r.video_archive)assert.ok(r.decision==='pass'&&r.reviewer&&r.relisten);
  }
  assert.equal(windows,18);
});
