// All timing is measured on the cut PCM, before AAC encoding.
export const rate=15;
export const changing=['gas','head','heat'];
export function parameters(kind,elapsed){
  const step=(n,time)=>Math.floor(Math.max(0,Math.min(1,elapsed/time))*n);
  switch(kind){
    case 'gas':return [7,2*step(40,8)];
    case 'head':return [8,100-step(8,8)];
    case 'heat':return [9,300+5*step(12,9)];
    case 'charcoal':return [6,0];
    case 'sulfur':return [6,1];
    case 'iron':return [6,2];
    case 'he':return [10,0];
    case 'h':return [10,1];
    case 'na':return [10,3];
    case 'compare':return [6,null];
    case 'separate':return [7,null];
  }
}
export function keyframes(p,c){
  const list=new Set([0]),n=Math.ceil((c.duration+.44)*rate);
  const mark=(t,extra=0)=>{
    const f=Math.ceil(t*rate);
    for(let i=Math.max(0,f-1);i<=Math.min(n-1,f+extra);i++)list.add(i);
  };
  for(const [t] of c.caps)mark(t);
  for(const t of p.focus)mark(t);
  const [from,to]=c.gap;
  mark(from,Math.ceil((to-from)*rate)+1);
  for(const [t,kind,,, ...rows] of p.cards){
    mark(t,7);
    for(const [at] of rows)mark(at,4);
    if(changing.includes(kind)){
      for(let i=Math.ceil(t*rate);i<Math.min(n,(t+11)*rate);i++){
        if(parameters(kind,i/rate-t)[1]!==parameters(kind,(i-1)/rate-t)[1])list.add(i);
      }
    }
  }
  return [...list].sort((a,b)=>a-b);
}
