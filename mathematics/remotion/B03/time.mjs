import {fps,scenes} from './plan.mjs'
export const id=n=>'EPM'+String(n).padStart(3,'0')
export const size=d=>Math.ceil(d.duration*fps)
export const ease=x=>x<0?0:x>1?1:x*x*(3-2*x)
export const lerp=(u,v,t)=>u+(v-u)*t
export const quotient=(a,b)=>b===0?null:a*(1/b)
export const power=(n,group)=>group?(-n)**2:-(n**2)
export const place=(s,p)=>{
  const distance=(s.length-1)*p
  const passed=Math.floor(distance+1e-9)
  return {x:800+146*(s.length/2-distance),passed,arc:Math.sin(Math.PI*(distance-passed))}
}
export const coordinate=x=>800+1080*(x-4)
export const units=n=>[Math.floor(n/16),Math.floor(n%16/4),n%4]
export const carry=hundredths=>Math.floor((hundredths+5)/10)
export function at({n,hold,end,rows,duration},frame){
  const t=frame/fps
  const [s,k,title,formula,seconds=0]=scenes[n].findLast(([a])=>a<=t+1e-8)
  const p=seconds?Math.max(0,Math.min(1,(t-s)/seconds)):1
  const wait=t>=hold&&t<end?Math.min(n===14?3:5,Math.ceil((end-t)*10)/10):0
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
