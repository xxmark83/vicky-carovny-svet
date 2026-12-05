import {useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import type {Group,Mesh} from 'three';
import {MathUtils} from 'three';
import type {Game} from './game';
import {DESERT_SHRINES,FIRST_OASIS,oasisChannelProgress,oasisPond} from './desert';
import {Box} from './Voxel';

const source=-4.6;
const outlet=2.7;
const length=outlet-source;
const shrine=DESERT_SHRINES[FIRST_OASIS];
const pond=oasisPond(FIRST_OASIS);
const heading=Math.atan2(pond.x-shrine.x,pond.z-shrine.z);

export function OasisSluice({game}:{game:Game}){
 const lever=useRef<Group>(null);
 const water=useRef<Mesh>(null);
 const highlights=useRef<Group>(null);
 useFrame(()=>{
  const restored=game.shrines.has(FIRST_OASIS),pulse=game.shrinePulse[FIRST_OASIS];
  const turn=restored?MathUtils.smoothstep(8-pulse,0,.45):0;
  const flow=oasisChannelProgress(restored,pulse);
  lever.current!.rotation.y=(1-turn)*Math.PI/2;
  const stream=water.current!;
  stream.visible=flow>0;
  stream.scale.z=Math.max(.001,flow);
  stream.position.z=source+length*flow/2;
  highlights.current!.children.forEach((dash,i)=>{
   const progress=((game.elapsed*.52+i/8)%1)*flow;
   dash.visible=flow>.03;
   dash.position.z=source+progress*length;
  });
 });

 return <group position={[shrine.x,0,shrine.z]} rotation={[0,heading,0]}>
  <Box p={[0,.045,(source+outlet)/2]} s={[1.3,.09,length]} c="#9a663b"/>
  {[-1,1].map(side=><group key={side}>
   <Box p={[side*.73,.13,(source+outlet)/2]} s={[.24,.26,length]} c="#d8a86c"/>
   <Box p={[side*.86,.64,0]} s={[.44,1.28,.6]} c="#b77e49"/>
   <Box p={[side*.86,1.25,0]} s={[.5,.15,.68]} c="#5bb4a4"/>
  </group>)}
  <Box p={[0,1.42,0]} s={[2.15,.22,.52]} c="#edbd79"/>
  <group ref={lever} position={[0,1.58,0]} rotation={[0,Math.PI/2,0]}>
   <Box p={[0,.17,0]} s={[.2,.34,.2]} c="#7d5842"/>
   <Box p={[0,.36,0]} s={[.29,.19,1.42]} c="#56b5aa" glow={.15}/>
   <Box p={[0,.4,.7]} s={[.37,.24,.28]} c="#f8ce79"/>
  </group>
  <Box p={[0,.1,source-.42]} s={[2.2,.2,1.2]} c="#b37c4a"/>
  <Box p={[0,.24,source-.46]} s={[1.56,.16,.75]} c="#39a4a4"/>
  <mesh ref={water} position={[0,.14,source]} visible={false}>
   <boxGeometry args={[1.17,.06,length]}/>
   <meshStandardMaterial color="#42cac2" emissive="#197673" emissiveIntensity={.3} roughness={.3}/>
  </mesh>
  <group ref={highlights} visible>
   {Array.from({length:8},(_,i)=><mesh key={i} position={[(i%3-1)*.28,.18,source]} visible={false}>
    <boxGeometry args={[.21,.015,.07]}/><meshBasicMaterial color="#b4f6ed"/>
   </mesh>)}
  </group>
 </group>;
}
