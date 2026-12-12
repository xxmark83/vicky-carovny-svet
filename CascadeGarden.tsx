import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import {basins} from './riverbank';
import {CASCADES} from './valleyLayout';
import {weatherForWorld,atmosphereForWorld} from './weather';
import {cascadeCraft,sprayArc} from './cascadeCraft';
import type {Game} from './game';

export function CascadeGarden({game,low}:{game:Game;low:boolean}){
 const group=useRef<T.Group>(null);
 const bow=useMemo(()=>new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}),[]);
 useEffect(()=>()=>bow.dispose(),[bow]);
 const terrain=useMemo(()=>CASCADES.map((b,i)=>({
  body:cascadeCraft(i,low),prism:sprayArc(b.width)
 })),[low]);
 useEffect(()=>()=>{for(const t of terrain){t.body.dispose();t.prism.dispose();}},[terrain]);
 useFrame(({camera})=>{
  const w=weatherForWorld(game),air=atmosphereForWorld(game);
  const alpha=T.MathUtils.smoothstep(w.daylight,.3,.85)*(1-w.overcast)*(1-air.rainbow);
  bow.opacity=.38*alpha;
  group.current!.children.forEach((g,i)=>{
   const p=basins[i];
   g.visible=camera.position.distanceToSquared(g.position)<(low?58:96)**2;
   if(g.visible){
    const prism=g.children[1];
    prism.visible=alpha>.025&&camera.position.z>p.z+3.3;
   }
  });
 });
 return <group ref={group}>{terrain.map(({body,prism},i)=>{
  const p=basins[i];
  return <group key={i} position={[p.x,p.y,p.z]}>
   <mesh geometry={body} receiveShadow castShadow={!low}>
    <meshStandardMaterial side={T.DoubleSide} vertexColors roughness={.78}/>
   </mesh>
   <mesh geometry={prism} renderOrder={2} material={bow}/>
  </group>;
 })}</group>;
}
