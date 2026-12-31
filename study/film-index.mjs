// An archive record is never a release or a promise of online playback.
const root='https://github.com/Tiee7/mrcloud/blob/'
export function archiveLink(f,path){
  if(!/^[0-9a-f]{40}$/.test(f.sha)||!path.startsWith(f.subject+'/')||path.includes('..')||!/^[\w./-]+$/.test(path))throw Error('归档地址无效')
  return root+f.sha+'/'+path
}
// Only explicit chemistry links qualify. CH10 shares a section with CH09 but A10 covers atomic structure.
const chem={
  '1.1':['A02','CH01','CH02'],
  '1.2':['A03','CH03'],
  '1.2-ops':['A04','CH04'],
  '2.1':['A05','CH05'],
  '2.2':['A06','CH06'],
  '2.3':['A07','CH07'],
  '3.1':['A09','CH08'],
  '3.2':['A10','CH09']
}
export function related(f,s){
  if(f.scope==='crosswalk'){
    const entry=s.legacyAudio?.find(x=>x.batch==='R01'&&f.id==='R01-'+x.slot.slice(-2))
    return entry?entry.ids.map(id=>s.lessons.find(l=>l.id===id)):[]
  }
  if(f.scope==='intro'||f.scope==='activity')return []
  if(f.scope==='lesson')return s.lessons.filter(l=>l.id===f.id)
  return s.lessons.filter(l=>chem[f.id]?.slice(1).includes(l.id))
}
export function indexFilms(items,sources){
  const byId=new Map(),digests=new Set()
  for(const f of items){
    const s=sources.find(x=>x.id===f.subject)
    if(!s||!Number.isSafeInteger(f.bytes)||f.bytes<=0||!Number.isSafeInteger(f.durationMs)||f.durationMs<=0||
      !/^[0-9a-f]{64}$/.test(f.digest)||digests.has(f.digest)||!f.version)throw Error('成片证据异常')
    digests.add(f.digest)
    for(const path of [f.proof,f.source,...(f.file?[f.file]:[])])archiveLink(f,path)
    if(f.file?!f.file.endsWith('.mp4')||!['hash','prior-decode'].includes(f.verification):f.verification!=='ledger')throw Error('成片类型错误')
    if(f.scope==='crosswalk'){
      const matches=related(f,s)
      if(s.id!=='geography'||!f.file||!f.title||!matches.length||matches.some(x=>!x)||
        matches.map(x=>x.id).join('、')!==f.reference?.split(' ')[0])throw Error('人教与湘教参照不一致')
    }else if(f.scope==='activity'){
      if(s.id!=='chemistry'||f.id!=='A08'||f.alias!=='A08'||!f.title)throw Error('实验活动归档异常')
    }else if(f.scope==='intro'){
      if(s.id!=='chemistry'||f.id!=='A01'||f.alias!=='A01')throw Error('绪论归档异常')
    }else if(f.scope==='section'){
      const links=chem[f.id],matches=related(f,s)
      if(s.id!=='chemistry'||!Array.isArray(links)||links[0]!==f.alias||matches.length!==links.length-1||
        matches.some(l=>l.context!==f.id.split('-')[0]))throw Error('课题映射异常')
    }else if(f.scope!=='lesson'||!s.lessons.some(l=>l.id===f.id))throw Error('找不到对应课程')
    const key=f.subject+'/'+f.id
    if(byId.has(key))throw Error('成片重复计入')
    byId.set(key,f)
  }
  return byId
}
export function mediaSearch(v){
  const f=v?.f
  return [v?.text,...(v?.refs||[]).flatMap(t=>[t.title,t.id,t.reference,t.version]),f?.id,f?.alias,f?.version,f?.file].filter(Boolean).join(' ')
}
export function movie(byId,s,l){
  const topic=s.id==='chemistry'&&Object.keys(chem).find(k=>chem[k].includes(l.id))
  const f=byId.get(s.id+'/'+l.id)||(topic&&byId.get(s.id+'/'+topic))
  if(f)return {f,state:f.scope==='section'?'section':f.file?'direct':'ledger',text:f.scope==='section'?'课题相关片 · 未逐课匹配':f.verification==='hash'?'已归档 · 已验文件摘要':f.file?'已归档 · 已验文件':'私有成片 · 仅核清单'}
  if(s.id==='geography'){
    const hits=s.legacyAudio.filter(t=>t.ids.includes(l.id))
    if(hits.length){
      const transfer=['G08','G10','G12'].includes(l.id)
      const slots=hits.map(t=>t.batch+' '+t.slot).join('、')
      const refs=hits.map(t=>byId.get('geography/'+t.batch+'-'+t.slot.slice(-2))).filter(f=>f?.scope==='crosswalk')
      if(refs.length)return {state:'reference',refs,text:'人教成片 '+slots+' · 湘教 '+l.id+(transfer?' 仅跨册主题参考':' 仅主题关联')+' · 不计逐课覆盖'}
      return {state:'legacy',text:'人教原音 '+slots+' · 湘教 '+l.id+(transfer?' 仅跨册主题参考':' 仅主题关联')+' · 不计成片，勿重配'}
    }
    return {state:'legacy',text:l.id.startsWith('EPG')?'旧片待核 · 勿重配':'未核到对应原音主讲段 · 补查旧素材，勿重配'}
  }
  if(s.id==='history'&&l.book==='七上')return {state:'legacy',text:'旧素材待核 · 勿重配'}
  if(s.id==='physics'&&Number(l.id.slice(3))<=28||s.id==='chemistry')return {state:'missing',text:'待制作 · 须先核既有原音'}
  return {state:'missing',text:l.hold?'待制作 · 版本受限':'待制作 · 未核到本轮成片'}
}
