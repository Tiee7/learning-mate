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

test('B01 v2 archives only four accepted episodes with fresh sources, timed questions and no private locations',()=>{
  const editions=rows('production/B01-v2.csv'),old=rows('production/INDEX.csv');
  assert.deepEqual(editions.map(r=>r.ep),['EP01','EP02','EP03','EP05']);
  assert.equal(editions.reduce((n,r)=>n+Number(r.subtitles),0),221);
  assert.equal(editions.reduce((n,r)=>n+Number(r.checked_frames),0),8748);
  for(const r of editions){
    const src=old.find(t=>t.ep===r.ep);
    assert.equal(r.answer,src.keyInScript);
    assert.equal(r.file,src.lesson+'-v2/'+r.ep+'_v2.mp4');
    assert.ok(Number(r.mp4_bytes)>0&&Number(r.sampled_frames)>=18);
    assert.ok(Number(r.audio_similarity)>.995&&Number(r.audio_similarity)<=1);
    assert.equal(Number(r.countdown_frames),Number(src.pauseTarget)*15);
    assert.ok(Math.abs(15*r.video_seconds-r.checked_frames)<.01);
    assert.ok(r.video_seconds-r.source_seconds>.45&&r.video_seconds-r.source_seconds<.55);
    assert.notEqual(r.source_sha256,src.sha256);
    for(const key of ['source_sha256','mp4_sha256','srt_sha256'])assert.match(r[key],/^[a-f0-9]{64}$/);
  }
  const pending=content('production/EP04-v2.md');
  assert.match(pending,/02:05\.74–02:06\.58/);
  assert.match(pending,/chéng/);
  assert.doesNotMatch(pending+content('production/B01-v2.md'),/drive\.google|docs\.google|\/workspace\//);
});

test('B01 EP04 v3 closes only the repaired selection after source, timing and final-video review',()=>{
  const [row]=rows('production/EP04-v3.csv');
  const comp=JSON.parse(content('production/EP04-v3-comparison.json'));
  assert.equal(row.ep,'EP04');assert.equal(row.answer,'B');
  assert.equal(row.file,'EPP004-v3/EP04_v3.mp4');
  assert.equal(row.source_sha256,comp.revision_sha256);
  assert.ok(comp.script_paragraphs_equal);
  assert.notEqual(comp.original_sha256,comp.revision_sha256);
  assert.ok(content('production/EP04-v2.md').includes(comp.original_sha256));
  assert.equal(comp.decoded_seconds,comp.pcm_samples/comp.pcm_rate);
  assert.equal(Number(row.source_seconds),comp.decoded_seconds);
  assert.ok(comp.pre_correlation>.995&&comp.post_correlation>.995);
  assert.ok(Number(row.audio_similarity)>.995);
  comp.replacement_reported_v3_s.forEach((cut,i)=>{
    const [a,b]=comp.joins_in_silence[i];assert.ok(a<cut&&cut<b);
  });
  const [start,end]=comp.detected_quiet_s;
  assert.ok(end-start>=5&&start>=130&&end<=137);
  assert.equal(Number(row.countdown_frames),75);
  assert.equal(Number(row.subtitles),65);
  assert.equal(Number(row.sampled_frames),36);
  assert.equal(Number(row.checked_frames),Math.round(Number(row.video_seconds)*15));
  for(const k of ['source_sha256','mp4_sha256','srt_sha256'])assert.match(row[k],/^[a-f0-9]{64}$/);
  const all=rows('production/B01-v2.csv').concat(row);
  assert.deepEqual(all.map(x=>x.ep).sort(),['EP01','EP02','EP03','EP04','EP05']);
  assert.equal(all.reduce((t,r)=>t+Number(r.checked_frames),0),11131);
  assert.equal(all.reduce((t,r)=>t+Number(r.subtitles),0),286);
  const final=content('production/EP04-v3.md');
  assert.match(final,/chéng/);assert.match(final,/声音的产生与传播/);
  assert.doesNotMatch(final,/drive\.google|docs\.google|\/workspace\//);
});

test('B02 passes five distinct revisions and validates decoded timing and physics geometry',()=>{
  const films=rows('production/B02-v2.csv'),old=rows('production/INDEX.csv');
  const total=key=>films.reduce((n,r)=>n+Number(r[key]),0);
  assert.deepEqual(films.map(r=>r.ep),['EP06','EP07','EP08','EP09','EP10']);
  assert.deepEqual(films.map(r=>r.answer),[...'BCBCC']);
  assert.equal(total('checked_frames'),11860);
  assert.equal(total('sampled_frames'),115);
  assert.equal(total('geometry_frames'),1020);
  assert.equal(total('subtitles'),318);
  assert.equal(total('countdown_frames'),255);
  assert.equal(Math.round(total('source_seconds')*1000),788072);
  for(const [i,r] of films.entries()){
    const src=old[5+i];
    assert.equal(r.file,src.lesson+'-v2/'+r.ep+'_v2.mp4');
    assert.equal(r.name,src.subject);
    assert.equal(r.next_lesson,old[i+6].subject);
    assert.equal(r.answer,src.keyInScript);
    assert.ok(Number(r.geometry_frames)>0&&Number(r.geometry_frames)<Number(r.checked_frames));
    assert.ok(Number(r.audio_similarity)>.995&&Number(r.audio_similarity)<=1);
    assert.equal(Number(r.checked_frames),Math.round(r.video_seconds*15));
    assert.ok(r.video_seconds-r.source_seconds>.45&&r.video_seconds-r.source_seconds<.55);
    assert.ok(r.quiet_end-r.quiet_start>=Number(src.pauseTarget));
    assert.equal(Number(r.countdown_frames),Number(src.pauseTarget)*15);
    assert.notEqual(r.source_sha256,src.sha256);
    for(const key of ['source_sha256','mp4_sha256','srt_sha256'])assert.match(r[key],/^[a-f0-9]{64}$/);
  }
});

test('B02 maps all original issue windows to 20 edits and leaves B03 ready for dispatch only',()=>{
  const films=rows('production/B02-v2.csv'),old=rows('production/remaining/sessions.csv');
  const checks=rows('production/B02-checks.csv'),issues=content('production/remaining/B02.md');
  assert.equal(checks.length,22);
  assert.equal(new Set(checks.map(r=>r.patch)).size,20);
  const stamp=t=>60*Number(t.split(':')[0])+Number(t.split(':')[1]);
  for(const [i,row] of checks.entries()){
    assert.equal(row.id,'W'+String(i+1).padStart(2,'0'));
    assert.ok(row.patch.split('–').includes(row.id));
    assert.ok(issues.includes('**'+row.original+'　'+row.kind+'**'));
    assert.equal(row.result,'pass');
    assert.ok(row.finding.length>10);
    const src=old.find(r=>r.ep===row.ep),film=films.find(r=>r.ep===row.ep);
    for(const field of ['original','old_cut','v2_cut']){
      const [s,e]=row[field].split('–').map(stamp);
      assert.ok(s>=0&&s<e&&e<=Number(field==='v2_cut'?film.source_seconds:src.duration));
    }
  }
  for(const [i,r] of films.entries()){
    const linked=checks.filter(t=>t.ep===r.ep);
    assert.equal(linked.length,Number(old[i].flags));
    assert.equal(linked.length,Number(r.resolved));
    assert.equal(new Set(linked.map(t=>t.patch)).size,Number(r.patches));
  }
  const next=content('production/B03-ready.md');
  assert.match(next,/21 个位置/);
  assert.match(next,/尚未启动/);
  assert.doesNotMatch(next+content('production/B02-v2.md')+content('production/B02-checks.csv'),/drive\.google|docs\.google|\/workspace\//);
});
