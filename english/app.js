(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const main = $('#study');
  const sheet = $('#sheet');
  const body = $('#sheet-body');
  const units = window.ENGLISH;
  if (!Array.isArray(units) || units.length === 0) {
    main.textContent = '未加载课程。请确认 course.js 与本页在同一目录，再重新打开。';
    return;
  }

  // All editorial fields are displayed as text, never treated as markup.
  const html = value => String(value ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const btn = (action, title, value = '', cls = 'subtle', attrs = '') =>
    `<button data-act="${action}" data-value="${html(value)}" class="${cls}" ${attrs}>${html(title)}</button>`;
  const primary = (action, title, value = '', disabled = false) =>
    btn(action, title, value, 'primary', disabled ? 'disabled' : '');
  const line = (text, cls = 'copy') => `<p class="${cls}">${html(text)}</p>`;
  const pad = n => String(n).padStart(2, '0');
  const valid = (i, list) => Number.isInteger(i) && i >= 0 && i < list.length;
  const safeIndex = (i, list) => valid(i, list) ? i : 0;
  const books = [...new Set(units.map(item => item.book))];
  const phases = ['课前诊断', '五节新课', '五级练习', '单元通关'];
  const lessonById = new Map(units.flatMap(u => u.lessons.map(l => [l.id, l])));
  const bank = new Map();
  units.forEach((u, unitIndex) => {
    const add = (q, type) => bank.set(q.id, { q, type, unitIndex });
    add(u.diagnosis, '课前诊断');
    u.levels.forEach((q, i) => add(q, '练习 ' + (i + 1)));
    u.exam.forEach((q, i) => add(q, '通关 ' + (i + 1)));
  });
  const key = 'learning-mate.english.v1';
  const blank = () => ({
    phase: 0, lesson: 0, level: 0, read: [], solved: [], exam: [], passed: false,
    spoken: false, written: false, assembled: false
  });
  const empty = () => ({ current: 0, records: units.map(blank), errors: {} });
  let available = true;
  function restore() {
    const data = empty();
    let saved;
    try {
      saved = JSON.parse(localStorage.getItem(key));
    } catch (e) {
      if (!(e instanceof SyntaxError)) available = false;
      return data;
    }
    if (!saved) return data;
    data.current = safeIndex(saved.current, units);
    units.forEach((u, i) => {
      const p = saved.records?.[i];
      if (!p) return;
      const d = data.records[i];
      d.phase = safeIndex(p.phase, phases);
      d.lesson = safeIndex(p.lesson, u.lessons);
      if (valid(p.diag, u.diagnosis.options)) d.diag = p.diag;
      d.read = u.lessons.map((_, j) => p.read?.[j] === true);
      while (d.solved.length < u.levels.length && p.solved?.[d.solved.length] === true) d.solved.push(true);
      d.level = Math.min(safeIndex(p.level, u.levels), d.solved.length);
      if (d.solved.length === u.levels.length) {
        for (const q of u.exam) {
          const selected = p.exam?.[d.exam.length];
          if (!valid(selected, q.options)) break;
          d.exam.push(selected);
        }
        d.passed = p.passed === true || u.exam.every((q, j) => d.exam[j] === q.answer);
      }
      for (const prop of ['written', 'spoken', 'assembled']) d[prop] = p[prop] === true;
    });
    for (const [id, {q}] of bank) {
      const e = saved.errors?.[id];
      if (e && valid(e.last, q.options) && e.last !== q.answer) {
        data.errors[id] = { last: e.last, fixed: e.fixed === true };
      }
    }
    return data;
  }
  let state = restore();
  let unit, record, selectedBook, feedback, reviewId;
  let draft = '';
  // Typed drills are intentionally kept outside the persisted quiz record.
  let drillIndex = 0;
  let attempts = [];
  let placed = [];
  let result = '';
  let order;
  const unfinished = () => Object.keys(state.errors).filter(id => !state.errors[id].fixed);

  function save() {
    if (available) {
      try { localStorage.setItem(key, JSON.stringify(state)); }
      catch { available = false; }
    }
    $('#storage').textContent = available ? '进度保存在此浏览器' : '仅本页临时记录';
    $('#notice').hidden = available;
    if (!available) $('#notice').textContent = '浏览器未能保存进度。你仍可练习，刷新或关闭后进度可能丢失。';
    $('#count').textContent = unfinished().length;
  }
  function logAnswer(q, selected) {
    if (selected !== q.answer) state.errors[q.id] = { last: selected, fixed: false };
    else if (state.errors[q.id]) state.errors[q.id].fixed = true;
  }
  function selectUnit(index) {
    if (state.current !== index || !unit) {
      draft = '';
      drillIndex = 0;
      attempts = (units[index].drill || []).map(() => ({text: '', status: ''}));
      placed = [];
      result = '';
    }
    state.current = index;
    unit = units[index];
    selectedBook = unit.book;
    record = state.records[index];
    feedback = undefined;
    // Keep duplicate tokens distinguishable by index. Rotate if a reversal is identical.
    order = unit.demo.map((_, i) => i).reverse();
    if (order.every((i, j) => unit.demo[i] === unit.demo[j])) order.push(order.shift());
    document.title = unit.title + ' · 初中英语';
  }
  function catalog() {
    const here = units.map((u, i) => i).filter(i => units[i].book === selectedBook);
    const count = here.filter(i => state.records[i].passed).length;
    return `<div class="row"><h3>选择教材</h3><span class="hint">七至九年级</span></div>
      <div class="books">${books.map((b, i) =>
        btn('book', b, i, '', `aria-pressed="${selectedBook === b}"`)).join('')}</div>
      <div class="row"><h3>${html(selectedBook)}目录</h3><small>${count} / ${here.length} 已通关</small></div>
      <div class="progress" aria-hidden="true"><span style="width:${count / here.length * 100}%"></span></div>
      ${here.some(i => units[i].pending) ? line('本册题名和知识映射待正式教材核验。', 'warning') : ''}
      <nav class="units" aria-label="单元">${here.map(i => {
        const u = units[i];
        return `<button data-act="unit" data-value="${i}" aria-current="${i === state.current}">
          <span class="code">${html(u.id)}</span><span><small>${html(u.unit)}</small><span lang="en">${html(u.title)}</span></span>
          ${state.records[i].passed ? '<span class="status" aria-label="已通关">✓</span>' : ''}</button>`;
      }).join('')}</nav>`;
  }
  function renderCatalog() {
    $('#catalog').innerHTML = catalog();
    if (sheet.open && sheet.dataset.show === 'catalog') body.innerHTML = catalog();
  }

  function choices(q, chosen) {
    const done = chosen !== undefined;
    return `<fieldset data-q="${html(q.id)}"><legend class="copy">${html(q.prompt)}</legend>
      <div class="options">${q.displayOrder.map((i, position) => {
        const opt = q.options[i];
        const cls = done ? (i === q.answer ? 'right' : i === chosen ? 'wrong' : '') : '';
        return `<label class="choice ${cls}"><input type="radio" name="${html(q.id)}" value="${i}"
          ${done ? 'disabled' : ''} ${i === chosen ? 'checked' : ''}>
          <span class="letter" aria-hidden="true">${String.fromCharCode(65 + position)}</span><span class="copy">${html(opt)}</span></label>`;
      }).join('')}</div></fieldset>`;
  }
  function explain(q, chosen) {
    const correct = chosen === q.answer;
    return `<div class="feedback ${correct ? '' : 'bad'}" role="status">
      <strong>${correct ? '答对了' : '错因提示'}</strong>
      ${correct ? '' : line(q.trap) + line('正确选项 · ' + q.options[q.answer])}
      ${line(q.why)}</div>`;
  }
  function quiz(q, selected, action, actionLabel, after, tip = '') {
    return choices(q, selected) + (selected === undefined ?
      `<div class="actions"><span class="hint">${html(tip)}</span>${primary(action, actionLabel, '', true)}</div>` :
      explain(q, selected) + `<div class="actions">${after}</div>`);
  }
  function earlier(item) {
    const links = (item.requires || []).map(id => lessonById.get(id)).filter(Boolean);
    return links.map(l => '<a href="#' + html(l.id) + '">' + html(l.id + ' · ' + l.title) + '</a>').join('');
  }
  function diagnosis() {
    const needsReview = record.diag !== undefined && record.diag !== unit.diagnosis.answer;
    const references = earlier(unit.lessons[0]);
    return `<section class="panel stack">
      <div class="eyebrow">本单元第一问</div>
      <h2 class="opening">${html(unit.lessons[0].ask)}</h2>
      <div class="divider stack">
        <div class="row"><h3>先试一题</h3><span class="hint">诊断不计入通关</span></div>
        ${quiz(unit.diagnosis, record.diag, 'diagnose', '确认答案',
          btn('redo-diagnosis', '再试一次') + primary('lesson', '进入第一课', 0), '选择一个最合适的答案')}
        ${needsReview && references ? '<div class="note"><h3>先回顾，再试一次</h3><div class="tokens">' +
          references + '</div></div>' : ''}
      </div></section>`;
  }
  const tabs = (items, current, done, type, prefix, unlocked = items.length) =>
    `<nav class="chips" aria-label="${prefix === '课' ? '选择课次' : '选择练习级别'}">${items.map((item, i) =>
      btn(type, (done[i] ? '✓' : '第') + (i + 1) + prefix, i, '',
        `aria-current="${i === current ? 'step' : 'false'}" ${i > unlocked ? 'disabled' : ''}`)).join('')}</nav>`;
  function demo() {
    const complete = placed.length === unit.demo.length;
    return `<div class="row"><h3>词块拼句</h3>${btn('reset-demo', '重排', '', 'link')}</div>
      ${line('按顺序点选下方词块，拼出示范句。点击已选词块可撤回。', 'hint')}
      <div class="tokens answer" lang="en" aria-label="已选词块">${placed.map((i, j) =>
        btn('remove', unit.demo[i], j, '')).join('') || '<span class="hint" lang="zh-CN">在这里拼出句子</span>'}</div>
      <div class="tokens" lang="en" aria-label="可选词块">${order.map(i =>
        btn('add', unit.demo[i], i, '', placed.includes(i) ? 'disabled' : '')).join('')}</div>
      ${result ? `<div class="feedback ${result === 'ok' ? '' : 'bad'}" role="status">
        ${result === 'ok' ? '<strong>与示范句一致</strong>' + line(unit.demoNote) : line(result)}</div>` : ''}
      <div class="actions"><span class="hint">${placed.length} / ${unit.demo.length} 个词块</span>
        ${primary('judge', '核对语序', '', !complete)}</div>`;
  }
  function normalizeFill(value) {
    return value.normalize('NFKC').toLowerCase()
      .replace(/[‘’ʼ]/g, "'").replace(/[“”]/g, '"')
      .replace(/^[\p{P}\s]+|[\p{P}\s]+$/gu, '')
      .replace(/\s*'\s*/g, "'").replace(/\s+/g, ' ');
  }
  function hintFor(text, q) {
    const actual = normalizeFill(text);
    const answers = q.accept.map(normalizeFill);
    if (answers.some(a => a.replaceAll("'", '') === actual.replaceAll("'", '')))
      return '再看缩写中间的撇号。';
    if (answers.some(a => a.replaceAll(' ', '') === actual.replaceAll(' ', '')))
      return '字母相符，再核对分词空格。';
    const words = actual.split(' ');
    if (answers.some(a => a.split(' ').sort().join(' ') === words.slice().sort().join(' ')))
      return '单词齐了，再检查词序。';
    if (answers.some(a => /[^a-z' ]/.test(a))) return '';
    const sizes = new Set(answers.map(a => a.split(' ').length));
    if (sizes.size === 1 && !sizes.has(words.length))
      return '你填了 ' + words.length + ' 词，参考答案有 ' + answers[0].split(' ').length + ' 词。';
    const idx = words.findIndex((v,i) => answers.every(a => a.split(' ')[i] !== v));
    return idx < 0 ? '' : '第 ' + (idx + 1) + ' 词与参考写法不同，请检查选词和词形。';
  }
  function fillExercise() {
    const q = unit.drill[drillIndex];
    const {text, status} = attempts[drillIndex];
    const done = attempts.filter(a => a.status === 'ok').length;
    const last = drillIndex === attempts.length - 1;
    const chinese = q.accept.some(value => /\p{Script=Han}/u.test(value));
    const variants = q.accept.filter((value, i, all) =>
      all.findIndex(v => normalizeFill(v) === normalizeFill(value)) === i);
    const matchCase = value => value.normalize('NFKC').replace(/^[\p{P}\s]+/u, '').slice(0, 1);
    const capitalization = !chinese && status === 'ok' &&
      !variants.some(v => matchCase(v) === matchCase(text)) ?
        line('判题忽略大小写。请对照参考答案检查首字母。') : '';
    const message = status === 'wrong'
      ? '<strong>还没匹配到答案</strong>' + line(hintFor(text, q)) + line(q.hint)
      : status ? '<strong>' + (status === 'ok' ? '填对了' : '参考答案') + '</strong>' +
        line(variants.join(' / ')) + capitalization + line(q.why) : '';
    return `<div class="row"><h3>五级键入训练</h3><small id="drill-progress">已答对 ${done} / ${attempts.length}</small></div>
      ${line('选做，不影响单元通关。输入不上传，切换单元或刷新后清空。', 'hint')}
      <nav class="chips" aria-label="选择填空题">${attempts.map((a, i) =>
        btn('drill-to', (a.status === 'ok' ? '✓' : '第') + (i + 1) + '级', i, '',
          `aria-current="${i === drillIndex ? 'step' : 'false'}"`)).join('')}</nav>
      <label class="copy" id="drill-prompt" for="fill">${html(q.prompt)}</label>
      <input id="fill" value="${html(text)}" lang="${chinese ? 'zh-CN' : 'en'}" maxlength="240" autocomplete="off" autocapitalize="off"
        autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="${chinese ? '用中文填写空缺' : 'Fill in the blank'}" aria-describedby="fill-note">
      <small id="fill-note">${chinese ? '按题意填写中文含义。' : '仅填空缺部分，忽略大小写、多余空格和首尾标点。缩写中间的撇号要保留。'}</small>
      <div class="actions">
        ${btn('drill-answer', '看答案', '', 'link')}
        ${btn('drill-retry', '重试')}
        ${primary('drill-check', '核对填空', '', !normalizeFill(text))}
      </div>
      <div role="status" id="fill-result"${status ? ' class="feedback' + (status === 'wrong' ? ' bad' : '') + '"' : ''}>${message}</div>
      <div class="row">
        ${btn('drill-to', '上一题', drillIndex - 1, 'subtle', drillIndex ? '' : 'disabled')}
        ${btn('drill-to', '下一题', drillIndex + 1, 'subtle', last ? 'disabled' : '')}
      </div>`;
  }
  function showFill(inputFocus = false) {
    const section = $('#drill');
    section.innerHTML = fillExercise();
    const target = inputFocus ? $('#fill') : $('#fill-result');
    if (inputFocus) target.focus({preventScroll:true});
    else {
      target.tabIndex = -1;
      target.focus({preventScroll:true});
    }
    const visible = inputFocus ? $('#drill-prompt') : target;
    visible.scrollIntoView({block:'nearest'});
  }
  function editFill(text) {
    const attempt = attempts[drillIndex];
    attempt.text = text;
    if (attempt.status) {
      attempt.status = '';
      const page = $('#drill [aria-current="step"]');
      page.textContent = '第' + (drillIndex + 1) + '级';
      $('#drill-progress').textContent = '已答对 ' + attempts.filter(a => a.status === 'ok').length + ' / ' + attempts.length;
      $('#fill-result').replaceChildren();
      $('#fill-result').className = '';
    }
    $('#drill [data-act="drill-check"]').disabled = !normalizeFill(text);
  }

  // Starter activities are deliberately text-only. No synthetic listening score.
  function starter() {
    switch (record.lesson) {
      case 0: return `<section class="panel stack">
        <h3>换个场景，换句问候</h3>
        <div class="row"><span>时间</span><div class="tokens">
          ${btn('time', '早上', 0, '', 'aria-pressed="true"')}${btn('time', '晚间', 1, '', 'aria-pressed="false"')}
        </div></div>
        <div class="row"><span>动作</span><div class="tokens">
          ${btn('intent', '见面', 0, '', 'aria-pressed="true"')}${btn('intent', '道别', 1, '', 'aria-pressed="false"')}
        </div></div>
        <div class="example" lang="en" id="phrase" role="status">Good morning!</div>
        ${line('对比晚间进门与离开，观察同一个时段能否换说法。这里展示一种可用的表达。', 'hint')}
      </section>`;
      case 1: return `<section class="panel stack">
        <h3>找出字母名的共同声音</h3>
        ${line('点选字母，看看哪些字母名含有相同的元音。这是美式字母名的对照表。', 'hint')}
        <div class="letters" lang="en">${[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(c =>
          btn('letter', c + ' ' + c.toLowerCase(), c, 'subtle', 'aria-pressed="false"')).join('')}</div>
        <div class="note" id="sounds" role="status">比较 B 和 P，再试试 G 和 J。</div>
      </section>`;
      case 2: return `<section class="panel stack">
        <h3>复核迎新桌签</h3>
        <label for="spell">按顺序写出 T-E-S-S 对应的姓名，注意大小写。</label>
        <input id="spell" lang="en" maxlength="12" autocomplete="off" spellcheck="false">
        <div class="actions">${primary('spell', '核对姓名')}</div>
        <div id="spelling" role="status"></div>
      </section>`;
      case 4: return `<section class="panel stack">
        <h3>把迎新对话排好</h3>
        ${line('按先后顺序点选三条便签。再点一次可移除该条。', 'hint')}
        <div class="options" id="turns">${['How do you spell that? — M-A-X.', 'Thanks, Max. See you!', "Hi, I’m Max."].map(
          (t, i) => btn('turn', t, i, 'subtle', 'lang="en" aria-pressed="false"')).join('')}</div>
        <div id="sequence" role="status"></div>
      </section>`;
      default: return '';
    }
  }
  function changeScene(action, button) {
    document.querySelectorAll('[data-act="' + action + '"]').forEach(el => el.setAttribute('aria-pressed', el === button));
    const night = $('[data-act="time"][aria-pressed="true"]').dataset.value === '1';
    const leaving = $('[data-act="intent"][aria-pressed="true"]').dataset.value === '1';
    $('#phrase').textContent = leaving ? (night ? 'Good night!' : 'See you!') : (night ? 'Good evening!' : 'Good morning!');
  }
  function showLetter(letter) {
    const list = [
      ['A H J K', '/eɪ/'], ['B C D E G P T V Z', '/iː/'], ['F L M N S X', '/e/'],
      ['I Y', '/aɪ/'], ['O', '/oʊ/'], ['Q U W', '/uː/'], ['R', '/ɑːr/']
    ];
    const names = 'eɪ biː siː diː iː ef dʒiː eɪtʃ aɪ dʒeɪ keɪ el em en oʊ piː kjuː ɑːr es tiː juː viː ˈdʌbəljuː eks waɪ ziː'.split(' ');
    const notes = {
      B:'只比较开头。B 通常送气较弱，后面的 /iː/ 和 P 一样带声。',
      P:'这里 /p/ 开头送气通常较强。P 和 B 的后半段都有 /iː/。',
      G:'G 和 J 开头一样，G 的后半段是 /iː/。',
      J:'J 与相邻的 K 共享双元音 /eɪ/，与 G 不同。',
      K:'K 排在 J 后面，开头辅音不同，元音相同。',
      W:'W 有多个音节。这里按末尾 /uː/ 把它与 Q、U 放在一起。',
      Z:'美式 Z 读 zee，英式常读 zed。'
    };
    const [letters, sound] = list.find(([group]) => group.includes(letter));
    document.querySelectorAll('.letters button').forEach(el => {
      el.setAttribute('aria-pressed', el.dataset.value === letter);
      el.classList.toggle('related', letters.includes(el.dataset.value));
    });
    $('#sounds').textContent = letter + ' /' + names[letter.charCodeAt(0)-65] + '/ · ' + letters + ' · ' + sound + '。' +
      (notes[letter] || '比较字母名的声音和字母在单词中的读音。');
  }
  function orderTurns(button) {
    const buttons = [...document.querySelectorAll('#turns button')];
    const picked = buttons.filter(el => el.dataset.pos).sort((a, b) => a.dataset.pos - b.dataset.pos);
    if (button.dataset.pos) {
      picked.splice(picked.indexOf(button), 1);
      delete button.dataset.pos;
      button.setAttribute('aria-pressed', false);
    } else {
      picked.push(button);
      button.setAttribute('aria-pressed', true);
    }
    picked.forEach((el, i) => { el.dataset.pos = i + 1; });
    const answer = picked.map(el => el.dataset.value).join('');
    $('#sequence').textContent = picked.length !== 3 ? '已排 ' + picked.length + ' / 3' : answer === '201'
      ? '顺序正确。先报姓名，that 指向这个名字，最后道谢并告别。'
      : '再想想，谁先说了自己的名字？哪一句与拼写有关？';
  }
  function evidence(example) {
    const parts = example.split(/(\s+)/).map(part =>
      part.trim() ? btn('mark', part, '', '', 'aria-pressed="false"') : html(part));
    return `<section class="panel stack"><h3>标记阅读证据</h3>
      ${line('先读例句，点出能支持判断的词语。再展开讲解对照，不自动判分。', 'hint')}
      <div class="passage" lang="en">${parts.join('')}</div>
      <div class="note" id="evidence" role="status">还未选词</div>
      <details><summary>查看讲解</summary>${line(unit.lessons[3].point)}</details></section>`;
  }
  function tasks() {
    return `<section class="stack panel">
      <div class="row"><h3>口头表达</h3><small>不录音 · 自评</small></div>
      ${line(unit.speak)}
      <label class="check"><input type="checkbox" data-check="spoken" ${record.spoken ? 'checked' : ''}>我已说完，检查了关键词和停顿</label>
      <div class="divider stack"><h3>写作任务</h3>${line(unit.task)}
        <label class="hint" for="draft">请用虚构信息写草稿。切换单元、刷新或关闭都会清空草稿，请先复制。</label>
        <textarea lang="en" id="draft" maxlength="3000" autocomplete="off" placeholder="Write here…">${html(draft)}</textarea>
        <div>${btn('inspect-draft', '检查英文书写')}</div>
        <div id="draft-result" role="status"></div>
        <label class="check"><input type="checkbox" data-check="written" ${record.written ? 'checked' : ''}>我已完成写作，复查了内容、拼写和标点</label>
      </div>
      <div class="divider stack"><h3>听辨目标</h3><small>待配音与复听，尚未开放听力练习。</small>${line(unit.listen)}</div>
    </section>`;
  }
  function learn() {
    const i = record.lesson;
    const item = unit.lessons[i];
    const last = i === unit.lessons.length - 1;
    return `<section class="panel stack">
      ${tabs(unit.lessons, i, record.read, 'lesson', '课')}
      <div class="row"><span class="eyebrow">${html(item.id)} · ${html(item.focus)}</span>
        <span class="hint">已读 ${record.read.filter(Boolean).length} / ${unit.lessons.length}</span></div>
      <h2 class="opening">${html(item.ask)}</h2>
      <div class="divider stack"><h3>${html(item.title)}</h3>
        ${i === 3 ? evidence(item.example) : line(item.point) +
          '<blockquote class="example" lang="en"><small class="eyebrow" lang="zh-CN">例子</small>' + html(item.example) + '</blockquote>'}
        ${item.requires?.length ? '<details><summary>复习前置课程</summary><div class="tokens">' +
          earlier(item) + '</div></details>' : ''}
        <details><summary>单元发音提示</summary>${line(unit.sound)}</details></div>
    </section>
    <english-rehearsal class="panel stack" data-lesson="${item.id}"></english-rehearsal>
    ${unit.id === 'B01' ? starter() : ''}
    ${i === 1 || (unit.id === 'B01' && i === 0) ? '<section class="panel stack" id="demo">' + demo() + '</section>' : ''}
    ${i === 1 && attempts.length ? '<section class="panel stack" id="drill">' + fillExercise() + '</section>' : ''}
    ${i === 2 ? '<section class="panel stack"><h3>口头试说</h3>' + line(unit.speak) +
      '<div class="note"><h3>听辨目标 · 待配音</h3>' + line(unit.listen) + '</div></section>' : ''}
    ${i === 2 || i === 3 ? '<english-workshop class="panel stack" data-batch="' + unit.id + '" data-start="' + (i === 2 ? 3 : 0) + '"></english-workshop>' : ''}
    ${last ? tasks() : ''}
    <section class="panel">${item.next ? '<p class="eyebrow">下节课的问题</p>' + line(item.next) : '<h3>完成最后一课，再用练习检验所学。</h3>'}
      <div class="actions">${i ? btn('lesson', '上一课', i - 1) : ''}
        ${primary('read', (record.read[i] ? '' : '标记已读 · ') + (last ? '去练习' : '下一课'))}</div>
    </section>`;
  }
  function practice() {
    const i = record.level;
    const q = unit.levels[i];
    const next = i + 1 < unit.levels.length;
    const after = feedback === q.answer
      ? (next ? primary('level', '进入下一级', i + 1) : primary('phase', '进入通关', 3))
      : btn('lesson', '回看讲解', i) + primary('level', '重新作答', i);
    return `<section class="panel stack">
      ${tabs(unit.levels, i, record.solved, 'level', '级', record.solved.length)}
      <div class="row"><h2>第 ${i + 1} 级 · ${html(unit.lessons[i].focus)}</h2><span class="hint">已完成 ${record.solved.length} / ${unit.levels.length}</span></div>
      ${quiz(q, feedback, 'practice', '确认答案', after, '答对即可进入下一级')}
    </section>`;
  }
  function exam() {
    const done = record.solved.length;
    const size = unit.exam.length;
    if (done < unit.levels.length) {
      return `<section class="panel stack"><h2>先完成五级练习</h2>
        ${line(`已完成 ${done} 级。通关有 ${size} 道新题，全部答对才算通过。`)}
        ${primary('level', '继续练习', done)}</section>`;
    }
    const index = record.exam.length;
    if (index < size) {
      return `<section class="panel stack">
        <div class="row"><h2>通关测试</h2><span class="eyebrow">${index + 1} / ${size}</span></div>
        ${quiz(unit.exam[index], undefined, 'submit', index + 1 === size ? '提交并查看结果' : '确认并继续', '',
          '全部提交后显示解析，须全对。')}</section>`;
    }
    const correct = unit.exam.filter((q, i) => record.exam[i] === q.answer).length;
    const ok = correct === size;
    const next = units[state.current + 1];
    return `<section class="panel stack">
      <div class="row"><h2>${ok ? '本次通关成功' : '本次未通过'}</h2><strong>${correct} / ${size}</strong></div>
      ${line(ok ? '单元文字测试已通过。口述和写作请到第五课自评。' :
        '看完解析后重测，本次须全部答对。' + (record.passed ? '之前的通关记录已保留。' : ''), 'hint')}
      <div class="actions">${btn('lesson', '回到单元任务', 4)}${btn('restart', '重新测试', '', ok ? 'subtle' : 'primary')}
        ${ok && next ? primary('unit', '下一单元 · ' + next.title, state.current + 1) : ''}</div>
      ${unit.exam.map((q, i) => `<article class="divider"><h3 class="copy">${i + 1}. ${html(q.prompt)}</h3>
        ${line('你的选择 · ' + q.options[record.exam[i]])}${explain(q, record.exam[i])}</article>`).join('')}
    </section>`;
  }
  function updateStep(scroll = true) {
    save();
    renderCatalog();
    main.innerHTML = `<header class="hero">
      <div class="row"><span class="eyebrow">${html(unit.book)} · ${html(unit.unit)}</span>
        <span class="code">${html(unit.id)} ${record.passed ? ' · 已通关' : ''}</span></div>
      <h1 lang="en">${html(unit.title)}</h1>
      ${line('先备知识 · ' + unit.prereq)}
      ${unit.pending ? line('本册题名和知识映射待正式教材核验。', 'warning') : ''}
    </header>
    <nav class="steps" aria-label="学习环节">${phases.map((title, i) =>
      `<button data-act="phase" data-value="${i}" aria-current="${i === record.phase ? 'step' : 'false'}"><span>${pad(i + 1)}</span>${title}</button>`).join('')}</nav>
    <div id="step" tabindex="-1">${[diagnosis, learn, practice, exam][record.phase]()}</div>`;
    if (scroll) {
      $('#step').focus({ preventScroll: true });
      if ($('.steps').getBoundingClientRect().top < 0) $('.steps').scrollIntoView();
    }
  }
  function setHash() {
    const hash = record.phase === 1 ? unit.lessons[record.lesson].id : unit.id;
    // Replace, don't add a history entry for each click. Preserve the page if file: history is restricted.
    try { history.replaceState(null, '', '#' + encodeURIComponent(hash) + (record.phase > 1 ? '-' + record.phase : '')); }
    catch { /* navigation still works without history */ }
  }
  function visitLink() {
    const id = location.hash.slice(1);
    const target = units.findIndex(u => u.id === id || u.id + '-2' === id || u.id + '-3' === id ||
      u.lessons.some(lesson => lesson.id === id));
    selectUnit(target === -1 ? state.current : target);
    if (target !== -1) {
      const lesson = unit.lessons.findIndex(item => item.id === id);
      if (lesson !== -1) {
        record.phase = 1;
        record.lesson = lesson;
      } else record.phase = id === unit.id ? 0 : Number(id.slice(-1));
    }
    if (sheet.open) sheet.close();
    updateStep(false);
    window.scrollTo(0, 0);
  }

  function openSheet(show, title, content) {
    document.dispatchEvent(new Event("english-dialog"));
    $('#dialog-title').textContent = title;
    sheet.dataset.show = show;
    body.innerHTML = content;
    if (!sheet.open) sheet.showModal();
    sheet.scrollTop = 0;
    $('[data-act="close"]').focus({ preventScroll: true });
  }
  function settings() {
    const rows = books.map(b => {
      const list = state.records.filter((_, i) => units[i].book === b);
      const n = list.filter(p => p.passed).length;
      return `<div class="row"><strong>${html(b)}</strong><span>${n} / ${list.length} 通关</span></div>
        <div class="progress"><span style="width:${n / list.length * 100}%"></span></div>`;
    });
    openSheet('settings', '我的进度', `<div class="stack">
      ${line('仅统计通过文字测试的单元。口述、写作自评和听力不计分。', 'hint')}
      <div>${rows.join('')}</div>
      <div class="note"><h3>当前单元 · ${html(unit.id)}</h3>
        ${line(`已读 ${record.read.filter(Boolean).length} / 5 课，练习完成 ${record.solved.length} / 5 级`)}
        ${line('拼句' + (record.assembled ? '已核对' : '待完成') + ' · 口述' + (record.spoken ? '已自评' : '待自评') +
          ' · 写作' + (record.written ? '已自评' : '待自评'))}</div>
      ${line('只保留本浏览器的学习记录，不上传个人信息或草稿。清除浏览器数据也会清除记录。', 'hint')}
      ${btn('confirm-clear', '清空英语进度', '', 'danger')}
    </div>`);
  }
  function errors() {
    const ids = Object.keys(state.errors);
    const pending = unfinished();
    const rows = [...pending, ...ids.filter(id => state.errors[id].fixed)].map(id => {
      const {q, unitIndex, type} = bank.get(id);
      const u = units[unitIndex];
      const e = state.errors[id];
      return `<article class="error-row">
        <div class="row"><span class="eyebrow">${html(u.book + ' · ' + u.id + ' · ' + type)}</span>
          <small>${e.fixed ? '已改正' : '待重练'}</small></div>
        ${line(q.prompt)}<details><summary>上次错因</summary>${line('上次错选 · ' + q.options[e.last])}${line(q.trap)}</details>
        <div class="actions">${btn('unit', '回到该单元', unitIndex)}${primary('review', '重练这题', id)}</div></article>`;
    });
    openSheet('errors', '错题本', ids.length ?
      line(`${pending.length} 道待重练。此处改正只更新错题记录，单元测试仍需独立通过。`, 'hint') + rows.join('')
      : line('还没有错题。答错的题会保存在这里，可以随时回来重练。'));
  }
  function review(id, selected) {
    reviewId = id;
    const {q, unitIndex, type} = bank.get(id);
    const u = units[unitIndex];
    openSheet('review', '重练错题', `<div class="stack">${line(u.book + ' · ' + u.title + ' · ' + type, 'eyebrow')}
      ${quiz(q, selected, 'check-review', '确认答案',
        btn('errors', '返回错题本') + (selected !== q.answer ? primary('review', '再试一次', id) : ''))}</div>`);
  }
  function updateDemo(focus) {
    $('#demo').innerHTML = demo();
    const next = $('#demo ' + focus);
    if (next) next.focus({preventScroll: true});
  }
  const handlers = {
    catalog() { selectedBook = unit.book; openSheet('catalog', '选择单元', catalog()); },
    close() { sheet.close(); },
    settings, errors,
    'inspect-draft'() {
      $('#draft-result').textContent = [EnglishWorkshop.checkDraft(draft), ...EnglishRehearsal.grammar(draft)].join(' ');
    },
    'drill-to'(value) {
      if (!valid(Number(value), attempts)) return;
      drillIndex = Number(value);
      showFill(true);
    },
    'drill-answer'() {
      const attempt = attempts[drillIndex];
      if (attempt.status !== 'ok') attempt.status = 'shown';
      showFill();
    },
    'drill-retry'() {
      attempts[drillIndex] = { text: '', status: '' };
      showFill(true);
    },
    'drill-check'() {
      const entry = normalizeFill($('#fill').value);
      if (!entry) return;
      const match = unit.drill[drillIndex].accept.some(option => normalizeFill(option) === entry);
      attempts[drillIndex].status = match ? 'ok' : 'wrong';
      showFill();
    },
    time(_, __, button) { changeScene('time', button); },
    intent(_, __, button) { changeScene('intent', button); },
    letter(value) { showLetter(value); },
    spell() {
      const name = $('#spell').value.trim();
      $('#spelling').textContent = name === 'Tess' ? '拼写正确，结尾有两个 s。' :
        name.toLowerCase() === 'tess' ? '字母齐了，留意首字母大写，其余小写。' : '再核对四个字母，末尾 s 需要几次？';
    },
    turn(_, __, button) { orderTurns(button); },
    mark(_, __, button) {
      button.setAttribute('aria-pressed', button.getAttribute('aria-pressed') !== 'true');
      const words = [...document.querySelectorAll('.passage [aria-pressed="true"]')].map(el => el.textContent);
      $('#evidence').textContent = words.length ? '已标记 · ' + words.join(' · ') : '还未选词';
    },
    review(value) { review(value); },
    'check-review'(_, selected) {
      logAnswer(bank.get(reviewId).q, selected);
      save();
      review(reviewId, selected);
    },
    'confirm-clear'() {
      openSheet('confirm', '清空本机英语进度？', line('所有单元进度、错题记录和当前草稿都会被删除，无法撤销。') +
        '<div class="actions">' + btn('settings', '取消') + primary('clear', '确认清空') + '</div>');
    },
    clear() {
      try { localStorage.removeItem(key); } catch { available = false; }
      state = empty();
      unit = null;
      selectUnit(0);
      sheet.close();
      setHash();
      updateStep(false);
      window.scrollTo(0, 0);
    },
    book(value) {
      selectedBook = books[Number(value)];
      renderCatalog();
      const root = sheet.open ? body : $('#catalog');
      root.querySelector('[aria-pressed="true"]').focus({preventScroll: true});
    },
    unit(value) {
      if (sheet.open) sheet.close();
      selectUnit(Number(value));
      setHash();
      updateStep(false);
      main.focus({preventScroll: true});
      window.scrollTo(0, 0);
    },
    phase(value) { navigate(Number(value)); },
    lesson(value) { record.lesson = Number(value); navigate(1); },
    read() {
      record.read[record.lesson] = true;
      if (record.lesson === unit.lessons.length - 1) navigate(2);
      else handlers.lesson(record.lesson + 1);
    },
    diagnose(_, selected) {
      record.diag = selected;
      logAnswer(unit.diagnosis, selected);
      finishChoice();
    },
    'redo-diagnosis'() { delete record.diag; navigate(0); },
    level(value) {
      if (Number(value) > record.solved.length) return;
      record.level = Number(value);
      navigate(2);
    },
    practice(_, selected) {
      const q = unit.levels[record.level];
      feedback = selected;
      logAnswer(q, selected);
      if (selected === q.answer) record.solved[record.level] = true;
      finishChoice();
    },
    submit(_, selected) {
      record.exam.push(selected);
      if (record.exam.length === unit.exam.length) {
        unit.exam.forEach((q, i) => logAnswer(q, record.exam[i]));
        if (unit.exam.every((q, i) => q.answer === record.exam[i])) record.passed = true;
      }
      navigate(3);
    },
    restart() { record.exam = []; navigate(3); },
    add(value) {
      if (placed.includes(Number(value))) return;
      placed.push(Number(value));
      result = '';
      updateDemo('[data-act="add"]:enabled, [data-act="judge"]:enabled');
    },
    remove(value) {
      const token = placed.splice(Number(value), 1)[0];
      result = '';
      updateDemo('[data-act="add"][data-value="' + token + '"]');
    },
    'reset-demo'() { placed = []; result = ''; updateDemo('[data-act="add"]'); },
    judge() {
      const mismatch = placed.findIndex((v, i) => unit.demo[v] !== unit.demo[i]);
      if (mismatch === -1) {
        result = 'ok';
        record.assembled = true;
        save();
      } else result = `第 ${mismatch + 1} 个词块和示范语序不同。请从这里再想一想，示范用的是 “${unit.demo[mismatch]}”。`;
      updateDemo('[data-act="judge"]');
      $('#demo .feedback').scrollIntoView({block:'nearest'});
    }
  };
  function navigate(phase) {
    record.phase = phase;
    feedback = undefined;
    setHash();
    updateStep();
  }
  function finishChoice() {
    updateStep(false);
    $('#step .primary').focus({preventScroll:true});
    $('#step .actions').scrollIntoView({block:'nearest'});
  }
  document.addEventListener('change', event => {
    const target = event.target;
    if (target.matches('[data-check]')) {
      record[target.dataset.check] = target.checked;
      save();
    }
    if (target.matches('input[type=radio]')) {
      const field = target.closest('fieldset');
      field.nextElementSibling.querySelector('button').disabled = false;
    }
  });
  document.addEventListener('input', event => {
    if (event.target.id === 'fill') editFill(event.target.value);
    if (event.target.id === 'draft') {
      draft = event.target.value;
      $('#draft-result').textContent = '';
    }
  });
  document.addEventListener('keydown', event => {
    if (event.target.id === 'fill' && event.key === 'Enter' && !event.isComposing && !event.repeat) {
      event.preventDefault();
      handlers['drill-check']();
    }
    if (event.repeat && event.key === 'Enter' && event.target.matches('button')) event.preventDefault();
  });
  document.addEventListener('click', event => {
    const button = event.target.closest('button[data-act]');
    if (!button || button.disabled || event.detail > 1) return;
    const {act, value} = button.dataset;
    let selected;
    if (['diagnose', 'practice', 'submit', 'check-review'].includes(act)) {
      const pick = button.closest('.actions').previousElementSibling.querySelector('input:checked');
      if (!pick) return;
      selected = Number(pick.value);
    }
    handlers[act](value, selected, button);
  });
  window.addEventListener('hashchange', visitLink);
  visitLink();
})();
