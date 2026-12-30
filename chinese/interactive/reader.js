"use strict";

(() => {
  const { books, skills, units, requires, preview } = Chinese;
  const $ = id => document.getElementById(id);
  const labels = ["诊断", "对读", "精练", "写作", "通关"];
  const storeKey = "learning-mate.chinese.v1.";
  const memory = new Map();
  const clickable = (text, action, value = "", style = "") =>
    `<button class="${style}" data-do="${action}" data-val="${value}">${text}</button>`;
  const action = (text, cmd, val = "") => clickable(text, cmd, val, "primary");
  const unavailable = () => { $("storage").textContent = "储存不可用，本次进度仅在当前页面保留"; };
  function recall(batch) {
    if (!memory.has(batch)) {
      let saved;
      try { saved = JSON.parse(localStorage.getItem(storeKey + batch)); }
      catch { unavailable(); }
      const recovered = Study.restore(saved);
      if (saved && !saved.checkEdition && Array.isArray(saved.checks) && saved.checks.some(Boolean)) {
        $("storage").textContent = "保留了旧习作与练习记录。请按各单元的新提示重新自评，再完成通关题。";
      }
      memory.set(batch, recovered);
    }
    return memory.get(batch);
  }
  let unit, state, items, step, pos, feedback, selected, activeDemo, retesting = false, seed = 0;
  const status = () => Study.status(unit, state);
  const save = () => {
    try { localStorage.setItem(storeKey + unit.batch, JSON.stringify(state)); }
    catch { unavailable(); }
  };
  const allItems = () => [{ ...unit.diagnostic, key: "diagnostic" }, ...items, { ...unit.exit, key: "exit" }];
  const path = batch => units.find(u => u.batch === batch);
  function start(batch, target) {
    unit = path(batch) || units[0];
    retesting = false;
    state = recall(unit.batch);
    items = Study.activities(unit);
    pos = Math.max(0, items.findIndex(item => !state.passed[item.key]));
    if (target && !unit.tasks.some(t=>t.id === target)) target = null;
    if (target) pos = items.findIndex(item => item.task.id === target);
    const firstOpen = status().done.indexOf(false);
    step = target ? 2 : firstOpen === -1 ? 4 : firstOpen;
    activeDemo = state.seen & 2 ? 2 : 1;
    document.title = unit.title + " · 语文研读室";
    render(false);
  }
  function go(batch, target) {
    try { history.pushState({ target }, "", "#" + batch); }
    catch { location.hash = batch; }
    start(batch, target);
    $("heading").scrollIntoView({ block: "start" });
  }
  function frame() {
    const { total, count, done, complete } = status();
    const [edition, revised, note] = books[unit.book];
    const parts = Object.keys(books);
    $("books").innerHTML = parts.map((book,i) =>
      `<button data-do="book" data-val="${i}" aria-pressed="${book === unit.book}">${books[book][0].replace("年级","").replace("册","")}</button>`
    ).join("");
    const currentBook = units.filter(u => u.book === unit.book);
    const caption = u => "第" + "一二三四五六"[u.no-1] + "单元";
    const finished = u => Study.status(u,recall(u.batch)).complete;
    $("units").innerHTML = currentBook.map(u =>
      `<button class="toc" data-do="unit" data-val="${u.batch}" aria-pressed="${u === unit}">
      <small>${caption(u)}${finished(u) ? " · 已通关" : ""}</small>${u.title}</button>`
    ).join("");
    $("unitList").innerHTML = currentBook.map(u =>
      `<option value="${u.batch}" ${u === unit ? "selected" : ""}>${caption(u)} · ${u.title}${finished(u) ? " ✓" : ""}</option>`
    ).join("");
    $("errors").textContent = " · " + Object.keys(state.misses).length;
    $("heading").innerHTML = `<div class="line">
      <div><div class="kicker">${edition} / ${caption(unit)}</div><h1>${unit.title}</h1></div>
      <div class="score"><strong>${complete ? "已通关" : count + " / " + total}</strong>
        <small>精练通过</small><progress value="${count}" max="${total}"></progress></div></div>
      <p class="edition ${unit.book === "9b" ? "caution" : ""}">${revised} · ${note}</p>`;
    $("steps").innerHTML = labels.map((name,i) =>
      `<button data-do="step" data-val="${i}" aria-pressed="${step === i}">${done[i] ? "✓ " : ""}${name}</button>`
    ).join("");
  }
  function prerequisites(task) {
    const pre = requires(task);
    return pre.length ? pre.map(p => clickable(p.code + " " + p.name, "prereq", p.id, "link")).join("　") : "读懂一组简单问答";
  }
  function taskBar() {
    const active = items[pos];
    const task = active.task;
    const variants = items.filter(a => a.task === task);
    const tab = t => {
      const subset = items.filter(q => q.task === t);
      const complete = subset.every(q => state.passed[q.key]);
      return `<button data-do="lesson" data-val="${t.id}" aria-pressed="${t === task}">${complete ? "✓ " : ""}${t.name}</button>`;
    };
    return `<div class="topics">${unit.tasks.map(tab).join("")}</div>
    <div class="kicker">${task.code} · ${skills[task.skill][0]}</div>
    <p class="reference">课内关联　${task.anchor}</p>
    ${variants.length < 2 ? "" : `<div class="levels">${variants.map((it,i) =>
      `<button data-do="jump" data-val="${it.key}" aria-pressed="${it === active}">${state.passed[it.key] ? "✓" : ""}${["辨认","对比","辨误","迁移","综合"][i]}</button>`).join("")}</div>`}`;
  }
  function nextPosition() {
    for (let i=1; i <= items.length; i++) {
      const n = (pos+i)%items.length;
      if (!state.passed[items[n].key]) return n;
    }
    return -1;
  }
  const current = () => step === 2 ? items[pos] : allItems().at(step === 0 ? 0 : -1);
  function quiz() {
    const q = current();
    const title = step === 2 ? taskBar() : `<div class="kicker">${step === 0 ? "课前诊断 · 先试一题" : "单元通关 · 换个情境"}</div>`;
    const options = Study.choices(q, seed);
    const display = options.map((answer,i) => {
      const style = feedback == null ? "" : answer === q.answer ? "correct" : selected === answer ? "wrong" : "";
      return `<button data-do="answer" data-val="${i}" class="choice ${style}" ${feedback != null ? "disabled" : ""}>
        <b>${i ? "B" : "A"}</b><span>${answer}</span>${style === "correct" ? "✓" : style === "wrong" ? "×" : ""}</button>`;
    }).join("");
    let info = "";
    if (feedback != null) {
      const index = nextPosition();
      const onward = step === 0 ? action("开始对读 →","step",1)
        : step === 4 ? action("查看成果 →","step",4)
        : index >= 0 ? action("继续练习 →","jump",items[index].key) : action("去写作 →","step",3);
      info = `<div class="response ${feedback ? "" : "caution"}">
        <strong>${feedback ? "判断正确" : "再看一处线索"}</strong>
        <p>${feedback ? "" : "容易误选【"+q.trap+"】。"}${q.why}</p>
        ${!feedback ? `<div>可以回看　${prerequisites(q.task || unit.tasks[0])}</div>` : ""}
        ${feedback ? onward : action("换序再试","retry")}</div>`;
    }
    const footer = q.task ? `<details><summary>前置知识与下一课</summary><p>建议先学　${prerequisites(q.task)}</p>
      <p>${Chinese.lessons[q.task.id] ? "下一课　" : ""}${preview(q.task)}</p></details>` : "";
    return `${title}<h2>${q.question}</h2><div class="choicebox">${display}</div>${info}
      ${feedback == null && state.passed[q.key] ? '<p class="reference">本题已通过，可以再次练习。</p>' : ""}${footer}`;
  }
  function compare() {
    const mark = sentence => sentence.replace(/\[([^\]]+)\]/g, "<mark>$1</mark>");
    const button = (n, name) => `<button data-do="demo" data-val="${n}" aria-pressed="${activeDemo === n}">${name}</button>`;
    const ready = state.seen === 3;
    const sentence = (n, label, text) =>
      `<div class="passage ${activeDemo === n ? "active" : ""}"><small>${label}</small>${activeDemo === n ? mark(text) : text.replace(/[\[\]]/g,"")}</div>`;
    return `<div class="kicker">对读实验 · 看看哪里变了</div>
      <h2>试读两种表达</h2>
      <div class="levels">${button(1,"读甲句")}${button(2,"读乙句")}</div>
      ${sentence(1,"甲",unit.before)}
      ${ready ? `${sentence(2,"乙",unit.after)}
        <p class="response">${unit.compare}</p>${action("开始精练 →","step",2)}`
      : '<p>选另一句，比较标记处的意思和语气，再看解读。</p>'}
      <details><summary>语法小练习 · 调整句子成分</summary>
        <div id="grammar"></div></details>`;
  }
  function grammar(index) {
    const cases = [
      ["小满","把书","递给","同桌","谁在递书？",0,"“小满”是主语，动作的发出者。"],
      ["同桌","把书","递给","小满","准备把书交给谁？",3,"“递给”之后是接收者，互换位置会改变意思。"],
      ["小满","把画册","还给","同桌","哪一部分说明被归还的东西？",1,"“把”引出受动作影响的对象，这里是画册。"]
    ];
    const [a,b,c,d,prompt,key,why] = cases[index];
    const root = $("grammar");
    root.innerHTML = `<p>${prompt}</p><div class="levels">${[a,b,c,d].map((s,i)=>clickable(s,"phrase",i)).join("")}</div>
      <p class="comment"></p>${clickable("换一个句子","grammar",(index+1)%cases.length,"plain")}`;
    root.querySelectorAll("[data-do=phrase]").forEach(btn => btn.onclick = () => {
      const right = Number(btn.dataset.val) === key;
      root.querySelector(".comment").textContent = (right ? "正确。" : "再想一想。") + why;
    });
  }
  function writePanel() {
    const guide = writingGuides[unit.index];
    const strip = line => line.replace(/[\[\]]/g, "");
    return `<div class="kicker">写作工坊 · 从初稿到修订稿</div>
      <h2>${unit.write}</h2>
      <div id="advice" class="revision-note"></div>
      <div class="writing">
        <label>初稿<textarea maxlength="1800" id="draft" placeholder="先把想法写下来。"></textarea></label>
        <label>修订稿<textarea maxlength="1800" id="revision" placeholder="在这里试一种新写法。"></textarea></label>
      </div>
      <p class="reference" id="counts"></p>
      <div class="line tools">${clickable("将初稿带入空白修订框","copy","","plain")}${clickable("导出习作","download","","plain")}</div>
      <div id="comparison" class="revision-note" hidden>
        <strong>改动范围</strong>
        <p>原文　<span class="left-context"></span><del id="before"></del><span class="right-context"></span></p>
        <p>改为　<span class="left-context"></span><ins id="after"></ins><span class="right-context"></span></p>
      </div>
      <div id="warnings" class="reference"></div>
      <details><summary>给我一个修改示例</summary><p>${guide.example}</p>
        <p>甲　${strip(unit.before)}</p><p>乙　${strip(unit.after)}</p><p>${unit.compare}</p></details>
      <fieldset><legend>读完两稿后自评</legend>
      ${guide.goals.map((line,i)=>
        `<label><input type="checkbox" data-check="${i}"><span>${["取材","联系","推敲"][i]}　${line}</span></label>`).join("")}</fieldset>
      <p class="reference">每稿至少 8 个非空白、非标点字符，需改动文字。这里只记录完成情况，内容质量由你和老师评议。修改后请重新自评。</p>
      ${action("查看通关条件 →","step",4)}`;
  }
  function updateWriter() {
    const len = text => Array.from(Study.compact(text)).length;
    $("counts").textContent = `初稿 ${len(state.draft)} 字 · 修订稿 ${len(state.revision)} 字　` +
      (Study.validDraft(state) ? "请对照两稿自评" : "请写满两稿并修改文字");
    const note = Study.revisionNotes(state,writingGuides[unit.index]);
    $("advice").textContent = note.advice;
    $("comparison").hidden = !note.comparable || !(note.before || note.after);
    for(const span of $("comparison").querySelectorAll(".left-context")) span.textContent = note.prefix;
    for(const span of $("comparison").querySelectorAll(".right-context")) span.textContent = note.suffix;
    $("before").textContent = note.before;
    $("after").textContent = note.after;
    $("warnings").textContent = note.warnings.join(" ");
    document.querySelectorAll("[data-check]").forEach(input=>{
      input.disabled = !Study.validDraft(state);
      input.checked = state.checks[Number(input.dataset.check)];
    });
    document.querySelector("[data-do=copy]").disabled = !!state.revision || !state.draft;
    document.querySelector("[data-do=download]").disabled = !state.revision && !state.draft;
  }
  function writingEvents() {
    for (const name of ["draft","revision"]) {
      const field = $(name);
      field.value = state[name];
      field.oninput = () => {
        Study.updateWriting(state, name, field.value);
        save();
        updateWriter();
        if ($("steps").children[3].textContent.includes("✓")) frame();
      };
    }
    document.querySelectorAll("[data-check]").forEach(input => input.onchange = () => {
      state.checks[Number(input.dataset.check)] = input.checked;
      if (!input.checked) delete state.passed.exit;
      updateWriter();
      save();
      frame();
    });
    updateWriter();
  }
  function summary() {
    const { count, total, done, ready, complete } = status();
    if (complete && feedback == null && !retesting) {
      const next = units[unit.index+1];
      return `<div class="kicker">单元学习记录</div><h2>《${unit.title}》已通关</h2>
        <p>通过 ${count} 道精练、课前诊断与新情境判断，完成两稿自评。</p>
        <p>${preview(unit.tasks.at(-1))}</p>
        ${next ? action("下一单元 →","unit",next.batch) : action("导出这次习作","download")}
        ${clickable("再试通关题","again","","plain")}`;
    }
    if (ready) return quiz();
    return `<div class="kicker">通关前检查</div><h2>还有这些环节</h2><div class="stack">${[
      "完成诊断并订正","比较甲乙两种表达","精练通过 "+count+" / "+total+" 题","完成两稿和三项自评"
    ].map((t,i)=>done[i] ? "<p>✓ "+t+"</p>" : clickable(t+" →","step",i)).join("")}</div>`;
  }
  function review() {
    const missed = allItems().filter(item=>state.misses[item.key]);
    return `<div class="kicker">本单元 · 错题回看</div><h2>${missed.length ? "再读一次证据" : "还没有错题"}</h2>
      ${missed.map(item=>`<div class="response">
        <strong>${item.question}</strong><p>${item.why}</p><small>错过 ${state.misses[item.key]} 次 · ${state.passed[item.key] ? "已订正" : "待订正"}</small>
        ${clickable("重练","jump",item.key,"plain")}</div>`).join("")}
      ${action("回到学习","step",status().complete ? 4 : status().done.indexOf(false))}`;
  }
  function decisionPanel(topic, variant=0, picked=-1) {
    const lesson=decisions[topic];
    const q=lesson.cases[variant];
    const correct=picked===q.key;
    const next=topic*3+variant+1;
    const open=(i,j,label,active=false)=>`<button data-do="scenario" data-val="${i}-${j}"
      aria-pressed="${active}">${label}</button>`;
    const actions=q.options.map((label,i)=>`<button data-do="interpret" data-val="${topic}-${variant}-${i}"
      class="choice ${i===picked?(correct?"correct":"wrong"):""}" ${correct?"disabled":""}>
      <b>${"ABC"[i]}</b><span>${label}</span></button>`).join("");
    const onward=next===15?open(0,0,"从头再试"):open(Math.floor(next/3),next%3,"下一题 →");
    const note=correct?`<div class="response"><b>读对了</b><p>${q.reason}</p>${onward}</div>`
      :picked>=0?`<div class="response caution"><b>再对照一下</b><p>${q.hint}</p></div>`:"";
    $("desk").innerHTML=`<div class="kicker">读句辨意 · 选练 ${next} / 15 · 不计入通关</div>
      <div class="topics">${decisions.map((d,i)=>open(i,0,d.name,i===topic)).join("")}</div>
      <div class="levels">${lesson.cases.map((_,i)=>open(topic,i,"语境 "+(i+1),i===variant)).join("")}</div>
      <h2>${q.question}</h2><div class="case-text">${q.before}${correct?"<mark>"+q.evidence+"</mark>":q.evidence}${q.after}</div>
      <div class="choicebox">${actions}</div>${note}
      ${clickable("返回精练","step",2,"plain")}`;
    $("desk").focus({preventScroll:true});
    if(picked>=0) $("desk").querySelector(".response").scrollIntoView({block:"nearest"});
    else $("steps").scrollIntoView({block:"start"});
  }
  function render(focus = true, keep = false) {
    if (!keep) { feedback = null; selected = null; }
    if (step === 1) { state.seen |= activeDemo; save(); }
    frame();
    $("desk").innerHTML = [quiz, compare, quiz, writePanel, summary, review][step]();
    if (unit.batch === "B01" && (step===0 || step===2 || step===1)) {
      const target = step===2 ? items[pos].task.id-1 : 0;
      $("desk").insertAdjacentHTML("beforeend",'<div class="case-entry">'+
        clickable("读句辨意 · 换个语境试试 →","scenario",target+"-0","plain")+'</div>');
    }
    if (step === 1) grammar(0);
    if (step === 3) writingEvents();
    if (focus) {
      $("desk").focus({ preventScroll:true });
      const box = $("desk").getBoundingClientRect();
      if (box.top < 0 || box.top > innerHeight/2) $("steps").scrollIntoView({ block:"start" });
      if (keep) document.querySelector(".response")?.scrollIntoView({ block:"nearest" });
    }
  }
  // The optional unit-level reading room does not change chapter scores.
  function closeRead(taskIndex = 0, selection) {
    const passage = passages[unit.batch];
    const [question, target, why, quote, cue] = passage.prompts[taskIndex];
    const correct = selection === target;
    const seq = taskIndex + 1;
    const rows = passage.text.map((sentence,i) => {
      const picked = selection === i+1;
      const annotated = picked && correct ? sentence.replace(quote, "<mark>"+quote+"</mark>") : sentence;
      const cls = picked ? (correct ? "correct" : "wrong") : "";
      return `<button class="sentence ${cls}" data-do="evidence" data-val="${taskIndex}-${i+1}"
         aria-pressed="${picked}" ${correct ? "disabled" : ""}><span>${i+1}</span>${annotated}</button>`;
    });
    const nextQuestion = seq < passage.prompts.length ? action("下一问 →","reading",seq)
       : `<p>延伸练笔　${passage.rewrite}</p>${clickable("再读一遍","reading",0,"plain")}`;
    const feedbackBlock = correct ? `<div class="response"><b>找到了</b><p>${why}</p>${nextQuestion}</div>`
       : selection ? '<p class="response caution">再找一处证据。'+cue+'</p>' : "";
    $("desk").innerHTML = `<div class="kicker">${books[unit.book][0]} · ${unit.batch} 原创短文 · ${seq} / 3</div>
      <h2>${passage.title}</h2><p class="reason"><b>${question}</b></p>
      <p class="reference">点选最能支持判断的一处。此项不计入单元通关。</p>
      ${passage.note ? '<p class="reference">'+passage.note+"</p>" : ""}
      <div class="sentences">${rows.join("")}</div>
      ${feedbackBlock}
      ${clickable("返回本单元","step",status().complete ? 4 : status().done.indexOf(false),"plain")}`;
    if (!selection) $("desk").scrollIntoView({block:"start"});
    else $("desk").querySelector(".response")?.scrollIntoView({block:"nearest"});
  }

  function download() {
    const checklist = writingGuides[unit.index].goals.map((goal,i)=>(state.checks[i] ? "✓ " : "□ ")+goal);
    const data = [unit.title,unit.write,"初稿",state.draft,"修订稿",state.revision,"自评单",...checklist].join("\n\n");
    const url = URL.createObjectURL(new Blob([data], {type:"text/plain;charset=utf-8"}));
    const a = document.createElement("a");
    a.download = unit.batch + "-习作.txt"; a.href = url; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  $("main").addEventListener("click", e => {
    const btn = e.target.closest("[data-do]");
    if (!btn || btn.disabled) return;
    const { do: command, val } = btn.dataset;
    const n = Number(val);
    switch (command) {
      case "scenario":
      case "interpret": return decisionPanel(...val.split("-").map(Number));
      case "reading": return closeRead(n);
      case "evidence": {
        const [taskIndex,sentenceIndex] = val.split("-").map(Number);
        return closeRead(taskIndex,sentenceIndex);
      }
      case "unit": return go(val);
      case "book": return go(units[n*6].batch);
      case "step": step = n; retesting = false; break;
      case "demo": activeDemo = n; break;
      case "lesson": {
        const find = q => q.task.id === n;
        pos = items.findIndex(q=>find(q) && !state.passed[q.key]);
        if (pos < 0) pos = items.findIndex(find);
        break;
      }
      case "prereq": return go(Chinese.lessons[n-1].batch,n);
      case "answer": {
        if (feedback != null) return;
        const item = current();
        selected = Study.choices(item,seed)[n];
        feedback = Study.mark(state,item,selected);
        retesting = false;
        save();
        return render(true,true);
      }
      case "retry": seed++; break;
      case "review": step = 5; break;
      case "again": retesting = true; step = 4; break;
      case "jump":
        if (val === "diagnostic") step = 0;
        else if (val === "exit") { step = 4; retesting = true; }
        else { step = 2; pos = items.findIndex(item=>item.key === val); }
        break;
      case "grammar": return grammar(n);
      case "copy": $("revision").value = state.draft; $("revision").oninput(); return $("revision").focus();
      case "download": return download();
      default: return;
    }
    render();
  });
  function searchCatalog() {
    const term = $("query").value.toLowerCase().replace(/[\s《》]/g, "");
    const hits = Chinese.lessons.filter(task => {
      const u = path(task.batch);
      const searchable = [
        task.code, task.anchor, task.name, task.question, task.skill,
        skills[task.skill][0], u.title, u.batch, books[u.book][0]
      ].join("|");
      return searchable.replace(/[\s《》]/g, "").toLowerCase().includes(term);
    });
    $("matches").textContent = hits.length ? hits.length + " 课" : "没有找到，请换个关键词。";
    $("results").innerHTML = hits.map(task => {
      const u = path(task.batch);
      const label = books[u.book][0] + " · " + u.batch + " · " + task.code;
      return `<button data-id="${task.id}"><small>${label}</small>
        <strong>${task.name}</strong>　${task.anchor}</button>`;
    }).join("");
    $("results").scrollTop = 0;
  }
  $("lookup").onclick = () => {
    $("query").value = "";
    searchCatalog();
    $("catalog").showModal();
    $("query").focus();
  };
  $("results").onclick = event => {
    const row = event.target.closest("button");
    if (!row) return;
    const task = Chinese.lessons[Number(row.dataset.id)-1];
    $("catalog").close();
    go(task.batch, task.id);
  };
  $("query").oninput = searchCatalog;
  $("catalog").onkeydown = event => {
    if (event.key === "Escape" && !event.isComposing) {
      event.preventDefault();
      $("catalog").close();
    }
  };

  $("evidence").onclick = () => { step = 6; frame(); closeRead(); };
  $("review").onclick = () => { step = 5; render(); };
  $("unitList").onchange = event => go(event.target.value);
  window.addEventListener("popstate", () => start(location.hash.slice(1),history.state?.target));
  start(location.hash.slice(1),history.state?.target);
})();
