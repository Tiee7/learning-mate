import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {scenes,formats,sample,beat,fps,motion,settle,compositionId} from '../src/cues.mjs';
import '../../curriculum/lessons.js';
const scene=id=>scenes.find(s=>s.id===id);
const steps=id=>scene(id).stops;
const values=id=>steps(id).map(s=>s.read.values);

test('14 scenes reference existing textbook chapters and 12 model endpoints',()=>{
  assert.equal(new Set(scenes.map(s=>s.id)).size,14);
  assert.equal(scenes.length,14);
  assert.deepEqual(scenes.filter(s=>!s.photo).map(s=>s.id),Object.keys(globalThis.chemInvestigations).sort());
  for(const s of scenes){
    const row=globalThis.chemRows[Number(s.id)-1];
    assert.equal(s.id,row[0]);
    assert.equal(s.reference,(Number(s.id)<=27?'九上 ':'九下 ')+row[1]);
    assert.equal(s.lines.join(''),s.title);
    for(const c of s.stops)assert.equal(c.lines.join(''),c.note);
    assert.ok(s.title.endsWith('？')&&s.limit.length>0);
    if(s.photo)continue;
    const model=globalThis.chemInvestigations[s.id];
    for(const point of s.stops)assert.deepEqual(model.read(point.state),point.read);
    assert.equal(s.stops.at(-1).read.done,true);
  }
});
test('58 stops and 4930 frame positions stay in bounds in both formats',()=>{
  assert.equal(fps,25);
  assert.ok(motion<=settle&&settle<beat);
  assert.equal(new Set(scenes.flatMap(s=>Object.keys(formats).map(f=>compositionId(s.id,f)))).size,28);
  assert.equal(scenes.reduce((n,s)=>n+s.duration,0),4930);
  assert.equal(scenes.reduce((n,s)=>n+s.stops.length,0),58);
  assert.equal(formats.tall.width,formats.wide.height);
  assert.equal(formats.tall.height,formats.wide.width);
  for(const s of scenes){
    assert.equal(sample(s,-1).i,0);
    assert.equal(sample(s,s.duration).i,s.stops.length-1);
    for(let f=0;f<s.duration;f++){
      const {now,i,prev,mix}=sample(s,f);
      assert.equal(i,Math.floor(f/beat));
      assert.equal(now.frame,i*beat);
      assert.equal(prev.frame,Math.max(0,i-1)*beat);
      assert.ok(mix>=0&&mix<=1&&Number.isFinite(mix));
      if(f%beat>=19)assert.equal(mix,1);
      if(f>0&&f%beat===0)assert.equal(mix,0);
      if(f%beat>0)assert.ok(mix>=sample(s,f-1).mix);
    }
  }
});
test('03 isolate temperature before averaging repeat timings',()=>{
  assert.deepEqual(values('03').map(x=>x.valid),[false,false,true,true,true]);
  const xs=values('03').at(-1).times;
  assert.equal(xs.length,3);
  assert.equal(xs.reduce((a,b)=>a+b,0)/xs.length,48);
  assert.match(steps('03')[3].note,/12 秒/);
  assert.deepEqual(steps('03')[0].read.metrics[0][1].split('、').map(Number),[59,60,61]);
});
test('08 all four water tags survive each change of phase',()=>{
  for(const v of values('08')){
    assert.equal(v.liquid+v.vapor,4);
    assert.deepEqual([...v.inGas,...v.inLiquid].sort(),['甲','乙','丙','丁'].map(t=>t+'·H₂O').sort());
  }
});
test('10 electron total, charge and two distinct recipient atoms',()=>{
  for(const v of values('10')){
    assert.equal(v.mg+v.cl1+v.cl2,46);
    assert.equal(12-v.mg+17-v.cl1+17-v.cl2,0);
    assert.equal(v.net,0);
  }
  assert.deepEqual(values('10').at(-1),{mg:10,cl1:18,cl2:18,net:0});
});
test('14 coefficient scales every atom including bracket contents',()=>{
  for(const c of steps('14')){
    const n=c.state.groups;
    assert.deepEqual(c.read.values,{al:2*n,s:3*n,o:12*n});
  }
  const {s,o}=values('14').at(-1);
  assert.equal(s+o,45);
});
test('17 closed accounting boundary remains 86 g even after gas moves',()=>{
  for(const v of values('17')){
    assert.equal(v.main+v.moved,86);
    assert.equal(v.total,86);
    assert.ok(0<=v.moved&&v.moved<=v.formed&&v.formed<=3);
  }
  assert.deepEqual(values('17').map(v=>v.main),[86,86,85,83,83]);
});
test('18 conserved H/O counts and simplified equation leave six product molecules',()=>{
  for(const v of values('18')){
    assert.equal(v.leftH+2*v.h,8);
    assert.equal(v.leftO+2*v.o,4);
    assert.equal(v.h,2*v.o);
  }
  const [a,b]=steps('18').slice(-2);
  assert.deepEqual(a.read.values,b.read.values);
  assert.equal(a.read.values.h+a.read.values.o,6);
  assert.equal(a.read.headline,'4H₂O → 4H₂↑ + 2O₂↑');
  assert.equal(b.read.headline,'2H₂O → 2H₂↑ + O₂↑');
  assert.match(scene('18').limit,/通电/);
});
test('30 Fe and Cu mass changes are opposite across the phases',()=>{
  assert.match(scene('30').limit,/反应中途/);
  for(const v of values('30')){
    assert.equal(v.fe*64,v.cu*56);
    assert.equal(v.solid-21,v.cu-v.fe);
    assert.equal(v.solid+v.solution,421);
  }
});
test('34 filtration removes crystals from the vessel before warming',()=>{
  for(const v of values('34')){
    assert.equal(v.dissolved+v.crystal+v.out,40);
    assert.ok(v.dissolved<=v.capacity);
    if(v.crystal>0)assert.equal(v.dissolved,v.capacity);
  }
  assert.deepEqual(values('34').at(-1),{capacity:40,dissolved:16,crystal:0,out:24});
});
test('35 undissolved material is excluded from mass fraction',()=>{
  for(const v of values('35')){
    assert.equal(v.dissolved+v.residue,15);
    assert.equal(v.water+v.dissolved,v.solution);
    assert.equal(v.dissolved,Math.min(15,0.1*v.water));
  }
  assert.deepEqual(values('35').map(v=>+(100*v.dissolved/v.solution).toFixed(2)),[9.09,9.09,9.09,7.89]);
});
test('38 pH 6 and 8 bracket neutral yet stay below indicator transition',()=>{
  const end=steps('38').at(-1).read;
  assert.deepEqual(end.metrics.slice(0,2).map(r=>+r[1]),[6,8]);
  assert.equal(end.values.choice,'乙');
  assert.match(end.headline,/均无色/);
  assert.match(scene('38').limit,/25 ℃.*8.2/);
});
for(const [id,z] of [['40',1],['42',2]]){
  test(id+' stoichiometry, charge balance and spectator ions',()=>{
    const [initial]=values(id);
    for(const v of values(id)){
      assert.equal(v.a+v.pairs,initial.a);
      assert.equal(v.b+v.pairs,initial.b);
      assert.equal(v.sodium,initial.sodium);
      assert.equal(v.chloride,initial.chloride);
      assert.equal(z*(v.a-v.b)+v.sodium-v.chloride,0);
    }
    const end=values(id).at(-1);
    assert.deepEqual([end.a,end.b,end.pairs],z===1?[2,0,3]:[0,2,3]);
  });
}
test('only the approved generated PNGs are bundled and no media is wired',async()=>{
  const hashes={
    'r01-light.png':'4a8e81654acf937d280d19915d1e120804d043687b498b93cc7bcee4959d0182',
    'r01-material.png':'923c882eed4dbe8bc7625dc4b4bf0f1792c53aead226cbc9247c2f1dfbac2a55',
    'ice.png':'e0821669e085244f10a972769d8665dcd24aef3136619b00fefb7a345652f147',
    'carbon.png':'3c12a467738dc8f90585970af4fa096a5f4a23518f90ab461e70a32fae449ad7',
  };
  assert.deepEqual((await readdir('public')).sort(),Object.keys(hashes).sort());
  for(const [name,digest] of Object.entries(hashes)){
    const bytes=await readFile('public/'+name);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),digest);
  }
  for(const name of await readdir('src')){
    const source=await readFile('src/'+name,'utf8');
    assert.doesNotMatch(source,/<(audio|video|svg|offthreadvideo)\b|\bnew Audio\b|renderMedia\b|\.(mp3|wav|mp4|webm)\b/i);
  }
});
