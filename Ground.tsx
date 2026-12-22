import {buildingGlades} from './forestGlades';
import {groundShade} from './shadowLight';
import {OBSTACLES} from './game';
import {villageTrailDistance} from './forestPlaces';
import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import {terrainBlockHeight,TERRAIN_CELL} from './terrain';
import {pathDistance,WORLD_BOUNDS} from './map';
import {BRIDGE} from './valleyLayout';
export type GroundChunk={key:string;positions:number[];colors:number[];uvs:number[]};
// The decoration sits on the drawn triangle. Gameplay keeps its existing
// continuous height map, including the separately smoothed paving lift.
export function renderedGroundHeight(p:{x:number;z:number}){
 const x=p.x/TERRAIN_CELL,z=p.z/TERRAIN_CELL,ix=Math.floor(x),iz=Math.floor(z);
 const u=x-ix,v=z-iz;
 const a=terrainBlockHeight(ix,iz),d=terrainBlockHeight(ix+1,iz+1);
 if(u>v)return (1-u)*a+(u-v)*terrainBlockHeight(ix+1,iz)+v*d;
 return (1-v)*a+(v-u)*terrainBlockHeight(ix,iz+1)+u*d;
}

// Paint one continuous trail over the existing terrain grid. Adjacent chunks
// share the exact same colour, height and texture phase at every seam.
const earth=new THREE.Color('#d7ab7b'),verge=new THREE.Color('#88954c');
const glade=new THREE.Color('#94b850'),bank=new THREE.Color('#397650'),meadowGold=new THREE.Color('#c6bc53');
export function groundMeshData(){
 const chunks=new Map<string,GroundChunk>(),step=TERRAIN_CELL,b=WORLD_BOUNDS;
 const shade=groundShade(OBSTACLES,step),smooth=THREE.MathUtils.smoothstep;
 function vertex(x:number,z:number){
  const p={x,z},route=pathDistance(p),village=villageTrailDistance(p);
  const y=terrainBlockHeight(x/step,z/step,true,route,village),ao=shade(x,z);
  const trail=Math.min(route,village);
  const wash=Math.sin(.54*x+.39*z)*Math.cos(.86*z-.23*x);
  const edge=trail+.54*wash+.29*Math.sin(.63*x-.22*z);
  const grass=new THREE.Color().copy(bank).lerp(glade,smooth(edge,4,12)*ao);
  const sunPatch=Math.sin(x*.076+z*.051+wash*.27)+Math.cos(z*.092-x*.021);
  grass.lerp(meadowGold,.56*ao*smooth(sunPatch,.61,1.93));
  // Dappled green at the clearing centres, with a warmer swath at
  // their edges. Bake this into existing vertices, never over the path.
  for(const a of buildingGlades){
   if(Math.abs(x-a.x)>20||Math.abs(z-a.z)>20)continue;
   const radius=Math.hypot(x-a.x,z-a.z)+wash*1.35;
   const light=1-smooth(radius,a.r-2,a.r+5);
   grass.lerp(glade,light*.55).lerp(meadowGold,light*smooth(radius,3,a.r)*.61);
  }
  const color=earth.clone().lerp(verge,smooth(edge,1.15,3.35))
   .lerp(grass,smooth(edge,2.1,4.5));
  color.multiplyScalar((.94+.08*wash+.07*Math.sin(x*.13+z*.17))*ao);
  return {x,y,z,color};
 }
 const row=(z:number)=>Array.from({length:(b.maxX-b.minX+4)/step+1},(_,i)=>vertex(b.minX-2+i*step,z));
 let north=row(b.minZ-2);
 for(let z=b.minZ-2;z<b.maxZ+2;z+=step){
  const south=row(z+step);
  for(let i=0;i<north.length-1;i++){
   const x=north[i].x;
   // Hide the ground cap under the suspended bridge to keep the ravine visible.
   if(Math.abs(x+1-BRIDGE.x)<5.3&&Math.abs(z+1-BRIDGE.z)<7)continue;
   const key=`${Math.floor(x/56)}:${Math.floor(z/56)}:grass`;
   let chunk=chunks.get(key);
   if(!chunk){chunk={key,positions:[],colors:[],uvs:[]};chunks.set(key,chunk);}
   for(const v of [north[i],south[i],south[i+1],north[i],south[i+1],north[i+1]]){
    chunk.positions.push(v.x,v.y,v.z);
    chunk.colors.push(v.color.r,v.color.g,v.color.b);
    chunk.uvs.push(v.x/4,v.z/4);
   }
  }
  north=south;
 }
 return [...chunks.values()];
}
// Three's default sphere test is loose for wide, flat terrain. Test each
// box against the plane at the end of the fog ramp.
// The threshold is view-space depth, never distance to the player. It
// expands automatically for the intro, camera cuts and dragon flight.
export function terrainVisibility(){
 const clip=new THREE.Matrix4(),last=new THREE.Matrix4();
 const farPlane=new THREE.Plane(),corner=new THREE.Vector3();
 let end=-1;
 return (camera:THREE.Camera,far:number,tiles:THREE.Object3D[])=>{
  clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  if(last.equals(clip)&&end===far)return;
  last.copy(clip);end=far;
  const e=camera.matrixWorldInverse.elements;
  farPlane.setComponents(e[2],e[6],e[10],e[14]+far+4);
  for(const tile of tiles){
   const b=(tile as THREE.Mesh).geometry.boundingBox!;
   corner.set(e[2]>=0?b.max.x:b.min.x,e[6]>=0?b.max.y:b.min.y,e[10]>=0?b.max.z:b.min.z);
   // The reflection camera has a different frustum. Leave the side
   // planes to Three's per-pass test so the pond keeps its banks.
   tile.visible=farPlane.distanceToPoint(corner)>=0;
  }
 };
}

export function Ground({materials}:{materials:Record<'grass'|'earth',THREE.Material>}){
 const group=useRef<THREE.Group>(null),update=useMemo(terrainVisibility,[]);
 const chunks=useMemo(()=>groundMeshData().map(c=>{
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(c.positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(c.colors,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(c.uvs,2));
  geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();
  return {key:c.key,geometry};
 }),[]);
 const material=useMemo(()=>{const m=materials.grass.clone();m.vertexColors=true;return m;},[materials]);
 useEffect(()=>()=>{chunks.forEach(c=>c.geometry.dispose());material.dispose();},[chunks,material]);
 useFrame(({camera,scene})=>{
  update(camera,scene.fog instanceof THREE.Fog?scene.fog.far:Infinity,group.current!.children);
 });
 return <group ref={group}>{chunks.map(c=><mesh key={c.key} geometry={c.geometry} material={material} receiveShadow/>)}</group>;
}
