import {basins,riverBank} from './riverbank';
import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import type {Game} from './game';
import {weatherForWorld} from './weather';
import {FOREST_COTTAGES} from './forestPlaces';
import {useHeroFadeMaterial} from './OcclusionMaterial';
import {welcomeGrove,woodlandFloor,trailLamps} from './groves';
import {cottageCraft,castleCraft,bridgeCraft} from './valleyCraft';

export function Storybook({game,low}:{game:Game;low:boolean}){
 const trees=game.layout.obstacles;
 const matte=useHeroFadeMaterial(game);
 matte.vertexColors=true;
 matte.side=T.DoubleSide;
 const glass=useMemo(()=>new T.MeshBasicMaterial({vertexColors:true}),[]);
 const windows=useMemo(()=>new T.MeshBasicMaterial({vertexColors:true}),[]);
 const groups=useRef<Array<T.Group|null>>([]);
 const parts=useMemo(()=>{
  const list:{body:T.BufferGeometry;light?:T.BufferGeometry;range:number;shadow:boolean}[]=[];
  const place=([body,light]:T.BufferGeometry[],range=Infinity,shadow=true)=>list.push({body,light,range,shadow});
  place([welcomeGrove(trees,low)],115);
  for(const g of woodlandFloor(low))place([g],low?36:68,false);
  basins.forEach((_,i)=>place([riverBank(i,low)],low?54:95,false));
  place(trailLamps(),Infinity,false);
  place(bridgeCraft());
  place(castleCraft());
  FOREST_COTTAGES.forEach((_,i)=>place(cottageCraft(i,low)));
  return list;
 },[trees,low]);
 useFrame(({camera})=>{
  const night=1-weatherForWorld(game).daylight;
  glass.color.setRGB(1.38+night*.6,1.14+night*.33,.94+night*.12);
  const home=game.lantern.stage===2;
  const glow=home?1.14+.09*Math.sin(game.elapsed*3.4):.46;
  windows.color.setRGB(.85+glow*(1.9+night*1.9),.77+glow*(.86+night),.69+glow*.47);
  for(let i=0;i<parts.length;i++){
   const group=groups.current[i],{body,range}=parts[i],sphere=body.boundingSphere!;
   if(group)group.visible=camera.position.distanceToSquared(sphere.center)<(range+sphere.radius)**2;
  }
 });
 useEffect(()=>()=>{for(const {body,light} of parts){body.dispose();light?.dispose();}},[parts]);
 useEffect(()=>()=>{glass.dispose();windows.dispose();},[glass,windows]);
 return <group dispose={null}>{parts.map(({body,light,shadow},i)=>
  <group key={i} ref={ref=>{groups.current[i]=ref;}}>
   <mesh geometry={body} material={matte} castShadow={shadow&&!low} receiveShadow/>
   {light&&<mesh geometry={light} material={i>=parts.length-FOREST_COTTAGES.length?windows:glass}/>}
  </group>)}</group>;
}
