import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Chinese as C, Study as S, extensions, passages, read } from '../curriculum/load.mjs';

const quizzes = u => [{ ...u.diagnostic, key: "diagnostic" }, ...S.activities(u), { ...u.exit, key: "exit" }];

test("6 册，36 批，180 个唯一知识点，所有前置可达且无环", () => {
  assert.equal(Object.keys(C.books).length,6);
  assert.equal(C.units.length,36);
  assert.equal(C.lessons.length,180);
  const seen = new Set();
  for (const u of C.units) {
    assert.equal(u.tasks.length,5);
    assert.ok(C.books[u.book]);
    assert.equal(u.no, 1 + u.index%6);
    assert.equal(C.units.filter(item=>item.book === u.book).length,6);
    for (const text of [u.before,u.after]) assert.match(text,/\[[^\]]+\]/);
    assert.ok(u.write && u.compare);
    for (const task of u.tasks) {
      assert.ok(C.skills[task.skill] && task.name && task.anchor);
      assert.ok(!seen.has(task.code));
      assert.equal(task.code,C.eid(seen.size+1));
      assert.equal(task.prereq.length === 0, task.id === 1);
      for (const parent of C.requires(task)) assert.ok(seen.has(parent.code));
      seen.add(task.code);
      const next = C.lessons[task.id];
      if (next) assert.ok(C.preview(task).includes(next.name) && C.preview(task).includes(next.question));
      else assert.match(C.preview(task),/收束/);
    }
  }
});
test("题目字段、干扰项和重试换序均有效", () => {
  const all = C.units.flatMap(quizzes);
  assert.equal(extensions.size,44);
  assert.equal(all.length,428);
  assert.equal(new Set(all.map(item=>item.question)).size,all.length);
  for (const item of all) {
    assert.match(item.question,/？$/);
    assert.ok(item.why.length > 5);
    assert.notEqual(item.answer,item.trap);
    for (let seed=0; seed<4; seed++) {
      const options = S.choices(item,seed);
      assert.ok(options.includes(item.answer) && options.includes(item.trap));
      assert.notEqual(options[0],S.choices(item,seed+1)[0]);
    }
  }
  for (const task of C.lessons) {
    const items = S.activities(C.units.find(u=>u.batch===task.batch)).filter(q=>q.task.id===task.id);
    assert.equal(items.length,task.id<=10 || task.id%5===0 ? 5 : 1);
  }
});
test("逐题先错后对，通关后错答和修改作文使通关失效", () => {
  for (const u of C.units) {
    const s = S.blank();
    const all = quizzes(u);
    for (const item of all.slice(0,-1)) {
      assert.equal(S.mark(s,item,item.trap),false);
      assert.equal(s.misses[item.key],1);
      assert.equal(S.mark(s,item,item.answer),true);
      assert.equal(s.passed[item.key],true);
      assert.equal(S.status(u,s).ready,false);
    }
    s.seen = 3;
    S.updateWriting(s,"draft","屋外的雨声忽然停了。");
    S.updateWriting(s,"revision","屋外，的雨声忽然停了！");
    assert.equal(S.validDraft(s),false);
    S.updateWriting(s,"revision","推开窗，屋檐还在滴着水。");
    s.checks.fill(true);
    assert.equal(S.status(u,s).ready,true);
    const exit = all.at(-1);
    S.mark(s,exit,exit.trap);
    assert.equal(S.status(u,s).complete,false);
    S.mark(s,exit,exit.answer);
    assert.equal(S.status(u,S.restore(JSON.parse(JSON.stringify(s)))).complete,true);
    S.mark(s,all[1],all[1].trap);
    assert.equal(S.status(u,s).complete,false);
    assert.equal(s.passed.exit,undefined);
    S.mark(s,all[1],all[1].answer);
    S.mark(s,exit,exit.answer);
    S.updateWriting(s,"revision","改过之后需要重新自评。");
    assert.equal(S.status(u,s).ready,false);
    assert.equal(s.checks.some(Boolean),false);
    assert.equal(s.passed.exit,undefined);
  }
});
test("损坏的本地数据不能跳过练习，开放题不用关键词打分", () => {
  const restored = S.restore({ passed:{exit:true,"EPC001-1":"1"}, draft:[],revision:5,checks:[true],seen:99,misses:{bad:3} });
  assert.equal(S.status(C.units[0],restored).complete,false);
  assert.equal(restored.draft,"");
  assert.equal(S.validDraft({draft:"\u200b".repeat(8),revision:"\u200c".repeat(8)}),false);
  assert.equal(Object.keys(restored.misses).length,0);
  assert.equal(S.validDraft({draft:"........",revision:"！".repeat(12)}),false);
  assert.equal(S.validDraft({draft:"树上最后的果子落下了",revision:"树下的草丛接住了最后一颗梨"}),true);
});
test("36 份备课资料逐课对照索引与真实后继", () => {
  const index = read("curriculum/TREE.md");
  for (const u of C.units) {
    const packet = read("briefs/"+u.batch+".md");
    assert.equal((packet.match(/^## EPC/gm)||[]).length,5);
    assert.match(packet,/@oral-script-anti-hedge/);
    assert.match(packet,/Gemini TTS/);
    assert.match(packet,/www.moe.gov.cn/);
    for (const t of u.tasks) {
      assert.ok(index.includes("|"+t.code+"|"+t.name+(extensions.has(t.id)?"（五级）":"")+"|"+t.anchor));
      assert.ok(packet.includes(t.code+"｜"+t.name) && packet.includes(t.question));
      const next = C.lessons[t.id];
      if (next) assert.ok(packet.includes(next.code));
      if (u.index) assert.ok(packet.includes(C.preview(t)));
    }
  }
});

test("各册原创精读包含三个独立定位目标和延伸写作", () => {
  assert.deepEqual(Object.keys(passages),Object.keys(C.books));
  for (const key of Object.keys(C.books)) {
    const material = passages[key];
    assert.equal(material.text.length,6);
    assert.equal(material.prompts.length,3);
    assert.equal(new Set(material.prompts.map(row=>row[1])).size,3);
    assert.ok(material.rewrite);
    for (const [question,n,why] of material.prompts) {
      assert.ok(question && why && material.text[n-1]);
    }
  }
});
