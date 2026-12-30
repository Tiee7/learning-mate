import React from 'react';
import {registerRoot,Composition,Folder} from 'remotion';
import {Visual} from './Visual.jsx';
import {scenes,formats,fps,compositionId} from './cues.mjs';

export const Root=()=>Object.entries(formats).map(([name,dimensions])=>
  <Folder key={name} name={name}>
    {scenes.map(scene=><Composition key={scene.id} id={compositionId(scene.id,name)}
      component={Visual} {...dimensions} durationInFrames={scene.duration} fps={fps}
      defaultProps={{id:scene.id}}/>)}
  </Folder>);
registerRoot(Root);
