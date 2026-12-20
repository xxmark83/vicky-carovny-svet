import {trackMatrices} from './uniformWrites';
import { useLayoutEffect, useRef, useMemo } from 'react';
import * as THREE from 'three';
import {useFrame,useThree} from '@react-three/fiber';
import type { Block } from './world';
export const boxGeometry=new THREE.BoxGeometry(1,1,1);
export function Cubes({blocks,material,castShadow=true,geometry=boxGeometry,farGeometry}:{blocks:Block[];material?:THREE.Material;castShadow?:boolean;geometry?:THREE.BufferGeometry;farGeometry?:THREE.BufferGeometry}){const ref=useRef<THREE.InstancedMesh>(null);const {camera}=useThree();useFrame(()=>{if(farGeometry&&ref.current){const center=ref.current.boundingSphere?.center;ref.current.geometry=center&&camera.position.distanceTo(center)>105?farGeometry:geometry;}});useLayoutEffect(()=>{if(!ref.current)return;trackMatrices(ref.current.instanceMatrix);const o=new THREE.Object3D();blocks.forEach((b,i)=>{o.position.set(...b.p);o.scale.set(...b.s);o.rotation.set(0,b.r||0,0);o.updateMatrix();ref.current!.setMatrixAt(i,o.matrix);ref.current!.setColorAt(i,new THREE.Color(b.c));});ref.current.instanceMatrix.needsUpdate=true;if(ref.current.instanceColor)ref.current.instanceColor.needsUpdate=true;ref.current.computeBoundingSphere();},[blocks,geometry,material]);return <instancedMesh ref={ref} args={[geometry,material,blocks.length]} castShadow={castShadow} receiveShadow>{!material&&<meshStandardMaterial roughness={.9}/>}</instancedMesh>;}
// Large scattered opaque sets have world-sized bounds. Give each area
// independent culling for the player, sunlight and pond cameras. Keep the
// original geometry and instance transforms, including every offscreen caster.
export function RegionalCubes({blocks,...props}:Parameters<typeof Cubes>[0]){
 const regions=useMemo(()=>{
  const groups=new Map<string,Block[]>();
  for(const block of blocks){
   const [x,,z]=block.p,key=Math.floor((x+40)/80)+':'+Math.floor((z+40)/80);
   let group=groups.get(key);
   if(!group)groups.set(key,group=[]);
   group.push(block);
  }
  return [...groups];
 },[blocks]);
 return <>{regions.map(([key,part])=><Cubes key={key} blocks={part} {...props}/>)}</>;
}
export function Box({p=[0,0,0],s=[1,1,1],c,glow=0}:{p?:[number,number,number];s?:[number,number,number];c:string;glow?:number}){return <mesh position={p} scale={s} geometry={boxGeometry} castShadow receiveShadow><meshStandardMaterial color={c} roughness={.8} emissive={c} emissiveIntensity={glow}/></mesh>;}
