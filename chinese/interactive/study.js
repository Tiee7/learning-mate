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
  const blank = () => ({ passed: {}, misses: {}, seen: 0, draft: "", revision: "", checks: [false, false, false] });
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
    if (Array.isArray(obj.checks)) state.checks = state.checks.map((_,i) => obj.checks[i] === true);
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
  return { activities, choices, mark, status, blank, restore, validDraft, updateWriting, compact };
})();
