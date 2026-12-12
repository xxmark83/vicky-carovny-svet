import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import type {Game} from './game';
import {featherAt} from './featherTrail';
import {koi,shoal} from './koiArt';
import {koiColors,visitor} from './koiStory';
import {basins} from './riverbank';
import {halo} from './glowTextures';
import {lightWeather} from './mist';

type Props={game:Game;low:boolean;calm:boolean};

export function RiverKoi({game,low,calm}:Props){
 const bodies=useRef<Array<T.Mesh|null>>([]),rings=useRef<T.InstancedMesh>(null),glow=useRef<T.InstancedMesh>(null);
 const rig=useMemo(()=>koiColors.map((_,i)=>koi(i,low)),[low]);
 const kit=useMemo(()=>({map:halo(true),o:new T.Object3D(),color:new T.Color(),
  paint:new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.36,metalness:.12}),
  aura:new T.MeshBasicMaterial({transparent:true,opacity:.66,blending:T.AdditiveBlending,depthWrite:false,vertexColors:false})}),[]);
 useEffect(()=>()=>rig.forEach(g=>g.dispose()),[rig]);
 useEffect(()=>()=>{kit.paint.dispose();kit.map.dispose();kit.aura.dispose();},[kit]);
 useFrame(({camera})=>{
  const {paint,o,color}=kit,r=rings.current!,f=glow.current!;
  const t=game.elapsed,guest=visitor(game);
  let basin=-1,near=low?20:34,ringCount=0,count=0;
  if((game.mode==='playing'||game.mode==='paused')&&!game.flying&&!game.inCave&&!game.desert){
   for(const [b,p] of basins.entries()){
    const d=Math.hypot(p.x-camera.position.x,p.z+p.length*.5-camera.position.z,p.y-camera.position.y);
    if(d<near){near=d;basin=b;}
   }
  }
  // A lantern fish waits just ahead of a child walking from the market.
  const path=-15.53-game.player.z,mark=featherAt(path);
  const guiding=game.mode==='playing'&&!game.lilies.solved.size&&!guest&&!game.lilies.shot&&!game.trail.shot&&
   !game.flying&&!game.landing&&path>=-6&&path<21.5&&Math.abs(game.player.x-mark.x)<7;
  const guide=guiding?game.fair.stars.values().next().value:undefined;
  const lamp=lightWeather(game).lamp;
  paint.emissive.setRGB(.055+.21*lamp,.037+.062*lamp,.014);
  for(let i=0;i<rig.length;i++){
   const mesh=bodies.current[i]!;
   const swim=guide===i;
   const dest=swim?featherAt(path+5.25):null;
   const fly=guest&&game.fair.visit?.index===i;
   mesh.visible=swim||!!fly||basin>=0&&game.fair.stars.has(i)&&!game.trail.shot;
   if(!mesh.visible)continue;
   const p=dest?{x:dest.x+1.53,y:game.floor(dest)+1.87+(calm?0:.17*Math.sin(t*3)),z:dest.z,
    yaw:Math.PI+.69,pitch:.1,size:1.04}:fly?guest:shoal(i,basin,t,calm);
   mesh.position.set(p.x,p.y,p.z);
   mesh.rotation.set(-p.pitch,p.yaw,.104*Math.sin(t*3+i),'YXZ');
   mesh.scale.setScalar(p.size);
   const phase=t*(calm?2:6.14)+i;
   mesh.morphTargetInfluences![0]=Math.sin(phase);
   mesh.morphTargetInfluences![1]=Math.cos(phase);
   if('radius' in p&&p.ripple){
    const landing=shoal(i,basin,t-(p.radius-.21)/.72,calm);
    o.position.set(landing.x,basins[basin].y+.031,landing.z);
    o.rotation.set(-Math.PI/2,0,0);o.scale.setScalar(p.radius);o.updateMatrix();
    r.setMatrixAt(ringCount,o.matrix);r.setColorAt(ringCount++,color.set('#acfffa').multiplyScalar(p.ripple));
   }
   if((!fly&&!swim)||p.size<.01)continue;
   for(let j=0;j<(calm?1:low?10:21);j++){
    const u=j/(low?10:21),a=t*5+j*2.39;
    o.position.copy(mesh.position);
    if(j){
     o.position.x+=Math.cos(a)*u*.59-Math.sin(p.yaw)*(.35+u);
     o.position.z+=Math.sin(a)*u*.59-Math.cos(p.yaw)*(.35+u);
     o.position.y+=Math.sin(a*1.72)*.43*u+.26*u;
    }
    o.quaternion.copy(camera.quaternion);
    o.scale.setScalar(p.size*(j===0?1.57:(1-u)*.185));
    o.updateMatrix();f.setMatrixAt(count,o.matrix);
    f.setColorAt(count++,color.set(j%3===0?koiColors[i]:'#ffe995').multiplyScalar(j===0?.24:1.13));
   }
  }
  for(const [m,n] of [[r,ringCount],[f,count]] as const){
   m.visible=n>0;m.count=n;
   if(n){m.instanceMatrix.needsUpdate=true;m.instanceColor!.needsUpdate=true;}
  }
 });
 return <>
  {rig.map((g,i)=><mesh key={g.uuid} ref={o=>{bodies.current[i]=o;}} visible={false} args={[g,kit.paint]} dispose={null}/>)}
  <instancedMesh ref={rings} args={[undefined,kit.aura,4]} frustumCulled={false}>
   <ringGeometry args={[.954,1,40]}/>
  </instancedMesh>
  <instancedMesh ref={glow} args={[undefined,undefined,21]} frustumCulled={false}>
   <planeGeometry/><meshBasicMaterial transparent depthWrite={false} blending={T.AdditiveBlending} map={kit.map}/>
  </instancedMesh>
 </>;
}
