import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import {cos,positionLocal,sin,uniform,vec3} from 'three/tsl';
import {useHeroFadeMaterial} from './OcclusionMaterial';
import type {Game} from './game';
import {basins} from './riverbank';
import {riparianArt} from './willowArt';
import {lightWeather} from './mist';

export function Willows({game,low,calm}:{game:Game;low:boolean;calm:boolean}){
 const parts=useMemo(()=>Array.from({length:basins.length+2},(_,i)=>riparianArt(i,low)),[low]);
 const groups=useRef<Array<T.Group|null>>([]);
 const wood=useHeroFadeMaterial(game),fronds=useHeroFadeMaterial(game);
 const time=useMemo(()=>uniform(0),[]),wind=useMemo(()=>uniform(0),[]);
 const light=useMemo(()=>new T.MeshBasicMaterial({vertexColors:true}),[]);
 useMemo(()=>{
  for(const mat of [wood,fronds]){mat.side=T.DoubleSide;mat.vertexColors=true;}
  const wave=positionLocal.z.mul(.41).add(time);
  const amplitude=wind.mul(positionLocal.y.mul(-.17).add(1.47).clamp(.05,1));
  fronds.positionNode=positionLocal.add(vec3(sin(wave).mul(.126),0,cos(wave.mul(.84)).mul(.064)).mul(amplitude));
 },[wood,fronds,wind,time]);
 useEffect(()=>()=>parts.forEach(batch=>batch.forEach(g=>g.dispose())),[parts]);
 useEffect(()=>()=>light.dispose(),[light]);
 useFrame(({camera})=>{
  const weather=lightWeather(game);
  time.value=game.elapsed*1.52;
  wind.value=calm?0:1;
  light.color.setScalar(1+weather.lamp*1.65);
  groups.current.forEach((g,i)=>{
   if(g)g.visible=parts[i][0].boundingSphere!.center.distanceToSquared(camera.position)<(low?30:54)**2;
  });
 });
 return <>{parts.map(([bough,leaves,dewdrops],i)=>
  <group key={i} ref={o=>{groups.current[i]=o;}} dispose={null}>
   <mesh geometry={bough} material={wood} castShadow={!low} receiveShadow/>
   <mesh geometry={leaves} material={fronds} receiveShadow={!low}/>
   <mesh geometry={dewdrops} material={light}/>
  </group>)}</>;
}
