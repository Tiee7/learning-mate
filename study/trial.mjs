// Only load the fixed same-origin course entries after installing the trial-only storage.
// A failed bootstrap must not fall through to a learner page.
import {trialSpace} from './state.mjs'
async function boot(){
  const course=new URLSearchParams(location.search).get('s')
  if(!['biology','chinese','civics','seminar','geography','chemistry','physics','mathematics','history','english'].includes(course))throw Error('试做入口无效')
  const url=new URL(course==='history'?'history.html':course==='seminar'?'../civics/seminar.html':'../'+course+'/index.html',location.href)
  const tab=trialSpace(sessionStorage)
  Object.defineProperty(window,'localStorage',{value:tab,configurable:false})
  if(window.localStorage!==tab)throw Error('试做隔离失败')
  const res=await fetch(url)
  if(!res.ok)throw Error('找不到学科入口')
  const page=new DOMParser().parseFromString(await res.text(),'text/html')
  const scripts=[...page.querySelectorAll('script')]
  for(const tag of scripts){
    if(!tag.hasAttribute('src'))throw Error('试做仅允许课程静态脚本')
    tag.remove()
  }
  const base=document.createElement('base')
  base.href=url.href;document.head.append(base)
  for(const tag of page.querySelectorAll('link[rel="stylesheet"]'))document.head.append(tag)
  document.body.replaceWith(page.body)
  // A fragment in the original document would otherwise navigate out of this wrapper.
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href]')
    if(!a)return
    e.preventDefault()
    const link=a.getAttribute('href')
    if(link.startsWith('#'))location.hash=link
  },true)
  for(const tag of scripts){
    const src=new URL(tag.getAttribute('src'),url)
    if(src.origin!==location.origin)throw Error('课程脚本来源无效')
    await new Promise((ok,fail)=>{
      const el=document.createElement('script')
      if(tag.type)el.type=tag.type
      el.onload=ok;el.onerror=()=>fail(Error('课程脚本未加载'))
      el.src=src.href;document.head.append(el)
    })
  }
}
boot().catch(err=>{document.body.textContent='教师试做未启用。'+err.message}).finally(()=>{
  document.documentElement.dataset.trial='ready'
  document.dispatchEvent(new Event('trialready'))
})
