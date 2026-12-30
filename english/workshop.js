/* Optional, self-contained reading and oral rehearsal. No student content leaves this element. */
class EnglishWorkshop extends HTMLElement {
  static checkDraft(raw) {
    const draft = raw.trim();
    if (!/[a-z]/i.test(draft)) return '先写一句英文，再检查。';
    const notes = [];
    const chunks = draft.match(/[^.!?。！？\n]+[.!?。！？]*[”'"]*/g) || [];
    for (const [index, chunk] of chunks.entries()) {
      const sentence = chunk.trim();
      if (!/[a-z]/i.test(sentence)) continue;
      const pos = '第 ' + (index + 1) + ' 段文字';
      if (/^[“‘"']?[a-z]/.test(sentence)) notes.push(pos + '开头请检查大写。');
      if (/\bi\b/.test(sentence)) notes.push(pos + '里的第一人称代词要大写成 I。');
      const repeat = sentence.match(/\b([a-z]+)\s+\1\b/i);
      if (repeat) notes.push(pos + '的“' + repeat[1] + '”连写了两次，检查是否有意重复。');
      if (/[。！？，]/.test(sentence)) notes.push(pos + '含有中文标点，英文部分可改用英文标点。');
      if (!/[.!?。！？][”'"]*$/.test(sentence)) notes.push(pos + '末尾请检查是否需要句号、感叹号或问号。');
      if (notes.length >= 5) break;
    }
    return '英文词数约 ' + (draft.match(/[a-z]+(?:['’-][a-z]+)*/gi) || []).length + '。' +
      (notes.length ? notes.slice(0, 5).join('') : '暂未发现常见的大小写、重复词或标点问题。') +
      '这里只做书写提示，请对照任务自查内容和语法。';
  }

  // Compare complete words. A cue is neither a spelling score nor an assessment of meaning.
  static compare(text, groups) {
    const normalize = value => ' ' + value.normalize('NFKC').toLowerCase().replace(/[’‘]/g, "'")
      .replace(/[^a-z0-9']+/g, ' ').trim() + ' ';
    const draft = normalize(text);
    const found = [], missing = [];
    for (const group of groups) {
      const match = group.find(word => draft.includes(normalize(word)));
      if (match) found.push(match);
      else missing.push(group[0]);
    }
    return { found, missing };
  }

  connectedCallback() {
    const unit = window.ENGLISH.find(item => item.id === this.dataset.batch);
    if (!unit?.scene) return;
    this.scene = unit.scene;
    this.pronunciation = unit.sound;
    this.states = Array.from({length: 5}, () => ({refs: new Set(), draft: '', done: false}));
    this.step = Number(this.dataset.start);
    this.onclick = e => {
      const button = e.target.closest('button[data-lab]');
      if (button && !button.disabled && e.detail <= 1) this.act(button);
    };
    this.oninput = event => {
      if (!event.target.matches('.response')) return;
      this.state.draft = event.target.value;
      this.invalidate();
    };
    this.onkeydown = event => {
      if (event.target.matches('input.response') && event.key === 'Enter' && !event.isComposing && !event.repeat) {
        event.preventDefault();
        this.check();
      }
    };
    this.render();
  }
  get state() { return this.states[this.step]; }
  get task() {
    const s = this.scene;
    return [s.fact, s.gap, s.pair, ...s.turns][this.step];
  }
  get evidence() { return this.step === 0 || this.step === 2; }
  get voice() { return this.step >= 3; }
  get labels() { return ['找细节', '补原词', '连证据', '开口答', '接追问']; }
  get feedback() { return this.querySelector('.lab-feedback'); }
  get response() { return this.querySelector('.response'); }

  render() {
    // This template contains static strings and internal numbers only. All content uses textContent.
    this.innerHTML = [
      '<div class="row"><h3></h3><small>原创短文 · 读说五级</small></div>',
      '<nav class="chips" aria-label="读说练习级别"></nav>',
      '<p class="lab-prompt" tabindex="-1"></p>',
      this.voice ? '<p class="hint">先看短文，再合上短文开口回答。对照录音或输入的内容自查，系统不识别语音、不判口语分。</p>' :
        '<small class="lab-help"></small>',
      this.voice ? '<details open><summary>展开或收起短文</summary><div class="strips"></div></details>' : '<div class="strips"></div>',
      this.voice ? '<local-recorder></local-recorder>' : '',
      this.evidence ? '' : this.voice ?
        '<label>试着写下刚才说的话<textarea class="response" maxlength="400" lang="en" autocomplete="off" spellcheck="false"></textarea></label>' :
        '<label>按原句填一个词<input class="response" lang="en" maxlength="45" autocomplete="off" autocapitalize="off" spellcheck="false"></label>',
      '<div class="actions"><button data-lab="reveal" class="link">看参考</button><button data-lab="check" class="primary"></button></div>',
      '<div class="lab-feedback" role="status" tabindex="-1"></div>',
      '<div class="actions lab-footer"><small>可跳级 · 离开本课清空读说练习</small><button data-lab="next" class="subtle"></button></div>'
    ].join('');
    this.querySelector('h3').textContent = this.scene.title;
    this.labels.forEach((_, i) => {
      const button = document.createElement('button');
      button.dataset.lab = 'to';
      button.dataset.index = i;
      button.setAttribute('aria-current', i === this.step ? 'step' : 'false');
      this.querySelector('nav').append(button);
    });
    this.updateTabs();
    const prompt = this.querySelector('.lab-prompt');
    if (this.voice) prompt.lang = 'en';
    prompt.textContent = this.voice ? this.task.ask : this.evidence ? this.task.prompt : this.task.hint;
    if (!this.voice) this.querySelector('.lab-help').textContent = this.evidence ?
      '点选 ' + this.task.refs.length + ' 处直接证据。再点一次可取消。' : '还原短文里的空缺。可回到第一级重读。';
    this.scene.lines.forEach((line, index) => {
      const el = document.createElement(this.evidence ? 'button' : 'p');
      el.lang = 'en';
      el.className = 'strip';
      if (this.evidence) {
        el.dataset.lab = 'ref';
        el.dataset.index = index;
        el.setAttribute('aria-pressed', this.state.refs.has(index));
      }
      const num = document.createElement('span');
      num.textContent = index + 1;
      el.append(num, this.step === 1 && index === this.task.index ? line.replace(this.task.word,' ______ ') : line);
      this.querySelector('.strips').append(el);
    });
    if (this.response) this.response.value = this.state.draft;
    this.querySelector('[data-lab=check]').textContent = this.voice ? '对照我写的内容' : this.evidence ? '核对证据' : '核对单词';
    this.querySelector('[data-lab=next]').textContent = this.step === 4 ? '回到短文' : '下一步 · ' + this.labels[this.step + 1];
    if (this.state.done) this.check(false);
  }
  updateTabs() {
    this.querySelectorAll('nav button').forEach((el, i) => {
      el.textContent = (this.states[i].done ? (i < 3 ? '✓ ' : '已对照 ') : (i+1) + ' ') + this.labels[i];
    });
  }
  invalidate() {
    this.state.done = false;
    this.updateTabs();
    this.feedback.replaceChildren();
    this.feedback.className = 'lab-feedback';
    this.querySelectorAll('.strip').forEach(el => el.classList.remove('needed', 'extra'));
  }
  act(button) {
    const index = Number(button.dataset.index);
    switch (button.dataset.lab) {
      case 'ref':
        if (!this.state.refs.delete(index)) this.state.refs.add(index);
        button.setAttribute('aria-pressed', this.state.refs.has(index));
        this.invalidate();
        break;
      case 'to':
      case 'next':
        if (this.step === index) break;
        this.step = Number.isInteger(index) ? index : (this.step + 1) % 5;
        this.render();
        this.querySelector('.lab-prompt').focus({preventScroll: true});
        this.scrollIntoView({block: 'start'});
        break;
      case 'reveal': this.check(true, true); break;
      case 'check': this.check(); break;
    }
  }
  check(focus = true, reveal = false) {
    const task = this.task;
    const text = this.state.draft.trim();
    const add = (content, lang = 'zh-CN') => {
      const p = document.createElement('p');
      p.lang = lang;
      p.textContent = content;
      this.feedback.append(p);
    };
    this.feedback.replaceChildren();
    this.feedback.className = 'lab-feedback note';
    if (this.evidence) {
      const wanted = task.refs;
      const extra = [...this.state.refs].filter(i => !wanted.includes(i));
      const missed = wanted.filter(i => !this.state.refs.has(i));
      this.querySelectorAll('.strip').forEach((el, i) => {
        el.classList.toggle('needed', (reveal || !missed.length) && wanted.includes(i));
        el.classList.toggle('extra', extra.includes(i));
      });
      if (!extra.length && !missed.length) {
        if (!reveal) this.state.done = true;
        add('已找到完整证据。');
      } else {
        for (const i of extra) add('第 ' + (i+1) + ' 处讲的是“' + this.scene.topics[i] +
          '”，不足以直接回答这道题。再读 “' + this.scene.lines[i] + '”');
        if (missed.length) add('还缺 ' + missed.length + ' 处直接证据。请找“' +
          missed.map(i => this.scene.topics[i]).join('”和“') + '”。');
      }
      if (reveal || this.state.done) {
        add('证据在第 ' + wanted.map(i => i+1).join('、') + ' 处。' + task.why);
      }
    } else if (!text && !reveal) {
      add(this.voice ? '请写下你刚才的回答，或直接看参考，自行回听。' : '请先补上一个词。');
    } else if (!this.voice) {
      const value = text.normalize('NFKC').toLowerCase();
      const expected = task.word.toLowerCase();
      if (!reveal && value === expected) this.state.done = true;
      if (reveal || this.state.done) {
        add((this.state.done ? '还原成功。' : '参考原词 · ') + task.word +
          (this.state.done && task.word !== text ? '。再留意原句大小写。' : ''));
        add(this.scene.lines[task.index], 'en');
      } else {
        let i = 0;
        while (value[i] === expected[i] && i < expected.length) i++;
        add(task.hint);
        add(value.length !== expected.length ?
          '原词有 ' + expected.length + ' 个字母，你输入了 ' + value.length + ' 个字符。' :
          '第 ' + (i + 1) + ' 个字母与原词不同，请再核对。');
      }
    } else {
      if (text && !reveal) {
        const {found, missing} = EnglishWorkshop.compare(text, task.cues);
        if (found.length) add('写到了参考词语 · ' + found.join(' / '));
        if (missing.length) add('可对照这些表达 · ' + missing.join(' / '));
        add('只比对词语，未判断正误、否定、语序或发音。其他说法也可能合适。');
        for (const hint of EnglishRehearsal.grammar(text)) add(hint);
        add(EnglishWorkshop.checkDraft(text));
        this.state.done = /[a-z]/i.test(text);
      }
      add('本轮提示 · ' + task.hint);
      add('一种回答');
      add(task.example, 'en');
      add('回听时请留意意群、重音与词尾。单元发音提示 · ' + this.pronunciation);
    }
    this.updateTabs();
    if (focus) {
      this.feedback.focus({preventScroll:true});
      this.feedback.scrollIntoView({block:'nearest'});
    }
  }

}
customElements.define('english-workshop', EnglishWorkshop);

// Shared by lesson rehearsal and unit dialogue. Only one active capture per page.
class LocalRecorder extends HTMLElement {
  connectedCallback() {
    this.innerHTML = '<div class="recorder stack"><div class="row"><strong>本机回听 · 自选</strong><small>最多 30 秒</small></div>' +
        '<small>只说虚构信息。点击录音才会请求麦克风，录音仅在本页临时回放，不上传。切换级别、课程或切到后台会清除录音。</small>' +
        '<div class="tokens"><button data-lab="record">开始录音</button><button data-lab="stop" disabled>停止</button>' +
        '<button data-lab="discard" disabled>清除录音</button></div><small class="mic-note" role="status"></small>' +
        '<audio controls hidden controlslist="nodownload noplaybackrate" aria-label="回听自己刚才的回答"></audio></div>';
    this.serial = (this.serial || 0) + 1;
    this.onBackground = () => {
      if (document.hidden) this.discard('切到后台，录音已清除。');
    };
    this.onLeave = () => this.discard();
    this.onDialog = () => {
      if (this.pending || this.capture || this.url) this.discard('离开话轮，录音已清除。');
    };
    document.addEventListener('visibilitychange', this.onBackground);
    window.addEventListener('pagehide', this.onLeave);
    document.addEventListener('english-dialog', this.onDialog);
    this.micStatus(this.canRecord ? '也可跳过录音，直接试说和输入。' : '此处无法录音，可以直接试说和输入。');
    this.onclick = event => {
      const button = event.target.closest('button[data-lab]');
      if (!button || button.disabled || event.detail > 1) return;
      event.stopPropagation();
      switch (button.dataset.lab) {
        case 'record': this.start(); break;
        case 'stop': this.stop(); break;
        case 'discard': this.discard('本次录音已清除。'); break;
      }
    };
  }
  disconnectedCallback() {
    document.removeEventListener('visibilitychange', this.onBackground);
    window.removeEventListener('pagehide', this.onLeave);
    document.removeEventListener('english-dialog', this.onDialog);
    this.discard();
  }
  get canRecord() {
    return !!(window.isSecureContext && navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
  }
  micStatus(text) {
    const root = this.querySelector('.recorder');
    if (!root) return;
    root.querySelector('.mic-note').textContent = text;
    root.querySelector('[data-lab=record]').disabled = !this.canRecord || this.pending || !!this.capture;
    root.querySelector('[data-lab=stop]').disabled = this.capture?.state !== 'recording';
    root.querySelector('[data-lab=discard]').disabled = !(this.pending || this.capture || this.url);
  }
  silence() {
    clearInterval(this.timer);
    clearTimeout(this.limit);
    this.stream?.getTracks().forEach(track => track.stop());
    this.stream = null;
  }
  discard(message = '已清除录音。') {
    this.serial++;
    this.pending = false;
    if (this.capture) {
      this.capture.onstop = this.capture.ondataavailable = this.capture.onerror = null;
      if (this.capture.state === 'recording') this.capture.stop();
    }
    this.capture = null;
    this.silence();
    const audio = this.querySelector('audio');
    if (audio?.hasAttribute('src')) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      audio.hidden = true;
    }
    if (this.url) URL.revokeObjectURL(this.url);
    this.url = null;
    this.micStatus(message);
  }
  stop() {
    if (this.capture?.state !== 'recording') return;
    this.capture.stop();
    this.silence();
    this.micStatus('正在准备回听。');
  }
  async start() {
    if (!this.canRecord || this.pending || this.capture) return;
    document.dispatchEvent(new Event('english-dialog'));
    this.discard();
    const serial = this.serial;
    this.pending = true;
    this.micStatus('等待麦克风许可。可点清除录音取消。');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio:true});
      if (serial !== this.serial || !this.isConnected || document.hidden) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      this.stream = stream;
      this.pending = false;
      const parts = [];
      const rec = this.capture = new MediaRecorder(stream);
      rec.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
      rec.onerror = () => this.discard('未能录音，请直接试说或输入。');
      rec.onstop = () => {
        if (serial !== this.serial) return;
        this.capture = null;
        this.silence();
        if (!parts.length) return this.discard('没有录到可回放的内容。');
        const audio = this.querySelector('audio');
        this.url = URL.createObjectURL(new Blob(parts, {type: rec.mimeType || parts[0].type}));
        audio.onerror = () => {
          if (serial === this.serial) this.discard('浏览器无法回放本次录音。');
        };
        audio.src = this.url;
        audio.hidden = false;
        this.micStatus('录音已停止。可回听或清除，重新录制会替换本次内容。');
      };
      rec.start();
      const begin = performance.now();
      const tick = () => this.micStatus('正在录音 · ' + Math.floor((performance.now()-begin)/1000) + ' / 30 秒');
      tick();
      this.timer = setInterval(tick, 1000);
      this.limit = setTimeout(() => this.stop(), 30000);
    } catch {
      if (serial === this.serial) this.discard('未获取麦克风或浏览器不支持录音。请直接试说或输入。');
    }
  }
}
customElements.define('local-recorder', LocalRecorder);
