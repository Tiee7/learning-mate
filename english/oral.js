/* Text-only drills with optional transient local rehearsal. No speech recognition or network. */
class EnglishRehearsal extends HTMLElement {
  static sounds = {
    b:'双唇合拢再放开，重读音节开头通常比 /p/ 送气弱。',
    p:'双唇闭合再放开。单独在重读音节开头常有一股气，跟在 /s/ 后通常不强送气。',
    d:'舌尖抵上齿龈再放开。词尾别添元音，前面元音常比在 /t/ 前长。',
    t:'舌尖在上齿龈阻气。/s/ 后送气较弱，词尾也可以不明显爆破。',
    k:'舌后部抵软腭阻气。/s/ 后送气减弱，收尾时不要添元音。',
    ɡ:'舌后部抵软腭，重读音节开头送气通常比 /k/ 弱，结尾不加元音。',
    f:'上齿轻碰下唇，气流从缝隙摩擦出来。',
    v:'上齿轻碰下唇，让摩擦带些振动，别只圆唇。',
    θ:'舌尖轻靠上齿或略伸到齿间，留缝送气，不要用力咬。',
    ð:'舌尖轻触上齿附近，留缝让气流通过并带声。',
    s:'舌尖靠近齿龈，留一道窄缝送出清晰的嘶声。',
    z:'舌头接近 /s/ 的位置，摩擦时带声，词末不另加元音。',
    ʃ:'舌面前部靠近齿龈后部，嘴唇微圆，持续送气。',
    h:'让气流轻轻通过声门，口形准备好接后面的元音。',
    tʃ:'先在齿龈后方阻气，再放出摩擦，两个动作连在一起。',
    dʒ:'先阻气再摩擦，位置接近 /tʃ/，试着带声连到元音。',
    l:'舌尖靠上齿龈，气流从舌的两侧通过。',
    r:'本组美式读法舌身略向后收，舌尖不抵住上齿龈。',
    j:'舌面前部抬高，迅速滑入后面的元音，不多加一个音节。',
    w:'先把双唇收圆再滑向元音，上齿不碰下唇。',
    m:'闭上双唇，气流由鼻腔通过。',
    n:'舌尖抵上齿龈，气流经鼻腔通过。',
    ŋ:'舌后部抬向软腭，气流从鼻腔通过，不另加 /ɡ/。',
    'iː':'舌位高且靠前，双唇略展开，注意音质与 /ɪ/ 的差别。',
    ɪ:'舌位比 /iː/ 稍低、稍靠后，口腔放松，不能只靠缩短时长。',
    e:'舌身在口腔前部，开口比 /ɪ/ 大，比 /æ/ 小。',
    æ:'舌位偏前偏低，下巴比读 /e/ 时更打开。',
    'ɑː':'口张得较大，舌位偏后，双唇放松。',
    'ɔː':'舌位偏后，嘴唇略圆。部分美式口音与 /ɑː/ 合流。',
    'uː':'舌位较高，双唇收圆，和 /ʊ/ 的区别还在音质。',
    ʊ:'舌位比 /uː/ 稍低，嘴唇放松略圆。',
    ʌ:'舌身靠中间，嘴唇放松，不刻意拉长。',
    eɪ:'舌位从前中部向 /ɪ/ 滑动，一拍完成。',
    oʊ:'从半闭的位置向 /ʊ/ 滑动，嘴唇逐渐收圆。',
    aɪ:'从较开的位置滑向 /ɪ/，在同一个音节里完成。'
  };
  static grammar(raw) {
    const checks = [
      [/(?:^|[.!?]\s*)(?:(?:he|she|it)\s+(?:are|have|do|don't)|(?:we|they|you)\s+(?:is|has|does|doesn't))\b/i,
        '核对主语的人称和数。一般现在时中 he、she、it 对应 is、has、does。'],
      [/\b(?:did(?:n't)?|does(?:n't)?)\s+(?:(?:i|you|we|he|she|they|it)\s+)?(?:goes|went|saw|did|took|came|helped|helps|played|plays|started|starts|ran|runs|arrived|arrives)\b/i,
        'did 或 does 已承担时态或人称，后面的实义动词检查是否要还原。'],
      [/\b(?:can|could|should|must|will|might|would)(?:n't)?\s+(?:to\s+|plays|played|goes|went|helps|helping|sings|singing|runs|comes|walks|makes|needs|learns|leaves|reads|snows|is|are|has)\b/i,
        '如果前面是情态动词，后面通常要接动词原形。'],
      [/\b(?:will|can|might|must)\s+be\s+(?:send|repair|make|hold|write|do|give|take)\b/i,
        '如果主语承受动作，检查 be 后是否需要过去分词，如 be sent。'],
      [/\b(?:know|remember|wonder|tell me|sure)\s+(?:where|when|why|how)\s+(?:is|are|did|can|does|will)\s+(?:she|he|we|you|it|they|i|the|my|your)\b/i,
        '嵌入问句通常用陈述语序，找出疑问词后面的主语，再把助动词放回相应位置。'],
      [/\b(?:have|has|haven't|hasn't)\s+(?:went|saw|wrote|took|ate|gave|did|chose)\b/i,
        '如果在说已经完成的动作，have 或 has 后接过去分词。'],
      [/\b(?:two|three|four|five|many)\s+(?:book|box|bird|child|pen|tree|fox|room|student|chair|duck|bowl)\b(?!\s+[a-z])/i,
        '数量大于一时，检查可数名词的复数形式。']
    ];
    const text = raw.normalize('NFKC').replace(/[‘’]/g, "'");
    const messages = [];
    for (const [pattern, hint] of checks) {
      const match = text.match(pattern);
      if (match) messages.push('留意 “' + match[0].trim() + '”。' + hint);
    }
    return messages.slice(0, 3);
  }
  static stress(q) {
    const exceptions = {
      weekend:'这里采用美式首重，英式末重也常见。',
      kilometre:'另有首音节重读的规范变体。',
      diary:'有的读法会压缩音节，重音仍在前面。',
      nearby:'这里是地点副词，采用后重读法。',
      used:'used to 表示过去习惯时留意 /juːst/ 与后面 to 的衔接。',
      "isn't":'否定信息要清楚，注意首音节和末尾 /nt/。',
      "mustn't":'突出禁止的意思，保留否定部分，别读成 must。',
      Wednesdays:'开头按 WEN 的音读，注意中间不另加音节，词尾有 /z/。'
    };
    const guide = q.guide ? '词重音示意 ' + q.guide + '，大写部分较突出。' : '';
    return '这次要' + q.prompt + '，突出 ' + q.focus + '。' + guide +
      (exceptions[q.focus] || '') + '换个意图，句子重音也可以变。';
  }
  connectedCallback() {
    const item = window.ENGLISH.flatMap(u => u.lessons).find(l => l.id === this.dataset.lesson);
    if (!item) return;
    this.q = item.rehearsal;
    this.step = 0;
    this.done = new Set();
    this.draft = '';
    this.order = [];
    this.onclick = event => {
      const el = event.target.closest('button[data-oral]');
      if (el && !el.disabled && event.detail <= 1) this.act(el);
    };
    this.oninput = event => {
      if (event.target.matches('textarea')) {
        this.draft = event.target.value;
        this.resetFeedback();
      }
    };
    this.render();
  }
  get labels() { return ['辨音','重音','选词','组句','试说']; }
  get feedback() { return this.querySelector('.oral-result'); }
  get buttons() { return this.querySelector('.oral-options'); }
  button(parent, action, text, i) {
    const el = document.createElement('button');
    el.type = 'button';
    el.dataset.oral = action;
    if (i !== undefined) el.dataset.index = i;
    el.textContent = text;
    if (/[一-龥]/.test(text)) el.lang = 'zh-CN';
    parent.append(el);
    return el;
  }
  tabs() {
    this.querySelectorAll('nav button').forEach((el, i) => {
      el.setAttribute('aria-current', this.step === i ? 'step' : 'false');
      el.textContent = (this.done.has(i) ? (i === 4 ? '阅 ' : '✓ ') : (i+1)+' ') + this.labels[i];
    });
  }
  render() {
    const q = this.q, step = this.step;
    this.dataset.activity = this.dataset.lesson + '-R' + (step+1);
    this.innerHTML = [
      '<div class="row"><h3>本课口语练习</h3><small>五步可任选 · 文字辨音与开口自练</small></div>',
      '<nav class="chips" aria-label="本课口语级别"></nav>',
      '<p class="oral-prompt" tabindex="-1"></p>',
      step === 0 ? '<p class="example" lang="en"></p><small>按本题美式宽式音标选读音。没有播放示范音。</small>' : '',
      step === 3 ? '<p class="tokens answer oral-order" role="status" lang="en"></p>' : '',
      step < 4 ? '<div class="tokens oral-options" lang="en"></div>' :
        '<local-recorder></local-recorder><label>可选 · 写下刚才的回答<textarea maxlength="400" lang="en" autocomplete="off" spellcheck="false" autocorrect="off"></textarea></label>' +
        '<small>不识别声音，不给口语打分。输入内容只用于本页的词语和句型提示。</small>',
      '<div class="actions oral-check"></div>',
      '<div class="oral-result" role="status" tabindex="-1"></div>',
      step < 2 ? '<details class="oral-mic"><summary>想听自己读？可选本机录音</summary>' +
        '<small class="oral-listen"></small><local-recorder></local-recorder></details>' : '',
      '<div class="row"><small>离开本课将清空本组练习。</small><button data-oral="next" class="subtle"></button></div>'
    ].join('');
    const nav = this.querySelector('nav');
    this.labels.forEach((label, i) => this.button(nav, 'level', label, i));
    this.tabs();
    this.querySelector('.oral-prompt').textContent = [
      '先读整句。' + q.word + ' 在这里怎么读？',
      '如果想' + q.prompt + '，试着点出最想突出的词，再读整句。',
      '读一读，选出适合这里的表达。' + q.blank,
      '按原句大小写和标点排好词块，连成一句读出来。点已选词块可撤回。',
      '换个情境，先开口答。' + q.cue
    ][step];
    if (step < 2) {
      const panel = this.querySelector('.oral-mic');
      panel.querySelector('.oral-listen').textContent = step === 0
        ? '交替说 ' + q.word + '、' + q.other + '、' + q.word + '，再把第一个词放回例句。回听哪一个音改变了。'
        : '按指定意思读一遍，再换一个词强调。回听哪一处更突出，句意有没有变化。';
      panel.ontoggle = () => {
        if (!panel.open) panel.querySelector('local-recorder').discard();
      };
    }
    const actions = this.querySelector('.oral-check');
    if (step < 3) {
      actions.hidden = true;
      let options;
      if (step === 0) {
        this.querySelector('.example').textContent = q.text;
        options = q.ipa.map(ipa => '/'+ipa+'/');
        this.correct = q.phoneticSide;
      } else if (step === 1) {
        options = q.text.split(' ');
        this.correct = options.findIndex(word => word.replace(/[^a-z']/gi,'') === q.focus);
      } else {
        options = [q.fill, q.error];
        this.correct = q.grammarSide;
      }
      if (step !== 1 && this.correct) options.reverse();
      options.forEach((option, i) => this.button(this.buttons, 'pick', option, i));
    } else {
      this.button(actions, 'show', '看参考').className = 'link';
      this.button(actions, 'check', step === 3 ? '核对顺序' : '对照我的回答').className = 'primary';
      if (step === 3) {
        q.order.forEach(i => this.button(this.buttons, 'chunk', q.chunks[i], i));
        this.chunks();
      } else this.querySelector('textarea').value = this.draft;
    }
    this.querySelector('[data-oral=next]').textContent = step === 4 ? '回到辨音' : '继续 · ' + this.labels[step+1];
  }
  chunks() {
    const current = this.querySelector('.oral-order');
    current.replaceChildren();
    for (const i of this.order) {
      const el = this.button(current, 'undo', this.q.chunks[i], i);
      el.setAttribute('aria-label', '撤回 ' + el.textContent);
    }
    if (!this.order.length) current.textContent = '…';
    for (const el of this.buttons.children) el.disabled = this.order.includes(Number(el.dataset.index));
  }
  resetFeedback() {
    this.done.delete(this.step);
    this.tabs();
    this.feedback.replaceChildren();
    this.feedback.className = 'oral-result';
  }
  message(lines, done = false, bad = false) {
    if (done) this.done.add(this.step);
    const box = this.feedback;
    box.className = 'oral-result ' + (bad ? 'feedback bad' : done && this.step < 4 ? 'feedback' : 'note');
    for (const text of lines) {
      const p = document.createElement('p');
      p.textContent = text;
      box.append(p);
    }
    this.tabs();
    box.focus({preventScroll:true});
    box.scrollIntoView({block:'nearest'});
  }
  act(el) {
    const i = Number(el.dataset.index), act = el.dataset.oral;
    if (act === 'level' || act === 'next') {
      if (this.step === i) return;
      this.step = act === 'level' ? i : (this.step + 1) % 5;
      this.render();
      this.querySelector('.oral-prompt').focus({preventScroll:true});
      this.scrollIntoView({block:'start'});
      return;
    }
    this.resetFeedback();
    if (act === 'pick') {
      for (const item of this.buttons.children) item.setAttribute('aria-pressed', item === el);
      this.pick(i);
    } else if (act === 'chunk' || act === 'undo') {
      this.order = act === 'chunk' ? this.order.concat(i) : this.order.filter(num => i !== num);
      this.chunks();
      const next = this.buttons.querySelector(':enabled') || this.querySelector('[data-oral=check]');
      next.focus({preventScroll:true});
    } else if (this.step === 3) this.checkOrder(act === 'show');
    else this.compare(act === 'show');
  }
  pick(i) {
    const q = this.q, correct = i === this.correct;
    const notes = [correct ? '选对了，试着再读一遍。' : '再试一次。'];
    if (this.step === 0) {
      notes.push(q.word + ' /' + q.ipa[0] + '/ ↔ ' + q.other + ' /' + q.ipa[1] + '/。只换一个音，交替慢读。');
      for (const sound of q.sounds) notes.push('/' + sound + '/ ' + EnglishRehearsal.sounds[sound]);
      if (q.word === 'B') notes.push('读的是字母名。B、P 都有带声的 /iː/，真正要比较的是开头。');
      if (q.word === 'thanks') notes.push('把 /ŋks/ 连起来读，最后还有 /s/，不要在 /k/ 后停住。');
      if (q.other === 'bass') notes.push('这里的 bass 指鲈鱼，表示低音时读 /beɪs/。');
      if (q.other === 'booth') notes.push('booth 还有以 /ð/ 结尾的读法。此处选择 /θ/ 来对比元音。');
      if (q.word === 'read') notes.push(q.ipa[0] === 'red' ?
        '这里在讲过去，read 与 red 同音。' : '这里用原形或一般现在时，read 与 reed 同音。');
      if (q.word === 'live' || q.other === 'live') notes.push('这里用动词 live，形容词“现场直播的”常读 /laɪv/。');
    } else if (this.step === 1) notes.push(EnglishRehearsal.stress(q));
    else notes.push(q.blank.replace('___', q.fill), q.why);
    this.message(notes, correct, !correct);
  }
  checkOrder(show) {
    const chunks = this.q.chunks;
    if (show) return this.message(['一种顺序', chunks.join(' ')]);
    const error = this.order.findIndex((n, i) => n !== i);
    if (error !== -1) {
      this.message(['从第 ' + (error+1) + ' 块再试。你放了 “' + chunks[this.order[error]] +
        '”，对照本题要求，这里先接 “' + chunks[error] + '”。'], false, true);
    } else if (this.order.length < chunks.length) {
      this.message(['还差 ' + (chunks.length - this.order.length) + ' 块。']);
    } else {
      this.message([chunks.join(' '), '顺序与示范一致。连起来说一遍，词块边界不一定要停顿。'], true);
    }
  }
  compare(show) {
    const q = this.q, raw = this.draft.trim();
    const lines = [];
    let correction = false;
    const example = q.frame.replace('___', q.aim);
    if (!show) {
      if (!/[a-z]/i.test(raw)) return this.message(['先试着写一句英文，或点“看参考”做口头自查。']);
      const normalize = s => s.normalize('NFKC').toLowerCase().replace(/[‘’]/g, "'")
        .replace(/[^a-z0-9']+/g,' ').trim();
      const same = normalize(raw) === normalize(example);
      const trap = normalize(raw) === normalize(q.frame.replace('___', q.trap));
      correction = trap;
      if (same) lines.push('主要用词与参考一致。请另查大小写、标点和语气。');
      else if (trap) lines.push('这句里的 “' + q.trap + '” 与本题条件不符，试着换成 “' + q.aim + '”。');
      else {
        const match = EnglishWorkshop.compare(raw, [[q.aim]]);
        lines.push((match.found.length ? '写到了本题参考表达 “' : '可以比较参考表达 “') + q.aim +
          '”。其他说法也可能合适，先核对意思。');
      }
      if (!same && !trap) lines.push(...EnglishRehearsal.grammar(raw));
      lines.push(EnglishWorkshop.checkDraft(raw));
    }
    lines.push('参考说法 · ' + example, q.tip, '自查意思、语序与词尾。可按提示再说一次。');
    this.message(lines, !show, correction);
  }
}
customElements.define('english-rehearsal', EnglishRehearsal);
