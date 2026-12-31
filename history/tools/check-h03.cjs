'use strict';
// Expectations are independent of the data used to generate the preparation packet.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const get=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const packet=get('batches/H03.md');
const [start,...rows]=packet.split(/^## /m);
assert.equal(rows.length,5);
assert(start.includes('H02 全部独立复听通过后才由总调度提交本批'));
assert(start.includes('@oral-script-anti-hedge')&&start.includes('仅用 Gemini TTS'));
const expected=[
  ['7B11',5,'辽宋夏金元时期经济的繁荣','1272 年','1279 年','8 年','1276 年'],
  ['7B12',3,'辽宋夏金元时期的对外交流','北宋开封','先选乙','税制','一时一地'],
  ['7B13',5,'辽宋夏金元时期的科技与文化','1974 年','看甲','水密隔舱','转运'],
  ['7B14',3,'明朝的统治','现代字形','选甲','重排','沈括作记录'],
  ['7B15',5,'明朝的对外关系','奏事方向','删去丞相','皇帝','地方三司']
];
const questions=new Set();
for(const [i,[id,seconds,preview,visual,...answerKeys]] of expected.entries()){
  const row=rows[i];
  assert(row.startsWith(id+' '));
  assert(/^7B\d\d .+\n\n\*\*.+？\*\*\n\n教材　统编《中国历史》七下/.test(row));
  const parts=row.split('\n').filter(line=>line.includes('　')).map(line=>line.split('　')[0]);
  assert.deepEqual(parts,['教材','前置','讲解要点','史料','继续核查','常考辨析','核音','补充核查','原创新题','作答留白','参考答案','素材','预告']);
  const block=key=>row.split('\n'+key+'　')[1].split('\n')[0];
  assert(block('教材').includes('2025春修订体系'));
  assert(block('补充核查').includes('https://'));
  assert(block('作答留白').includes('首次揭晓前净留 '+seconds+' 秒'));
  assert(block('预告').startsWith(preview+' · '));
  assert(block('素材').includes(visual));
  assert(answerKeys.every(k=>block('参考答案').includes(k)),id);
  questions.add(block('原创新题'));
}
assert.equal(questions.size,5);
assert(!rows[0].includes('大都（今北京），标明“1271年”'));
assert(!rows[2].includes('泉州后渚港，标明“南宋后期”'));
assert(rows[3].includes('北宋庆历年间')&&!rows[3].match(/104\d年发明/));
assert(rows[4].includes('1376 年')&&rows[4].includes('1380 年'));
assert(!rows[4].includes('六部直接对皇帝负责，地方分设三司'));
assert(get('INDEX.md').includes('已备妥，待 H02 全部通过'));
console.log('H03: five timed original questions, version, evidence, visual boundaries and next lessons verified.');
