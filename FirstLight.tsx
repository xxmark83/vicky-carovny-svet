import {useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {BufferAttribute,BufferGeometry,LineBasicMaterial,LineSegments} from 'three';
import type {Game} from './game';
import {groundHeight,SHRINES} from './game';

const branches=8;
const steps=18;

// Follow the height field so the glow climbs roots and slopes around the shrine.
function rootGeometry(){
 const shrine=SHRINES[0];
 const points:number[]=[];
 const point=(branch:number,step:number)=>{
  const progress=step/steps;
  const radius=1.65+progress*(7+(branch%3)*1.3);
  const angle=branch*Math.PI*2/branches+Math.sin(progress*5+branch)*.22;
  const x=shrine.x+Math.cos(angle)*radius,z=shrine.z+Math.sin(angle)*radius;
  return [x,groundHeight({x,z})+.12,z];
 };
 for(let step=0;step<steps;step++){
  for(let branch=0;branch<branches;branch++){
   points.push(...point(branch,step),...point(branch,step+1));
  }
 }
 return new BufferGeometry().setAttribute('position',new BufferAttribute(new Float32Array(points),3));
}

export function FirstLight({game}:{game:Game}){
 const roots=useRef<LineSegments<BufferGeometry,LineBasicMaterial>>(null);
 const geometry=useMemo(rootGeometry,[]);
 useFrame(()=>{
  const mesh=roots.current;
  if(!mesh)return;
  const pulse=game.shrinePulse[0];
  mesh.visible=pulse>0;
  if(!mesh.visible)return;
  const age=8-pulse;
  mesh.geometry.setDrawRange(0,Math.floor(Math.min(1,age/1.6)*steps)*branches*2);
  mesh.material.opacity=Math.min(1,pulse/4)*.95;
 });
 return <lineSegments ref={roots} geometry={geometry} visible={false}>
  <lineBasicMaterial color="#ffd074" transparent depthWrite={false} toneMapped={false}/>
 </lineSegments>;
}
