import React from 'react';
import {AbsoluteFill,Composition,Img,registerRoot,staticFile,useCurrentFrame,useVideoConfig} from 'remotion';
import {Board} from './Board.jsx';
import {lessons,atFrame,formats,fps} from './models.mjs';
function Lesson({id}){
  const lesson=lessons.find(l=>l.id===id);
  const {width,height}=useVideoConfig();
  const state=atFrame(lesson,useCurrentFrame());
  return <AbsoluteFill>
    <Board lesson={lesson} {...state} tall={height>width} Picture={Img}
      images={{observations:staticFile('observations.png'),helium:staticFile('helium.png')}}/>
  </AbsoluteFill>;
}
function Root(){
  return <>{lessons.flatMap(l=>Object.entries(formats).map(([format,size])=>
    <Composition key={l.code+format} id={'R02-'+l.code+'-'+format} component={Lesson}
      defaultProps={{id:l.id}} {...size} fps={fps} durationInFrames={l.duration}/>))}</>;
}
registerRoot(Root);
