import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import type {Game} from './game';
import type {PartyModel} from './partyModels';
import {splitChest} from './kingdomChest';

export function RoyalTreasure({model,game}:{model:PartyModel;game:Game}){
 const parts=useMemo(()=>splitChest(model.surface.geometry),[model]);
 const lid=useRef<T.Group>(null),glow=useRef<T.MeshBasicMaterial>(null);
 useEffect(()=>()=>parts.forEach(p=>p.dispose()),[parts]);
 useFrame((_,dt)=>{
  if(game.mode==='paused')return;
  const opening=game.mode==='won'||game.freePlay;
  const hinge=lid.current!;
  hinge.rotation.x=T.MathUtils.damp(hinge.rotation.x,opening?-1.42:0,4.2,dt);
  const a=opening?1:game.ready?.55+.15*Math.sin(game.elapsed*4):0;
  glow.current!.opacity=a*.66;
  model.material.emissive.setRGB(.22+a*.62,.175+a*.41,.13+a*.09);
 });
 return <group position={[0,1.255,0]} scale={[2.56,2.29,2.22]}>
  <mesh geometry={parts[0]} material={model.material} castShadow receiveShadow dispose={null}/>
  <mesh position={[0,.065,0]}><boxGeometry args={[.853,.028,.60]}/><meshStandardMaterial color="#7c3921"/></mesh>
  <group ref={lid} position={[0,.081,-.33]}>
   <mesh geometry={parts[1]} material={model.material} castShadow receiveShadow dispose={null}/>
   <mesh position={[0,.014,.305]}><boxGeometry args={[.83,.026,.574]}/><meshStandardMaterial color="#6d3217"/></mesh>
  </group>
  <mesh position={[0,.085,0]} rotation={[-Math.PI/2,0,0]}>
   <planeGeometry args={[.79,.58]}/><meshBasicMaterial ref={glow} color="#ffcc47" transparent opacity={0} blending={T.AdditiveBlending} depthWrite={false}/>
  </mesh>
 </group>;
}
export function CrystalAltar({model,active,game}:{model:PartyModel;active:boolean;game:Game}){
 const aura=useRef<T.Group>(null),gem=useRef<T.MeshBasicMaterial>(null);
 useFrame((_,dt)=>{
  if(game.mode==='paused')return;
  const t=game.calm?0:game.elapsed+game.portalTime;
  const charged=T.MathUtils.damp(model.material.emissiveIntensity,active?1.12:.17,3.8,dt);
  model.material.emissiveIntensity=charged;
  model.material.emissive.setRGB(.22,.91,.77);
  model.material.color.set(active?'#defff2':'#dfbbff');
  model.shape[0]=(.44+.37*Math.sin(t*2.15))*(active?1:.42);
  aura.current!.rotation.y=t*.66;
  aura.current!.position.y=1.86+model.shape[0]*.2;
  gem.current!.opacity=active?.9:.35;
 });
 return <group>
  <primitive object={model.scene} dispose={null} position={[0,1.435,0]} scale={3.04}/>
  <group ref={aura}>
   {[0,1,2].map(i=><mesh key={i} position={[1.02*Math.sin(i*2.094),.13*Math.cos(i*2.094),1.02*Math.cos(i*2.094)]}>
    <octahedronGeometry args={[.115]}/><meshBasicMaterial ref={i===0?gem:undefined} color={active?'#fff5b4':'#ceb1ee'} transparent opacity={active?.9:.42} toneMapped={false}/>
   </mesh>)}
  </group>
 </group>;
}
