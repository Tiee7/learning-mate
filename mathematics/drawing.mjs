// All diagrams represent mathematical constructions or plotted data.
export const ink='#204454', green='#007f70', orange='#be4c26', pale='#c4d8d6'
export const f=x=>Number(x.toFixed(3)).toString().replace('-','−')
export const line=(x,y,u,v,c=ink,dash='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke="'+c+'" stroke-dasharray="'+dash+'" stroke-width="2"/>'
export const label=(x,y,s,c=ink)=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" text-anchor="middle">'+s+'</text>'
export const circle=(x,y,r,c=green,fill='none')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+c+'" stroke-width="2"/>'
export const dot=(x,y,c=green)=>circle(x,y,6,c,c)
export const poly=(points,c=green)=>'<polygon points="'+points+'" stroke="'+c+'" stroke-width="2.5" fill="'+c+'" fill-opacity=".09"/>'
export const rect=(x,y,w,h,c=green)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" fill-opacity=".12" stroke="'+c+'" stroke-width="2"/>'
export const formula=(top,bottom)=>label(220,103,top,green)+label(220,151,bottom,ink)
export const deg=a=>a*Math.PI/180
export const range=(n,cb)=>Array.from({length:n},(_,i)=>cb(i)).join('')
export const axisX=x=>220+40*x
export const axis=()=>line(10,123,430,123)+line(430,123,421,118)+line(430,123,421,128)+
  range(41,i=>line(20+10*i,123,20+10*i,i%4?118:111,i%4?pale:ink))+
  range(11,i=>label(20+i*40,152,f(i-5)))
export const baseGrid=()=>range(21,i=>line(i*22,0,i*22,242,pale))+
  range(11,i=>line(0,11+22*i,440,11+22*i,pale))+
  line(0,121,440,121)+line(220,0,220,242)+label(426,145,'x')+label(204,20,'y')+
  label(207,141,'0')+label(242,141,'1')+label(205,104,'1')
export const slider=(name,min,max,start,step=1)=>({name,min,max,start,step})
