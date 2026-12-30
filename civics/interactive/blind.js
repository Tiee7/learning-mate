'use strict';
(()=>{
  const {lessons}=window.CIVICS;
  const {sample,task,shuffle}=window.civicsPractice;
  const el=id=>document.getElementById(id);
  const panel=el('workspace');
  let pool=[],responses=[],picked=null;
  const numbered=n=>String(n).padStart(2,'0');
  el('scope').onchange=()=>{
    const scope=el('scope').value;
    el('count').innerHTML=scope==='project'?'<option value="3">3 题</option>':'<option value="5">5 题</option><option value="10">10 题</option>';
    el('scopeNote').textContent=scope==='九下'?'九下沿用 2018 年版，供过渡复习。新版目录未确认。':
      scope==='project'?'阅读角项目均为自编实践。':scope==='main'?'混合题不含九下旧版与自编实践。':'从所选册次无重复抽题。';
  };
  el('setup').onsubmit=e=>{
    e.preventDefault();
    pool=sample(lessons,el('scope').value,Number(el('count').value));
    show();
  };
  function header(progress,title,lead){
    el('progress').textContent=progress;
    el('title').textContent=title;
    el('lead').textContent=lead;
    el('title').focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  function show(){
    picked=null;
    const item=pool[responses.length];
    const q=task(item.x,2);
    header(`情境盲测 · ${numbered(responses.length+1)} / ${numbered(pool.length)}`,q.title,'选出更有依据的一项。');
    panel.innerHTML=`<div class="options">${item.order.map((id,i)=>
      `<button type="button" data-position="${i}" aria-pressed="false"><b>${'AB'[i]}</b><span>${q.options[id]}</span></button>`
    ).join('')}</div>
    <p class="sub">选好后，按把握程度提交这一题。</p>
    <div class="row">
      <button class="primary" data-sure="yes" disabled>有把握，提交</button>
      <button data-sure="no" disabled>拿不准，提交</button>
    </div>`;
  }
  function result(){
    const wrong=responses.filter(r=>r.answer!==0);
    const unsure=responses.filter(r=>!r.sure);
    const confident=wrong.filter(r=>r.sure);
    const review=responses.filter(r=>r.answer!==0||!r.sure);
    header('本轮完成 · 不计入章节通关',`答对 ${pool.length-wrong.length} / ${pool.length} 题`,
      `有把握却答错 ${confident.length} 题　·　拿不准 ${unsure.length} 题`);
    panel.innerHTML=`<h2>回看判断依据</h2>
      <p class="sub">优先核对有把握却答错的判断。点击标题可以展开解析。</p>
      <div class="row">${review.length?`<button class="primary" id="again">重做错题与疑问题（${review.length}）</button>`:''}
      <a href="blind.html">重新选题</a></div>
      ${responses.map(({x,answer,sure},i)=>{
        const q=task(x,2);
        return `<details ${answer||!sure?'open':''}>
          <summary>${numbered(i+1)} · ${answer?'答错':'答对'} · ${sure?'有把握':'拿不准'}　${q.title}</summary>
          ${answer?`<p class="warn">你的选择　${q.options[answer]}</p>`:''}
          <p class="feedback">参考判断　${q.options[0]}</p>
          <p>${q.why}。</p>
          <a href="index.html#${x.id}">${x.id} · ${x.n>147?'自编实践':x.n>=134?'九下旧版':x.book} · ${x.focus} →</a></details>`;
      }).join('')}`;
  }
  panel.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b||b.disabled)return;
    if(b.id==='again'){
      pool=shuffle(responses.filter(r=>r.answer!==0||!r.sure)).map(({x})=>({x,order:shuffle([0,1])}));
      responses=[];show();
    }else if(b.hasAttribute('data-position')){
      picked=Number(b.dataset.position);
      panel.querySelectorAll('[data-position]').forEach(other=>other.setAttribute('aria-pressed',String(other===b)));
      panel.querySelectorAll('[data-sure]').forEach(other=>other.disabled=false);
    }else if(b.hasAttribute('data-sure')&&picked!==null){
      const {x,order}=pool[responses.length];
      responses.push({x,answer:order[picked],sure:b.dataset.sure==='yes'});
      if(responses.length<pool.length)show();
      else result();
    }
  });
})();
