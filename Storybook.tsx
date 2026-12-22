import {useParty} from './partyModels';
import {MeshBasicNodeMaterial} from 'three/webgpu';
import {attribute,positionLocal,sin,smoothstep,uniform,vec3} from 'three/tsl';
import {breezeAt,lightWeather} from './mist';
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

export function Storybook({game,low,calm}:{game:Game;low:boolean;calm:boolean}){
 const trees=game.layout.obstacles;
 const cottage=!!useParty('cottage'),mill=!!useParty('mill');
 const matte=useHeroFadeMaterial(game);
 matte.vertexColors=true;
 matte.side=T.DoubleSide;
 const flowers=useHeroFadeMaterial(game);
 const motion=useMemo(()=>{
  const t=uniform(0),wind=uniform(0),dusk=uniform(0),step=uniform(new T.Vector3());
  const a=attribute('sway','float'),ink=attribute('color','vec3');
  const gust=sin(positionLocal.z.mul(.37).add(positionLocal.x.mul(.12)).add(t.mul(1.7)));
  const sway=gust.mul(a).mul(wind);
  flowers.side=T.DoubleSide;flowers.vertexColors=true;
  const away=positionLocal.sub(step);
  const brush=away.dot(away).mul(.52).oneMinus().max(0).mul(a);
  flowers.positionNode=positionLocal.add(vec3(sway.mul(.216),sway.mul(sway).mul(.023),sway.mul(.073)))
   .add(vec3(away.x,-.14,away.z).mul(brush));
  const bell=smoothstep(.71,.95,ink.r).mul(a);
  flowers.colorNode=vec3(1,.99,.96).add(vec3(.44,.35,.13).mul(gust.add(1)).mul(a));
  flowers.emissiveNode=ink.mul(bell).mul(dusk);
  return {t,wind,dusk,step};
 },[flowers]);
 // The glowing panes must disappear along with the lamp housing when
 // the camera crosses a lamp. Share the existing player and fade uniforms.
 const glass=useMemo(()=>{
  const m=new MeshBasicNodeMaterial({vertexColors:true,alphaTest:.5});
  m.opacityNode=matte.opacityNode;
  return m;
 },[matte]);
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
 const viewCenter=useMemo(()=>new T.Vector3(),[]);
 useFrame(({camera,scene})=>{
  const fogFar=scene.fog instanceof T.Fog?Math.max(100,scene.fog.far):Infinity;
  const night=1-weatherForWorld(game).daylight;
  const t=game.mode==='intro'?game.introTime:game.elapsed+game.portalTime;
  const w=lightWeather(game);
  if(calm||game.flying||game.mode!=='playing')motion.step.value.y=-100;
  else motion.step.value.set(game.player.x,game.standing(game.player)+game.player.y+.32,game.player.z);
  motion.t.value=calm?0:t;motion.wind.value=calm?0:breezeAt(t)+w.rain*.43;
  motion.dusk.value=.23+night*1.52;
  glass.color.setRGB(1.38+night*.6,1.14+night*.33,.94+night*.12);
  const home=game.lantern.stage===2;
  const glow=home?1.14+.09*Math.sin(game.elapsed*3.4):.46;
  windows.color.setRGB(.85+glow*(1.9+night*1.9),.77+glow*(.86+night),.69+glow*.47);
  for(let i=0;i<parts.length;i++){
   const group=groups.current[i],{body,range}=parts[i],sphere=body.boundingSphere!;
   const house=i-(parts.length-FOREST_COTTAGES.length);
   if(group)group.visible=!(house===0&&cottage||house===1&&mill)
    &&camera.position.distanceToSquared(sphere.center)<(range+sphere.radius)**2
    &&-viewCenter.copy(sphere.center).applyMatrix4(camera.matrixWorldInverse).z<fogFar+sphere.radius+12;
  }
 });
 useEffect(()=>()=>{for(const {body,light} of parts){body.dispose();light?.dispose();}},[parts]);
 useEffect(()=>()=>{glass.dispose();windows.dispose();},[glass,windows]);
 return <group dispose={null}>{parts.map(({body,light,shadow},i)=>
  <group key={i} ref={ref=>{groups.current[i]=ref;}}>
   <mesh geometry={body} material={body.hasAttribute('sway')?flowers:matte} castShadow={shadow&&!low} receiveShadow/>
   {light&&<mesh geometry={light} material={i>=parts.length-FOREST_COTTAGES.length?windows:glass}/>}
  </group>)}</group>;
}
