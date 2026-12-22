import {publishBatch} from './instanceWork';
import {softAnimalGeometry} from './SoftAnimals';
import {desertCreature} from './desert';
import {animalMaterial,animalBodyMotion} from './animalMotion';
import {useMemo,useRef,useEffect} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {creatureBlocks,happyCreatureBlocks,ANIMAL_KINDS} from './creatures';
import type {Block} from './world';
import type {Game} from './game';
import type {Roamer} from './population';
import {distance} from './game';
export function voxelGeometry(blocks:Block[],closedCubes=false,cell=.115){const positions:number[]=[],normals:number[]=[],colors:number[]=[],centers:number[]=[];const c=new THREE.Color(),base=new THREE.BoxGeometry(1,1,1).toNonIndexed(),p=base.getAttribute('position'),n=base.getAttribute('normal');const lattice=blocks.every(b=>b.s.every(v=>v===cell)),key=(x:number,y:number,z:number)=>`${Math.round(x/cell)}:${Math.round(y/cell-.5)}:${Math.round(z/cell)}`,filled=lattice&&!closedCubes?new Set(blocks.map(b=>key(...b.p))):null;
 for(const b of blocks){c.set(b.c);for(let i=0;i<p.count;i++){if(filled&&filled.has(key(b.p[0]+n.getX(i)*cell,b.p[1]+n.getY(i)*cell,b.p[2]+n.getZ(i)*cell)))continue;positions.push(p.getX(i)*b.s[0]+b.p[0],p.getY(i)*b.s[1]+b.p[1],p.getZ(i)*b.s[2]+b.p[2]);centers.push(...b.p);normals.push(n.getX(i),n.getY(i),n.getZ(i));colors.push(c.r,c.g,c.b);}}base.dispose();const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('cubeCenter',new THREE.Float32BufferAttribute(centers,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeBoundingSphere();return geo;}
// Far flocks previously formed a solid line through the flight gates.
function airReach(g:Game,low:boolean){
 if(g.riverRide.active)return -1;
 return g.mode==='intro'?(low?65:85):g.flying||g.landing?(low?31:42):30;
}
function pose(e:Roamer,o:THREE.Object3D,game:Game,low:boolean,introTime?:number){const happy=e.hp<=0,m=animalBodyMotion(e.kind,e.gait,e.windup>0?1-e.windup/e.windupMax:0,e.hit,happy?e.freed:0,e.air);
 o.position.set(e.x,(e.air?game.flightPlane:game.standing(e))+m.hop,e.z);o.rotation.set(m.lean+(e.rush>0?-.16:0),e.yaw,m.roll);const fade=e.air&&game.flying&&introTime===undefined?1-THREE.MathUtils.smoothstep(distance(e,game.player),17,airReach(game,low)):1;
 // Separate distant flocks in depth. All creatures close enough for a
 // sword shot keep their hit position. Clear the space behind the rider.
 let cover=1;
 if(e.air&&game.flying&&introTime===undefined){
  const dx=e.x-game.player.x,dz=e.z-game.player.z,d=Math.hypot(dx,dz);
  const ahead=-Math.sin(game.cameraYaw)*dx-Math.cos(game.cameraYaw)*dz;
  const layer=THREE.MathUtils.smoothstep(d,32,42);
  o.position.y+=layer*Math.sin(e.id*5.7)*3.1;
  cover=1-THREE.MathUtils.smoothstep(-ahead,1.3,6.1)*.92;
 }
 const s=cover*fade*(happy?Math.min(1,e.freed/.6):1);o.scale.set(s,s*(e.hit>0?.94:1),s);if(introTime!==undefined){o.position.x+=Math.sin(introTime*.4+e.id)*.5;o.position.z+=Math.cos(introTime*.4+e.id)*.5;if(e.air)o.position.y+=Math.sin(introTime*2+e.id)*.3;}o.updateMatrix();}
// Membership is fixed until a new crowd replaces the array on restart.
const rosters=new WeakMap<Roamer[],Roamer[][]>();
function members(crowd:Roamer[],kind:number,air:boolean){
 let groups=rosters.get(crowd);
 if(!groups){
  groups=Array.from({length:ANIMAL_KINDS.length*2},()=>[]);
  for(const e of crowd)groups[e.kind*2+Number(e.air)].push(e);
  rosters.set(crowd,groups);
 }
 return groups[kind*2+Number(air)];
}
function Species({game,kind,air,low}:{game:Game;kind:number;air:boolean;low:boolean}){
 const ref=useRef<THREE.InstancedMesh>(null),freed=useRef<THREE.InstancedMesh>(null);const {camera}=useThree();const frustum=useMemo(()=>new THREE.Frustum(),[]),matrix=useMemo(()=>new THREE.Matrix4(),[]),sphere=useMemo(()=>new THREE.Sphere(new THREE.Vector3(),2.6),[]),o=useMemo(()=>new THREE.Object3D(),[]),color=useMemo(()=>new THREE.Color(),[]);
 const geometry=useMemo(()=>game.desert?voxelGeometry(desertCreature(kind,creatureBlocks(kind))):softAnimalGeometry(kind),[kind,game.level]),happy=useMemo(()=>game.desert?voxelGeometry(desertCreature(kind,happyCreatureBlocks(kind))):softAnimalGeometry(kind,true),[kind,game.level]);const animation=useMemo(()=>new THREE.InstancedBufferAttribute(new Float32Array(80*4),4),[]),calmAnimation=useMemo(()=>new THREE.InstancedBufferAttribute(new Float32Array(80*4),4),[]);useMemo(()=>{geometry.setAttribute('animalPose',animation);happy.setAttribute('animalPose',calmAnimation);},[geometry,happy,animation,calmAnimation]);const material=useMemo(()=>animalMaterial(kind,true).material,[kind]);useEffect(()=>()=>material.dispose(),[material]);useEffect(()=>()=>{geometry.dispose();happy.dispose();},[geometry,happy]);
 useFrame(()=>{let i=0,j=0;matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(matrix,camera.coordinateSystem);const intro=game.mode==='intro',focus=intro?{x:camera.position.x,z:camera.position.z}:game.player;for(const e of members(game.crowd,kind,air)){if(e.hp<=0&&e.freed<=0||distance(e,focus)>(air?airReach(game,low):(low?48:65)))continue;sphere.center.set(e.x,(air?game.flightPlane:game.floor(e))+1,e.z);if(!frustum.intersectsSphere(sphere))continue;pose(e,o,game,low,intro?game.introTime:undefined);if(e.hp<=0){calmAnimation.setXYZW(j,e.gait,1,0,0);freed.current!.setMatrixAt(j++,o.matrix);}else{animation.setXYZW(i,intro?game.introTime*4+e.id:e.gait,distance(e,focus)<(low?13:22)?1:0,e.windup>0?1-e.windup/e.windupMax:0,e.hit/.28);ref.current!.setMatrixAt(i,o.matrix);color.set(e.hit>0?'#ffe0aa':e.guard>0?'#b3dfff':'#ffffff');ref.current!.setColorAt(i++,color);}}
 const live=ref.current!,friends=freed.current!;
 live.count=i;friends.count=j;live.visible=i>0;friends.visible=j>0;
 if(i){animation.needsUpdate=true;live.instanceMatrix.needsUpdate=true;if(live.instanceColor)live.instanceColor.needsUpdate=true;}
 if(j){calmAnimation.needsUpdate=true;friends.instanceMatrix.needsUpdate=true;}
 });return <><instancedMesh ref={ref} args={[geometry,material,80]} frustumCulled={false} castShadow={!air&&!low}></instancedMesh><instancedMesh ref={freed} args={[happy,material,80]} frustumCulled={false}></instancedMesh></>;
}
function Wings({game,low}:{game:Game;low:boolean}){const {camera}=useThree();const mesh=useRef<THREE.InstancedMesh>(null),o=useMemo(()=>new THREE.Object3D(),[]),body=useMemo(()=>new THREE.Object3D(),[]);const geometry=useMemo(()=>voxelGeometry(Array.from({length:4},(_,i)=>({p:[.17+i*.24,0,0],s:[.32,.09,.86-i*.17],c:i%2?'#fff4d7':'#d8dbed'}))),[]);useEffect(()=>()=>geometry.dispose(),[geometry]);useFrame(()=>{const intro=game.mode==='intro',focus=intro?{x:camera.position.x,z:camera.position.z}:game.player;let n=0;for(const e of game.crowd){if(!e.air||e.hp<=0&&e.freed<=0||distance(e,focus)>airReach(game,low))continue;pose(e,body,game,low,intro?game.introTime:undefined);for(const side of [-1,1]){o.position.set(side*.5,1.25,-.09);o.rotation.set(0,0,side*(.18+Math.sin((intro?game.introTime:game.elapsed)*7+Math.floor(e.id/14))*.6));o.scale.set(side,1,1);o.updateMatrix();o.matrix.premultiply(body.matrix);mesh.current!.setMatrixAt(n++,o.matrix);}}publishBatch(mesh.current!,n);});return <instancedMesh ref={mesh} args={[geometry,undefined,1000]} frustumCulled={false}><meshStandardMaterial vertexColors side={THREE.DoubleSide} roughness={.8}/></instancedMesh>;}
export function PopulationView({game,low}:{game:Game;low:boolean}){
 const balls=useRef<THREE.InstancedMesh>(null),halos=useRef<THREE.InstancedMesh>(null),arrows=useRef<THREE.InstancedMesh>(null),attacks=useRef<THREE.InstancedMesh>(null),waves=useRef<THREE.InstancedMesh>(null),shields=useRef<THREE.InstancedMesh>(null);const o=useMemo(()=>new THREE.Object3D(),[]);
 useFrame(()=>{let n=0;for(const p of game.swordBalls)for(let i=0;i<3;i++){o.position.set(p.x-p.vx*i*.012,p.y,p.z-p.vz*i*.012);o.scale.setScalar((.28-i*.06)*(p.power>1?1.8:1));o.rotation.set(0,game.elapsed*4,0);o.updateMatrix();balls.current!.setMatrixAt(n++,o.matrix);}publishBatch(balls.current!,n);
 let h=0,a=0,s=0;for(const e of game.crowd){if(e.hp<=0||distance(e,game.player)>20)continue;const y=e.air?game.flightPlane:game.floor(e);if(e.guard>0){o.position.set(e.x+Math.sin(e.yaw)*.68,y+1,e.z+Math.cos(e.yaw)*.68);o.rotation.set(0,e.yaw,0);o.scale.set(.8,.9,1);o.updateMatrix();shields.current!.setMatrixAt(s++,o.matrix);}
 if(e.windup<=0)continue;o.position.set(e.x,y+.1,e.z);o.rotation.set(-Math.PI/2,0,0);o.scale.setScalar((e.kind===2||e.kind===4?3:2.3)*(1-.22*e.windup/e.windupMax));o.updateMatrix();halos.current!.setMatrixAt(h++,o.matrix);
 if([0,2,3,5,6].includes(e.kind)){o.position.set(e.x+e.aim.x*2,y+.13,e.z+e.aim.z*2);o.rotation.set(-Math.PI/2,0,-Math.atan2(e.aim.x,e.aim.z));o.scale.set(1,1.8,1);o.updateMatrix();arrows.current!.setMatrixAt(a++,o.matrix);}}
 publishBatch(halos.current!,h);publishBatch(arrows.current!,a);publishBatch(shields.current!,s);
 let b=0,w=0;for(const p of game.crowdAttacks){o.position.set(p.x,(p.air?game.flightPlane:game.floor(p))+(p.kind==='bolt'?1:.15),p.z);o.rotation.set(p.kind==='wave'?-Math.PI/2:0,p.kind==='wave'?0:game.elapsed,0);o.scale.setScalar(p.kind==='wave'?p.radius:.32);o.updateMatrix();(p.kind==='wave'?waves.current!:attacks.current!).setMatrixAt(p.kind==='wave'?w++:b++,o.matrix);}publishBatch(attacks.current!,b);publishBatch(waves.current!,w);
 });return <>{ANIMAL_KINDS.map((_,i)=><Species key={i} game={game} kind={i} air={false} low={low}/>)}{ANIMAL_KINDS.map((_,i)=><Species key={'air'+i} game={game} kind={i} air low={low}/>)}<Wings game={game} low={low}/><instancedMesh ref={balls} args={[undefined,undefined,48]} frustumCulled={false}><sphereGeometry args={[1,8,6]}/><meshBasicMaterial color="#ffe183" toneMapped={false}/></instancedMesh><instancedMesh ref={halos} args={[undefined,undefined,8]} frustumCulled={false}><ringGeometry args={[.85,1,24]}/><meshBasicMaterial color="#ffab8d" transparent opacity={.8} side={THREE.DoubleSide} depthWrite={false}/></instancedMesh><instancedMesh ref={arrows} args={[undefined,undefined,8]} frustumCulled={false}><circleGeometry args={[.45,3]}/><meshBasicMaterial color="#ff9a78" side={THREE.DoubleSide}/></instancedMesh><instancedMesh ref={attacks} args={[undefined,undefined,8]} frustumCulled={false}><octahedronGeometry args={[1]}/><meshBasicMaterial color="#be98ff"/></instancedMesh><instancedMesh ref={waves} args={[undefined,undefined,8]} frustumCulled={false}><ringGeometry args={[.88,1,24]}/><meshBasicMaterial color="#eeb6ff" side={THREE.DoubleSide} transparent opacity={.8}/></instancedMesh><instancedMesh ref={shields} args={[undefined,undefined,72]} frustumCulled={false}><circleGeometry args={[1,6]}/><meshBasicMaterial color="#b1e2ff" side={THREE.DoubleSide} transparent opacity={.5}/></instancedMesh></>;
}
