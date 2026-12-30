import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chart,waterBalance,concentration,programmes,rate} from './program.mjs';
const episode=programmes['05'];
test('Only A05 v4 and verified generated images',async()=>{
  assert.deepEqual(Object.keys(programmes),['05']);
  assert.equal(rate,15);
  assert.deepEqual(await readdir('r01v4/assets'),['air.png']);
  assert.equal(createHash('sha256').update(await readFile('r01v4/assets/air.png')).digest('hex'),'062a9ddff17d2f4f08a518cb8f920bba65a749b1742811b66a9e5e229d786dc4');
  for(const f of ['index.jsx','models.jsx']){
    assert.doesNotMatch(await readFile('r01v4/'+f,'utf8'),/<(audio|video|svg|offthreadvideo)\b|\bnew Audio\b|\.(mp3|wav|mp4|webm)\b/i);
  }
});
test('Dry air, contiguous sectors and denominator of enlarged detail',()=>{
  assert.deepEqual(chart.map(x=>x.share),[78,21,.94,.04,.02]);
  assert.equal(chart.reduce((a,b)=>a+Math.round(b.share*100),0),10000);
  assert.equal(chart[0].from,0);
  for(const [i,c] of chart.entries()){
    if(i)assert.equal(chart[i-1].to,c.from);
    assert.equal(Math.round(100*(c.to-c.from)),Math.round(c.share*100));
  }
  assert.equal(chart[2].from,99);
  assert.equal(chart.at(-1).to,100);
  assert.equal(concentration.value,'21%');
});
test('At fixed T and p, non-oxygen loss vs leakage and unconsumed oxygen',()=>{
  assert.deepEqual(waterBalance(),{filled:79,water:21});
  assert.deepEqual(waterBalance(5),{filled:74,water:26});
  assert.deepEqual(waterBalance(0,5),{filled:84,water:16});
  assert.deepEqual(waterBalance(0,0,5),{filled:84,water:16});
  for(let i=0;i<=21;i++)assert.equal(waterBalance(0,0,i).water,21-i);
  for(let i=0;i<=79;i++)assert.equal(waterBalance(i).water,21+i);
  for(const p of [[80],[NaN],[-1],[0,22],[0,-1],[0,0,22],[0,0,-1]])assert.throws(()=>waterBalance(...p),RangeError);
});
test('Single-error question, 5 second pause, answer D and next episode',()=>{
  assert.equal(episode.cards[0][0],0);
  assert.equal(episode.cards.at(-1)[3],'氧气');
  assert.equal(episode.answer,3);
  assert.equal(episode.options.length,4);
  assert.equal(new Set(episode.options).size,4);
  const ix=episode.cards.findIndex(c=>c[1]==='quiz');
  let last=episode.cards[ix][0];
  for(const t of [...episode.focus,179.673292,184.688,episode.cards[ix+1][0]]){assert.ok(t>last);last=t}
  assert.ok(Math.abs(184.688-179.673292-5)<.02);
  for(const [i,[start,kind,,,...rows]] of episode.cards.entries()){
    const stop=episode.cards[i+1]?.[0]??209.904;
    assert.ok(stop>start);
    if(kind!=='quiz')assert.ok(rows.length>0&&rows.length<=3);
    for(const [j,[t,text]] of rows.entries()){
      assert.ok(t>=start&&t<stop&&(!j||t>rows[j-1][0]));
      assert.ok(text.length<=18);
    }
  }
});
