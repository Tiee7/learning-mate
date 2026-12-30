import {checkQuantity} from './applied.js';
import {scenarios,initial,validate} from './transfer.js';
import {link} from './training.js';
import {lessons} from './course.js';

const el=(host,selector)=>host.querySelector(selector);
const label=['辨认条件','提取数据','联合计算','辨析观点','对照设计'];
function entry(q){
  if(q.type==='choice'){
    const options=q.options.slice();
    for(let i=2;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [options[i],options[j]]=[options[j],options[i]];
    }
    return options.map(([text])=>`<button class="work-option" data-choice="${q.options.findIndex(o=>o[0]===text)}">${text}</button>`).join('');
  }
  if(q.type==='design') return '<button class="work-send" data-check>核验两次方案</button>';
  return `<form>
    <div class="work-row">
      <input type="text" autocomplete="off" inputmode="decimal" aria-label="数值" maxlength="22" placeholder="输入数值">
      <select aria-label="单位">${q.units.map(([name],i)=>`<option value="${i}">${name}</option>`).join('')}</select>
      <button type="submit" class="work-send">核对</button>
    </div>
    <div class="work-format" aria-live="polite"></div>
  </form>`;
}

export function mountChallenge(host,q,state,checked,design) {
  host.tabIndex=-1;
  host.dataset.work=q.key;
  const done=state.answers[q.key];
  host.innerHTML=`<div class="q-tag">${q.level?'第 '+q.level+' 级 · '+label[q.level-1]:'情境计算 · '+q.key}
    <b>${done?.correct?'已答对':done?'待订正':''}</b></div>
    <h3>${q.question}</h3>${entry(q)}
    <div class="work-reply" role="status"></div>`;
  function respond({ok,message,gradable=true,tag}){
    const output=el(host,'.work-reply');
    output.textContent=(ok?'正确。':gradable?'再试一次。':'')+message;
    output.dataset.state=ok?'good':'retry';
    output.dataset.tag=tag||'';
    if(!gradable) return;
    el(host,'.q-tag b').textContent=ok?'已答对':'待订正';
    checked(q,ok);
  }
  if(q.type==='choice') {
    host.querySelectorAll('[data-choice]').forEach(button=>button.onclick=()=>{
      const i=Number(button.dataset.choice);
      host.querySelectorAll('[data-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      respond({ok:i===0,message:q.options[i][1]||q.proof});
    });
  } else if(q.type==='quantity'){
    const input=el(host,'input'),select=el(host,'select');
    function update(){
      const digits=q.units[select.selectedIndex][2];
      el(host,'.work-format').textContent=digits===undefined?'请检查所选单位是否适用。':
        (digits?'保留 '+digits+' 位小数':'舍入到整数')+'，只填数值。';
      el(host,'.work-reply').textContent='';
    }
    select.onchange=update;
    update();
    el(host,'form').onsubmit=e=>{
      e.preventDefault();
      respond(checkQuantity(q,input.value,select.selectedIndex));
    };
  } else {
    el(host,'[data-check]').onclick=()=>{
      const error=design();
      respond({ok:!error,message:error||q.proof});
    };
  }
}

const fmt=n=>String(Number(n.toFixed(2)));
// All breakpoints in the three piecewise linear functions are integer hours or seconds.
export function chart({axis,measure,xMax,yMax,at,y,target}){
  const X=x=>48+268*x/xMax,Y=v=>161-113*v/yMax;
  const points=Array.from({length:xMax+1},(_,t)=>X(t)+','+Y(y(t))).join(' ');
  const desc=axis+' '+at+'，'+measure+' '+fmt(y(at))+'，橙色虚线 '+fmt(target);
  return `<svg viewBox="0 0 336 213" role="img" aria-label="${desc}">
    <text x="8" y="19">${measure}</text>
    <text x="326" y="19" text-anchor="end" fill="#9c421b">目标线 ${fmt(target)}</text>
    ${[0,.5,1].map(f=>`<line x1="48" y1="${Y(yMax*f)}" x2="316" y2="${Y(yMax*f)}" stroke="#c7d9da"/>
      <text x="41" y="${Y(yMax*f)+5}" text-anchor="end">${fmt(yMax*f)}</text>
      <text x="${X(f*xMax)}" y="180" text-anchor="middle">${xMax*f}</text>`).join('')}
    <path d="M48 48V161H316" fill="none" stroke="#476574"/>
    <polyline points="${points}" fill="none" stroke="#006c66" stroke-width="2.8"/>
    <path d="M48 ${Y(target)}H316" fill="none" stroke="#ba5221" stroke-width="2" stroke-dasharray="5 4"/>
    <path d="M${X(at)} 161V${Y(y(at))}" stroke="#337486" stroke-dasharray="3 3"/>
    <circle cx="${X(at)}" cy="${Y(y(at))}" r="5" stroke="#fff" stroke-width="2" fill="#0a4053"/>
    <text x="182" y="204" text-anchor="middle">${axis}</text></svg>`;
}
function controls(project){
  return project.controls.map(c=>`<label>${c.title}${c.values?
    `<select name="${c.key}">${c.values.map((s,i)=>`<option value="${i}">${s}</option>`).join('')}</select>`:
    `<output></output><input name="${c.key}" type="range" min="${c.min}" max="${c.max}" step="${c.step}">`}</label>`).join('');
}
export function mountScenario(host,p,state,checked) {
  const current=initial(p);
  let before=null,timer=null;
  host.innerHTML=`
    <div class="line"><a href="${link(p.source)}">← 回到课内实验</a><span>九年级综合迁移</span><b id="work-score"></b></div>
    <h1>${p.title}</h1>
    <nav class="modes work-nav" aria-label="综合实验">${scenarios.map(s=>`<a href="${link(s.source,s.key)}" ${s===p?'aria-current="page"':''}>${s.name}</a>`).join('')}</nav>
    <section class="paper work-brief"><h2>任务条件</h2><p>${p.background}</p>
      <p>${p.boundary}</p>
      <nav><button data-jump="work-steps">开始作答 ↓</button><button data-jump="work-desk">进入模拟台 ↓</button></nav>
    </section>
    <div class="work-area">
      <div class="paper" id="work-steps" tabindex="-1">
        <h2>从数据到判断</h2><p>前四级使用题设数据，调节模拟台不改变题意。计算题按所选单位在最后一步四舍五入，保留位数按练习约定。</p>
        ${p.tasks.slice(0,4).map(()=>'<section class="work-step"></section>').join('')}
        <button data-jump="work-desk">到模拟台完成第五级 →</button>
      </div>
      <section class="paper" id="work-desk" tabindex="-1">
        <h2>模拟台</h2><p>曲线按题设模型计算。播放仅演示变化，横轴显示模拟时间。</p>
        <div class="work-instruments">${controls(p)}</div>
        <div class="work-tools"><button data-play>播放</button><button data-step>下一步</button><button data-log>记录</button><button data-reset>重置</button></div>
        <div class="work-stats"></div>
        <div class="work-plot"></div>
        <div class="work-warning"></div>
        <div class="work-log" role="status"></div>
        <div class="work-design"></div>
        <button data-jump="work-steps">回到前四级 ↑</button>
      </section>
    </div>
    <nav class="work-links">相关实验　${p.links.map(i=>`<a href="${link(i)}">${lessons[i-1].title}</a>`).join('')}</nav>`;
  const get=s=>el(host,s);
  function updateScore(){
    get('#work-score').textContent='已通过 '+p.tasks.filter(q=>state.answers[q.key]?.correct).length+'/5';
  }
  function record(q,ok){checked(q,ok);updateScore();}
  function paint(){
    const m=p.read(validate(p,current));
    for (const c of p.controls){
      const control=get('[name="'+c.key+'"]');
      control.value=current[c.key];
      if(!c.values) el(control.parentNode,'output').textContent=current[c.key]+' '+c.unit;
    }
    get('.work-stats').innerHTML=m.stats.map(([name,val])=>`<span>${name}<b>${val}</b></span>`).join('');
    get('.work-plot').innerHTML=chart(m.chart);
    get('.work-warning').textContent=m.warning||'';
    get('.work-design .work-reply').textContent='';
    get('[data-step]').disabled=current.time===time.max;
  }
  function stop(){
    clearInterval(timer);timer=null;
    get('[data-play]').textContent='播放';
  }
  const time=p.controls.find(c=>c.key==='time');
  function step(){
    current.time=Math.min(time.max,current.time+time.step);
    paint();
    if(current.time===time.max) stop();
  }
  get('[data-play]').onclick=()=>{
    if(timer!==null) return stop();
    if(current.time===time.max) {current.time=0;paint();}
    get('[data-play]').textContent='暂停';
    timer=setInterval(step,Math.max(60,Math.round(5000*time.step/time.max)));
  };
  get('[data-step]').onclick=()=>{stop();step();};
  get('[data-log]').onclick=()=>{
    stop();
    before={...current};
    const m=p.read(before);
    get('.work-log').textContent='已记录　'+m.record+'。'+m.stats.map(row=>row.join(' ')).join('，');
    get('.work-design .work-reply').textContent='';
  };
  get('[data-reset]').onclick=()=>{
    stop();before=null;Object.assign(current,initial(p));
    get('.work-log').textContent='记录将保留一组基线数据，再次记录会替换基线。';
    paint();
  };
  for(const c of p.controls) {
    const control=get('[name="'+c.key+'"]');
    control.oninput=()=>{stop();current[c.key]=Number(control.value);paint();};
  }
  host.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>{
    const target=get('#'+b.dataset.jump);
    target.focus({preventScroll:true});target.scrollIntoView();
  });
  host.querySelectorAll('.work-step').forEach((box,i)=>mountChallenge(box,p.tasks[i],state,record));
  mountChallenge(get('.work-design'),p.tasks[4],state,record,()=>{stop();return p.solve(before,current);});
  updateScore();
  get('[data-reset]').click();
  return stop;
}
