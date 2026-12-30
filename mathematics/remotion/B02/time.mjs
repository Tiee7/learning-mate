import {fps,scenes} from './plan.mjs'
export const id=n=>'EPM'+String(n).padStart(3,'0')
export const size=d=>Math.ceil(d.duration*fps)
export const progress=v=>v<0?0:v>1?1:v*v*(3-2*v)
export const xpos=(v,origin,unit)=>origin+v*unit
export const tempY=c=>418-32*c
export const move=(a,b,p)=>a+p*(b-a)
export const route=(a,b,p)=>p<.5?move(0,a,2*p):move(a,a+b,2*p-1)
export const lift=p=>128*Math.sin(Math.PI*Math.min(.5,2*p,2-2*p))
export const order=(items,a,b)=>items.map((x,i)=>i===a?items[b]:i===b?items[a]:x)
export const sign=f=>f.includes(0)?0:f.filter(x=>x<0).length%2?-1:1
export function at({n,hold,end,rows,duration},frame){
  const t=frame/fps
  const [s,k,title,formula,seconds=0]=scenes[n].findLast(([a])=>a<=t+1e-8)
  const p=seconds?progress((t-s)/seconds):1
  const wait=t>=hold&&t<end?Math.min(n===6?3:5,Math.ceil((end-t)*10)/10):0
  const line=wait||t>=duration-.53?'':rows.findLast(([a])=>a<=t+1e-8)[1]
  return {n,k,title,formula,p,wait,line}
}
export function frames(data){
  const result=[]
  let prev=''
  for(let i=0;i<size(data);i++){
    const state=JSON.stringify(at(data,i))
    if(state!==prev)result.push(i)
    prev=state
  }
  return result
}
