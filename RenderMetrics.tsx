import {useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import type {WebGPURenderer} from 'three/webgpu';

// Opt-in diagnostics only; never occupies the child's normal playfield.
const metricsEnabled=new URLSearchParams(location.search).get('qa')==='1';
export function RenderMetrics(){
 const sample=useRef({time:0,frames:0,slow:0});
 useFrame(({gl},dt)=>{
  if(!metricsEnabled||document.hidden)return;
  const s=sample.current;
  s.time+=dt;s.frames++;if(dt>.034)s.slow++;
  if(s.time<3)return;
  const renderer=gl as unknown as WebGPURenderer;
  const el=document.getElementById('render-metrics');
  if(el)el.textContent=JSON.stringify({
   fps:Math.round(s.frames/s.time),slowFrames:s.slow,
   drawCalls:renderer.info.render.drawCalls,triangles:renderer.info.render.triangles,
   geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,
   backend:renderer.domElement.dataset.renderer,
  });
  s.time=0;s.frames=0;s.slow=0;
 },2);
 return null;
}
