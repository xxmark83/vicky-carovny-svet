import {useFrame} from '@react-three/fiber';
import {useEffect,useMemo,useRef} from 'react';
import type {RefObject} from 'react';
import {MathUtils,PlaneGeometry,Vector3} from 'three';
import {Oasis} from '../DesertScenery';
import {OasisSluice} from '../OasisSluice';
import {Hero} from '../Hero';
import {Wolf} from '../Wolf';
import {DESERT_SHRINES,FIRST_OASIS,desertDune,oasisChannelProgress} from '../desert';
import {Game} from '../game';
import type {Input} from '../game';
import {distance} from '../map';
import type {OasisWater} from '../oasisWater';
import type {BenchmarkEnd,OasisBenchmark} from './benchmark';

const shrine=DESERT_SHRINES[FIRST_OASIS];
const maxDistance=17;
export const pilotCamera={position:[shrine.x+2,3.8,shrine.z+17] as [number,number,number],fov:55,near:.15,far:115};
export type OasisStage='approach'|'ready'|'flowing'|'restored';

export function newOasisRun(){
 const game=new Game(undefined,'desert');
 game.mode='playing';
 Object.assign(game.player,{x:shrine.x+1,z:shrine.z+11,yaw:Math.PI});
 Object.assign(game.wolf,{x:shrine.x-1,z:shrine.z+12,yaw:Math.PI});
 game.enemies.forEach(e=>{e.hp=0;});
 game.crowd=[];
 return game;
}

function OasisGround(){
 const geometry=useMemo(()=>{
  const mesh=new PlaneGeometry(90,90,90,90);
  mesh.rotateX(-Math.PI/2);
  const position=mesh.getAttribute('position');
  for(let i=0;i<position.count;i++){
   position.setY(i,desertDune({x:shrine.x+position.getX(i),z:shrine.z+position.getZ(i)})-.025);
  }
  mesh.computeVertexNormals();
  return mesh;
 },[]);
 useEffect(()=>()=>geometry.dispose(),[geometry]);
 return <mesh position={[shrine.x,0,shrine.z]} geometry={geometry}><meshStandardMaterial color="#d3a365" roughness={.95}/></mesh>;
}

export function OasisRun({game,input,waterFactory,onStage,onFrames,benchmark,onBenchmarkEnd}:{
 game:Game;
 input:RefObject<Input>;
 waterFactory?:()=>OasisWater;
 onStage:(stage:OasisStage)=>void;
 onFrames:(fps:number)=>void;
 benchmark?:OasisBenchmark;
 onBenchmarkEnd:(end:BenchmarkEnd)=>void;
}){
 const lastStage=useRef<OasisStage>('approach');
 const previousGame=useRef<Game|null>(null);
 const sample=useRef({elapsed:0,frames:0});
 const [eye,look]=useMemo(()=>[new Vector3(),new Vector3()],[]);
 useFrame(({camera,gl},dt)=>{
  if(document.hidden)return;
  const player=game.player;
  if(benchmark){
   const result=benchmark.frame(game,dt,gl.domElement);
   if(result)onBenchmarkEnd(result);
  }else{
   input.current.interact&&=!game.shrines.has(FIRST_OASIS)&&distance(player,shrine)<4;
   game.update(dt,input.current);
  }
  player.x=MathUtils.clamp(player.x,shrine.x-maxDistance,shrine.x+maxDistance);
  player.z=MathUtils.clamp(player.z,shrine.z-maxDistance,shrine.z+maxDistance);

  const angle=game.cameraYaw,back=6.1,shoulder=1.15;
  const ground=game.floor(player);
  eye.set(player.x+Math.sin(angle)*back+Math.cos(angle)*shoulder,ground+3.1,player.z+Math.cos(angle)*back-Math.sin(angle)*shoulder);
  eye.y=Math.max(eye.y,game.floor(eye)+1.8);
  look.set(player.x-Math.sin(angle)*3.3,ground+1.05,player.z-Math.cos(angle)*3.3);
  const reset=previousGame.current!==game;
  if(reset){camera.position.copy(eye);previousGame.current=game;}
  else camera.position.lerp(eye,1-Math.exp(-dt*9));
  camera.lookAt(look);

  const stage=game.shrines.has(FIRST_OASIS)
   ?oasisChannelProgress(true,game.shrinePulse[FIRST_OASIS])<1?'flowing':'restored'
   :distance(player,shrine)<4?'ready':'approach';
  if(reset||stage!==lastStage.current){lastStage.current=stage;onStage(stage);}
  if(reset){sample.current.elapsed=0;sample.current.frames=0;return;}
  sample.current.elapsed+=dt;
  sample.current.frames++;
  if(sample.current.elapsed>=2){
   onFrames(Math.round(sample.current.frames/sample.current.elapsed));
   sample.current.elapsed=0;
   sample.current.frames=0;
  }
 },-4);
 return <>
  <color attach="background" args={['#f5d6a5']}/>
  <fog attach="fog" args={['#f5d6a5',32,72]}/>
  <hemisphereLight args={['#fff2d6','#b57748',2]}/>
  <directionalLight position={[shrine.x+7,16,shrine.z+5]} intensity={3} color="#ffe7bd"/>
  <OasisGround/>
  <Oasis game={game} index={FIRST_OASIS} low clearCameraView waterFactory={waterFactory}/>
  <OasisSluice game={game}/>
  <Hero game={game}/>
  <Wolf game={game}/>
 </>;
}
