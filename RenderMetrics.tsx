import {useEffect,useRef} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import type {WebGPURenderer} from 'three/webgpu';
import {canAdapt} from './engineMode';
import type {Engine} from './engineMode';
import {budgetRatio,frameStats,profiles,ResolutionBudget} from './graphics';
import type {Profile} from './graphics';
import type {Game} from './game';

export const metricsEnabled=new URLSearchParams(location.search).get('qa')==='1';

export function AdaptiveQuality({game,profile,onSlow,engine}:{game:Game;engine:Engine;profile:Profile;onSlow:()=>void}){
 const {gl,size,setDpr}=useThree();
 const limit=Number(gl.domElement.dataset.maxTexture)||4096;
 const max=budgetRatio(profile,size.width,size.height,window.devicePixelRatio,limit);
 const budget=useRef(new ResolutionBudget());
 const atFloor=useRef(0);
 useEffect(()=>{
  budget.current=new ResolutionBudget();
  atFloor.current=0;
  setDpr(max);
 },[max,profile,setDpr,engine]);
 useFrame(({viewport},dt)=>{
  if(!canAdapt(engine)||document.hidden||game.inDialog||!['playing','craft','building'].includes(game.mode)||profile==='cinematic')return;
  // Do not resize a frame buffer during a short cinematic close-up.
  if(game.dragon.shot||game.chimes.shot||game.trail.shot||game.lilies.shot||game.fair.visit)return;
  const ratio=budget.current.sample(dt,viewport.dpr,max,profile);
  if(ratio!==viewport.dpr)setDpr(ratio);
  if(profile==='performance')return;
  if(ratio<=profiles[profile].floor&&dt>1/28)atFloor.current+=Math.min(.2,dt);
  else atFloor.current=Math.max(0,atFloor.current-dt*2);
  if(atFloor.current>6){atFloor.current=0;onSlow();}
 });
 return null;
}

export function RenderMetrics({game}:{game:Game}){
 const sample=useRef({start:0,time:0,durations:[] as number[],cpu:[] as number[],gpu:0,pending:false});
 useFrame(()=>{sample.current.start=performance.now();},-10);
 useFrame(({gl},dt)=>{
  const s=sample.current;
  if(document.hidden||game.mode==='paused'||game.inDialog||dt<=0){
   if(s.durations.length){s.durations.length=s.cpu.length=s.time=s.gpu=0;}
   return;
  }
  const renderer=gl as unknown as WebGPURenderer;
  const canvas=renderer.domElement;
  s.cpu.push(performance.now()-s.start);
  s.time+=dt;
  s.durations.push(dt*1000);
  if(canvas.dataset.timestamp==='yes'&&!s.pending){
   s.pending=true;
   void Promise.all([renderer.resolveTimestampsAsync(),
    canvas.dataset.swarm==='compute'?renderer.resolveTimestampsAsync('compute'):undefined])
    .then(([value])=>{s.gpu=value??0;})
    .catch(()=>{canvas.dataset.timestamp='no';}).finally(()=>{s.pending=false;});
  }
  if(s.time<3)return;
  const el=document.getElementById('render-metrics');
  if(el)el.textContent=JSON.stringify({
   ...frameStats(s.durations),
   cpuSubmitMs:Number((s.cpu.reduce((a,b)=>a+b,0)/s.cpu.length).toFixed(2)),
   gpuQueryMs:s.gpu||null,
   drawCalls:renderer.info.render.drawCalls,triangles:renderer.info.render.triangles,
   geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,
   width:canvas.width,height:canvas.height,backend:canvas.dataset.renderer,
   firstFrameMs:canvas.dataset.firstFrameMs,compileMs:canvas.dataset.compileMs,
  });
  s.time=0;s.durations=[];s.cpu=[];
 },2);
 return null;
}
