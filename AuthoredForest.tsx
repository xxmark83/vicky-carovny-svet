import {breezeAt} from './mist';
import {atmosphereForWorld} from './weather';
import {MirrorSource} from './MirrorSource';
import {positionGeometry,positionLocal,sin,smoothstep,uniform,vec3} from 'three/tsl';
import {BRIDGE,forestPoint} from './valleyLayout';
import {memo,useEffect,useMemo,useRef,useState} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import type {MeshStandardNodeMaterial} from 'three/webgpu';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {distance,pathDistance} from './map';
import {OBSTACLES} from './game';
import {groundHeight as height} from './terrain';
import {CHERRY_TREES} from './forestPlaces';
import {SCENES} from './adventure';
import type {Block} from './world';
import {forestBatch} from './forestBatch';
import type {Game} from './game';

type Asset={near:THREE.BufferGeometry;far:THREE.BufferGeometry};
let assetRequest:Promise<Asset[]>|undefined;
function loadAssets(){return assetRequest??=Promise.all(['oak','birch','cherry','moss-rock'].map(async name=>{
 const gltf=await new GLTFLoader().loadAsync(`/models/${name}.glb`),near=gltf.scene.getObjectByName('near') as THREE.Mesh,far=gltf.scene.getObjectByName('far') as THREE.Mesh;
 gltf.scene.traverse(o=>{if(o instanceof THREE.Mesh){const m=o.material;for(const v of Array.isArray(m)?m:[m])v.dispose();}});
 return {near:near.geometry,far:far.geometry};
}));}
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
function TreeBatch({blocks,asset,material,low,game}:{blocks:Block[];asset:Asset;material:THREE.Material;low:boolean;game:Game}){
 const near=useRef<THREE.InstancedMesh>(null),far=useRef<THREE.InstancedMesh>(null);
 const update=useMemo(()=>forestBatch(blocks),[blocks,asset,material,low]);
 useFrame(({camera})=>{
  camera.updateMatrixWorld();
  update(camera,near.current!,far.current!,low,game.mode==='intro'||game.flying||game.landing||camera.position.y>115);
 });
 // Batches change membership. Their bind-time bounds are not suitable for culling.
 return <><MirrorSource><instancedMesh ref={near} args={[asset.near,material,blocks.length]}
  frustumCulled={false} castShadow receiveShadow/></MirrorSource>
  <instancedMesh ref={far} args={[asset.far,material,blocks.length]} frustumCulled={false} receiveShadow/>
 </>;
}
export const AuthoredForest=memo(function AuthoredForest({game,material,low,calm}:{game:Game;calm:boolean;material:MeshStandardNodeMaterial;low:boolean}){
 const [assets,setAssets]=useState<Asset[]>(),fallback=useMemo(fallbackAsset,[]),strata=useMemo(layeredRock,[]);
 useEffect(()=>{let mounted=true;loadAssets().then(a=>{if(mounted)setAssets(a);}).catch(()=>{/* Original local geometry remains playable if a model fails to load. */});return()=>{mounted=false;};},[]);
 useEffect(()=>()=>{fallback.near.dispose();strata.near.dispose();},[fallback,strata]);
 const wind=useMemo(()=>uniform(0),[]),force=useMemo(()=>uniform(1),[]);
 useFrame(()=>{wind.value=calm?0:game.mode==='intro'?game.introTime:game.elapsed+game.portalTime;force.value=calm?0:breezeAt(wind.value)+atmosphereForWorld(game).rain*.73;});
 const treeMaterial=useMemo(()=>{
  const m=material.clone();m.map=null;m.vertexColors=true;m.roughness=.91;m.side=THREE.DoubleSide;
  // positionGeometry is in model space. positionLocal already includes the instance transform.
  const exposure=smoothstep(2.8,9,positionGeometry.y);
  const gust=sin(positionLocal.x.mul(.27).add(positionLocal.z.mul(.19)).add(wind.mul(1.22)));
  const flutter=sin(positionLocal.z.mul(2.3).add(wind.mul(2.65)));
  m.positionNode=positionLocal.add(vec3(gust.mul(.19),flutter.mul(.051),gust.mul(.105)).mul(exposure).mul(force));
  return m;
 },[material,wind,force]);
 useEffect(()=>()=>treeMaterial.dispose(),[treeMaterial]);
 const chunks=useMemo(()=>{const cells=new Map<string,{kind:number;blocks:Block[]}>();for(const [i,o] of OBSTACLES.entries()){
 if(o.kind==='rock'&&distance(o,forestPoint({x:17,z:-52}))<.01)continue;const theme=SCENES.findIndex(p=>distance(p,o)<p.r+9),kind=o.kind==='rock'?(o.z>=BRIDGE.z&&pathDistance(o)<23?4:3):theme===7||CHERRY_TREES.some(p=>distance(p,o)<.1)?2:theme===1||theme===4?1:0;
 const key=String(kind),h=o.height*(o.variant===2?.7:1),wide=.83+(i%5)*.07;
 if(!cells.has(key))cells.set(key,{kind,blocks:[]});cells.get(key)!.blocks.push({p:[o.x,height(o),o.z],s:o.kind==='rock'?[o.radius*.7,o.height/1.5,o.radius*.7]:[wide,h/8.4,wide],c:i%3?'#ffffff':'#e6edc9',r:i*2.399});
 }return [...cells.entries()];},[]);
 // game is an explicit lifecycle boundary; saved coordinates/colliders remain authoritative.
 return <group visible={!game.desert}>{chunks.map(([key,c])=><TreeBatch game={game} key={key} blocks={c.blocks} asset={c.kind===4?strata:assets?.[c.kind]??fallback} material={treeMaterial} low={low}/>)}</group>;
});
