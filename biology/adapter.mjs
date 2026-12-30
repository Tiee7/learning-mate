import './data.js'
import {readFileSync} from 'node:fs'
export function sources(){
  return BioData.files.map(file=>{
    const source=readFileSync(new URL(file,import.meta.url),'utf8')
    return file.endsWith('.json')?JSON.parse(source):source
  })
}
export function load(){return BioData.parse(sources())}
export function makeSubject(sha){
  const {lessons,groups,tasks}=load()
  const overview=lessons.map(({id,title,book,ch,requires,points})=>({
    id,title,book,unit:'@ch'+ch,requires,route:id,kind:'lesson',hold:'',
    hook:tasks.find(t=>t.owner===id).prompt,
    context:points.map(p=>p.id+' '+p.name+' '+p.ref).join(' '),
    note:'学习分册与教材节次暂配，详见版本说明。'
  }))
  return {v:1,id:'biology',name:'生物',sha,storage:'learning-mate.biology.v1',source:'SOURCES.md',
    groups,lessons:overview,tasks:tasks.map(({key,owner,kind,prompt,level,back})=>({key,owner,kind,prompt,level,context:lessons.find(l=>l.id===back).chapter}))}
}
