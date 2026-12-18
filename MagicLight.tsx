import {stalls} from './lanternFair';
import {ease,pulse} from './wolfSong';
import {hosts} from './lantern';
import {FOREST_COTTAGES} from './forestPlaces';
import {lightWeather} from './mist';
import {useEffect,useMemo,useRef} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import * as T from 'three';
import {SpriteNodeMaterial} from 'three/webgpu';
import type {WebGPURenderer} from 'three/webgpu';
import {Fn,cameraPosition,cos,distance,fract,hash,instanceIndex,instancedArray,length,sin,smoothstep,uniform,uv,vec3} from 'three/tsl';
import {atmosphereForWorld} from './weather';
import type {Game} from './game';

// Closed-form, world-anchored paths keep particles independent of the frame rate.
// WebGPU evaluates the path once per particle and shares it between the four sprite vertices.
function makeSwarm(count:number,compute:boolean){
 const center=uniform(new T.Vector3()),time=uniform(0),glow=uniform(0),pulse=uniform(0);
 const seed=hash(instanceIndex),phase=seed.mul(6.283);
 const t=time.mul(.44).add(phase);
 const x=hash(instanceIndex.add(271)),z=hash(instanceIndex.add(811));
 const wrap=(v:typeof x,anchor:typeof center.x)=>fract(v.sub(anchor.div(34))).sub(.5).mul(34).add(anchor);
 const path=vec3(wrap(x,center.x).add(sin(t)).add(cos(phase).mul(pulse)),
  center.y.add(seed.mul(4.6)).add(sin(t.mul(2.6)).mul(.46)).add(.55).add(pulse.mul(.35)),
  wrap(z,center.z).add(cos(t)).add(sin(phase).mul(pulse)));
 const positions=compute?instancedArray(count,'vec3'):null;
 const step=positions?Fn(()=>{
  positions.element(instanceIndex).assign(path);
 })().compute(count):null;
 const material=new SpriteNodeMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 material.positionNode=positions?positions.toAttribute():path;
 const clearView=smoothstep(1.8,5,distance(material.positionNode,cameraPosition));
 material.scaleNode=sin(t.mul(3)).mul(.5).add(.5).pow(2).mul(.18).add(.037).mul(glow.add(.72)).mul(clearView);
 const radius=length(uv().sub(.5)).mul(2);
 const falloff=radius.oneMinus().max(0);
 material.opacityNode=falloff.pow(2).mul(.5).add(falloff.pow(9).mul(2.6));
 material.colorNode=vec3(1,.79,.27).mul(glow.add(1.3));
 const sprite=new T.Sprite(material);
 sprite.count=count;
 sprite.frustumCulled=false;
 return {sprite,center,time,glow,pulse,step,material,frozen:false};
}

const warmPaper=new T.Color('#ffda93');
export function MagicLight({game,count,reduced}:{game:Game;count:number;reduced:boolean}){
 const renderer=useThree(state=>state.gl) as unknown as WebGPURenderer;
 const data=renderer.domElement.dataset;
 const compute=data.renderer==='WebGPU'&&Number(data.storage)>=count*16&&count>=224;
 useEffect(()=>{data.swarm=compute?'compute':'vertex';},[data,compute]);
 const swarm=useMemo(()=>makeSwarm(count,compute),[count,compute]);
 const protection=useRef<T.Mesh>(null);
 const light=useRef<T.PointLight>(null),ring=useRef<T.Mesh>(null);
 const flash=useMemo(()=>new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending}),[]);
 useEffect(()=>()=>{swarm.material.dispose();swarm.step?.dispose();},[swarm]);
 useEffect(()=>()=>flash.dispose(),[flash]);
 useFrame(({clock},dt)=>{
  const {player}=game;
  const t=game.mode==='menu'?clock.elapsedTime:game.elapsed+game.portalTime;
  const event=game.lightPulse;
  const age=t-event.start;
  const energy=event.power*Math.max(0,1-age/.65)**2;
  const active=age>=0&&age<.65&&game.mode!=='menu'&&game.mode!=='intro'&&game.mode!=='building';
  const airborne=game.flying||game.landing;
  const guard=protection.current!;
  guard.visible=!airborne&&game.mode==='playing'&&game.invulnerable>0;
  if(guard.visible){
   guard.position.set(player.x,game.floor(player)+player.y+.1,player.z);
   (guard.material as T.MeshBasicMaterial).opacity=.64*Math.min(1,game.invulnerable*3);
  }
  const glow=game.inCave?1:atmosphereForWorld(game).glow;
  swarm.sprite.visible=!airborne&&game.mode!=='building';
  if(swarm.sprite.visible&&!document.hidden){
   swarm.center.value.set(player.x,game.floor(player),player.z);
   swarm.time.value=t;
   swarm.glow.value=T.MathUtils.damp(swarm.glow.value,glow,2,dt);
   swarm.pulse.value=active&&!reduced?energy:0;
   const frozen=game.mode==='paused'||game.inDialog;
   if(swarm.step&&!(frozen&&swarm.frozen))renderer.compute(swarm.step);
   swarm.frozen=frozen;
  }
  light.current!.position.set(event.x,event.y+2.35,event.z+.45);
  light.current!.color.set(event.color);
  light.current!.intensity=active?energy*(reduced?1.25:5):0;
  // Share the pulse light with the blade. A rescue or spell has priority.
  if(!active&&game.mode==='playing'&&!airborne){
   const attack=Math.min(1,game.attackTime*6),yaw=player.yaw+1.06-attack*2.15;
   light.current!.position.set(player.x+Math.sin(yaw)*1.15,game.floor(player)+player.y+1.52,player.z+Math.cos(yaw)*1.15);
   light.current!.color.set('#ffbf56');
   light.current!.intensity=reduced?.55:1.04+attack*2.8+Math.min(1,game.swordCharge)*1.6;
  }
  if(game.mode==='menu'){
   // Gentle fill keeps both faces readable under the canopy.
   const portrait=window.innerWidth/window.innerHeight<.9;
   light.current!.position.set(portrait?0:4.7,4.1,13.2);
   light.current!.color.set('#fff2d6');
   light.current!.intensity=17;
  }
  // Reuse the spell light between casts. Keep shader light counts stable.
  if(!active&&!game.inCave&&!game.desert&&(game.mode==='playing'||game.mode==='paused')){
   const lamp=light.current!,story=game.lantern;
   const near=FOREST_COTTAGES.find(p=>Math.hypot(p.x-game.player.x,p.z-game.player.z)<21);
   const person=story.shot?hosts[story.shot.host]:null;
   if(person){
    lamp.color.set('#ffda94');
    lamp.position.set(person.x,game.standing(person)+2.12,person.z+1.37);
    lamp.intensity=4.2;
   }else if(!game.desert&&!game.inCave&&Math.hypot(game.player.x-21.6,game.player.z+42)<9){
    lamp.color.set('#ffe0a2');
    lamp.position.set(21.6,2.4,-42);
    lamp.intensity=(1+lightWeather(game).lamp*5)*(game.trail.shot?1.4:1);
   }else if(near){
    const i=FOREST_COTTAGES.indexOf(near),p=stalls[i],release=game.fair.release;
    const glow=release?.index===i?pulse(t-release.at,0,7,.82):0;
    const w=1-ease((Math.hypot(p.x-player.x,p.z-player.z)-3.4)/4.3);
    const power=lightWeather(game).lamp;
    lamp.color.set('#ffb15e').lerp(warmPaper,w);
    lamp.position.set(near.x+w*(p.x-near.x),2.95+game.standing(near)*(1-w)+game.standing(p)*w,
     (near.z+4.38)*(1-w)+(p.z+1.74)*w);
    lamp.intensity=(story.stage===2?24:9)*power*(1-w)+(1.4+6.6*power+glow*3)*w;
   }else if(story.stage===1&&!game.flying){
    lamp.color.set('#ffcc68');
    lamp.position.set(game.wolf.x,game.standing(game.wolf)+2.16,game.wolf.z);
    lamp.intensity=1.6;
   }
  }
  const wave=ring.current!;
  wave.visible=active&&!reduced;
  if(!wave.visible)return;
  wave.position.set(event.x,event.y+.15,event.z);
  wave.scale.setScalar(.24+Math.sqrt(age/.65)*event.power*1.65);
  flash.opacity=Math.max(0,1-age/.65)*.57;
  flash.color.set(event.color);
 });
 return <>
  <primitive object={swarm.sprite}/>
  <mesh ref={protection} rotation-x={-Math.PI/2} visible={false}>
   <ringGeometry args={[.68,.74,40]}/><meshBasicMaterial color="#7dfff8" transparent depthWrite={false}/>
  </mesh>
  <pointLight ref={light} distance={8} decay={2} intensity={0}/>
  <mesh ref={ring} rotation-x={-Math.PI/2} material={flash} visible={false}><ringGeometry args={[.975,1,48]}/></mesh>
 </>;
}
