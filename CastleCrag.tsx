import {useEffect,useLayoutEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import type {Game} from './game';
import {Water} from './Water';
import type {WaterPatch} from './Water';
import {groundHeight} from './terrain';
import {CASTLE,FOREST_BOUNDS} from './valleyLayout';
import {castleShelf} from './valleyArt';
import {bridgeDress,CRAG_TONES,CRAG_FALLS,BRIDGE_HALF_WIDTH} from './cragLayout';
import {weatherForWorld,atmosphereForWorld} from './weather';
// 3.9.0 forest decoration: the castle now stands before a rock wall with two waterfalls, its towers fly pennants,
// and the valley bridge is dressed in stone. No collisions are added or changed.
function Rocks({list}:{list:{x:number;y:number;z:number;w:number;h:number;d:number;yaw?:number;tone:number}[]}){const mesh=useRef<THREE.InstancedMesh>(null);
 useLayoutEffect(()=>{const m=mesh.current!,o=new THREE.Object3D(),c=new THREE.Color();list.forEach((r,i)=>{o.position.set(r.x,r.y,r.z);o.rotation.set(0,r.yaw??0,0);o.scale.set(r.w,r.h,r.d);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,c.set(CRAG_TONES[r.tone]));});m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.computeBoundingSphere();},[list]);
 return <instancedMesh ref={mesh} args={[undefined,undefined,list.length]} castShadow receiveShadow><dodecahedronGeometry args={[.62,1]}/><meshStandardMaterial roughness={.95} flatShading/></instancedMesh>;}
function Crag({low,game}:{low:boolean;game:Game}){
 const base=groundHeight(CASTLE),mist=useRef<THREE.InstancedMesh>(null),o=useMemo(()=>new THREE.Object3D(),[]);
 const shelf=useMemo(castleShelf,[]);
 useEffect(()=>()=>shelf.dispose(),[shelf]);
 const water=useMemo(()=>{
  const p:WaterPatch[]=[];
  for(const f of CRAG_FALLS)p.push(
   {p:[f.x,base+f.height/2,f.z],w:f.width,h:f.height,fall:true},
   {p:[f.x,base+f.height,f.z-4],w:f.width,h:8},
   {p:[f.x,base+.25,f.z+2.5],w:f.width+5,h:5,pool:true});
  return p;
 },[base]);
 const root=useRef<THREE.Group>(null);
 const center=useMemo(()=>new THREE.Vector3(CASTLE.x,base+22,FOREST_BOUNDS.minZ-16),[base]);
 useFrame(({clock,camera,scene})=>{
  const m=mist.current;if(!m||!root.current)return;
  // Radius covers both falls, the 180 m rock shelf and the mist.
  const depth=-o.position.copy(center).applyMatrix4(camera.matrixWorldInverse).z;
  root.current.visible=!(scene.fog instanceof THREE.Fog)||depth<scene.fog.far+112;
  if(!root.current.visible)return;
  let n=0;for(const f of CRAG_FALLS)for(let i=0;i<(low?6:14);i++){const t=(clock.elapsedTime*.14+i*.173)%1;o.position.set(f.x+Math.sin(i*2.4+t)*f.width*.7,base+.6+t*4,f.z+1.5+t*3);o.scale.setScalar(.8+Math.sin(t*Math.PI)*2.2);o.updateMatrix();m.setMatrixAt(n++,o.matrix);}m.count=n;m.instanceMatrix.needsUpdate=true;});
 return <group ref={root}>
  <mesh geometry={shelf} castShadow receiveShadow><meshStandardMaterial vertexColors flatShading roughness={.96}/></mesh>
  <Water patches={water} storybook low={low} game={game}/>
  <instancedMesh ref={mist} args={[undefined,undefined,28]} frustumCulled={false}><icosahedronGeometry args={[.5,1]}/><meshBasicMaterial color="#f2fbff" transparent opacity={.22} depthWrite={false}/></instancedMesh></group>;}
function StoneBridge({game}:{game:Game}){const dress=useMemo(bridgeDress,[]),glow=useMemo(()=>new THREE.MeshStandardMaterial({color:'#fff4cf',emissive:'#ffbc55',emissiveIntensity:1.8,roughness:.4}),[]),halo=useMemo(()=>new THREE.MeshBasicMaterial({color:'#ffb24d',transparent:true,opacity:.05,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}),[]);
 useEffect(()=>()=>{glow.dispose();halo.dispose();},[glow,halo]);useFrame(()=>{const w=weatherForWorld(game);halo.opacity=.04+Math.max(atmosphereForWorld(game).glow,w.overcast*.6)*.11;});
 return <><Rocks list={dress.stones}/>{dress.arches.map((a,i)=><group key={i} position={[a.x,a.y,a.z]}>{[-1,1].map(side=><mesh key={side} position={[side*(BRIDGE_HALF_WIDTH+.1),0,0]} rotation={[0,Math.PI/2,0]} castShadow><torusGeometry args={[a.radius,.42,5,14,Math.PI]}/><meshStandardMaterial color="#a3aba3" roughness={.95} flatShading/></mesh>)}</group>)}
  {dress.lamps.map((l,i)=><group key={i} position={[l.x,l.y,l.z]}><mesh material={glow}><boxGeometry args={[.5,.6,.5]}/></mesh><mesh position={[0,.45,0]}><coneGeometry args={[.5,.45,4]}/><meshStandardMaterial color="#8a6a45"/></mesh><mesh material={halo}><icosahedronGeometry args={[.6,2]}/></mesh></group>)}</>;}
export function CastleCrag({game,low}:{game:Game;low:boolean}){return <><Crag low={low} game={game}/><StoneBridge game={game}/></>;}
