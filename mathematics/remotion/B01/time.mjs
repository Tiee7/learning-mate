import {fps,scenes} from './plan.mjs'
export const size=t=>Math.ceil(t.duration*fps)
export const progress=u=>u<0?0:u>1?1:u*u*(3-2*u)
export const mapX=(x,unit=184,origin=800)=>origin+x*unit
export const levelAt=(k,v)=>({
  rise:-8+13*v,drop:5-13*v,level:-8+8*v,reset:4,shift:4-8*v
}[k]??-8)
// Hold at the origin for a readable beat, then show the other side and return.
export function crossPoint(p){
  const x=p<.30?2.5*(1-p/.30):p<.55?0:p<.82?-2.5*(p-.55)/.27:-2.5*(1-p)/.18
  return Math.round(x*10)/10 || 0
}
export const values=[-12/4,0.3,0/7,-5/2,8]
export const taskPoints=[-7/4,-5/2]
export const reflection=(x,v)=>[x*(1-v),-x*(1-v)]
export function at(data,frame){
  const {rows,n,hold,duration}=data,t=frame/fps
  const wait=t>=hold&&t<hold+5
  const before=t<hold?t:wait?hold:t-5
  const part=scenes[n].findLast(([a])=>a<=before+1e-7)
  const [start,k,title,formula,d=0]=part
  const p=d?progress((before-start)/d):1
  const line=t>=duration-.55?'':rows.findLast(([a])=>a<=t+1e-7)[1]
  const seconds=wait?Math.ceil((hold+5-t)*10-1e-6)/10:0
  if(p<1&&['rise','drop','level'].includes(k)){
    return {n,k,title:'水面移动，观察读数的变化',formula:'高于记正数　　低于记负数　　齐平记 0',p,seconds,line}
  }
  return {n,k,title,formula,p,seconds,line}
}
// Every changing frame is rendered. Only consecutive, identical holds reuse pixels.
export function frames(data) {
  const chosen=[]
  let prev=''
  for(let i=0;i<size(data);i++){
    const key=JSON.stringify(at(data,i))
    if(key!==prev)chosen.push(i)
    prev=key
  }
  return chosen
}
