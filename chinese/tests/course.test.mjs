import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Chinese as C, Study as S, extensions, passages, decisions, writingGuides, read } from '../curriculum/load.mjs';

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
  assert.equal(extensions.size,180);
  assert.equal(all.length,972);
  assert.equal(new Set(all.map(item=>item.question)).size,all.length);
  const training=C.units.flatMap(S.activities);
  assert.equal(new Set(training.map(it=>it.why)).size,900);
  assert.equal(new Set(training.map(it=>[it.answer,it.trap].sort().join("|"))).size,900);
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
    assert.equal(items.length,5);
    assert.equal(items.map(q=>q.level).join(","),"1,2,3,4,5");
    assert.equal(new Set(items.map(q=>q.why)).size,5,task.code);
    assert.equal(new Set(items.map(q=>[q.answer,q.trap].sort().join("|"))).size,5,task.code);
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

test("每单元原创精读含三处不同证据、提示与改写", () => {
  assert.equal(Object.keys(passages).length,36);
  const texts=new Set(), questions=new Set();
  for (const u of C.units) {
    const material = passages[u.batch];
    assert.equal(material.text.length,6);
    assert.equal(material.prompts.length,3);
    assert.equal(new Set(material.prompts.map(row=>row[1])).size,3);
    assert.ok(material.rewrite);
    for (const row of material.text) texts.add(row);
    for (const [question,n,why,quote,cue] of material.prompts) {
      assert.ok(question && why && cue && quote && material.text[n-1].includes(quote));
      questions.add(question);
      assert.equal(material.text.join(" ").split(quote).length,2);
    }
  }
  assert.equal(texts.size,216);
  assert.equal(questions.size,108);
});

test("每单元三步写作提示和推敲示例独立，后续教研卡同步", () => {
  assert.equal(writingGuides.length,36);
  assert.equal(new Set(writingGuides.map(g=>g.example)).size,36);
  assert.equal(new Set(writingGuides.flatMap(g=>g.goals)).size,108);
  for (const unit of C.units) {
    const packet = read("briefs/"+unit.batch+".md");
    const guide = writingGuides[unit.index];
    assert.equal(guide.goals.length,3);
    for(const line of [...guide.goals,guide.example]) {
      assert.ok(line && line.length>=8);
      if(unit.index) assert.ok(packet.includes(line));
    }
    const state=S.blank();
    S.updateWriting(state,"draft","屋檐下，水滴落进了池塘。");
    S.updateWriting(state,"revision","屋檐下，一滴雨水落进了池塘。");
    for(const i of [0,1,2]){
      const note=S.revisionNotes(state,guide);
      assert.ok(note.advice.includes(guide.goals[i]));
      assert.equal(note.before,"水滴");
      assert.equal(note.after,"一滴雨水");
      state.checks[i]=true;
    }
    assert.match(S.revisionNotes(state,guide).advice,/已完成三项/);
  }
});

test("修改范围保留完整汉字，形式提醒不替代内容评判", () => {
  const guide=writingGuides[0];
  const state=S.blank();
  S.updateWriting(state,"draft","𠮷".repeat(4));
  assert.match(S.revisionNotes(state,guide).advice,/找材料/);
  S.updateWriting(state,"draft","远处的𠮷字牌又亮起来了。");
  S.updateWriting(state,"revision","远处的𠮸字牌又亮起来了。");
  const note=S.revisionNotes(state,guide);
  assert.equal(note.before,"𠮷");
  assert.equal(note.after,"𠮸");
  S.updateWriting(state,"revision","“非常非常"+"安静".repeat(34));
  const messages=S.revisionNotes(state,guide).warnings.join("");
  for(const clue of ["成对","精简","较长","句末"]) assert.ok(messages.includes(clue));
  assert.equal(S.validDraft(state),true);
  assert.equal(S.status(C.units[0],state).ready,false);
});

test("B03–36 每批抽一道新增变式，锁定核读后的关键判断", () => {
  // These fragments intentionally remain outside curriculum and generation data.
  const expected = {
    "011-2":"雨势和时间", "017-2":"每周五都", "023-2":"排除了其他时段", "029-2":"相对园子的方位",
    "031-3":"并不包含每日作息", "037-3":"在岭上回望", "043-3":"变为已经错过", "049-3":"还要找物性",
    "051-4":"相互缠绕", "057-4":"多二十秒", "063-4":"同时送出", "069-4":"自己会在周二",
    "071-5":"迫近西山", "077-5":"职责传承", "083-5":"面向正厅右转", "089-5":"以明日能过桥回应",
    "091-2":"蛋黄都让给孩子", "097-2":"横截面照片", "103-2":"一块石、两株松", "109-2":"说出心里的话",
    "111-3":"与石刻的距离", "117-3":"扩成所有人", "123-3":"逐行修补", "129-3":"必须核对",
    "131-4":"指要走的路", "137-4":"转身认真请教", "143-4":"真会节约", "149-4":"臣请暂缓",
    "151-5":"自称“我们”", "157-5":"装框和撤框随之反转", "163-5":"就近问师之便", "169-5":"先记香味",
    "171-2":"乙有“朝柜台后的伙计”", "177-2":"乙从招待到撤杯"
  };
  const units=C.units.slice(2);
  assert.equal(Object.keys(expected).length,units.length);
  for(const unit of units) {
    const matches=S.activities(unit).filter(q=>expected[q.key.slice(3)]);
    assert.equal(matches.length,1,unit.batch);
    const q=matches[0], fragment=expected[q.key.slice(3)];
    assert.ok(q.answer.includes(fragment) && !q.trap.includes(fragment),q.key);
  }
});

test("九下仅作旧版回看，索引、备课、学生界面共用版本状态", () => {
  const tree=read("curriculum/TREE.md");
  assert.match(tree,/九下自编训练/);
  for (const u of C.units.filter(u=>u.book==="9b")) {
    const packet=read("briefs/"+u.batch+".md");
    assert.match(packet,/待核版本/);
    assert.match(packet,/教育辟谣平台/);
    for(const t of u.tasks) assert.ok(t.anchor.startsWith(u.batch==="B36"?"旧九上第六单元·":"旧九下·"));
  }
});

test("B01 语境拓展与五课一一对应，三选项，逐题独立提示和证据", () => {
  assert.equal(decisions.length,5);
  const prompts=new Set();
  for(const [i,topic] of decisions.entries()) {
    assert.equal(topic.code,C.units[0].tasks[i].code);
    assert.equal(topic.cases.length,3);
    for(const q of topic.cases){
      assert.equal(new Set(q.options).size,3);
      assert.ok(q.options[q.key] && q.hint && q.evidence && q.reason);
      assert.ok(!/[<>]/.test(JSON.stringify(q)));
      prompts.add(q.question);
    }
  }
  assert.equal(prompts.size,15);
});
