'use strict';
// Batch handoff regression checks. No access to private originals or a speech generator.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const get=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const packet=get('batches/H02.md');
const rows=packet.split(/^## /m).slice(1);
const spots=[
  ['7B06',5,'隋唐时期的科技与文化','玄奘','鉴真','辩机','754 年'],
  ['7B07',3,'北宋的政治','卷末','发现地','868 年','雕版'],
  ['7B08',3,'辽、西夏与北宋并立','枢密院','三衙','通判'],
  ['7B09',5,'金与南宋对峙','1004 年','1005 年','岁币','岁赐'],
  ['7B10',5,'元朝的建立与统一','郾城','1140 年','绍兴和议']
];
assert.equal(rows.length,5);
for(const [i,[id,seconds,next,...facts]] of spots.entries()){
  const row=rows[i];
  assert(row.startsWith(id+' '));
  const blocks=['教材　','前置　','讲解要点　','史料　','核音　','补充核查　','原创新题　','作答留白　','参考答案　','素材　','预告　'];
  let last=0;
  for(const label of blocks){
    const pos=row.indexOf('\n'+label);
    assert(pos>last && pos===row.lastIndexOf('\n'+label),id+' '+label);
    last=pos;
  }
  assert(row.includes('净留 '+seconds+' 秒'));
  assert(row.includes('预告　'+next+' · '));
  assert(facts.every(f=>row.includes(f)));
  assert(row.split('补充核查　')[1].split('\n')[0].includes('https://'));
}
assert.equal(new Set(rows.map(row=>row.split('原创新题　')[1].split('\n')[0])).size,5);
const index=get('INDEX.md');
assert.equal(index.match(/\[v[34] 已复听通过，已归档无背景音乐成片\]/g).length,5);
assert(index.includes('[v3 + v4 通过 5/5]')&&index.includes('[v1 + v2 通过 5/5]'));
assert(index.includes('已备妥，待总调度派发'));
for(const [id] of spots){
  const status=index.split('#### ['+id+' ')[1].split('#### [')[0];
  const version=['7B07','7B08','7B09'].includes(id)?'v1':'v2';
  assert(status.includes('['+version+' 已复听通过，已归档无背景音乐成片](review/H02-v2.md)'));
  assert(!status.includes('暂未制片'));
}
assert(get('review/H02.md').includes('第 6、10 课'));
assert(get('review/H02-v2.md').includes('5/5'));
assert.deepEqual(Object.keys(require('../review/H02-v2-fingerprints.json')),['7B06','7B10']);
console.log('H02: 5 lessons, 5 distinct assessments, source, timing and preview checks passed.');
