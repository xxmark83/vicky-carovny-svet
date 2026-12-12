import {groundShade} from './shadowLight';
import {OBSTACLES} from './game';
import {villageTrailDistance} from './forestPlaces';
import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import {groundHeight} from './terrain';
import {pathDistance,WORLD_BOUNDS} from './map';
import {BRIDGE} from './valleyLayout';
export type GroundChunk={key:string;positions:number[];colors:number[];uvs:number[]};
// Smooth shared terrain, chunked for view culling. No hidden cube interiors.
export function groundMeshData(){const chunks=new Map<string,GroundChunk>(),color=new THREE.Color(),step=2;
 const b=WORLD_BOUNDS,shade=groundShade(OBSTACLES,step);
 const add=(key:string,verts:number[][],c:string)=>{let a=chunks.get(key);if(!a){a={key,positions:[],colors:[],uvs:[]};chunks.set(key,a);}color.set(c);for(const i of [0,1,2,0,2,3]){a.positions.push(...verts[i]);const ao=shade(verts[i][0],verts[i][2]);a.colors.push(color.r*ao,color.g*ao,color.b*ao);a.uvs.push(verts[i][0]/4,verts[i][2]/4);}};
 for(let z=b.minZ-2;z<b.maxZ+2;z+=step)for(let x=b.minX-2;x<b.maxX+2;x+=step){const p={x:x+1,z:z+1},h=groundHeight(p),path=Math.min(pathDistance(p),villageTrailDistance(p));const key=`${Math.floor(x/56)}:${Math.floor(z/56)}`;
 const variation=Math.sin(x*.13+z*.17)*.025;
 color.set(path<2.3?'#c5a574':h>100?'#789e62':'#79aa50');color.offsetHSL(variation,0,variation);
 const a=[x,groundHeight({x,z}),z],d=[x,groundHeight({x,z:z+step}),z+step],c=[x+step,groundHeight({x:x+step,z:z+step}),z+step],e=[x+step,groundHeight({x:x+step,z}),z];
 // Hide the ground cap under the suspended bridge to keep the ravine visible.
 if(Math.abs(p.x-BRIDGE.x)<5.3&&Math.abs(p.z-BRIDGE.z)<7)continue;
 add(key+':grass',[a,d,c,e],`#${color.getHexString()}`);
 }return [...chunks.values()];}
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
  camera.updateMatrixWorld();
  update(camera,scene.fog instanceof THREE.Fog?scene.fog.far:Infinity,group.current!.children);
 });
 return <group ref={group}>{chunks.map(c=><mesh key={c.key} geometry={c.geometry} material={material} receiveShadow/>)}</group>;
}
