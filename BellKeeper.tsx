import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {beat,expression} from './acting';
import {articulation} from './dialogue';
import {useParty} from './partyModels';
import {chimeColors,den} from './chimes';
import {distance} from './map';
import {pulse,shortest} from './wolfSong';
import type {Game} from './game';

// All three bronze bells share the same geometry. A folded
// ribbon, rolled lip, loop and clapper keep their silhouette readable at dusk.
function bells(){
 const parts:T.BufferGeometry[]=[];
 function part(geometry:T.BufferGeometry,color:string){
  const g=geometry.index?geometry.toNonIndexed():geometry;
  if(g!==geometry)geometry.dispose();
  const c=new T.Color(color),n=g.attributes.position.count;
  const a=new T.BufferAttribute(new Float32Array(n*3),3);
  for(let i=0;i<n;i++)a.setXYZ(i,c.r,c.g,c.b);
  g.setAttribute('color',a);
  g.deleteAttribute('uv');
  parts.push(g);
 }
 const edge=[[.014,.23],[.086,.21],[.14,.136],[.145,.05],[.16,-.062],[.24,-.14],[.24,-.18],[.197,-.18],[.12,-.11],[.005,-.05]];
 part(new T.LatheGeometry(edge.map(v=>new T.Vector2(...v)),16),'#ffc454');
 part(new T.TorusGeometry(.164,.019,5,16).rotateX(Math.PI/2).translate(0,-.055,0),'#92452b');
 part(new T.TorusGeometry(.229,.018,6,16).rotateX(Math.PI/2).translate(0,-.165,0),'#fff69c');
 part(new T.TorusGeometry(.072,.022,6,14).translate(0,.256,0),'#ffe867');
 part(new T.SphereGeometry(.067,9,6).translate(0,-.202,0),'#ff7326');
 for(const sign of [-1,1]){
  part(new T.OctahedronGeometry(1).scale(.15,.077,.055).rotateZ(sign*.39).translate(sign*.125,.22,.059),'#26dccb');
 }
 const mesh=mergeGeometries(parts)!;
 parts.forEach(g=>g.dispose());
 return mesh;
}

// Low-detail local silhouette for the economy setting and offline asset errors.
function Cub(){
 return <group>
  <mesh position={[0,.41,-.09]} castShadow><icosahedronGeometry args={[.36,1]}/><meshStandardMaterial color="#d87024"/></mesh>
  <mesh position={[0,.86,.14]} castShadow><dodecahedronGeometry args={[.39,1]}/><meshStandardMaterial color="#ffad46"/></mesh>
  <mesh position={[0,.74,.39]} scale={[1,.68,.88]}><sphereGeometry args={[.198,10,7]}/><meshStandardMaterial color="#fff4cc"/></mesh>
  <mesh position={[0,.77,.55]}><octahedronGeometry args={[.058]}/><meshStandardMaterial color="#42263a"/></mesh>
  <mesh position={[0,.58,.13]} rotation-x={Math.PI/2}><torusGeometry args={[.273,.055,6,14]}/><meshStandardMaterial color="#00aba9"/></mesh>
  {[-1,1].map(s=><group key={s}>
   <mesh position={[s*.248,1.22,.11]} rotation-z={-s*.35}><coneGeometry args={[.153,.54,5]}/><meshStandardMaterial color="#f29743"/></mesh>
   <mesh position={[s*.158,.895,.48]}><sphereGeometry args={[.05,9,7]}/><meshStandardMaterial color="#362438"/></mesh>
   <mesh position={[s*.135,.15,.13]}><capsuleGeometry args={[.09,.135,3,7]}/><meshStandardMaterial color="#713e2f"/></mesh>
  </group>)}
 </group>;
}
export function BellKeeper({game:g,calm}:{game:Game;calm:boolean}){
 const actor=useParty('fenek');
 const group=useRef<T.Group>(null),fox=useRef<T.Group>(null);
 const bellsRef=useRef<T.Group>(null),sparkles=useRef<T.InstancedMesh>(null);
 const kit=useMemo(()=>({bell:bells(),o:new T.Object3D(),color:new T.Color()}),[]);
 useEffect(()=>()=>kit.bell.dispose(),[kit]);
 useFrame(({camera},dt)=>{
  const parent=group.current!,head=fox.current!,s=g.chimes.shot;
  const available=!g.inCave&&(g.mode==='playing'||g.mode==='paused')&&distance(camera.position,den)<62;
  parent.visible=available;if(!available)return;
  const t=g.elapsed,age=s?t-s.at:0;
  const floor=g.standing(den),stage=g.chimes.step;
  const finish=!!s?.returning,turn=s?.returning?.19:.05;
  const angle=s?turn:distance(den,g.player)<10?Math.atan2(g.player.x-den.x,g.player.z-den.z):0;
  head.rotation.y+=shortest(angle-head.rotation.y)*(1-Math.exp(-dt*9));
  const leap=finish&&!calm?.295*pulse(age,2.1,2.85,.37):0;
  head.position.set(den.x,floor+leap+(g.desert?0:.05),den.z);
  if(actor){
   const f=actor.shape,wiggle=calm?0:1,cue=beat(g,'Cink');
   if(actor.face){
    actor.face.close.value=wiggle*pulse(t%3.8,.47,.69,.082);
    actor.face.joy.value=finish?1:0;
    expression(actor,cue);
   }
   f[5]=articulation(g,'Cink');
   f[0]=wiggle*(.09+.78*Math.max(0,Math.sin(t*3.1))**12);
   f[1]=wiggle*(.09+.72*Math.max(0,Math.sin(t*3.1-.6))**12);
   f[2]=wiggle*(s?Math.sin(age*2.35)*.79:Math.sin(t*1.41)*.32);
   f[3]=wiggle*Math.sin(t*(s?8.2:4.7));
   f[4]=wiggle*(s?.28*Math.sin(age*4.68)+cue.nod:.15*Math.sin(t*3));
   f[2]+=wiggle*.47*cue.turn;
   f[0]+=wiggle*.43*cue.lift;f[1]+=wiggle*.33*cue.gesture;
  }
  const {color,o}=kit;
  const dots=sparkles.current!;
  let n=0;
  const point=g.chimes.target(g);
  const height=g.standing(point);
  const chorus=finish?pulse(age,1.12,5.51,.64):0;
  for(let i=0;i<3;i++){
   const bell=bellsRef.current!.children[i];
   const pickup=stage===i+1,guide=stage===4||!stage;
   const show=s?chorus>0:pickup||guide&&i===0||stage===5;
   bell.visible=show;if(!show)continue;
   const a=i*2.0944+(calm?0:t*1.91);
   const ring=finish?chorus*.81:stage===5?.44:0;
   const scale=finish?chorus*.84:stage===5?.43:pickup?1.54:.85;
   const y=height+(finish?1.835:stage===5?1.73:pickup?1.1:1.99);
   bell.position.set(point.x+Math.cos(a)*ring,y+(calm?0:.098*Math.sin(a*2)),point.z+Math.sin(a)*ring);
   bell.rotation.set(0,Math.sin(a)*.45,calm?0:.26*Math.cos(t*4.9+i));
   bell.scale.setScalar(scale);
   const count=calm?0:pickup?13:7;
   for(let j=0;j<count;j++){
    const u=(t*.7+j/count)%1,theta=a+j*2.4,r=(.32+u*.16)*scale;
    o.position.copy(bell.position);
    o.position.x+=Math.cos(theta)*r;o.position.z+=Math.sin(theta)*r;o.position.y+=u*.97-.5;
    const k=.054*scale*Math.sin(u*Math.PI);
    o.scale.set(k*.7,k*1.63,k*.7);o.updateMatrix();
    dots.setMatrixAt(n,o.matrix);dots.setColorAt(n++,color.set(chimeColors[i]).multiplyScalar(1.7));
   }
  }
  dots.count=n;dots.visible=n>0;
  if(n){dots.instanceMatrix.needsUpdate=dots.instanceColor!.needsUpdate=true;}
 });
 return <group ref={group} visible={false}>
  <group ref={fox}>
   {actor?<primitive object={actor.scene} scale={1.59} position-y={.757}/>:<Cub/>}
  </group>
  <group ref={bellsRef}>{chimeColors.map(c=><mesh key={c} geometry={kit.bell}>
   <meshStandardMaterial vertexColors metalness={.24} roughness={.34} emissive="#ffb132" emissiveIntensity={.41}/>
  </mesh>)}</group>
  <instancedMesh ref={sparkles} args={[undefined,undefined,24]} frustumCulled={false}>
   <octahedronGeometry args={[1]}/><meshBasicMaterial toneMapped={false}/>
  </instancedMesh>
 </group>;
}
