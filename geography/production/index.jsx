import React from 'react'
import {AbsoluteFill,Audio,Composition,Img,registerRoot,staticFile,useCurrentFrame} from 'remotion'
import timing from './timing.cjs'
import lessons from './approved.json'

const {FPS,frameState,frames}=timing
const ink='#18313b',deep='#17677d',muted='#435d63',orange='#bc511d',paper='#f6f4ec'
const panel={background:'#fffefa',borderRadius:30,border:'2px solid #c9d6d1',padding:34,boxSizing:'border-box'}
const title={fontWeight:800,fontSize:55,lineHeight:1.3,letterSpacing:1}
const sub={fontSize:32,fontWeight:600,color:muted}
const flex={display:'flex',alignItems:'center'}
const pct=value=>(100*value)+'%'
const enter=(ms,start)=>1-(1-Math.max(0,Math.min(1,(ms-start)/410)))**3

// Values and labels are always visible. Only bar growth is animated.
function Measure({scene,elapsed}){
  const peak=Math.max(...scene.series.map(row=>row.value))
  return <div style={{width:'100%',padding:35}}>
    <div style={sub}>单位　{scene.unit}</div>
    {scene.series.map(({label,value},i)=><div key={i} style={{marginTop:25}}>
      <div style={{...flex,justifyContent:'space-between',fontWeight:700,fontSize:36}}>
        <span>{label}</span><span style={{fontVariantNumeric:'tabular-nums'}}>{value}</span>
      </div>
      <div style={{height:19,background:'#e6eeec',marginTop:4}}>
        <div style={{height:'100%',background:deep,width:pct(value/peak*enter(elapsed,scene.start+i*65))}}/>
      </div>
    </div>)}
  </div>
}

function Explanation({lesson,state}){
  const s=state.scene
  const lead=s.start===0,closing=s.start>=lesson.quiz.end
  const copy=lead?lesson.question:closing?lesson.next:s.heading
  return <div style={{...flex,gap:32,height:'100%'}}>
    <div style={{...panel,width:1010,height:'100%',padding:18,display:'flex',flexDirection:'column'}}>
      <div style={{...flex,justifyContent:'center',height:620}}>
        {s.kind==='quantitative'?<Measure scene={s} elapsed={state.elapsed}/>:
          <Img src={staticFile(s.src)} style={{height:'100%',width:'100%',objectFit:'contain'}}/>}
      </div>
      <div style={{...sub,fontSize:26,padding:'12px 12px 0'}}>{s.credit}</div>
    </div>
    <div style={{flex:1,paddingRight:8,transform:'translateY('+14*(1-enter(state.elapsed,s.start))+'px)'}}>
      <div style={{...sub,color:orange,marginBottom:18}}>{lead?'本课问题':closing?'课末回看':'读图思考'}</div>
      <div style={{...title,fontSize:48}}>{copy}</div>
      <div style={{width:68,height:7,background:deep,margin:'28px 0'}}/>
      <div style={{fontSize:38,lineHeight:1.55}}>{s.note}</div>
    </div>
  </div>
}

function Checkpoint({quiz,state}){
  return <div style={{...panel,height:'100%',padding:'32px 42px'}}>
    <div style={{...flex,justifyContent:'space-between',...sub,color:deep}}>
      <span>{state.reveal?'核对答案':'随堂练习'}</span>
      <span>{state.reveal?'答案　'+quiz.correct:state.remaining!==null?'思考　'+state.remaining+' 秒':'听完四个选项再作答'}</span>
    </div>
    <div style={{...title,fontSize:47,marginTop:18,minHeight:135}}>{quiz.prompt}</div>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:22}}>
      {quiz.choices.map((option,i)=>{
        const mark='ABCD'[i],right=state.reveal&&quiz.correct===mark
        return <div key={mark} style={{...flex,alignItems:'flex-start',gap:24,height:203,
          borderRadius:22,padding:27,boxSizing:'border-box',background:right?deep:'#edf2ee',color:right?'white':ink}}>
          <b style={{fontSize:44}}>{mark}</b><span style={{fontSize:37,lineHeight:1.5}}>{option}</span>
        </div>
      })}
    </div>
  </div>
}

function Episode({lesson}){
  const state=frameState(lesson,useCurrentFrame())
  return <AbsoluteFill style={{background:paper,color:ink,fontFamily:'Noto Sans CJK SC, sans-serif',wordBreak:'break-all',padding:'42px 78px 22px'}}>
    <div style={{...flex,justifyContent:'space-between',height:78}}>
      <div style={{...title,fontSize:47}}>{lesson.title}</div>
      <div style={{...sub,color:deep}}>云先生课堂　/　初中地理</div>
    </div>
    <div style={{height:716,margin:'18px 0 20px'}}>
      {state.visible?<Checkpoint quiz={lesson.quiz} state={state}/>:<Explanation lesson={lesson} state={state}/>}
    </div>
    <div style={{...flex,height:149,justifyContent:'center',padding:'0 64px',textAlign:'center',borderRadius:20,
      fontSize:43,fontWeight:600,lineHeight:1.4,background:state.caption?ink:'transparent',color:'white'}}>
      {state.caption}
    </div>
    <div style={{height:8,marginTop:24,background:'#cfdbd8'}}>
      <div style={{width:pct(state.progress),height:'100%',background:orange}}/>
    </div>
    <Audio src={staticFile(lesson.voice)}/>
  </AbsoluteFill>
}
function Root(){
  return <>{lessons.map(lesson=><Composition key={lesson.id} id={lesson.id}
    width={1920} height={1080} fps={FPS} durationInFrames={frames(lesson.ms)}
    component={Episode} defaultProps={{lesson}}/>)}</>
}
registerRoot(Root)
