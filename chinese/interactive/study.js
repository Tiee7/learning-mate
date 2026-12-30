"use strict";

const Study = (() => {
  function activities(unit) {
    const list = [];
    for (const task of unit.tasks) {
      [task, ...(extensions.get(task.id) || [])].forEach((item, index) => {
        list.push({ ...item, key: task.code + "-" + (index+1), task, level: index+1 });
      });
    }
    return list;
  }
  const blank = () => ({ passed: {}, misses: {}, seen: 0, draft: "", revision: "", checkEdition: 2, checks: [false, false, false] });
  function restore(input) {
    const state = blank();
    const obj = input && typeof input === "object" ? input : {};
    for (const field of ["passed", "misses"]) {
      for (const [key, value] of Object.entries(obj[field] || {})) {
        if (!/^(diagnostic|exit|EPC\d{3}-[1-5])$/.test(key)) continue;
        if (field === "passed" && value === true) state.passed[key] = true;
        if (field === "misses" && Number.isSafeInteger(value) && value > 0) state.misses[key] = value;
      }
    }
    state.seen = Number.isInteger(obj.seen) ? obj.seen & 3 : 0;
    for (const field of ["draft", "revision"]) {
      if (typeof obj[field] === "string") state[field] = obj[field].slice(0,1800);
    }
    // Old generic ticks do not describe answers to the new unit-specific questions.
    if (obj.checkEdition === state.checkEdition && Array.isArray(obj.checks)) {
      state.checks = state.checks.map((_,i) => obj.checks[i] === true);
    } else {
      delete state.passed.exit;
    }
    return state;
  }
  function choices(item, seed) {
    // Stable while answering, varied between items and attempts.
    const offset = Array.from(item.question).reduce((a,c) => (a * 31 + c.codePointAt(0)) % 65521, 0);
    return (offset + seed) % 2 === 0 ? [item.trap, item.answer] : [item.answer, item.trap];
  }
  function mark(state, item, answer) {
    if (answer === item.answer) { state.passed[item.key] = true; return true; }
    delete state.passed[item.key];
    delete state.passed.exit;
    state.misses[item.key] = (state.misses[item.key] || 0) + 1;
    return false;
  }
  const compact = s => s.replace(/[\p{P}\p{Cf}\p{Z}\s]/gu, "");
  const validDraft = state => {
    const a = compact(state.draft), b = compact(state.revision);
    return Array.from(a).length >= 8 && Array.from(b).length >= 8 && a !== b;
  };
  function updateWriting(state, field, text) {
    state[field] = text;
    state.checks = [false,false,false];
    delete state.passed.exit;
  }
  function status(unit, state) {
    const items = activities(unit);
    const count = items.filter(q => state.passed[q.key]).length;
    const done = [
      !!state.passed.diagnostic,
      state.seen === 3,
      count === items.length,
      validDraft(state) && state.checks.every(Boolean)
    ];
    const ready = done.every(Boolean);
    done.push(ready && !!state.passed.exit);
    return { count, total: items.length, done, ready, complete: done[4] };
  }
  // Describe the smallest changed span, including any unchanged words inside it.
  // Use Unicode code points so clipping at the edges never produces half a character.
  function revisionNotes(state, guide) {
    const a = Array.from(state.draft);
    const b = Array.from(state.revision);
    let start = 0, end = 0;
    while (start < a.length && start < b.length && a[start] === b[start]) start++;
    while (end < Math.min(a.length,b.length)-start && a[a.length-1-end] === b[b.length-1-end]) end++;
    const clip = chars => chars.length <= 65 ? chars.join("") : chars.slice(0,40).join("")+"…"+chars.slice(-20).join("");
    const prefix = (start > 12 ? "…" : "")+a.slice(Math.max(0,start-12),start).join("");
    const suffix = a.slice(a.length-end,a.length-end+12).join("")+(end>12 ? "…" : "");
    const before = clip(a.slice(start,a.length-end));
    const after = clip(b.slice(start,b.length-end));
    const warnings = [];
    const text = state.revision || state.draft;
    const punctuation = [["“","”"],["「","」"],["《","》"],["（","）"]];
    for (const [left,right] of punctuation) {
      if (text.split(left).length !== text.split(right).length) warnings.push("检查 "+left+right+" 是否成对。");
    }
    const duplicate = text.match(/(大约[^，。！？]{1,10}左右|再次又|原因是因为|亲眼目睹|首先第一个|非常非常)/u);
    if (duplicate) warnings.push("试着精简“"+duplicate[0]+"”，对比删前和删后的语气。");
    const sentence = text.split(/[。！？\n]/u).find(part=>Array.from(part).length>60);
    if (sentence) warnings.push("从“"+clip(Array.from(sentence).slice(0,12))+"”开头的一句较长，朗读时检查能否分层。");
    if (text.trim() && !/[。！？…][”」』）]*$/u.test(text.trim())) warnings.push("若这里是完整句，检查句末标点。标题、提纲或分行诗可保留。");
    const changed = validDraft(state);
    const next = changed ? state.checks.findIndex(x=>!x) : Array.from(compact(state.draft)).length >= 8 ? 1 : 0;
    const advice = next < 0 ? "已完成三项自评。可请同伴指出最能支持你表达意图的一句。"
      : ["找材料","连理由","再推敲"][next]+"　"+guide.goals[next];
    return { before, after, prefix, suffix, advice, warnings, comparable:!!a.length && !!b.length, changed };
  }

  return { revisionNotes, activities, choices, mark, status, blank, restore, validDraft, updateWriting, compact };
})();
