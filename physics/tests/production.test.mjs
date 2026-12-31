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

test('B03 independently matches 21 original issues across 20 edits and 18 comparison rows',()=>{
  const audit=rows('production/B03-checks.csv'),doc=content('production/remaining/B03.md');
  const old=rows('production/remaining/sessions.csv'),films=rows('production/B03-v2.csv');
  const sec=v=>Number(v.split(':')[0])*60+Number(v.split(':')[1]);
  assert.equal(audit.length,21);
  assert.equal(new Set(audit.map(r=>r.patch)).size,20);
  assert.equal(new Set(audit.map(r=>r.comparison_row)).size,18);
  assert.deepEqual(audit.filter(r=>r.patch==='EP14-P2').map(r=>r.id),['W12','W13']);
  for(const [i,r] of audit.entries()){
    assert.equal(r.id,'W'+String(i+1).padStart(2,'0'));
    assert.ok(r.patch.startsWith(r.ep+'-P'));
    assert.ok(doc.includes('**'+r.original+'　'+r.kind+'**'));
    assert.ok(![2,6,13].includes(Number(r.comparison_row)));
    assert.equal(r.result,'pass');
    const before=old.find(t=>t.ep===r.ep),after=films.find(t=>t.ep===r.ep);
    for(const field of ['original','old_cut','v2_cut']){
      const [s,e]=r[field].split('–').map(sec);
      assert.ok(s>=0&&s<e&&e<=Number(field==='v2_cut'?after.source_seconds:before.duration)+.005);
    }
  }
  const next=content('production/B04-ready.md');
  assert.match(next,/19 个待核位置/);assert.match(next,/待总调度批准/);
  assert.doesNotMatch(next+content('production/B03-v2.md')+doc,/drive\.google|docs\.google|\/workspace\//);
});

test('B03 video, answer windows and measured thermodynamics and ray geometry are consistent',()=>{
  const films=rows('production/B03-v2.csv'),old=rows('production/remaining/sessions.csv');
  const audit=rows('production/B03-checks.csv');
  const total=k=>films.reduce((n,r)=>n+Number(r[k]),0);
  assert.equal(films.length,5);
  assert.equal(total('checked_frames'),11591);assert.equal(total('geometry_frames'),1575);
  assert.equal(total('sampled_frames'),120);assert.equal(total('subtitles'),320);
  assert.equal(total('countdown_frames'),285);
  assert.equal(Math.round(total('source_seconds')*1000),770217);
  assert.equal(Math.round(total('video_seconds')*1000),772733);
  for(const [i,f] of films.entries()){
    const orig=old[5+i],linked=audit.filter(r=>r.ep===f.ep);
    assert.equal(f.ep,'EP'+(11+i));
    assert.equal(f.file,orig.id+'-v2/'+f.ep+'_v2.mp4');
    assert.equal(f.name,orig.subject);assert.equal(f.answer,orig.key);
    assert.equal(f.next_lesson,old[6+i].subject);
    assert.equal(Number(orig.flags),linked.length);
    assert.equal(Number(f.patches),new Set(linked.map(r=>r.patch)).size);
    assert.equal(Number(f.resolved),linked.length);
    assert.equal(Number(f.countdown_frames),15*orig.pause);
    assert.ok(f.quiet_end-f.quiet_start>=Number(orig.pause));
    assert.equal(Number(f.checked_frames),Math.round(15*f.video_seconds));
    assert.ok(f.video_seconds-f.source_seconds>.45&&f.video_seconds-f.source_seconds<.55);
    assert.ok(f.audio_similarity>.995&&f.audio_similarity<=1);
    assert.notEqual(f.source_sha256,orig.sha256);
    for(const k of ['source_sha256','mp4_sha256','srt_sha256'])assert.match(f[k],/^[a-f0-9]{64}$/);
  }
});

test('B04 independently matches 19 original issues to 19 patches and 19 comparison rows',()=>{
  const audit=rows('production/B04-checks.csv'),doc=content('production/remaining/B04.md');
  const old=rows('production/remaining/sessions.csv'),films=rows('production/B04-v2.csv');
  const sec=v=>Number(v.split(':')[0])*60+Number(v.split(':')[1]);
  assert.equal(audit.length,19);
  assert.equal(new Set(audit.map(r=>r.patch)).size,19);
  assert.equal(new Set(audit.map(r=>r.comparison_row)).size,19);
  assert.equal(films.map(f=>f.answer).join(''),'CCBBB');
  for(const [i,r] of audit.entries()){
    assert.equal(r.id,'W'+String(i+1).padStart(2,'0'));
    assert.ok(r.patch.startsWith(r.ep+'-P'));
    assert.ok(doc.includes('**'+r.original+'　'+r.kind+'**'));
    assert.equal(Number(r.comparison_row),i+1);
    assert.equal(r.result,'pass');
    const before=old.find(t=>t.ep===r.ep),after=films.find(t=>t.ep===r.ep);
    for(const field of ['original','old_cut','v2_cut']){
      const [s,e]=r[field].split('–').map(sec);
      assert.ok(s>=0&&s<e&&e<=Number(field==='v2_cut'?after.source_seconds:before.duration)+.005);
    }
  }
  const status=content('production/B04-v2.md');
  assert.match(status,/未开启 B05/);
  assert.doesNotMatch(status+content('production/B04-checks.csv')+doc,/drive\.google|docs\.google|\/workspace\//);
});

test('B04 video, answer windows and measured reflection, refraction, dispersion and lens geometry are consistent',()=>{
  const films=rows('production/B04-v2.csv'),old=rows('production/remaining/sessions.csv');
  const audit=rows('production/B04-checks.csv');
  const total=k=>films.reduce((n,r)=>n+Number(r[k]),0);
  assert.equal(films.length,5);
  assert.equal(total('checked_frames'),12474);assert.equal(total('geometry_frames'),3790);
  assert.equal(total('sampled_frames'),119);assert.equal(total('subtitles'),368);
  assert.equal(total('countdown_frames'),315);
  assert.equal(Math.round(total('source_seconds')*1000),829131);
  assert.equal(Math.round(total('video_seconds')*1000),831600);
  for(const [i,f] of films.entries()){
    const orig=old[10+i],linked=audit.filter(r=>r.ep===f.ep);
    assert.equal(f.ep,'EP'+(16+i));
    assert.equal(f.file,orig.id+'-v2/'+f.ep+'_v2.mp4');
    assert.equal(f.name,orig.subject);assert.equal(f.answer,orig.key);
    assert.equal(f.next_lesson,old[11+i].subject);
    assert.equal(Number(orig.flags),linked.length);
    assert.equal(Number(f.patches),new Set(linked.map(r=>r.patch)).size);
    assert.equal(Number(f.resolved),linked.length);
    assert.equal(Number(f.countdown_frames),15*orig.pause);
    assert.ok(f.quiet_end-f.quiet_start>=Number(orig.pause));
    assert.equal(Number(f.checked_frames),Math.round(15*f.video_seconds));
    assert.ok(f.video_seconds-f.source_seconds>.45&&f.video_seconds-f.source_seconds<.55);
    assert.ok(f.audio_similarity>.995&&f.audio_similarity<=1);
    assert.notEqual(f.source_sha256,orig.sha256);
    for(const k of ['source_sha256','mp4_sha256','srt_sha256'])assert.match(f[k],/^[a-f0-9]{64}$/);
  }
});
