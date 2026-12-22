import {useEffect,useLayoutEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import {materialColor,positionLocal,sin,smoothstep,uniform,vec3} from 'three/tsl';
import {useParty} from './partyModels';
import type {Game} from './game';
import type {KingdomRole} from './kingdomMotion';
import {CASCADES,CASTLE,BRIDGE,valleyElevation} from './valleyLayout';
import {groundHeight} from './terrain';
import {weatherForWorld} from './weather';
import {useHeroFadeMaterial} from './OcclusionMaterial';
import {FOREST_COTTAGES} from './forestPlaces';
import {cottageBase} from './valleyCraft';
import {entranceTrees} from './groves';
import {KingdomGardens} from './KingdomGardens';
import {PATH} from './map';

type Placement=[x:number,y:number,z:number,sx:number,sy:number,sz:number,yaw?:number];
type Props={game:Game;low:boolean;calm:boolean};
type Spec={name:KingdomRole;sites:Placement[];range:number;shade?:boolean};
const rockBanks=CASCADES.flatMap(({x,z,top,bottom,width},i)=>[-1,1].flatMap((side):Placement[]=>{
 const base=x+side*(width*.5+4.25),h=top-bottom;
 return [
  [base,bottom+h*.41,z-3.1,11.9,h*1.24,12.8,side*(.14+i*.36)],
  [base+side*2.7,bottom+h*.17,z-.92,10.5,h*.65,7.3,side*1.83]
 ];
}));
const bridgeY=valleyElevation(BRIDGE.z);
const bridgeLanterns:Placement[]=[-1,1].flatMap(side=>[-8,-4,0,4,8].map((z):Placement=>
 [BRIDGE.x+side*4.86,bridgeY+1.23,BRIDGE.z+z,.92,.92,.92,side*.54]));
function forestSites(game:Game,low:boolean):Spec[]{
 const byTrail:Placement[]=[];
 const trees=entranceTrees(game.layout.obstacles);
 for(let i=0;i<trees.length;i++){
  const p=trees[i],h=p.height*.76;
  if(low&&i%2)continue;
  byTrail.push([p.x,groundHeight(p)+.45*h,p.z,h*1.18,h,h*1.13,i*1.76]);
 }
 // Reuse tree colliders at significant turns. Never plant a new trunk on the route.
 const anchors=PATH.slice(1,-1);
 for(const [i,p] of anchors.entries()){
  let best=16,tree;
  for(const o of game.layout.obstacles){
   if(o.kind!=='tree')continue;
   const d=(o.x-p.x-(i%2?8:-8))**2+(o.z-p.z+3)**2;
   if(d<best){best=d;tree=o;}
  }
  if(tree&&tree.z>CASTLE.z+62)byTrail.push([tree.x,groundHeight(tree)+4.72,tree.z,13.4,10.35,12.9,i*.91]);
 }
 const home=FOREST_COTTAGES[0],mill=FOREST_COTTAGES[1],castleY=groundHeight(CASTLE);
 const treesByWater:Placement[]=CASCADES.map((p,i)=>[p.x+(i%2?-1:1)*(p.width*.5+6),p.top+3.01,p.z-3,11.1,8.2,10.5,i*.74]);
 const roofs:Placement[]=[[-18.7,castleY+12.9,CASTLE.z-13.5,20,27.7,19,.16],
  [18.8,castleY+11.7,CASTLE.z-12.5,19,25,18,-.34]];
 return [
  {name:'cottage',range:137,shade:true,sites:[[home.x,cottageBase(home)+4.09,home.z,12.4,8.41,9.54]]},
  {name:'mill',range:129,shade:true,sites:[[mill.x,cottageBase(mill)+3.27,mill.z,9.24,10.28,11.2]]},
  {name:'tower',range:390,sites:roofs},
  {name:'arch',range:101,sites:[[0,2.63,-18.4,12.7,6.85,6.6,0]]},
  {name:'rock',range:low?78:172,sites:rockBanks},
  {name:'tree',range:low?53:92,sites:[...byTrail,...treesByWater]},
  {name:'pink',range:low?44:86,sites:[[-5.7,3.54,-8.6,8.8,7.8,7.2,.25],[6.5,3.4,-12,8.8,7.65,7.6,-.74],
   [home.x-5.3,cottageBase(home)+3.12,home.z+1,7.9,7.1,6.8,-1.05]]},
  {name:'lantern',range:low?36:78,sites:[...bridgeLanterns,
   [-3.23,3.54,8.52,1.34,1.34,1.34,.32],[3.32,3.57,8.56,1.34,1.34,1.34,-.32],
   [home.x-1.42,cottageBase(home)+2.32,home.z+2.55,.67,.67,.67],
   [home.x+1.42,cottageBase(home)+2.32,home.z+2.55,.67,.67,.67]]}
 ];
}
function desertSites(game:Game):Spec[]{
 const place={x:52,z:-117};
 const lamps:Placement[]=game.layout.path.slice(1,-1).flatMap(p=>[-1,1].map((s):Placement=>{
  const x=p.x+s*5,z=p.z+4;return [x,game.floor({x,z})+3.44,z,.97,.97,.97,s*.36];
 }));
 return [
  {name:'palace',range:290,sites:[[0,15.35,-317,53,38,22,0],[place.x,game.floor(place)+20.88,place.z,14.4,12.25,14.1,0]]},
  {name:'lantern',range:63,sites:lamps}
 ];
}

// Repeated props share their decoded geometry. Only visible instances are
// submitted; immutable transforms stay on the GPU between visibility changes.
function Landmarks({name,sites,range,shade,game,low,calm}:Props&Spec){
 const model=useParty(name),batch=useRef<T.InstancedMesh>(null);
 const mat=useHeroFadeMaterial(game);
 const kit=useMemo(()=>{
  const t=uniform(0),glow=uniform(.12);
  const local=positionLocal;
  if(name==='tree'||name==='pink'){
   const tips=smoothstep(.03,.46,local.y);
   const shift=sin(t.mul(1.48).add(local.x.mul(4.5)).add(local.z.mul(1.32))).mul(.012).mul(tips);
   mat.positionNode=local.add(vec3(shift,shift.mul(.19),shift.mul(.39)));
  }
  if(name==='lantern'){
   const glass=smoothstep(.38,.77,materialColor.r).mul(smoothstep(.07,.21,materialColor.g));
   mat.emissiveNode=materialColor.rgb.mul(glow.mul(glass).add(.24));
  }else if(name==='cottage'||name==='mill'){
   const panes=smoothstep(.56,.91,materialColor.r).mul(smoothstep(.28,.65,materialColor.g))
    .mul(smoothstep(.09,.32,materialColor.b).oneMinus());
   mat.emissiveNode=materialColor.rgb.mul(glow.mul(panes).add(.22));
  }else mat.emissiveNode=materialColor.rgb.mul(name==='tower'||name==='palace'?.21:.165);
  mat.roughness=.83;
  const o=new T.Object3D();
  const items=sites.map(([x,y,z,sx,sy,sz,a=0])=>{
   o.position.set(x,y,z);o.rotation.set(0,a,0);o.scale.set(sx,sy,sz);o.updateMatrix();
   return {matrix:o.matrix.clone(),sphere:new T.Sphere(o.position.clone(),Math.max(sx,sy,sz)*.74)};
  });
  return {t,glow,items,frustum:new T.Frustum(),vp:new T.Matrix4(),last:-1,flags:new Uint8Array(items.length)};
 },[mat,name,sites]);
 useLayoutEffect(()=>{
  // Dispose instance attributes here. The pool owns the geometry and texture.
  const mesh=batch.current;
  return ()=>{mesh?.dispose();};
 },[model,mat,sites.length]);
 useEffect(()=>{
  if(!model)return;
  mat.map=model.material.map;mat.needsUpdate=true;kit.last=-1;
  return ()=>{mat.map=null;};
 },[model,mat,kit]);
 useFrame(({camera})=>{
  const b=batch.current;if(!b||!model||!mat.map)return;
  if(game.mode!=='paused'){
   const t=game.mode==='intro'?game.introTime:game.elapsed+game.portalTime;
   kit.t.value=calm?0:t;
   if(name==='lantern'||name==='mill'||name==='cottage')
    kit.glow.value=.64+(1-weatherForWorld(game).daylight)*1.95+(calm?0:.071*Math.sin(t*4.3));
  }
  kit.frustum.setFromProjectionMatrix(kit.vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),camera.coordinateSystem);
  let count=0,dirty=kit.last<0;
  for(let i=0;i<kit.items.length;i++){
   const {sphere,matrix}=kit.items[i];
   const draw=camera.position.distanceToSquared(sphere.center)<(range+sphere.radius)**2&&kit.frustum.intersectsSphere(sphere);
   if(+draw!==kit.flags[i]){dirty=true;kit.flags[i]=+draw;}
   if(draw){if(dirty)b.setMatrixAt(count,matrix);count++;}
  }
  b.visible=count>0;b.count=count;
  if(dirty&&count>0){b.instanceMatrix.clearUpdateRanges();b.instanceMatrix.addUpdateRange(0,count*16);b.instanceMatrix.needsUpdate=true;}
  kit.last=count;
 });
 if(!model)return null;
 return <instancedMesh ref={batch} name={'Kingdom '+name} args={[model.surface.geometry,mat,sites.length]}
  dispose={null} frustumCulled={false} visible={false} receiveShadow castShadow={!!shade&&!low}/>;
}

export function KingdomScenery(props:Props){
 const {game,low}=props;
 const sets=useMemo(()=>game.desert?desertSites(game):forestSites(game,low),[game,low]);
 return <>{!game.desert&&<KingdomGardens game={game} low={low}/>}{sets.map(spec=><Landmarks key={spec.name} {...props} {...spec}/>)}</>;
}
