/* Local, synchronous simulations. Only the lesson registry is public. */
(() => {
  'use strict';
  const green = '#007a58', dark = '#174535', muted = '#4d6a60', red = '#ae3d1e';
  const jade = '#c7e9d6', coral = '#fbd7bc', blue = '#246584', sky = '#d7eaf2';
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const many = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
  const line = (x, y, a, b, color = muted, w = 1.4, dash = '') =>
    `<line x1="${x}" y1="${y}" x2="${a}" y2="${b}" stroke="${color}" stroke-width="${w}" stroke-dasharray="${dash}" stroke-linecap="round"/>`;
  const circle = (x, y, r, fill, stroke = 'none', w = 1.5) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
  const box = (x, y, w, h, fill, r = 7, stroke = 'none') =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`;
  const path = (d, stroke = muted, w = 1.5, fill = 'none') =>
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const label = (x, y, value, color = dark, size = 13, weight = 600) =>
    `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-weight="${weight}" text-anchor="middle">${value}</text>`;
  const arrow = (x, y, a, b, color = green, w = 2) => {
    const deg = Math.atan2(b-y, a-x)*180/Math.PI;
    return line(x,y,a,b,color,w) + `<g transform="translate(${a} ${b}) rotate(${deg})">${path('M-6 -4 L0 0 L-6 4',color,w)}</g>`;
  };
  const button = (action, text, value = '', extra = '') =>
    `<button type="button" data-act="${action}" data-val="${value}" ${extra}>${text}</button>`;
  const group = (name, items) =>
    `<div class="blab-control" role="group" aria-label="${name}"><span>${name}</span><div class="blab-btns">${items}</div></div>`;
  const pick = (name, action, names) => group(name, names.map((n, i) =>
    button(action, n, i, 'aria-pressed="false"')).join(''));
  const slider = (name, action, max) =>
    `<label class="blab-slider"><span>${name}<output></output></span><input type="range" min="0" max="${max}" step="1" data-act="${action}"></label>`;
  // The controls stay mounted while the drawing changes, preserving focus and drag state.
  let serial = 0;
  function lab(id, number, title, desc, task, caveat, setup) {
    return {
      id, lesson: 'EPB' + String(number).padStart(3, '0'), title, desc,
      mount(element) {
        const uid = 'blab-' + (++serial);
        const root = document.createElement('section');
        root.className = 'blab';
        root.setAttribute('aria-label', title);
        const start = () => {
          const sim = setup(uid);
          root.innerHTML = `
            <div class="blab-top"><span class="blab-status">任务</span><span>${task}</span>
              ${button('reset','重置')}</div>
            <div class="blab-layout">
              <div class="blab-stage"><svg role="img" viewBox="0 0 300 174" xmlns="http://www.w3.org/2000/svg"></svg></div>
              <div class="blab-controls">${sim.ui}</div>
            </div>
            <div class="blab-result" role="status" aria-atomic="true"></div>
            <div class="blab-note">${caveat}</div>`;
          const svg = root.querySelector('svg');
          const result = root.querySelector('.blab-result');
          const status = root.querySelector('.blab-status');
          const update = () => {
            const { art, read, why, done, values = {}, disabled = [] } = sim.view();
            svg.innerHTML = art;
            svg.setAttribute('aria-label', title + '。' + read);
            result.innerHTML = `<strong>${read}</strong><span>${why}</span>`;
            root.classList.toggle('blab-ok', !!done);
            status.textContent = done ? '达成' : '任务';
            root.querySelectorAll('button[data-act]').forEach(el => {
              const a = el.dataset.act, i = Number(el.dataset.val);
              el.disabled = disabled.includes(a);
              if (el.hasAttribute('aria-pressed')) {
                const v = values[a];
                el.setAttribute('aria-pressed', String(Array.isArray(v) ? v.includes(i) : i === v));
              }
            });
            root.querySelectorAll('input').forEach(el => {
              const [n, unit] = values[el.dataset.act];
              el.value = n;
              el.setAttribute('aria-valuetext', unit);
              el.parentNode.querySelector('output').textContent = unit;
            });
          };
          root.onclick = ev => {
            const target = ev.target.closest('button[data-act]');
            if (!target || !root.contains(target) || target.disabled) return;
            if (target.dataset.act === 'reset') {
              start();
              root.querySelector('[data-act="reset"]').focus({preventScroll:true});
              return;
            }
            sim.change(target.dataset.act, Number(target.dataset.val));
            update();
          };
          root.oninput = ev => {
            if (ev.target.type !== 'range') return;
            sim.change(ev.target.dataset.act, Number(ev.target.value));
            update();
          };
          update();
        };
        start();
        element.replaceChildren(root);
      }
    };
  }

  const scope = lab('scope', 2, '玻片往哪儿推', '移动玻片，追踪同一个细胞核，再换高倍镜。',
    '让橙圈落在十字中心，再换到 40× 物镜。', '目镜固定为 10×。这里的视野直径来自示例标尺，细胞图只演示倒像和视野变化。',
    uid => {
      let x=36, y=-24, lens=0, moved=false;
      const arrows = '<div class="blab-pad">' +
        button('up', '↑', '', 'aria-label="上推玻片"') + button('left', '←', '', 'aria-label="左推玻片"') +
        button('down', '↓', '', 'aria-label="下推玻片"') + button('right', '→', '', 'aria-label="右推玻片"') + '</div>';
      return {
        ui: pick('选择物镜', 'lens', ['10×','40×']) + group('推动玻片', arrows),
        change(a,n) {
          if (a === 'lens') { lens=n; return; }
          const d = lens ? 3 : 12;
          const dx = a === 'right' ? -d : a === 'left' ? d : 0;
          const dy = a === 'down' ? -d : a === 'up' ? d : 0;
          // One short final movement centres an offset left by the higher magnification.
          const push = (v, delta) => v*(v+delta)<0 ? 0 : clamp(v+delta,-72,72);
          x = push(x,dx); y = push(y,dy); moved=true;
        },
        view() {
          const mag = lens ? 4 : 1, centered = x===0 && y===0, visible = Math.hypot(x,y)*mag<=70;
          const cells = many(19, j => many(11, i => {
            const xx = (i-5)*34+(j%2?0:12), yy = (j-9)*17;
            return box(xx-17,yy-8.5,34,17,(i+j)%3 ? '#e8f3ce' : '#dcebb9', 3, '#7e9e6c') +
              circle(xx, yy, 2.6, '#668859');
          }));
          const art = `<defs><clipPath id="${uid}"><circle cx="150" cy="86" r="72"/></clipPath></defs>
            <g clip-path="url(#${uid})"><g transform="translate(150 86) scale(${mag}) translate(${x} ${y})">${cells}</g>
            ${circle(150+x*mag,86+y*mag, mag*3.5+3,'none','#cb491b',2.8)}</g>` +
            circle(150,86,73,'none',dark,4) + line(138,86,162,86,dark,1.4) + line(150,74,150,98,dark,1.4) +
            label(36,81,'总放大',muted,12)+label(36,101,100*mag+'×',green,16) +
            label(264,81,'直径',muted,12)+label(264,101,(1.6/mag)+' mm',dark,13);
          const pos = (x>0 ? '右' : x<0 ? '左' : '')+(y<0 ? '上' : y>0 ? '下' : '');
          return {art, values:{lens}, done:centered && lens===1,
            read:centered ? '目标在正中央' : visible ? '目标在视野' + pos + '方' : '目标在视野外，偏' + pos,
            why:centered ? lens ? '物镜放大到原来的 4 倍，视野直径缩到原来的四分之一，中心的细胞核还在。' :
              '现在换高倍，看看还能看见多少相邻细胞。' :
              !visible && lens ? '高倍视野只保留原来中央的一小块。换回低倍找目标。' :
              moved ? '物像的移动方向和玻片相反。继续朝目标所在的方向推玻片。' :
              '先试着推一下玻片，对比橙圈移动的方向和手推动的方向。'};
        }
      };
    });

  const division = lab('division', 5, '染色体要数几次', '切换分裂阶段，对照着丝粒和 DNA 分子数。',
    '选 6 条染色体，依次看复制后、分离时和分裂完成后的计数。',
    '用短线代表染色体，圆点标出着丝粒。为便于计数，未画染色质的伸展过程。只统计染色体上的 DNA。',
    () => {
      let size=1, phase=0, step=0;
      const stages=['复制前','复制后','分离时','分裂后'];
      return {
        ui:pick('起始染色体数','size',['2 条','4 条','6 条']) + pick('观察阶段','phase',stages),
        change(a,n) {
          if(a==='size') { size=n; phase=step=0; }
          else { phase=n; if(n===step+1) step=n; }
        },
        view() {
          const count=2*(size+1), split=phase>=2, done=phase===3;
          const total=count*(phase===2?2:1), dna=count*(phase===1||phase===2?2:1);
          const glyphs = cx => many(count, i => {
            const x=cx+(i-(count-1)/2)*18, color = i%2===0?blue:red;
            return line(x-4,48,x+4,78,color,3.2) + (phase===1?line(x+4,48,x-4,78,color,3.2):'') +
              circle(x,63,3.4,dark,'white',1);
          });
          const art = box(11,14,278,98,'#f9fcf4',14,green) +
            (done?line(150,15,150,111,green,3):'') + (split ? glyphs(81)+glyphs(219) : glyphs(150)) +
            (phase===2 ? arrow(138,31,53,31)+arrow(162,31,247,31) : '') +
            (done ? label(81,36,'子细胞甲')+label(219,36,'子细胞乙') : label(150,99,'一个细胞',muted,12)) +
            label(76,137,'染色体',muted,12)+label(224,137,'DNA 分子',muted,12)+
            label(76,159,total+' 条',dark,18)+label(224,159,dna+' 个',dark,18);
          const notes=[
            '一个着丝粒对应一条染色体。先记下起点，再看 DNA 复制后哪项数字发生变化。',
            '每条染色体上的两条姐妹染色单体仍连在一起。DNA 数量加倍，染色体条数不变。',
            '着丝粒分开，姐妹染色单体成为独立的染色体。现在两组还在同一个细胞里。',
            '看分隔线两边，每个子细胞各拿到完整的一组，染色体数和复制前相同。'
          ];
          return {art, values:{size,phase}, done:step===3 && size===2 && done,
            read:stages[phase]+' · '+(done?'每个子细胞':'整个细胞')+'有 '+total+' 条染色体，'+dna+' 个 DNA 分子',why:notes[phase]};
        }
      };
    });

  const leaf = lab('leaf', 21, '一片叶的碳收支', '改变光照，找到光合作用恰好抵消呼吸作用的位置。',
    '先记录黑暗中的净读数，再把光调到二氧化碳净吸收为零。',
    '教学模型沿用课中的假设值，单位是每小时的相对份数。温度等条件固定，暂把呼吸速率看作常数。',
    () => {
      let light=8, darkSeen=false;
      return {
        ui:slider('相对光强','light',10) + group('快速对照',button('light','黑暗',0)+button('light','弱光',2)+button('light','强光',9)),
        change(a,n){ light=n; if(!n) darkSeen=true; },
        view(){
          const gross=Math.min(light,8), net=gross-3;
          const art=many(3,i=>{
            const v=[gross,-3,net][i], y=37+i*43, x=146;
            return label(39,y+4,['光合吸收','呼吸释放','净吸收'][i],dark,13) +
              box(85,y-11,192,22,'#e5eddf',4) + box(x+Math.min(0,v)*15,y-11,Math.abs(v)*15,22,v<0?red:green,4) +
              label(Math.abs(v)<=1?x+(v<0?-24:24):v>0?x+v*15-8:x+v*15+9,y+5,Math.abs(v),Math.abs(v)<=1?dark:'white',13,700);
          })+line(146,17,146,138,dark,1.3) + label(146,155,'0',muted,12) +
            label(99,155,'← 释放',red,12)+label(230,155,'吸收 →',green,12);
          return {art,values:{light:[light,String(light)]},done:darkSeen && net===0,
            read:'净吸收量 = '+gross+' − 3 = '+(net<0?'−'+Math.abs(net):net)+' 份/时',
            why:net===0 ? '光合吸收 3 份，呼吸释放 3 份。仪器测得零，两种过程都在进行。' :
              light===0?'黑暗中光合停止。净读数为负，说明叶片每小时向外释放 3 份二氧化碳。' :
              net<0?'光合作用只能用掉一部分呼吸放出的二氧化碳，剩余部分排到叶片外。' :
              '有光时叶片也呼吸。测到的是两种过程相抵后的净值。试试光强从 8 调到 10，模型里光合速率已经到达上限。'};
        }
      };
    });

  const breath = lab('breath',25,'气流在哪一刻停下','拖动一个呼吸周期，比较肺内气压与肺里的气体量。',
    '找出肺里气体量最大、气流恰好为零的时刻。',
    '曲线示意一次平静呼吸，压差取肺内气压减大气压。图中简化了胸廓和气道，未按真实尺寸、时间或压力绘制。',
    () => {
      let tick=5;
      const ticks=['呼气末','吸气前段','吸气中段','吸气后段','吸气末','呼气前段','呼气中段','呼气后段','呼气末'];
      const volume = u => (1-Math.cos(Math.PI*u/4))/2;
      const pressure = u => -Math.sin(Math.PI*u/4);
      return {
        ui: slider('周期位置','tick',8) + group('逐步观察', button('back','上一步')+button('next','下一步')),
        change(a,n) { tick=clamp(a==='tick'?n:tick+(a==='back'?-1:1),0,8); },
        view(){
          const v=volume(tick), p=tick%4 ? pressure(tick) : 0, y=98+32*v, x=138+18*tick;
          const lungs = [0,1].map(i =>
            `<g transform="translate(58 0) scale(${i?-1:1} 1)">` +
            path(`M -5 51 Q -30 30 -${35+v*10} ${y-15} Q -27 ${y-21} -6 ${y-15} Z`,red,1.6,coral) +
            line(0,48,-21,67,muted,4) + '</g>').join('');
          const wave = f => path(many(81,j => (j?' L':'M')+(138+1.8*j)+' '+f(j/10)),green,2.4);
          const art = box(5,33,106,114,'#eef1de',24) + lungs + line(58,17,58,49,muted,8) +
            path(`M12 139 Q58 ${2*y-139} 104 139`,green,3) +
            label(58,161,v===1?'膈顶最低':v===0?'膈顶最高':p<0?'膈顶下降':'膈顶上升',green,13) +
            (p?arrow(76,p<0?10:35,76,p<0?35:10,blue,2.6):line(70,23,82,23,blue,2.6)) +
            label(211,19,'肺内外压差',muted,12) + line(138,56,282,56,muted,1,'4 3') + label(128,60,'0',muted,12) +
            wave(t=>56-22*pressure(t)) + label(211,100,'肺内气体量',muted,12) +
            wave(t=>143-31*volume(t)) + line(x,27,x,150,blue,1.2,'4 3') +
            circle(x,56-22*p,4,red,'white')+circle(x,143-31*v,4,red,'white') +
            label(174,165,'吸气',blue,12)+label(246,165,'呼气',blue,12);
          return {art,values:{tick:[tick,ticks[tick]]},done:tick===4,disabled:tick===0?['back']:tick===8?['next']:[],
            read:ticks[tick]+' · '+(p===0?'内外气压相等，气流暂停':p<0?'肺内气压较低，空气流入':'肺内气压较高，空气流出'),
            why:tick===4?'肺已扩张到这一轮的最大体积。压差回到零，气流暂时停止，接下来才开始呼气。':
              p===0?'这个位置也没有气流，但肺内气体量处于这一轮的最低点，肺里仍留有气体。':
              p<0?'膈肌收缩，膈顶下降，胸廓扩大，肺随之扩张。观察曲线，气体量正在增加。':
              '膈肌舒张，膈顶回升，肺回缩。呼气过程中，压差为正，肺内气体量正在减少。'};
        }
      };
    });

  const circulation = lab('circulation',27,'跟着一枚红细胞走','沿小腿和肺部的血管走一圈，定位血液含氧量改变的地方。',
    '沿箭头走完一圈，找出含氧较少的动脉和含氧较多的静脉。',
    '选取小腿这一条路径，中间略去部分分支。两种颜色区分相对含氧量，人体内的血液都是红色。步数不代表时间。',
    () => {
      let step=0, preview=null;
      const stops=[
        ['左心室',110,18,'左心室收缩，血液经过动脉瓣流向主动脉。'],
        ['主动脉',110,52,'血液沿各级动脉到达小腿。动脉的名称看流向，血液从心脏往外走。'],
        ['小腿毛细血管',110,86,'氧从血液扩散到周围组织，血液接收组织产生的二氧化碳。'],
        ['下腔静脉',110,120,'小腿回流的血液沿各级静脉汇入下腔静脉，回到右心房。'],
        ['右心房',110,154,'体循环到这里结束。血液经过右侧房室瓣，流向右心室。'],
        ['右心室',190,154,'肺循环从这里开始。右心室收缩，将血液泵向肺动脉。'],
        ['肺动脉',190,120,'它把血送出心脏，所以叫动脉。血液还没经过肺部换气，含氧较少。'],
        ['肺部毛细血管',190,86,'氧从肺泡扩散到血液，二氧化碳从血液扩散到肺泡。'],
        ['肺静脉',190,52,'它把血送回心脏，所以叫静脉。血液刚在肺部得到氧，含氧较多。'],
        ['左心房',190,18,'肺循环到这里结束。经过左侧房室瓣，血液将回到左心室。']
      ];
      return {
        ui:group('推进路线',button('back','上一站')+button('next','下一站'))+
           group('对照，再点返回',button('jump','肺动脉',6,'aria-pressed="false"')+button('jump','肺静脉',8,'aria-pressed="false"')),
        change(a,n){
          if(a==='jump') preview=preview===n?null:n;
          else {
            preview=null;
            step=clamp(step+(a==='next'?1:-1),0,10);
          }
        },
        view(){
          const current=preview??(step%10);
          const color = i=>i<2||i>=7?red:blue;
          const art=stops.map((s,i)=>{
            const [_,x,y]=s, [,a,b]=stops[(i+1)%10],dx=Math.sign(a-x),dy=Math.sign(b-y);
            return arrow(x+dx*9,y+dy*9,a-dx*10,b-dy*10,color(i),2);
          }).join('')+stops.map(([name,x,y],i)=>{
            const chosen=i===current;
            return (chosen ? box(i<5?2:196,y-13,102,26,dark) : '') +
              label(i<5?52:247,y+5,name,chosen?'white':dark,13)+(chosen?circle(x,y,9,'white',dark,2):'')+
              (i===2||i===7 ? circle(x,y,6,green)+circle(x,y,2.6,'white'):circle(x,y,6,color(i)));
          }).join('')+label(150,69,'体  肺',muted,13)+label(150,91,'循  循',muted,13)+label(150,113,'环  环',muted,13);
          const [name,,,why]=stops[current];
          return {art, done:step===10,values:{jump:preview},disabled:preview!==null?['back','next']:step===0?['back']:step===10?['next']:[],
            read:(preview!==null?'对照':step+'/10')+' · '+name+' · '+(current===2?'含氧量下降':current===7?'含氧量升高':color(current)===red?'含氧较多':'含氧较少'),
            why:preview!==null?why+' 再点已选血管，返回刚才的位置。':step!==10?why:'一圈经过两次气体交换。肺动脉带着含氧较少的血，肺静脉带着含氧较多的血。'};
        }
      };
    });

  const peas = lab('peas',44,'两株高茎的后代','换亲本，读遗传方格，再用随机抽样比较理论值和观察值。',
    '让双亲都表现为高茎，后代有机会出现矮茎，再模拟至少 20 株。',
    '采用一对基因完全显性的豌豆模型。D 表示高茎显性基因，d 表示矮茎隐性基因。每次抽取相互独立，改亲本会清空样本。',
    () => {
      let a=0,b=1,total=0,short=0,last='';
      const types=['DD','Dd','dd'];
      const combine=(i,j)=>[types[a][i],types[b][j]].sort().join('');
      return {
        ui:pick('亲本甲','a',types)+pick('亲本乙','b',types)+group('随机抽取',button('roll','抽 1 株',1)+button('roll','抽 20 株',20)+button('roll','抽 100 株',100)),
        change(action,n) {
          if(action==='roll'){
            for(let k=0;k<n;k++){
              last=combine(Math.floor(Math.random()*2),Math.floor(Math.random()*2));
              if(last==='dd') short++;
              total++;
            }
          } else if((action==='a'?a:b)!==n) {
            if(action==='a') a=n; else b=n;
            total=short=0;last='';
          }
        },
        view(){
          const cells=[combine(0,0),combine(0,1),combine(1,0),combine(1,1)];
          const chance=cells.filter(c=>c==='dd').length*25;
          const sample=total?short/total*100:0;
          const art=label(83,20,'乙的配子',muted,12) + label(18,38,'甲',muted,12) +
            many(2,i=>label(60+i*50,39,types[b][i],dark,16)+label(18,73+52*i,types[a][i],dark,16)) +
            cells.map((v,i)=>{
              const x=60+50*(i%2),y=67+52*Math.floor(i/2),lo=v==='dd';
              return box(x-23,y-23,46,47,lo?coral:jade,7) + label(x,y-2,v,lo?red:dark,17) + label(x,y+15,lo?'矮茎':'高茎',lo?red:green,12);
            }).join('') +
            label(83,161,'四格等概率',muted,12) +
            [chance,sample].map((val,i)=>label(221,26+60*i,i?'样本中矮茎占比':'理论矮茎概率',muted,13)+
              box(164,37+60*i,114,12,'#e3e9de',6)+box(164,37+60*i,val*1.14,12,'#dc5c30',6)+
              label(221,67+60*i,i&&!total?'未抽取':Number(val.toFixed(1))+'%',red,16)).join('')+
            label(221,156,last?'最近一株 '+last:'还没有样本',muted,12);
          return {art,values:{a,b},done:a===1 && b===1 && total>=20,
            read:'理论矮茎概率 '+chance+'% · 抽取 '+total+' 株，矮茎 '+short+' 株',
            why:chance===0?'至少有一株亲本只能提供 D，后代拿不到两个 d。试着让双亲都能提供 d。':
              chance===25?'两个 Dd 亲本都长高茎，各有一半机会传出 d。下一株仍有四分之一机会是矮茎，样本比例会波动。':
              '只要亲本是 dd，它本身就表现为矮茎。试着同时满足“双亲高茎”和“后代可能矮茎”。'};
        }
      };
    });


  const selection = lab('selection',48,'树皮换色之后','改变树皮背景和捕食压力，追踪两种体色所占的比例。',
    '先让深色比例超过一半，再换背景，让它降到一半以下。',
    '假设体色直接遗传，幸存者留下同样多的后代。图上每只代表约 5%，按比例四舍五入。存活率为教学假设，不是野外统计。',
    () => {
      let bg=1, bird=1, above=false;
      const series=[0.5];
      const rates=()=>bird ? (bg?[0.4,0.8]:[0.8,0.4]) : [0.8,0.8];
      return {
        ui:pick('树皮背景','bg',['浅色','深色']) + pick('鸟类捕食','bird',['关闭','开启']) +
          group('繁殖一轮',button('step','下一代')),
        change(a,n){
          if(a==='bg') bg=n;
          if(a==='bird') bird=n;
          if(a!=='step'||series.length>10) return;
          const p=series[series.length-1], [l,d]=rates();
          const next=p*d/(p*d+(1-p)*l);
          if(next>0.500001) above=true;
          series.push(next);
        },
        view(){
          const p=series[series.length-1], [l,d]=rates();
          const art=box(8,12,132,127,bg?'#66513f':'#ebdbbb',9) +
            many(11,i=>path(`M${13+i*12} 17 q 8 31 1 59 t 0 58`,bg?'#745f48':'#decaa7',2))+
            many(20,i=>{
              const x=25+i%4*32, y=27+Math.floor(i/4)*24;
              const fill=(i*13)%20<Math.round(20*p)?'#332823':'#fff6e6';
              return `<g transform="translate(${x} ${y}) rotate(${(i*47)%41-20})">`+
                path('M0 0 Q-11 -11 -11 -3 L-7 6 L0 1 L7 6 L11 -3 Q11 -11 0 0 Z',fill,1,fill)+
                line(0,-5,0,6,fill,2)+line(-3,-8,0,-3,fill,1)+line(3,-8,0,-3,fill,1)+'</g>';
            }) + label(74,159,bg?'深色树皮':'浅色树皮',dark,13) +
            label(223,23,'深色个体占比',muted,13) + label(222,48,(p*100).toFixed(1)+'%',green,20) +
            box(171,61,116,78,'white',4) + line(171,100,287,100,muted,1,'3 3') + label(154,104,'½',muted,14) +
            path(series.map((v,i)=>(i?'L':'M')+(171+i*11.6)+' '+(139-78*v)).join(' '),green,2.5)+
            series.map((v,i)=>circle(171+i*11.6,139-78*v,3,i===series.length-1?red:green)).join('') +
            label(222,159,'第 '+(series.length-1)+' 代 / 共 10 代',muted,12);
          return {art,values:{bg,bird},disabled:series.length>10?['step']:[],done:above&&p<0.499999,
            read:'第 '+(series.length-1)+' 代 · 深色占 '+(p*100).toFixed(1)+'% · '+(bg?'深色':'浅色')+'树皮',
            why:series.length>10?'已记录十代。重置并关闭捕食，比较两次实验中曲线的变化。':
              !bird?'两种体色的存活率都是 80%。再推进一代，看看只换背景会不会改变比例。':
              '浅色存活率 '+l*100+'%，深色 '+d*100+'%。换树皮时虫子不会跟着变色。幸存者中深色所占的比例决定了下一代的起点。'};
        }
      };
    });

  const web = lab('web',50,'食物网里的另一条路','移除不同生物，检查还剩几条通往小鸟的能量传递路径。',
    '移除一种，给小鸟留一条路。再移除一种，切断两条路。重按可恢复。',
    '只画出有取食证据的两条食物链，箭头由食物指向取食者。模型只查路径，不预测真实种群数量。分解者另参与物质循环。',
    () => {
      const names=['蚜虫','瓢虫','蝗虫'];
      let removed=[];
      return {
        ui:pick('点选移除','omit',names),
        change(a,n) {
          removed=removed.includes(n)?removed.filter(i=>i!==n):[...removed,n];
        },
        view(){
          const up=!removed.includes(0)&&!removed.includes(1), down=!removed.includes(2), count=Number(up)+Number(down);
          const nodes = [[108,37,'蚜虫'],[195,37,'瓢虫'],[151,135,'蝗虫'],[34,86,'草'],[266,86,'小鸟']];
          const routes=[[3,0],[0,1],[1,4],[3,2],[2,4]];
          const art=routes.map(([s,t],i)=>{
            const [x,y]=nodes[s], [a,b]=nodes[t];
            const d=Math.hypot(a-x,b-y), dx=(a-x)/d*31, dy=(b-y)/d*31;
            return removed.includes(s)||removed.includes(t) ?
              line(x+dx,y+dy,a-dx,b-dy,'#b5c2b8',1.5,'3 4') :
              arrow(x+dx,y+dy,a-dx,b-dy,(i<3?up:down)?green:muted,2.4);
          }).join('')+
            nodes.map(([x,y,str],i)=>{
              const off=removed.includes(i);
              const linked=i===3 || (i===4?count:i===2?down:up);
              return circle(x,y,27,off?'#eeeae3':linked?jade:'#fff',off?'#ae8e7a':linked?green:muted) +
                label(x,y+4,str,off?'#765848':dark,14)+
                (off?line(x-18,y-18,x+18,y+18,red,2.4):'');
            }).join('') +
            label(151,92,count+' 条通路',count?dark:red,15);
          return {art, values:{omit:removed}, done:count===0 && removed.length===2,
            read:'草到小鸟 · 还剩 '+count+' 条完整食物链',
            why:count===2?'上方经过蚜虫和瓢虫，下方经过蝗虫。试着从任意一路移除一种生物。':
              count===1 ? (up?'小鸟还可通过瓢虫获得草固定的部分能量。':'下方的草 → 蝗虫 → 小鸟仍连通。再删除上方的生物也不会切断下方路径。'):
              '图中的两条路径都断开了。野外还要调查小鸟能否转食其他食物，才能进一步判断影响。'};
        }
      };
    });

  window.bioLabs = [scope,division,leaf,breath,circulation,peas,selection,web];
})();
