'use strict';
const assessmentData=typeof module!=='undefined'?require('./inquiries'):inquiries;
// In a place exercise, do not give away the city in the event name.
const placeClue={
  '7A02':'长江下游的早期稻作和干栏式住房','7A03':'大型水利工程与古城','7A08':'商代晚期甲骨卜辞',
  '7A19':'北魏孝文帝迁都','7A21':'山西的史前城址','7B06':'鉴真抵达日本都城',
  '7B10':'岳飞军在今河南取得大捷','8A01':'第一次鸦片战争后中英签约','8A02':'中英签约规定天津开埠',
  '8A03':'太平天国建都','8A05':'甲午中日战争后中日签约','8A15':'长征中纠正军事指挥错误的会议',
  '8A16':'张学良、杨虎城实行兵谏','8B04':'周恩来在亚非会议上提出求同存异',
  '8B06':'王进喜率队参加石油会战','8B10':'进一步开放14个沿海城市','8B13':'中国对一处特别行政区恢复行使主权',
  '8B14':'中国等六国宣布成立地区性合作组织','8B16':'第29届夏季奥运会开幕',
  '9A01':'安纳托利亚高原东丘聚落持续有人定居','9A02':'汉谟拉比在两河流域颁布法典',
  '9A05':'伯里克利时期民主政治达到高峰','9A07':'法兰克王国修道院庄园的财产与义务登记',
  '9A08':'教皇确认法国一所大学的自治权','9A11':'花拉子米研究代数','9A12':'印加人在安第斯山区修建石城',
  '9A21':'无产阶级建立公社政权','9A22':'狄盖特为《国际歌》谱曲后作品传唱',
  '9B08':'奥匈帝国皇储遇刺','9B09':'一战后战胜国与德国签约','9B10':'俄国十月革命武装起义胜利',
  '9B12':'甘地在印度海边抵制食盐专卖','9B14':'英法德意签署割让苏台德区的协定',
  '9B15':'中美英讨论战后归还台湾等问题','9B17':'欧洲六国签署建立欧洲经济共同体的条约','9B19':'亚非会议提出和平共处等原则'
};
// A place alone cannot distinguish the three meetings. All choices took place in Beijing.
const beijingMeetings={
  '8B03':['第一届全国人民代表大会第一次会议','哪场在北京召开的会议通过了这部宪法？','新中国第一部宪法规定，人民通过全国和地方各级人民代表大会行使国家权力。','1954年9月，一届全国人大一次会议通过了新中国第一部宪法。另两次是党的中央全会。'],
  '8B05':['中共八届九中全会','哪场在北京召开的会议批准了材料中的方针？','会议批准用调整、巩固、充实、提高的方针安排国民经济，强调加强农业生产。','1961年1月，中共八届九中全会批准八字方针。区分调整国民经济与后来转移工作重点的决策。'],
  '8B08':['中共十一届三中全会','这份公报对应北京的哪一次会议？','公报提出从1979年起把全党工作着重点转到社会主义现代化建设上来。','中共十一届三中全会在1978年12月作出决定。1979年指工作着重点开始转移的时间。']
};
function activities(l,course,seed=0,variation=0){
  const inquiry=assessmentData[l.id];
  const near=l.book.items.filter(x=>x!==l).sort((a,b)=>Math.abs(l.n-a.n)-Math.abs(l.n-b.n));
  const pre=course.get(l.pre), pair=pre||near[0];
  function choice(name,error,prompt,right,wrong,why,material='',multi=false) {
    const answers=Array.isArray(right)?right:[right];
    const distractors=[...new Set(wrong)].filter(x=>!answers.includes(x)).slice(0,multi?2:3);
    const options=[...answers,...distractors];
    let rand=(l.pos+1)*337+name.length*41+seed*13+prompt.length*11;
    for(let j=options.length-1;j>0;j--){
      rand=(rand*16807)%2147483647;
      const k=rand%(j+1);
      [options[j],options[k]]=[options[k],options[j]];
    }
    return {name,error,prompt,options,answers,why,material,multi};
  }
  // Exclude ambiguous broad/narrow date pairs in both directions.
  const overlap=[['7A04','7A08'],['7A19','7A20'],['7B10','7B11','7B12','7B13'],
    ['7B15','7B16','7B17','7B18','7B19','7B20','7B21'],['8A12','8A22'],['9A07','9A11']];
  const times=near.filter(x=>!overlap.some(group=>group.includes(l.id)&&group.includes(x.id)));
  const places=near.filter(x=>Math.hypot(x.lat-l.lat,x.lon-l.lon)>0.8);
  const clue=x=>placeClue[x.id]||x.event;
  const location=inquiry.role+' · '+l.place;
  const direct=l.source+' · '+l.material;
  const diagnostic=pre?choice('前置诊断','前置概念','复习《'+pre.title+'》。下列哪项判断有材料支持？',pre.claim,[pre.trap],pre.notes,pre.source+' · '+pre.material):
    choice('前置诊断','证据类型','要判断某处远古遗址是否有人类活动，优先查什么？','有明确出土层位的石器和人类化石',['后人绘制的远古生活场景','题材相近的神话故事'],'遗物出土地层和伴生关系能帮助判断年代与人类活动。');
  const relation=x=>x.source+' → '+x.claim;
  const misread=x=>x.source+' → '+x.trap;
  const other=near.find(x=>x!==pair);
  const compare='甲 · '+l.material+'\n乙 · '+other.material;
  const exam=choice('单元通关',inquiry.error,inquiry.prompt,inquiry.answer,inquiry.others,inquiry.why);
  const when=l.date+' · '+l.event+'。'+l.notes;
  const where=location+'。对应史事为“'+l.event+'”，地点须按图签用途理解。';
  const meeting=beijingMeetings[l.id];
  const world=l.id==='9B18';
  if(variation)return [diagnostic,
    world?choice('一级 · 跨国排序','跨国时序','对读本课和上一课，三张年表卡从早到晚怎样排列？',
      '乙 → 丙 → 甲',['丙 → 乙 → 甲','乙 → 甲 → 丙','甲 → 丙 → 乙'],
      '1978年中国开启改革开放新时期，1991年苏联解体，1993年欧洲联盟正式成立。1957年签署《罗马条约》是欧洲联合进程中更早的节点。',
      '甲 · 欧洲联盟正式成立\n乙 · 中国开启改革开放新时期\n丙 · 苏联解体'):
    choice('一级 · 看时辨事','年代混淆','展板只留下“'+l.date+'”。哪件事可补到这个时间标签下？',l.event,times.map(x=>x.event),when),
    meeting?choice('二级 · 同地辨会','会议与文件错配',meeting[1],
      meeting[0],Object.values(beijingMeetings).map(m=>m[0]),meeting[3],meeting[2]):
    choice('二级 · 读图签','地点用途','图上标为“'+location+'”。它应配哪张事件卡？',clue(l),places.map(clue),where),
    choice('三级 · 寻找线索','来源错配','下列哪段转述对应这份材料？',l.material,near.map(x=>x.material),direct,l.source),
    choice('四级 · 订正展签','结论越界','两份材料下，只有一张展签缺乏依据。应撤下哪张？',l.trap,[l.claim,other.claim],
      '甲能说明“'+l.claim+'”。乙能说明“'+other.claim+'”。被撤下的展签超出了这两份材料。',compare),
    choice('五级 · 反向取证','证据错配','要分别论证下面两项判断，应调取哪两份材料？',[l.source,other.source],
      near.filter(x=>x!==other).map(x=>x.source),relation(l)+'。'+relation(other)+'。','甲 · '+l.claim+'\n乙 · '+other.claim,true),
    exam];
  return [diagnostic,
    world?choice('一级 · 定时间','建立与解体','为苏联从成立到解体画一条时间线。起点是1922年，终点应标在哪一年？',
      '1991年',['1978年','1990年','1993年'],
      '1990年俄罗斯苏维埃联邦社会主义共和国发表国家主权宣言。到1991年12月，苏联才停止存在。1978年和1993年分别对应中国开启改革开放新时期与欧盟正式成立。'):
    choice('一级 · 定时间','年代混淆','给“'+l.event+'”选出相符的课内时间标签。',l.date,times.map(x=>x.date),when),
    choice('二级 · 找地点','空间错位','请在下列地点中找出本课标注的“'+inquiry.role+'”。',l.place,places.map(x=>x.place),where,l.date+' · '+clue(l)),
    choice('三级 · 辨材料','来源错配','为这段转述选择对应的材料。',l.source,near.map(x=>x.source),direct,l.material),
    choice('四级 · 判推论','结论越界','以下哪项结论得到这份材料的支持？',l.claim,[l.trap],direct+' 因此可支持“'+l.claim+'”。',direct),
    choice('五级 · 交叉核对','张冠李戴','选出两组都能成立的“材料 → 推论”。每份材料各选一项。',[relation(l),relation(pair)],[misread(l),misread(pair)],
      relation(l)+'。'+relation(pair)+'。','甲 · '+l.material+'\n乙 · '+pair.material,true),
    exam];
}
function correct(task,selected){
  return task.answers.length===new Set(selected).size && task.answers.every(a=>selected.includes(a));
}
if(typeof module!=='undefined')module.exports={activities,correct};
