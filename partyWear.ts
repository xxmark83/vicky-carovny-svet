import * as T from 'three';
import {useLayoutEffect,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {MeshStandardNodeMaterial} from 'three/webgpu';
import {attribute,normalView,positionViewDirection,smoothstep,uniform,vec3} from 'three/tsl';
import {starMantle} from './starMantle';
import {wolfFur} from './wolfFur';
import {lightWeather} from './mist';
import type {PartyModel} from './partyModels';
import type {Game} from './game';

export function makeWear(actor:PartyModel,low:boolean){
 const base=actor.surface;
 if(!(base instanceof T.SkinnedMesh))throw Error('Missing party rig');
 const wolf=actor.role==='wolf';
 const geometry=wolf?wolfFur(base,low):starMantle(base,low);
 const mat=new MeshStandardNodeMaterial({
  color:0xffffff,side:T.DoubleSide,roughness:wolf?.82:.48,metalness:wolf?0:.18,
  vertexColors:true,map:wolf?actor.material.map:null
 });
 const edge=uniform(0);
 const silhouette=normalView.dot(positionViewDirection).abs().oneMinus().clamp().pow(3);
 const glow=vec3(.014,.019,.027).add(vec3(1,.74,.34).mul(silhouette.mul(edge)));
 mat.emissiveNode=glow;
 if(!wolf){
  const dye=attribute('color','vec3');
  const brass=smoothstep(.57,.84,dye.r);
  const opal=smoothstep(.61,.96,dye.g).mul(smoothstep(.55,.89,dye.b));
  mat.emissiveNode=glow.add(dye.mul(brass.mul(.48).add(opal.mul(.74))));
  mat.roughnessNode=brass.mul(-.31).add(.62);
 }
 const layer=new T.SkinnedMesh(geometry,mat);
 layer.name=geometry.name;
 layer.bind(base.skeleton,base.bindMatrix);
 layer.layers.mask=base.layers.mask;layer.frustumCulled=false;
 layer.receiveShadow=true;layer.castShadow=!low&&!wolf;
 base.add(layer);
 return {layer,edge,dispose(){
  layer.removeFromParent();geometry.dispose();mat.dispose();
  // The host releases the shared skeleton and its original colour map.
 }};
}

export function usePartyWear(actor:PartyModel|null,game:Game,low:boolean){
 const detail=useRef<ReturnType<typeof makeWear>|null>(null);
 useLayoutEffect(()=>{
  if(!actor)return;
  detail.current=makeWear(actor,low);
  return ()=>{detail.current?.dispose();detail.current=null;};
 },[actor,low]);
 useFrame(({clock})=>{
  const piece=detail.current;
  if(!piece||!actor||game.mode==='paused')return;
  const w=lightWeather(game);
  piece.edge.value=.062+.17*w.sunlight;
  if(actor.face)actor.face.rim.value=piece.edge.value;
  const shape=piece.layer.morphTargetInfluences;
  if(!shape||actor.role!=='vicky')return;
  const t=game.mode==='menu'?clock.elapsedTime:game.mode==='intro'?game.introTime:game.elapsed+game.portalTime;
  const run=T.MathUtils.clamp(game.heroSpeed/3.64,0,1);
  shape[0]=.19*Math.sin(t*2.35)+.49*run*Math.sin(game.heroGait-.72)+w.rain*.13*Math.cos(t*4.2);
  shape[1]=.055+.04*Math.sin(t*2.15)+(game.flying?.83:run*.53)+.07*run*Math.sin(game.heroGait*2);
 },-1);
}
