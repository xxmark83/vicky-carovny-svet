import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import type {Game} from './game';
import {CASTLE} from './valleyLayout';
import {MeadowBorders} from './MeadowBorders';
import {highCourt,riverReach} from './valleyArt';
import {weatherForWorld} from './weather';
import {useHeroFadeMaterial} from './OcclusionMaterial';

export function ValleyDetails({game,low}:{game:Game;low:boolean}){
 const silhouette=useRef<T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>>(null);
 const rivers=useRef<(T.Mesh|null)[]>([]);
 const river=useHeroFadeMaterial(game);
 river.vertexColors=true;river.side=T.DoubleSide;
 const pieces=useMemo(()=>[0,1,2].map(i=>riverReach(i,low)),[low]);
 const horizon=useMemo(highCourt,[]);
 useEffect(()=>()=>pieces.forEach(g=>g.dispose()),[pieces]);
 useEffect(()=>()=>horizon.dispose(),[horizon]);
 useFrame(({camera})=>{
  const castle=silhouette.current!,d=camera.position.distanceTo(castle.position);
  const far=T.MathUtils.smoothstep(d,212,340)*(1-T.MathUtils.smoothstep(camera.position.y,70,105));
  castle.visible=far>.01;
  if(castle.visible){
   castle.scale.setScalar(1+far*.66);
   castle.material.opacity=far*.94;
   const w=weatherForWorld(game);
   castle.material.color.setRGB(.47+.79*w.daylight,.56+.52*w.daylight,.78+.38*w.daylight);
  }
  rivers.current.forEach((mesh,i)=>{
   const b=pieces[i].boundingSphere!;
   if(mesh)mesh.visible=camera.position.distanceToSquared(b.center)<(b.radius+(low?60:119))**2;
  });
 });
 return <>
  <MeadowBorders game={game} low={low}/>
  <mesh ref={silhouette} position={[CASTLE.x,94,CASTLE.z-12]} geometry={horizon}>
   <meshBasicMaterial vertexColors fog={false} transparent depthWrite={false}/>
  </mesh>
  {pieces.map((geo,i)=><mesh ref={m=>{rivers.current[i]=m;}} key={i} geometry={geo}
    material={river} receiveShadow/>)}
 </>;
}
