import {fps,scenes} from './plan.mjs'
export const id=n=>'EPM'+String(n).padStart(3,'0')
export const size=d=>Math.ceil(d.duration*fps)
export const ease=x=>x<0?0:x>1?1:x*x*(3-2*x)
export const lerp=(u,v,t)=>u+(v-u)*t
export const fee=n=>Number.isInteger(n)&&n>0?8+3*(n-1):null
export const sticks=n=>({need:4+3*(n-1),saved:n-1,top:n,bottom:n,vertical:n+1})
export const substitute=a=>3*a*a-a
export const degree=powers=>powers.reduce((x,y)=>x+y,0)
export const polynomial=terms=>Math.max(...terms.map(degree))
export const merge=(n,p)=>Array.from({length:n},(_,i)=>{
  const gap=(1-ease(p))*80
  return 800-(156*n+gap*(n-1))/2+(156+gap)*i
})
export function at({n,hold,end,rows,duration},frame){
  const t=frame/fps
  const [s,k,title,formula,seconds=0]=scenes[n].findLast(([a])=>a<=t+1e-8)
  const p=seconds?Math.max(0,Math.min(1,(t-s)/seconds)):1
  const wait=t>=hold&&t<end?Math.min(n>=19?3:5,Math.ceil((end-t)*10)/10):0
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
