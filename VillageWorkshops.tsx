import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import type {Game} from './game';
import {FOREST_COTTAGES} from './forestPlaces';
import {lightWeather} from './mist';
import {halo} from './glowTextures';
import {cottageBase} from './valleyCraft';
import {drops,hub,workshop,windAngle} from './villageWorkshop';
import {useHeroFadeMaterial} from './OcclusionMaterial';

export function VillageWorkshops({game,low,calm}:{game:Game;low:boolean;calm:boolean}){
 const frames=useRef<Array<T.Group|null>>([]),wheels=useRef<Array<T.Mesh|null>>([]);
 const splashes=useRef<T.InstancedMesh>(null);
 const lights=useRef<T.InstancedMesh>(null);
 const body=useHeroFadeMaterial(game);
 body.vertexColors=true;body.side=T.DoubleSide;
 const parts=useMemo(()=>FOREST_COTTAGES.map((house,i)=>({
  pieces:workshop(i,low),glass:new T.MeshBasicMaterial({vertexColors:true}),
  at:new T.Vector3(house.x,cottageBase(house),house.z)
 })),[low]);
 const soft=useMemo(()=>halo(),[]);
 const marker=useMemo(()=>new T.Object3D(),[]);
 useEffect(()=>()=>soft.dispose(),[soft]);
 useEffect(()=>()=>{for(const p of parts){p.pieces.forEach(g=>g.dispose());p.glass.dispose();}},[parts]);
 useFrame(({camera,clock})=>{
  const t=game.mode==='menu'?clock.elapsedTime:game.mode==='intro'?game.introTime:game.elapsed+game.portalTime;
  const climate=lightWeather(game),mesh=lights.current!;
  let n=0;
  parts.forEach(({at,glass},i)=>{
   const group=frames.current[i]!;
   group.visible=camera.position.distanceToSquared(at)<(low?46:84)**2;
   if(!group.visible)return;
   const returned=game.lantern.stage===2&&i===0;
   const glow=(returned?1.55:1)*climate.lamp;
   const fire=glow*(calm?1:1+.065*Math.sin(t*3+i)+.028*Math.cos(t*7.3+i));
   glass.color.setRGB(1.17+fire*1.79,.83+fire*.93,.68+fire*.31);
   wheels.current[i]!.rotation.z=windAngle(t,i,calm);
   marker.quaternion.copy(camera.quaternion);
   drops.forEach(([x,y,z],j)=>{
    marker.position.set(x,y,z+.45).add(at);
    const pulse=calm?1:1+.05*Math.sin(t*2.7+j*2.1);
    marker.scale.setScalar((j===1?2.45:2.08)*pulse*Math.sqrt(glow));
    marker.updateMatrix();mesh.setMatrixAt(n++,marker.matrix);
   });
  });
  mesh.visible=n>0;mesh.count=n;if(n)mesh.instanceMatrix.needsUpdate=true;
  const spray=splashes.current!;
  spray.visible=!!frames.current[1]?.visible&&!calm;
  if(!spray.visible)return;
  marker.rotation.set(0,0,.28);
  for(let k=0;k<spray.count;k++){
   const v=(t*1.19+k*.618)%1;
   const hit=k%3===0;
   const x=hit?6.37+.91*v:5.46+1.11*v;
   const y=hit?1.55+1.7*v*(1-v):4.58-.62*v-2.41*v*v;
   marker.position.set(x,y,2.96+.32*Math.cos(k*2.45)).add(parts[1].at);
   const size=Math.sin(Math.PI*v);
   marker.scale.set(.049*size,(hit?.08:.31)*size,.052*size);
   marker.updateMatrix();spray.setMatrixAt(k,marker.matrix);
  }
  spray.instanceMatrix.needsUpdate=true;
 });
 return <>
  {parts.map(({at,pieces:[building,lamps,rotor],glass},i)=><group position={at} key={i} ref={o=>{frames.current[i]=o;}} dispose={null}>
   <mesh geometry={building} material={body} castShadow={!low} receiveShadow/>
   <mesh geometry={lamps} material={glass}/>
   <mesh position={hub} ref={o=>{wheels.current[i]=o;}} geometry={rotor} material={body} castShadow={!low} receiveShadow/>
  </group>)}
  <instancedMesh ref={splashes} args={[undefined,undefined,low?23:46]} frustumCulled={false}>
   <octahedronGeometry/><meshBasicMaterial color="#a6faff" toneMapped={false}/>
  </instancedMesh>
  <instancedMesh ref={lights} args={[undefined,undefined,FOREST_COTTAGES.length*drops.length]} frustumCulled={false}>
   <planeGeometry/><meshBasicMaterial map={soft} color="#ffac46" opacity={.49} transparent depthWrite={false}
    blending={T.AdditiveBlending} toneMapped={false}/>
  </instancedMesh>
 </>;
}
