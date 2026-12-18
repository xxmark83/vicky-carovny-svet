import {SpriteNodeMaterial} from 'three/webgpu';
import {uv,vec3} from 'three/tsl';
import {useParty} from './partyModels';
import {useFrame,useThree} from '@react-three/fiber';
import * as THREE from 'three';
import type {Game} from './game';
import {CHARGE_SECONDS} from './swordCombat';
import {useEffect,useMemo,useRef} from 'react';
import type {Block} from './world';
import {Box,Cubes} from './Voxel';
export function Sword({game}:{game?:Game}){const relic=useParty('sword');// Analytic falloff avoids binding a disposable canvas sampler when switching heroes.
 const gleam=useMemo(()=>{
  const m=new SpriteNodeMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});
  m.colorNode=vec3(1,.41,.026);
  m.opacityNode=uv().sub(.5).length().mul(2).oneMinus().clamp().pow(2.4).mul(.57);
  return m;
 },[]);
 useEffect(()=>()=>gleam.dispose(),[gleam]);const blade=useRef<THREE.Group>(null),trail=useRef<THREE.Mesh>(null),history=useRef<{base:THREE.Vector3;tip:THREE.Vector3}[]>([]),swing=useRef(-1);const {scene}=useThree();const ribbon=useMemo(()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(28*18),3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(28*18),3).setUsage(THREE.DynamicDrawUsage));// Provide r180's default (0,1,0) explicitly for this unlit, two-sided ribbon.
const normals=new THREE.BufferAttribute(new Float32Array(28*18),3);
for(let i=0;i<normals.count;i++)normals.setY(i,1);
g.setAttribute('normal',normals);g.setDrawRange(0,0);return g;},[]);useEffect(()=>{const material=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.72,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,depthWrite:false,toneMapped:false}),mesh=new THREE.Mesh(ribbon,material);mesh.frustumCulled=false;mesh.visible=false;trail.current=mesh;scene.add(mesh);return ()=>{scene.remove(mesh);if(trail.current===mesh)trail.current=null;material.dispose();ribbon.dispose();};},[ribbon,scene]);useFrame(()=>{if(!game||!blade.current||!trail.current)return;if(game.mode==='paused')return;trail.current.visible=game.mode==='playing'&&game.attackTime>0;if(!trail.current.visible){history.current.length=0;ribbon.setDrawRange(0,0);return;}if(swing.current!==game.swingId){history.current.length=0;swing.current=game.swingId;}blade.current.updateWorldMatrix(true,false);const current={base:blade.current.localToWorld(new THREE.Vector3(0,game.attackPower>1?.42:.82,0)),tip:blade.current.localToWorld(new THREE.Vector3(0,1.5,0))};history.current.push(current);if(history.current.length>28)history.current.shift();const positions=ribbon.getAttribute('position') as THREE.BufferAttribute,colors=ribbon.getAttribute('color') as THREE.BufferAttribute;let n=0;for(let i=1;i<history.current.length;i++){const a=history.current[i-1],b=history.current[i],strength=i/history.current.length;for(const v of [a.base,a.tip,b.tip,a.base,b.tip,b.base]){positions.setXYZ(n,v.x,v.y,v.z);colors.setXYZ(n,1,.64+strength*.3,.12+strength*.45);n++;}}
 // A single trajectory point has no triangles. Keep it for the next frame.
 trail.current.visible=n>0;
 ribbon.setDrawRange(0,n);
 if(n>0)for(const attribute of [positions,colors]){
  attribute.clearUpdateRanges();
  attribute.addUpdateRange(0,n*3);
  attribute.needsUpdate=true;
 }
},-1);const glint=useRef<THREE.Mesh>(null),star=useRef<THREE.Group>(null);const aura=useRef<THREE.Group>(null);useFrame(({clock})=>{if(relic){
 const mat=relic.material;
 mat.roughness=.28;mat.metalness=.16;
 mat.emissive.setRGB(.63,.51,.27);
 mat.emissiveIntensity=.88+Math.min(1,(game?.swordCharge??0)/CHARGE_SECONDS)*1.45+(game?.attackTime?1.15:0);
}
const t=clock.elapsedTime,sweep=(t%2.6)/.55;if(glint.current){glint.current.visible=sweep<1;glint.current.position.y=.28+sweep*1.12;(glint.current.material as THREE.MeshBasicMaterial).opacity=Math.sin(Math.min(1,sweep)*Math.PI)*.95;}if(star.current){const twinkle=Math.max(0,Math.sin(t*2.4+1))**6;star.current.scale.setScalar(.25+twinkle*1.1);star.current.rotation.z=t*.9;star.current.visible=twinkle>.02||!!game&&game.attackTime>0;}if(!aura.current)return;const strength=game?game.swordCharge/CHARGE_SECONDS:0;aura.current.visible=strength>.12||!!game&&game.attackTime>0&&game.attackPower>1;aura.current.scale.setScalar(.8+strength*.4);aura.current.rotation.y=(game?.elapsed||0)*4;});const steel=useMemo(()=>new THREE.MeshStandardMaterial({roughness:.28,metalness:.35,emissive:'#7a5a10',emissiveIntensity:.35}),[]);useEffect(()=>()=>steel.dispose(),[steel]);const blocks:Block[]=useMemo(()=>{const b:Block[]=[];for(let i=0;i<10;i++){const width=i>7?.25-(i-7)*.055:.28;b.push({p:[0,.24+i*.115,0],s:[width,.12,.08],c:i%2?'#ffce3a':'#ffe775'});b.push({p:[-width*.5,.24+i*.115,0],s:[.035,.12,.095],c:'#d99b20'});b.push({p:[width*.5,.24+i*.115,0],s:[.035,.12,.095],c:'#fff2b0'});}b.push({p:[0,1.43,0],s:[.08,.16,.075],c:'#fff1a6'},{p:[0,.1,0],s:[.62,.13,.17],c:'#e7b332'},{p:[-.3,.16,0],s:[.1,.21,.16],c:'#ffdb67'},{p:[.3,.16,0],s:[.1,.21,.16],c:'#ffdb67'},{p:[0,-.13,0],s:[.13,.34,.14],c:'#80502e'},{p:[0,-.34,0],s:[.22,.13,.18],c:'#f5c64d'});for(let i=0;i<3;i++)b.push({p:[0,-.04-i*.09,.076],s:[.14,.025,.02],c:'#e6b356'});return b;},[]);return <group ref={blade}>
 {relic&&[.72,1.23].map(y=><sprite key={y} material={gleam} dispose={null} scale={[.92,.92,1]} position={[0,y,0]}/>)}{relic?<primitive object={relic.scene} dispose={null} position={[0,.557,0]} scale={[3.24,2.01,2.86]}/>:<Cubes blocks={blocks} material={steel}/>}{[-1,1].map(side=><mesh key={side} ref={side===1?glint:undefined} position={[0,.8,side*.052]} rotation={[0,0,.5]} visible={side===1}><planeGeometry args={[.42,.07]}/><meshBasicMaterial color="#ffffff" transparent opacity={side===1?.9:0} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false}/></mesh>)}<group ref={star} position={[0,1.5,0]}>{[0,Math.PI/2].map(r=><mesh key={r} rotation={[0,0,r]}><planeGeometry args={[.5,.035]}/><meshBasicMaterial color="#fff7cf" transparent opacity={.95} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false}/></mesh>)}</group>{!relic&&<Box p={[0,.8,.048]} s={[.045,1.14,.016]} c="#fff0a0" glow={.45}/>}<group ref={aura} position={[0,.8,0]}>{[-1,1].map(side=><mesh key={side} position={[side*.22,side*.23,0]}><octahedronGeometry args={[.09,0]}/><meshBasicMaterial color="#fff3a5" toneMapped={false}/></mesh>)}<mesh rotation={[Math.PI/2,0,0]}><torusGeometry args={[.3,.015,4,16]}/><meshBasicMaterial color="#ffe38a" toneMapped={false}/></mesh></group></group>;}