// Canvas coordinates are in a 760 × 320 logical frame. No external assets.
(() => {
  'use strict';
  const ink='#102e45',teal='#03796e',blue='#1965b5',red='#c14925',muted='#7f98a8',gold='#c57400';
  const rad=Math.PI/180;
  const fmt=(n,d=2)=>Number(n.toFixed(d));
  function draw(ctx,ep,p) {
    const a=globalThis.physicsModel(ep,p);
    p=a.p;
    ctx.save();
    ctx.setTransform(ctx.canvas.width/760,0,0,ctx.canvas.height/320,0,0);
    const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
    rect(0,0,760,320,'#f6fafb');
    function line(x,y,u,v,c=ink,dash=false,size=3) {
      ctx.beginPath();ctx.strokeStyle=c;ctx.lineWidth=size;
      ctx.setLineDash(dash?[8,6]:[]);ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
    }
    function dot(x,y,c=red,r=6) {
      ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();
    }
    function text(t,x,y,c=ink,align='center',size=24) {
      ctx.font='600 '+size+'px "Noto Sans CJK SC",sans-serif';ctx.fillStyle=c;
      ctx.textAlign=align;ctx.fillText(String(t),x,y);
    }
    function arrow(x,y,u,v,c=ink,end=1) {
      line(x,y,u,v,c);
      const b=Math.atan2(v-y,u-x), X=x+end*(u-x),Y=y+end*(v-y);
      for(const s of [-.46,.46])line(X,Y,X-12*Math.cos(b+s),Y-12*Math.sin(b+s),c);
    }
    const axis=(x=380,y=160)=>{line(24,y,736,y,muted,false,1.5);line(x,27,x,295,blue,false,5)};
    const bars=(rows,cap,unit)=>{
      for(const [k,[label,v,color]] of rows.entries()){
        const y=160+86*(k-(rows.length-1)/2);
        text(label,142,y+8,ink,'right');rect(165,y-14,410,28,'#e3ecef');
        rect(165,y-14,410*v/cap,28,color);text(fmt(v,ep===27?3:ep===8?2:1)+unit,590,y+8,color,'left',22);
      }
    };
    if(ep===6){
      line(60,160,708,160,muted);line(60,45,60,265,muted);
      for(let i=0;i<=4;i++){
        const x=60+162*i;line(x,53,x,260,muted,true,1);text(i*5,x,290);
      }
      const y=k=>160-86*Math.sin(k/648*a.cycles*2*Math.PI);
      for(let k=0;k<648;k++)line(60+k,y(k),61+k,y(k+1),teal);
      text('相对振幅',60,34,ink,'left');text('时间 / ms',705,34,ink,'right');
    }
    if(ep===7){
      const x=80+a.x*17.6;
      line(678.4,45,678.4,252,ink,false,10);
      arrow(80,113,670,113,teal);arrow(670,192,80,192,blue);
      dot(x,p<.5?113:192,red,11);
      text('去程',380,90,teal);text('回程',380,236,blue);
      text('收发点',80,286);text('反射面',680,286);
    }
    if(ep===8)bars([['原声强',100,blue],['接收声强',a.ratio*100,teal]],100,'%');
    if(ep===9)bars([['反射',a.r*100,blue],['吸收',a.a*100,red],['透射',a.t*100,teal]],100,'%');
    if(ep===10){
      const x=t=>80+(t-35)*150;
      for(let i=0;i<=40;i++){
        const u=x(35+i/10);line(u,70,u,i%10?81:93,muted,false,2);
        if(i%10===0)text((35+i/10)+'℃',u,52);
      }
      for(const [y,t,label,color] of [[126,a.current,'当前',teal],[225,a.peak,'最高',red]]){
        rect(80,y,600,22,'#dce7ea');rect(80,y,x(t)-80,22,color);text(label+' '+fmt(t,1)+' ℃',80,y+57,color,'left');
      }
    }
    if(ep===11||ep===26){
      const ice=ep===11,x=q=>100+q*565/(ice?397:50),y=v=>ice?160-9*v:249-1.5*v;
      const pts=ice?[[0,-10],[21,0],[355,0],[397,10]]:[[0,0],[50,135]];
      arrow(100,y(0),714,y(0),muted);arrow(100,266,100,34,muted);
      for(let k=1;k<pts.length;k++){
        const [q,v]=pts[k-1],[q2,v2]=pts[k];
        line(x(q),y(v),x(q2),y(v2),teal,false,5);
        if(ice&&v2===0){line(x(q2),160,x(q2),260,muted,true,2);text(q2,x(q2),288)}
      }
      dot(x(ice?a.q:a.V),y(ice?a.T:a.m),red,9);
      text(ice?'温度 / ℃':'质量 / g',124,37,ink,'left');
      text(ice?'吸热量 / kJ':'体积 / cm³',ice?408:514,293,ink,'right');
      text('0',74,y(0)+8);text(ice?'10':'135',73,y(ice?10:135)+8,ink,'right');
      if(ice){text('−10',73,y(-10)+8,ink,'right');text('冰水共存',380,127,teal)}
      else {text('50',665,281);line(665,y(135),665,249,muted,true,2);line(100,y(135),665,y(135),muted,true,2)}
    }
    if(ep===12)bars([['水蒸气',10-a.m,blue],['液态水',a.m,teal]],10,' g');
    if(ep===13){
      const pos={固:[130,234],液:[630,234],气:[380,60]};
      const [x,y]=pos[a.from],[u,v]=pos[a.to],color=a.sign>0?red:blue;
      const segment=q=>[x+(u-x)*q,y+(v-y)*q];
      arrow(...segment(.15),...segment(.85),color);dot(...segment(.15+.7*(6*p-a.i)),color,9);
      for(const [state,[cx,cy]] of Object.entries(pos)){
        dot(cx,cy,'#dbecef',40);text(state+'态',cx,cy+8);
      }
      text(a.label,380,300,color);
    }
    if(ep===14)bars([['500 W',a.a,blue],['900 W',a.b,red]],1000,' g');
    if(ep===15){
      line(20,160,734,160,muted,true,2);
      line(285,20,285,155,ink,false,8);line(285,165,285,300,ink,false,8);
      const xx=285+16*a.v;
      line(xx,18,xx,302,muted,false,7);arrow(93,192,93,128);
      for(const s of [-1,1])arrow(93,160+s*32,xx,160-s*32*a.v/12,s===1?teal:red,.7);
      arrow(xx,160+a.h*8,xx,160-a.h*8,ink);text('物',93,100);text('小孔',265,35,ink,'right');text('屏',xx+10,42,ink,'left');
    }
    if(ep===16){
      const x=260*Math.sin(a.i*rad),y=252-260*Math.cos(a.i*rad);
      line(50,252,710,252,ink,false,5);line(380,30,380,252,muted,true);
      arrow(380-x,y,380,252,red,.6);arrow(380,252,380+x,y,teal,.6);
      for(const s of [-1,1]){
        const col=s===-1?red:teal;
        ctx.beginPath();ctx.arc(380,252,70,-Math.PI/2,-Math.PI/2+s*a.i*rad,s===-1);ctx.strokeStyle=col;ctx.stroke();
        text(fmt(a.i,1)+'°',380+s*60,147,col);
      }
      text('法线',380,26);text('平面镜',380,294);
    }
    if(ep===17){
      const x=a.d*126;
      line(380,20,380,292,ink,false,5);arrow(380-x,267,380-x,52.8,teal);
      line(380+x,267,380+x,52.8,blue,true);dot(380+x,52.8,blue);
      for(const y of [86,145]){
        arrow(380-x,52.8,380,y,red,.57);arrow(380,y,380-x,2*y-52.8,red,.69);
        line(380,y,380+x,52.8,blue,true,2);
      }
      text('物',380-x,306);text('虚像',380+x,306,blue);
    }
    if(ep===18){
      rect(0,160,760,160,'#e3f1f3');
      const x=240,y=160,h=120,j=x+h*Math.tan(a.i*rad);
      line(0,y,760,y,blue);line(j,12,j,310,muted,true,2);
      arrow(x,y+h,j,y,red,.6);arrow(j,y,j+h*Math.tan(a.r*rad),y-h,teal,.56);
      line(j,y,x,y+h*a.depth,blue,true);dot(x,y+h*a.depth,blue);dot(x,y+h,red);
      text('空气',33,124,ink,'left');text('水',33,204,ink,'left');
      text('视位置',210,y+h*a.depth+6,blue,'right',21);text('物点',210,y+h+7,red,'right',21);
    }
    if(ep===19){
      rect(0,139,760,181,'#e3f1f3');line(0,139,760,139,blue);
      line(380,12,380,310,muted,true,2);
      arrow(380-110*Math.tan(a.i*rad),29,380,139,ink,.6);
      for(const [angle,col] of [[a.red,'#c73c24'],[a.violet,'#653bb3']])
        line(380,139,380+164*Math.tan(angle*rad),303,col,false,1.25);
      text('空气',30,90,ink,'left');text('玻璃',30,198,ink,'left');
      text('两光线夹角',718,209,ink,'right');text(fmt(a.red-a.violet,3)+'°',718,253,ink,'right');
    }
    if(ep===20){
      axis(330);const x=330+a.d*20;
      for(const h of [-40,-20,20,40]){
        arrow(32,160+h,330,160+h,teal,.6);
        arrow(330,160+h,x,160+h*(1-a.d/10),red,.47);
      }
      line(x,32,x,277,ink,false,5);
      for (const [u,label] of [[130,'F'],[330,'O'],[530,'F']]){dot(u,160,blue,4);rect(u-16,214,32,34,'#f6fafb');text(label,u,240)}
      text('光屏',x,307);
    }
    if(ep===21||ep===22){
      const X=362,Y=160,h=30,scale=10,U=a.u*scale,L=376;
      axis(X);arrow(X-U,Y,X-U,Y-h,ink);
      for(const x of [-2,-1,1,2]){
        dot(X+x*100,Y,blue,4);text(Math.abs(x)===2?'2F':'F',X+x*100,301,blue);
      }
      for(const [offset,color] of [[-h,teal],[0,red]]){
        const slope=(offset+h)/U-offset/100;
        arrow(X-U,Y-h,X,Y+offset,color,.48);
        arrow(X,Y+offset,X+L,Y+offset+L*slope,color,.43);
        if(a.v<0)line(X,Y+offset,Math.max(0,X+a.v*scale),Y+offset+Math.max(-X,a.v*scale)*slope,color,true,2);
      }
      if(a.v!==null&&Math.abs(a.v*scale)<356&&Math.abs(a.m*h)<122){
        const u=X+a.v*scale;
        if(a.v<0){line(u,Y,u,Y-h*a.m,blue,true);dot(u,Y-h*a.m,blue)}
        else arrow(u,Y,u,Y-h*a.m,blue);
      }
    }
    if(ep===23){
      axis(235);line(605,34,605,286,ink,false,6);
      const x=235+a.focus*370;
      for(const h of [-84,-42,42,84]){
        arrow(26,160+h,235,160+h,teal,.5);arrow(235,160+h,605,160+h*(1-1/a.focus),red,.51);
      }
      dot(x,160,red);text('等效透镜',210,51,blue,'right');text('视网膜',625,54,ink,'left');
    }
    if(ep===24){
      const X=94,f=360,g=60,H=X+f+g;
      axis(X);line(H,27,H,295,blue,false,5);
      for(const h of [-50,50]){
        const incoming=160+h,middle=160+f*a.slope,atEye=middle+g*(a.slope-h/f);
        arrow(13,incoming-81*a.slope,X,incoming,teal,.5);
        arrow(X,incoming,H,atEye,red,.53);arrow(H,atEye,731,atEye+217*a.exit,teal,.6);
      }
      dot(X+f,160+f*a.slope,red);rect(64,281,62,39,'#f6fafb');rect(490,281,46,39,'#f6fafb');text('物镜 30 cm',104,305);text('目镜 5 cm',529,305);text('中间像',427,71);line(X+f,82,X+f,160+f*a.slope-9,muted,true,2);
    }
    if(ep===25){
      const diff=(12-a.k)*3;
      line(153,87+diff,607,87-diff,ink,false,5);
      dot(380,87,red);text('左盘 60 g',157,62+diff);text('右盘物体',607,62-diff);
      line(80,196,680,196,ink);
      for(let i=0;i<=15;i++){
        line(80+40*i,196,80+40*i,i%5?212:223,muted);
        if(i%5===0)text(i/5+' g',80+40*i,254);
      }
      rect(80+a.k*40,157,25,39,teal);text('以游码左边缘读数 · 倾斜只表示方向',380,303,teal);
    }
    if(ep===27)bars([['误配',a.bad,red],['质量差法',a.good,teal]],1.5,' g/mL');
    if(ep===28)bars([['铝合金',a.alloy,teal],['钢',a.steel,blue]],7800,' g');
    ctx.restore();
    return a;
  }
  globalThis.drawPhysics=draw;
})();
