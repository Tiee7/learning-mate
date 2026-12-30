// An archive record is never a release or a promise of online playback.
const root='https://github.com/Tiee7/mrcloud/blob/'
export function archiveLink(f,path){
  if(!/^[0-9a-f]{40}$/.test(f.sha)||!path.startsWith(f.subject+'/')||path.includes('..')||!/^[\w./-]+$/.test(path))throw Error('归档地址无效')
  return root+f.sha+'/'+path
}
export function indexFilms(items,sources){
  const byId=new Map(),digests=new Set()
  for(const f of items){
    const s=sources.find(x=>x.id===f.subject)
    if(!s||!Number.isSafeInteger(f.bytes)||f.bytes<=0||!Number.isSafeInteger(f.durationMs)||f.durationMs<=0||
      !/^[0-9a-f]{64}$/.test(f.digest)||digests.has(f.digest)||!f.version)throw Error('成片证据异常')
    digests.add(f.digest)
    for(const path of [f.proof,f.source,...(f.file?[f.file]:[])])archiveLink(f,path)
    if(f.file&&!f.file.endsWith('.mp4'))throw Error('成片类型错误')
    if(f.scope==='section'){
      if(s.id!=='chemistry'||!['1.1','1.2'].includes(f.id)||!s.lessons.some(l=>l.context===f.id))throw Error('课题映射异常')
    }else if(f.scope!=='lesson'||!s.lessons.some(l=>l.id===f.id))throw Error('找不到对应课程')
    const key=f.subject+'/'+f.id
    if(byId.has(key))throw Error('成片重复计入')
    byId.set(key,f)
  }
  return byId
}
export function movie(byId,s,l){
  const f=byId.get(s.id+'/'+l.id)||(s.id==='chemistry'&&byId.get(s.id+'/'+l.context))
  if(f)return {f,text:f.scope==='section'?'课题相关片 · 未逐课匹配':f.file?'已归档 · 已验文件':'私有成片 · 仅核清单'}
  if(s.id==='geography'||s.id==='history'&&l.book==='七上')return {text:'旧素材待核 · 勿重配'}
  if(s.id==='physics'&&Number(l.id.slice(3))<=28||s.id==='chemistry')return {text:'待制作 · 已有原音须查重'}
  return {text:l.hold?'待制作 · 版本受限':'待制作 · 未核到本轮成片'}
}
