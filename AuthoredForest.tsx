import {crown} from './vistaLayout';
import {breezeAt} from './mist';
import {atmosphereForWorld} from './weather';
import {MirrorSource} from './MirrorSource';
import {positionGeometry,positionLocal,normalView,positionViewDirection,materialColor,mix,sin,smoothstep,uniform,vec3} from 'three/tsl';
import {BRIDGE,CASTLE,forestPoint} from './valleyLayout';
import {memo,useEffect,useMemo,useRef,useState} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import * as THREE from 'three';
import type {MeshStandardNodeMaterial} from 'three/webgpu';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {distance,pathDistance} from './map';
import {OBSTACLES,FOREST_ART_INDICES} from './game';
import {groundHeight as height} from './terrain';
import {CHERRY_TREES,FOREST_COTTAGES} from './forestPlaces';
import {SCENES} from './adventure';
import type {Block} from './world';
import {understory} from './understory';
import {skylineCrown} from './skylineCrown';
import {forestBatch,outsideCorridor} from './forestBatch';
import {pageSizes} from './instancePages';
import type {Game} from './game';

type Asset={near:THREE.BufferGeometry;far:THREE.BufferGeometry;middle?:THREE.BufferGeometry};
let assetRequest:Promise<Asset[]>|undefined;
export function loadForestAssets(){return assetRequest??=Promise.all(['oak','birch','cherry','moss-rock'].map(async name=>{
 const gltf=await new GLTFLoader().loadAsync(`/models/${name}.glb`),near=gltf.scene.getObjectByName('near') as THREE.Mesh,far=gltf.scene.getObjectByName('far') as THREE.Mesh;
 gltf.scene.traverse(o=>{if(o instanceof THREE.Mesh){const m=o.material;for(const v of Array.isArray(m)?m:[m])v.dispose();}});
 const n=near.userData.solidIndexCount;
 let middle:THREE.BufferGeometry|undefined;
 if(n&&n<near.geometry.index!.count){
  // One set of GPU buffers per species. Only the submitted index range differs.
  middle=new THREE.BufferGeometry();
  for(const [name,a] of Object.entries(near.geometry.attributes))middle.setAttribute(name,a);
  middle.setIndex(near.geometry.index);middle.setDrawRange(0,n);
 }
 return {near:near.geometry,far:far.geometry,middle};
})).catch(error=>{assetRequest=undefined;throw error;});}
function fallbackAsset():Asset{const a=new THREE.CylinderGeometry(.18,.35,6,6),b=new THREE.IcosahedronGeometry(2.8,0);a.translate(0,3,0);b.translate(0,7,0);const g=mergeGeometries([a.toNonIndexed(),b])!;g.setAttribute('color',new THREE.Float32BufferAttribute(Array.from({length:g.getAttribute('position').count},()=>[.23,.4,.14]).flat(),3));a.dispose();b.dispose();return {near:g,far:g};}
function layeredRock():Asset{
 const parts=[
  {size:[2.2,.43,1.63],at:[0,.215,0],color:'#758783'},
  {size:[1.98,.45,1.56],at:[.045,.653,-.03],color:'#8b9b93'},
  {size:[1.69,.46,1.32],at:[-.075,1.092,.07],color:'#9da899'},
  {size:[1.42,.16,1.18],at:[-.10,1.366,.05],color:'#819a56'},
  {size:[.54,.06,.47],at:[.355,1.411,.29],color:'#9baa5b'},
 ].map(({size,at,color})=>{
  const g=new THREE.BoxGeometry(...size as [number,number,number]).translate(...at as [number,number,number]);
  const c=new THREE.Color(color),colors=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<g.attributes.position.count;i++)c.toArray(colors,i*3);
  g.setAttribute('color',new THREE.BufferAttribute(colors,3));
  return g;
 });
 const near=mergeGeometries(parts)!;
 parts.forEach(g=>g.dispose());
 return {near,far:near};
}
function TreeBatch({blocks,asset,material,low,game}:{blocks:Block[];asset:Asset;material:MeshStandardNodeMaterial;low:boolean;game:Game}){
 const native=useThree(state=>state.gl.domElement.dataset.renderer==='WebGPU');
 const crown=useMemo(()=>asset.middle?skylineCrown(asset.far):undefined,[asset]);
 useEffect(()=>()=>crown?.dispose(),[crown]);
 const {update,sizes,near,far,middle,sky}=useMemo(()=>({
  sky:[] as THREE.InstancedMesh[],
  update:forestBatch(blocks,asset.far),sizes:pageSizes(blocks.length,native),
  near:[] as THREE.InstancedMesh[],far:[] as THREE.InstancedMesh[],middle:[] as THREE.InstancedMesh[]
 }),[blocks,asset,material,low,native]);
 const solid=useMemo(()=>{
  const m=material.clone();m.alphaTest=0;m.opacityNode=null;
  return m;
 },[material]);
 useEffect(()=>()=>solid.dispose(),[solid]);
 const hero=useMemo(()=>new THREE.Vector3(),[]);
 useFrame(({camera,scene})=>{
  const clearance=update(camera,near,far,low,game.mode==='intro'||game.flying||game.landing||camera.position.y>115,asset.middle?middle:undefined,crown?sky:undefined,scene.fog instanceof THREE.Fog?scene.fog.far:Infinity);
  if(game.mode==='menu')hero.set(3.7,2.1,9.5);
  else hero.set(game.player.x,game.floor(game.player)+game.player.y+1.2,game.player.z);
  const distant=outsideCorridor(clearance,hero.distanceTo(camera.position))?solid:material;
  for(const page of far)page.material=distant;
 });
 return <>
  <MirrorSource>{sizes.map((size,i)=><instancedMesh key={i} visible={false} ref={m=>{near[i]=m!;}}
   args={[asset.near,material,size]} frustumCulled={false} castShadow receiveShadow/>)}</MirrorSource>
  {asset.middle&&<MirrorSource>{sizes.map((size,i)=><instancedMesh key={i} visible={false} ref={m=>{middle[i]=m!;}}
   args={[asset.middle!,material,size]} frustumCulled={false} castShadow receiveShadow/>)}</MirrorSource>}
  {crown&&sizes.map((size,i)=><instancedMesh key={i} visible={false} ref={m=>{sky[i]=m!;}} renderOrder={1}
   args={[crown,solid,size]} frustumCulled={false}/>)}
  {sizes.map((size,i)=><instancedMesh key={i} visible={false} ref={m=>{far[i]=m!;}} renderOrder={1}
   args={[asset.far,material,size]} frustumCulled={false} receiveShadow/>)}
 </>;
}
function RootBeds({low}:{low:boolean}){
 const ref=useRef<THREE.InstancedMesh>(null);
 const trees=useMemo(()=>{
  type Root={x:number;z:number;y:number;radius:number;angle:number};
  const cells=new Map<string,Root[]>();
  for(const o of OBSTACLES){
   if(o.kind!=='tree'||o.radius<.65)continue;
   const key=Math.floor(o.x/28)+':'+Math.floor(o.z/28);
   const cell=cells.get(key)??[];
   cell.push({x:o.x,z:o.z,y:height(o),radius:o.radius,angle:o.variant*2.399+o.x});
   cells.set(key,cell);
  }
  return {cells,max:Math.max(...Array.from(cells.values(),c=>c.length))*9};
 },[]);
 const kit=useMemo(()=>({mesh:understory(low),o:new THREE.Object3D(),color:new THREE.Color()}),[low]);
 useEffect(()=>()=>kit.mesh.dispose(),[kit]);
 useFrame(({camera})=>{
  const batch=ref.current!,{o,color}=kit;
  let n=0;
  const x=Math.floor(camera.position.x/28),z=Math.floor(camera.position.z/28);
  for(let i=x-1;i<=x+1;i++)for(let j=z-1;j<=z+1;j++)for(const p of trees.cells.get(i+':'+j)??[]){
   const d=Math.hypot(p.x-camera.position.x,p.z-camera.position.z,p.y-camera.position.y);
   const v=1-THREE.MathUtils.smoothstep(d,low?12:19,low?17:28);
   if(v<=0)continue;
   const radius=Math.min(1.12,p.radius);
   o.position.set(p.x,p.y-.15*(1-v),p.z);o.scale.set(radius,v,radius);o.rotation.y=p.angle;
   o.updateMatrix();batch.setMatrixAt(n,o.matrix);batch.setColorAt(n++,color.set(p.x%2>0?'#e7ffd1':'#fff0ce'));
  }
  batch.visible=!!n;batch.count=n;
  if(n){batch.instanceMatrix.needsUpdate=true;batch.instanceColor!.needsUpdate=true;}
 });
 return <instancedMesh ref={ref} args={[kit.mesh,undefined,trees.max]} frustumCulled={false} receiveShadow>
  <meshStandardMaterial side={THREE.DoubleSide} vertexColors roughness={.95}/>
 </instancedMesh>;
}
export const AuthoredForest=memo(function AuthoredForest({game,material,low,calm}:{game:Game;calm:boolean;material:MeshStandardNodeMaterial;low:boolean}){
 const [assets,setAssets]=useState<Asset[]>(),fallback=useMemo(fallbackAsset,[]),strata=useMemo(layeredRock,[]);
 useEffect(()=>{let mounted=true;loadForestAssets().then(a=>{if(mounted)setAssets(a);}).catch(()=>{/* Original local geometry remains playable if a model fails to load. */});return()=>{mounted=false;};},[]);
 useEffect(()=>()=>{fallback.near.dispose();strata.near.dispose();},[fallback,strata]);
 const wind=useMemo(()=>uniform(0),[]),force=useMemo(()=>uniform(1),[]);
 useFrame(()=>{wind.value=calm?0:game.mode==='intro'?game.introTime:game.elapsed+game.portalTime;force.value=calm?0:breezeAt(wind.value)+atmosphereForWorld(game).rain*.73;});
 const treeMaterial=useMemo(()=>{
  const m=material.clone();m.map=null;m.vertexColors=true;m.roughness=.91;m.side=THREE.DoubleSide;
  // positionGeometry is in model space. positionLocal already includes the instance transform.
  const exposure=smoothstep(2.8,9,positionGeometry.y);
  const gust=sin(positionLocal.x.mul(.27).add(positionLocal.z.mul(.19)).add(wind.mul(1.22)));
  const flutter=sin(positionLocal.z.mul(2.3).add(wind.mul(2.65)));
  // Backlit leaf edges scatter sunlight. The same wind field moves their shadows.
  if(!low){
   const rim=normalView.dot(positionViewDirection).abs().oneMinus().clamp().pow(2);
   // Striations stay attached to the trunk in local space. The
   // crown grades from cool inner foliage to translucent spring tips.
   const p=positionGeometry;
   const veins=sin(p.x.add(p.z.mul(.69)).mul(32).add(sin(p.y.mul(2.6)).mul(1.24))
    .add(sin(p.z.mul(21).add(p.y.mul(5))).mul(2.36)));
   const bark=mix(vec3(.59,.53,.52),vec3(1.12,1.05,.94),smoothstep(-.96,.28,veins));
   const speckle=sin(p.x.mul(12).add(p.z.mul(8))).mul(sin(p.y.mul(8).sub(p.z.mul(10))));
   const leaf=mix(vec3(.41,.69,.83),vec3(1.15,1.21,.82),smoothstep(3.1,8.8,p.y.add(speckle.mul(.47))));
   m.colorNode=materialColor.rgb.mul(mix(bark,leaf.mul(speckle.mul(.11).add(1)),smoothstep(1.7,3.8,p.y)));
   m.emissiveNode=materialColor.rgb.mul(vec3(.35,.29,.089)).mul(exposure).mul(rim);
  }
  m.positionNode=positionLocal.add(vec3(gust.mul(.207).add(flutter.mul(.032)),flutter.mul(.055),gust.mul(.116).add(flutter.mul(.04))).mul(exposure).mul(force));
  return m;
 },[material,wind,force,low]);
 const stoneMaterial=useMemo(()=>{
  const m=material.clone();m.map=null;m.vertexColors=true;m.side=THREE.DoubleSide;
  m.positionNode=null;
  return m;
 },[material]);
 useEffect(()=>()=>stoneMaterial.dispose(),[stoneMaterial]);
 useEffect(()=>()=>treeMaterial.dispose(),[treeMaterial]);
 const chunks=useMemo(()=>{const cells=new Map<string,{kind:number;blocks:Block[]}>();for(const [row,o] of OBSTACLES.entries()){
 const i=FOREST_ART_INDICES[row];
 if(o.kind==='rock'&&distance(o,forestPoint({x:17,z:-52}))<.01)continue;const theme=SCENES.findIndex(p=>distance(p,o)<p.r+9),kind=o.kind==='rock'?(o.z>=BRIDGE.z&&pathDistance(o)<23?4:3):theme===7||CHERRY_TREES.some(p=>distance(p,o)<.1)?2:theme===1||theme===4?1:0;
 const group=crown(o,kind,i),tint=o.kind==='rock'?'#f0ece9':group.tint;
 // Prune the two approach corridors without changing the map seed,
 // footprints or where the player can land.
 const mill=FOREST_COTTAGES[1],side=Math.abs(o.x-mill.x);
 const framing=side<5&&o.z>mill.z+5&&o.z<mill.z+21?.76:
  Math.abs(o.x)<9&&o.z>CASTLE.z+30&&o.z<CASTLE.z+62?.53:1;
 const key=String(kind),h=o.height*(o.variant===2?.7:1),wide=(.83+(i%5)*.07)*framing;
 if(!cells.has(key))cells.set(key,{kind,blocks:[]});cells.get(key)!.blocks.push({p:[o.x,height(o),o.z],s:o.kind==='rock'?[o.radius*.7,o.height/1.5,o.radius*.7]:[wide*group.width,h/8.4*group.height,wide*group.width],c:tint,r:i*2.399});
 }return [...cells.entries()];},[]);
 // game is an explicit lifecycle boundary; saved coordinates/colliders remain authoritative.
 return <group visible={!game.desert}><RootBeds low={low}/>{chunks.map(([key,c])=><TreeBatch game={game} key={key} blocks={c.blocks} asset={c.kind===4?strata:assets?.[c.kind]??fallback} material={c.kind>=3?stoneMaterial:treeMaterial} low={low}/>)}</group>;
});
