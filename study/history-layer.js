// Loaded after the pinned exercises.js in the integrated reader and at build time.
// Keep the unchanged positions, original feedback and diagnostic generator intact.
function reviewedHistory(native){
  return function(l,course,seed=0,variation=0){
    const tasks=native(l,course,seed,variation)
    if(l.id!=='9B19')return tasks
    const a=['1990年','1955年','1960年','1999年']
    const b=['乙 → 甲 → 丙','甲 → 乙 → 丙','乙 → 丙 → 甲','丙 → 甲 → 乙']
    const options=variation?b:a
    const n=(seed+2+Number(variation))%4
    tasks[1]={...tasks[1],options:options.slice(n).concat(options.slice(0,n)),answers:[options[0]],
      ...(variation?{
        name:'一级 · 跨洲排序（集成审校）',error:'独立与主权时序',
        prompt:'把三张跨洲事件卡按发生先后排列，应选哪一项？',
        material:'甲 · 纳米比亚宣布独立\n乙 · 亚非会议在万隆召开\n丙 · 巴拿马接管运河管理权',
        why:'乙在1955年，甲在1990年，丙在1999年。运河条约的签署与实际交接相隔多年，不能用签约年替代交接年。'
      }:{
        name:'一级 · 年代辨析（集成审校）',error:'独立浪潮与单个国家',
        prompt:'纳米比亚宣布独立的年份是哪一年？',material:'',
        why:'1990年3月21日纳米比亚独立。1960年被称为非洲年，但非洲各国并非同年独立。1955年是万隆会议召开之年，1999年是巴拿马运河交接之年。'
      })}
    return tasks
  }
}
if(typeof activities==='function')activities=reviewedHistory(activities)
