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
   glass.color.setRGB(1.05+glow*1.52,.83+glow*.94,.72+glow*.39);
   wheels.current[i]!.rotation.z=windAngle(t,i,calm);
   marker.quaternion.copy(camera.quaternion);
   drops.forEach(([x,y,z],j)=>{
    marker.position.set(x,y,z+.45).add(at);
    const pulse=calm?1:1+.05*Math.sin(t*2.7+j*2.1);
    marker.scale.setScalar((j===1?2.45:2.08)*pulse*Math.sqrt(glow));
    marker.updateMatrix();mesh.setMatrixAt(n++,marker.matrix);
   });
  });
  mesh.visible=n>0;mesh.count=n;mesh.instanceMatrix.needsUpdate=true;
 });
 return <>
  {parts.map(({at,pieces:[building,lamps,rotor],glass},i)=><group position={at} key={i} ref={o=>{frames.current[i]=o;}} dispose={null}>
   <mesh geometry={building} material={body} castShadow={!low} receiveShadow/>
   <mesh geometry={lamps} material={glass}/>
   <mesh position={hub} ref={o=>{wheels.current[i]=o;}} geometry={rotor} material={body} castShadow={!low} receiveShadow/>
  </group>)}
  <instancedMesh ref={lights} args={[undefined,undefined,FOREST_COTTAGES.length*drops.length]} frustumCulled={false}>
   <planeGeometry/><meshBasicMaterial map={soft} color="#ffac46" opacity={.49} transparent depthWrite={false}
    blending={T.AdditiveBlending} toneMapped={false}/>
  </instancedMesh>
 </>;
}
