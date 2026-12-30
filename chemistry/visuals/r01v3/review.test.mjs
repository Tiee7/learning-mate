import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {programmes,rate} from './program.mjs';
import '../../interactive/models.js';

test('two approved v3 recordings only, unmodified illustration plate',async()=>{
  assert.deepEqual(Object.keys(programmes),['01','04']);
  assert.equal(rate,15);
  const bytes=await readFile('r01v3/assets/context.png');
  assert.equal(createHash('sha256').update(bytes).digest('hex'),
    '81c2a160dcef4e26405317bc623106ad49ef0904632abd6d1c9335388993feaf');
  for(const f of ['index.jsx','models.jsx']){
    assert.doesNotMatch(await readFile('r01v3/'+f,'utf8'),/<(audio|video|svg|offthreadvideo)\b|\bnew Audio\b|\.(mp3|wav|mp4|webm)\b/i);
  }
});
for(const [k,p] of Object.entries(programmes)){
  test(k+' cue order, answer, timing and next lesson',()=>{
    const [end,begin,finish,letter,next]=k==='01'?
      [123.84,97.645792,100.672375,'B','物质的变化和性质']:
      [160.944,126.990458,130.119417,'C','我们周围的空气'];
    assert.equal(p.cards[0][0],0);
    assert.equal(p.cards.at(-1)[3],next);
    assert.equal(p.options.length,new Set(p.options).size);
    assert.equal('ABCD'[p.answer],letter);
    assert.equal(p.focus.length,4);
    const q=p.cards.findIndex(c=>c[1]==='quiz');
    let last=p.cards[q][0];
    for(const t of [...p.focus,begin,finish,p.cards[q+1][0]]){assert.ok(t>last);last=t}
    for(const [i,[start,kind,,,...rows]] of p.cards.entries()){
      const stop=p.cards[i+1]?.[0]??end;
      assert.ok(stop>start);
      if(kind!=='quiz')assert.ok(rows.length>0&&rows.length<=3);
      for(const [j,[t,text]] of rows.entries()){
        assert.ok(t>=start&&t<stop&&(!j||t>rows[j-1][0]));
        assert.ok(text.length<=17);
      }
    }
  });
}
test('parallax model matches the line of sight at the scale plane',()=>{
  const m=globalThis.chemModels[3];
  for(const targetFixed of [true,false])for(const index of [0,1,2]){
    const actual=targetFixed?19+index:20;
    const y0=145+(20-actual)*38;
    const y1=y0+(index-1)*114;
    const lineAtMark=y0+(266-164)/306*(y1-y0);
    const reading=20+(145-lineAtMark)/38;
    assert.equal(reading,parseFloat(m.run(actual,index).value));
    assert.equal(reading,targetFixed?20:21-index);
    assert.ok(y1>0&&y1<290);
  }
});
