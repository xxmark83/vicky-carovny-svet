import {useContext} from 'react';
import {SoilContext} from './DigSurface';
import type {CanopyLight} from './canopyLight';
import {MirrorSource} from './MirrorSource';
import {MeshStandardNodeMaterial} from 'three/webgpu';
import {abs,cross,dFdx,dFdy,distance,dot,floor,fract,materialColor,mix,normalize,positionLocal,positionWorld,sin,smoothstep,uniform,vec3} from 'three/tsl';
import {heroCoverage} from './renderNodes';
import {AuthoredForest} from './AuthoredForest';
import {forestTexture} from './forestTextures';
import {waterfallRocks} from './landscapeDetails';
import {Water} from './Water';
import {MountainRange} from './MountainRange';
import {atmosphereForWorld} from './weather';
import {groveBatch} from './groveBatch';
import {pageSizes} from './instancePages';
import {Ground} from './Ground';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame,useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CHEST, SHRINES, Game, groundHeight } from './game';
import { createLandscape, gladeBlocks } from './world';
import type { Surface, Block } from './world';
import { Box, Cubes } from './Voxel';
export function Landscape({low,game,canopyLight,calm}:{low:boolean;calm:boolean;game:Game;canopyLight:CanopyLight}){
 const mask=useContext(SoilContext);
 const uniforms=useMemo(()=>({hero:uniform(new THREE.Vector3()),wet:uniform(0),time:uniform(0),fade:uniform(1),blooms:[...SHRINES,CHEST].map(p=>uniform(new THREE.Vector4(p.x,groundHeight(p),p.z,0)))}),[]);
 const canopy=useMemo(()=>new THREE.IcosahedronGeometry(.61,1),[]),farCanopy=useMemo(()=>new THREE.IcosahedronGeometry(.61,0),[]),trunk=useMemo(()=>new THREE.CylinderGeometry(.52,.58,1,8),[]);useEffect(()=>()=>{canopy.dispose();farCanopy.dispose();trunk.dispose();},[canopy,farCanopy,trunk]);
 const {chunks,grove}=useMemo(()=>{
  const all=createLandscape(low,true);
  return {chunks:all.filter(c=>c.surface!=='leaf'),grove:groveBatch(all.filter(c=>c.surface==='leaf'))};
 },[low]);
 const native=useThree(state=>state.gl.domElement.dataset.renderer==='WebGPU');
 const {sizes,near,far}=useMemo(()=>({
  sizes:pageSizes(grove.size,native),near:[] as THREE.InstancedMesh[],far:[] as THREE.InstancedMesh[]
 }),[grove,native]);
 useFrame(({camera,scene})=>grove.update(camera,scene.fog instanceof THREE.Fog?scene.fog.far:Infinity,near,far));
 const materials=useMemo(()=>Object.fromEntries((['grass','earth','bark','leaf','stone','decor'] as Surface[]).map(surface=>{
  const foliage=surface==='leaf'||surface==='bark'||surface==='decor';
  const m=new MeshStandardNodeMaterial({map:forestTexture(surface),roughness:1,alphaTest:foliage?.5:0});
  if(foliage)m.opacityNode=heroCoverage(uniforms.hero,uniforms.fade);
  if(surface==='leaf')m.positionNode=positionLocal.add(vec3(sin(uniforms.time.mul(1.3).add(positionLocal.y.mul(2))).mul(.035),0,0));
  if(surface==='grass'){
   m.maskNode=mask;
   const normal=normalize(cross(dFdx(positionWorld),dFdy(positionWorld)));
   const cliff=smoothstep(.55,.85,abs(normal.y)).oneMinus().mul(.93);
   const grain=fract(sin(dot(floor(positionWorld.mul(3)),vec3(12.9,78.2,31.4))).mul(43758.5));
   const strata=sin(positionWorld.y.mul(.8).add(sin(positionWorld.x.mul(.13)))).mul(.09).add(grain.mul(.16)).add(.83);
   const mottling=sin(positionWorld.x.mul(.82).add(sin(positionWorld.z.mul(1.63)))).mul(sin(positionWorld.z.mul(.69)));
   const moisture=uniforms.wet.mul(smoothstep(-.9,.65,mottling)).mul(cliff.oneMinus());
   const grass=materialColor.rgb.mul(vec3(.80,.92,1.01)).mul(mottling.mul(.17).add(.93));
   m.roughnessNode=moisture.mul(.67).oneMinus();
   // Soft moving pools of shade; the ordinary PCF map still handles nearby occluders.
   const cloud=sin(positionWorld.x.mul(.124).add(uniforms.time.mul(.19)))
    .add(sin(positionWorld.z.mul(.22).add(positionWorld.x.mul(.083)).add(uniforms.time.mul(.16))));
   const cover=smoothstep(.03,1.65,cloud).mul(uniforms.wet.mul(.12).add(.135)).oneMinus();
   m.colorNode=mix(grass.mul(moisture.mul(.36).oneMinus()),mix(vec3(.16,.22,.266),vec3(.47,.415,.314),smoothstep(.74,1.17,strata)).mul(strata),cliff).mul(cover).mul(canopyLight.shade);
  }
  const sources=uniforms.blooms.map(source=>distance(positionWorld.xz,source.xz).div(12).oneMinus().max(0).mul(source.w)
   .mul(smoothstep(3,18,abs(positionWorld.y.sub(source.y))).oneMinus()));
  const light=sources.reduce((sum,node)=>sum.add(node));
  m.emissiveNode=vec3(.10,.18,.04).mul(light);
  return [surface,m];
 })) as Record<Surface,MeshStandardNodeMaterial>,[uniforms,canopyLight,mask]);
 useFrame((_,dt)=>{uniforms.wet.value=THREE.MathUtils.damp(uniforms.wet.value,atmosphereForWorld(game).rain,atmosphereForWorld(game).rain>uniforms.wet.value?.85:.069,dt);uniforms.fade.value=THREE.MathUtils.damp(uniforms.fade.value,game.mode==='intro'?0:game.mode==='craft'||game.mode==='building'?2:1,8,dt);if(game.mode==='menu')uniforms.hero.value.set(3.7,2.1,9.5);else if(game.mode==='craft'&&(game.craft.anchor||game.craft.focus))uniforms.hero.value.set((game.craft.anchor??game.craft.focus)!.x,(game.craft.anchor??game.craft.focus)!.y+1.5,(game.craft.anchor??game.craft.focus)!.z);else if(game.mode==='building')uniforms.hero.value.set(-28+game.build.pan.x,1,7+game.build.pan.z);else uniforms.hero.value.set(game.player.x,game.floor(game.player)+game.player.y+1.2,game.player.z);uniforms.time.value=game.mode==='intro'?game.introTime:game.elapsed+game.portalTime;uniforms.blooms.forEach((b,i)=>b.value.w=i===3?game.finaleBloom:game.shrines.has(i)?.35+.65*game.shrinePulse[i]/8:0);});
 useEffect(()=>()=>Object.values(materials).forEach(m=>{m.map?.dispose();m.dispose();}),[materials]);return <><MirrorSource><Ground materials={materials}/></MirrorSource><AuthoredForest game={game} material={materials.leaf} low={low} calm={calm}/>
 {sizes.map((size,i)=><instancedMesh key={i} visible={false} ref={m=>{near[i]=m!;}} args={[canopy,materials.leaf,size]} castShadow={!low} receiveShadow frustumCulled={false}/>)}
 {sizes.map((size,i)=><instancedMesh key={i} visible={false} ref={m=>{far[i]=m!;}} args={[farCanopy,materials.leaf,size]} receiveShadow frustumCulled={false}/>)}
 {chunks.map(chunk=><Cubes key={chunk.key} blocks={chunk.blocks} material={materials[chunk.surface]} geometry={chunk.surface==='stone'?canopy:chunk.surface==='bark'?trunk:undefined} castShadow={chunk.surface==='bark'||chunk.surface==='stone'}/>)}</>;
}
function Castle({position,scale=1}:{position:[number,number,number];scale?:number}){return <group position={position} scale={scale}>{[-8,0,8].map((x,i)=><group key={x} position={[x,0,i===1?-3:0]}><Box p={[0,6+i%2*2,0]} s={[3.6,12+i%2*4,4]} c="#d6c2ad"/><Box p={[0,12+i%2*4,0]} s={[4.2,.8,4.6]} c="#e4d4be"/><mesh position={[0,15+i%2*4,0]} rotation={[0,Math.PI/4,0]} castShadow><coneGeometry args={[3.5,6,4]}/><meshStandardMaterial color={i%2?'#bd589f':'#d887b6'} roughness={.7}/></mesh>{[3,7,10].map(y=><Box key={y} p={[0,y,2.03]} s={[.75,1.5,.1]} c="#647588"/>)}<Box p={[0,18+i%2*4,0]} s={[.1,2,.1]} c="#cfb463"/><Box p={[.5,18.3+i%2*4,0]} s={[.9,.6,.05]} c="#f4b2cd"/></group>)}<Box p={[0,4,1]} s={[16,8,2.5]} c="#d3c3ac"/><Box p={[0,2.5,2.28]} s={[2.8,5,.08]} c="#705d6a"/>{[-6,-3,0,3,6].map(x=><Box key={x} p={[x,8.5,1]} s={[1.1,1.4,2.5]} c="#e4d1b7"/>)}</group>;}
function Waterfall(){const foam=useRef<THREE.InstancedMesh>(null),dummy=useMemo(()=>new THREE.Object3D(),[]);const rocks=useMemo(waterfallRocks,[]);
 const water=useMemo(()=>[{p:[17,18.1,-53] as [number,number,number],w:5,h:5},{p:[17,15,-50.4] as [number,number,number],w:4.6,h:6,fall:true},{p:[17,12.05,-48.6] as [number,number,number],w:5.4,h:3.8},{p:[17,8,-46.65] as [number,number,number],w:4.8,h:8,fall:true},{p:[17,4.05,-45] as [number,number,number],w:5.8,h:3.4},{p:[17,2,-43.25] as [number,number,number],w:4.9,h:4,fall:true},{p:[17,.13,-41] as [number,number,number],w:7,h:5},...Array.from({length:18},(_,i)=>({p:[18+Math.sin(i*.35)*2,.05,-38+i*1.45] as [number,number,number],w:3.5,h:1.55}))],[]);
 useFrame(({clock})=>{const t=clock.elapsedTime;for(let i=0;i<72;i++){const phase=(t*.55+i*.137)%1,level=i<24?0:i<48?4:12,z=i<24?-42:i<48?-44.3:-47.7;dummy.position.set(17+Math.sin(i*2.4)*(level?2.1:3.1),level+.2+Math.sin(phase*Math.PI)*(.25+i%4*.14),z+Math.cos(i*2.4)*.7+phase*.7);dummy.rotation.set(0,i,0);dummy.scale.set(.2+phase*.35,.06,.14+phase*.15);dummy.updateMatrix();foam.current!.setMatrixAt(i,dummy.matrix);}foam.current!.instanceMatrix.needsUpdate=true;});
 return <><Cubes blocks={rocks}/><Water patches={water}/><instancedMesh ref={foam} args={[undefined,undefined,72]}><boxGeometry/><meshBasicMaterial color="#dbf8ee" transparent opacity={.72}/></instancedMesh><mesh position={[17,1.8,-42]} rotation={[0,0,.06]}><planeGeometry args={[8,3]}/><meshBasicMaterial color="#c8f5ed" transparent opacity={.08} depthWrite={false} side={THREE.DoubleSide}/></mesh></>;}
export function ForestLandmarks(){const lamps=useMemo(()=>{const b:Block[]=[];for(let i=0;i<23;i++){const z=15-i*14;const points=[{x:0,z:16},{x:0,z:-27},{x:-30,z:-52},{x:-40,z:-88},{x:0,z:-109},{x:32,z:-139},{x:32,z:-169},{x:-22,z:-201},{x:-38,z:-239},{x:0,z:-265},{x:0,z:-303}];let index=points.findIndex((p,j)=>j>0&&z>=p.z);if(index<1)index=points.length-1;const a=points[index-1],p=points[index],t=(z-a.z)/(p.z-a.z),x=a.x+(p.x-a.x)*t+(i%2?1:-1)*4.6;const y=groundHeight({x,z});b.push({p:[x,y+1.5,z],s:[.22,3,.22],c:'#6d492b'},{p:[x,y+2.7,z],s:[.72,.15,.72],c:'#735034'},{p:[x,y+2.3,z],s:[.48,.6,.48],c:'#ffe29a'},{p:[x,y+1.95,z],s:[.68,.12,.68],c:'#81572e'});}return b;},[]);const glow=useMemo(()=>new THREE.MeshStandardMaterial({color:'#fff0c4',emissive:'#ffcd69',emissiveIntensity:1.1,roughness:.5}),[]);useEffect(()=>()=>glow.dispose(),[glow]);return <><Cubes blocks={lamps.filter(b=>b.c!=='#ffe29a')}/><Cubes blocks={lamps.filter(b=>b.c==='#ffe29a')} material={glow} castShadow={false}/><Waterfall/><Castle position={[0,0,CHEST.z-18]}/><Castle position={[-85,groundHeight({x:-85,z:-72}),-72]} scale={1.5}/>{SHRINES.map((p,i)=><group key={i} position={[p.x+6,groundHeight({x:p.x+6,z:p.z-5}),p.z-5]}>{[-1.8,1.8].map(x=><Box key={x} p={[x,2.1,0]} s={[.8,4.2,.9]} c="#89907c"/>)}<Box p={[0,4.2,0]} s={[4.7,.9,1.2]} c="#b9b595"/><Box p={[0,4.75,0]} s={[2.6,.3,1.1]} c="#668b38"/><Box p={[0,4.25,.65]} s={[.55,.55,.1]} c={['#f9c958','#62d6f3','#ef87cc'][i]}/></group>)}</>;}
// 3.18.0: the sky dome draws the sun now; the near clouds are rounder, brighter heaps.
export function CloudSky(){
 const glades=useMemo(()=>gladeBlocks(),[]);
 return <><MountainRange/><Cubes blocks={glades}/></>;
}
