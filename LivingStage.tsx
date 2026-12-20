import {useEffect,useMemo,useRef,type ReactNode} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import type {Game} from './game';
import {useParty} from './partyModels';
import {distance} from './map';
import {bank,bridgeCell,island,span} from './livingWorld';
import {rabbitPaths,homePose} from './livingSites';
import {burrow,raft,skyline,toyBunny} from './royalArt';
import {ease} from './wolfSong';

type Props={game:Game;low:boolean};
const colors=['#ffc25e','#66f5f6','#ff85c6'];

// Orbit the seat around the same longitudinal axis as the dragon. Keep the
// input, projectile origin and camera horizon independent of the stunt.
export function DragonSeat({game:g,children}:{game:Game;children:ReactNode}){
 const ref=useRef<T.Group>(null),wasSeated=useRef(false);
 const rig=useMemo(()=>({axis:new T.Vector3(),pivot:new T.Vector3()}),[]);
 useFrame(()=>{
  const group=ref.current!;
  if(!g.flying||g.mode==='intro'||g.mode==='menu'){
   if(wasSeated.current){group.position.set(0,0,0);group.quaternion.identity();wasSeated.current=false;}
   return;
  }
  wasSeated.current=true;
  const r=g.living,p=g.player;
  rig.axis.set(Math.sin(r.yaw),0,Math.cos(r.yaw));
  group.quaternion.setFromAxisAngle(rig.axis,r.bankAngle+(g.calm?0:r.spin));
  rig.pivot.set(p.x,g.flightY-.57,p.z);
  group.position.copy(rig.pivot).negate().applyQuaternion(group.quaternion).add(rig.pivot);
  group.position.y+=r.lift;
 });
 return <group ref={ref}>{children}</group>;
}
function Town({rank}:{rank:number}){
 const walls=useMemo(()=>skyline(rank),[rank]);
 useEffect(()=>()=>walls.dispose(),[walls]);
 return <mesh geometry={walls} position={[-28,0,-5.7]} receiveShadow>
  <meshStandardMaterial vertexColors roughness={.71}/>
 </mesh>;
}
function Bunny({game:g,i,path,low}:Props&{i:number;path?:ReturnType<typeof rabbitPaths>[number]}){
 const actor=useParty('hare'),ref=useRef<T.Group>(null);
 const toy=useMemo(()=>actor?null:toyBunny(),[actor]);
 useEffect(()=>()=>toy?.dispose(),[toy]);
 useFrame(()=>{
  if(g.mode==='paused')return;
  const b=ref.current!,l=g.living,t=g.meadowTime+i*1.6;
  let x=bank.x+(i-1)*.79,z=island.z-.65+Math.abs(i-1)*.36,h=.66;
  let hop=0,yaw=Math.sin(g.elapsed*1.3+i)*.3,rest=false;
  if(path){
   const state=homePose(path,t);
   x=state.x;z=state.z;hop=state.hop;yaw=state.yaw;rest=state.rest;
   const guest=l.residents[i]??(l.residents[i]={x,z});
   guest.x=x;guest.z=z;
   h=g.standing(guest);
  }else if(l.crossing||l.phase==='sun'){
   const u=l.crossing?Math.max(0,Math.min(1,(l.age-i*.78)/2.64)):1;
   const enter=ease(u*4),leave=ease((u-.75)*4);
   z+=(-10.65-z)*u;
   x=bank.x+(i-1)*.79*(1-enter+leave);
   h+=.34*(enter-leave);yaw=0;
   hop=Math.abs(Math.sin(u*7*Math.PI));
  }
  const scale=path?.9:1.13;
  b.position.set(x,h+scale*.476+(g.calm?0:hop*.32),z);
  b.scale.set(scale,scale*(rest?.81:1),scale);
  b.rotation.set(rest?.19:hop*-.17,yaw,0,'YXZ');
  if(actor){
   const ear=g.calm?0:Math.sin(g.elapsed*3+i*1.7)*.18;
   actor.shape[0]=.4+ear;actor.shape[1]=.4-ear;actor.shape[2]=rest?.39:hop*.34;
  }
 });
 return <group ref={ref}>
  {actor?<primitive object={actor.scene} dispose={null}/>:toy&&<mesh geometry={toy}><meshStandardMaterial vertexColors/></mesh>}
  {!low&&<mesh position={[0,-.045,.22]} rotation={[-.18,0,0]}>
   <torusGeometry args={[.153,.036,4,12]}/><meshBasicMaterial color={colors[i]}/>
  </mesh>}
 </group>;
}
function Residents(props:Props){
 const b=props.game.build;
 const l=props.game.living;
 useEffect(()=>()=>{l.residents.length=0;},[l]);
 const paths=useMemo(()=>rabbitPaths(b.cells),[b,b.revision]);
 return <>{paths.map((path,i)=><Bunny {...props} key={i} path={path} i={i}/>)}</>;
}
function Flood(props:Props){
 const {game:g}=props;
 const shore=useMemo(raft,[]),water=useRef<T.Mesh>(null),foam=useRef<T.InstancedMesh>(null);
 const next=useRef<T.Mesh>(null),o=useMemo(()=>new T.Object3D(),[]);
 useEffect(()=>()=>shore.dispose(),[shore]);
 useFrame(()=>{
  if(g.mode==='paused')return;
  const t=g.calm?0:g.elapsed,l=g.living;
  const arrival=l.phase==='storm'?ease(l.age/1.6):1;
  const k=l.phase==='sun'?1-ease((l.age-3.5)/4):arrival;
  const y=.035+.49*k+.017*Math.sin(t*2.7);
  const surface=water.current!,f=foam.current!;
  surface.position.y=y;surface.scale.set(4.09,5.27,1);surface.visible=k>.01;
  f.visible=k>.01;
  if(f.visible){
   for(let i=0;i<f.count;i++){
    const a=2.4*i,r=.27+.69*((i*37)%77)/77;
    const u=(t*.52+i*.178)%1;
    o.position.set(-6+Math.sin(a)*r*3.93,y+.017,-15+Math.cos(a)*r*4.85+(u-.5)*.8);
    o.scale.set(.05+.22*Math.sin(Math.PI*u),.012,.037);
    o.rotation.y=.23*Math.cos(a+t);
    o.updateMatrix();f.setMatrixAt(i,o.matrix);
   }
   f.instanceMatrix.needsUpdate=true;
  }
  const marker=next.current!,index=l.busy&&!l.crossing?l.done(g):span;
  marker.visible=index<span;
  if(marker.visible){const p=bridgeCell(index);marker.position.set(p.x,.92+Math.sin(t*4)*.06,p.z);}
 });
 return <>
  <mesh geometry={shore} position={[-6,0,-15]} receiveShadow><meshStandardMaterial vertexColors/></mesh>
  <mesh ref={water} rotation={[-Math.PI/2,0,0]} position={[-6,.3,-15]}>
   <circleGeometry args={[1,40]}/><meshStandardMaterial color="#1fa1bc" roughness={.22} metalness={.27} emissive="#063853"/>
  </mesh>
  <instancedMesh ref={foam} frustumCulled={false} args={[undefined,undefined,props.low?22:47]}>
   <boxGeometry/><meshBasicMaterial color="#b4ffff"/>
  </instancedMesh>
  <mesh ref={next} visible={false}><boxGeometry args={[.96,.14,.96]}/><meshBasicMaterial color="#ffec89" toneMapped={false}/></mesh>
  {[0,1,2].map(i=><Bunny key={i} {...props} i={i}/>)}
 </>;
}
function Cache({game:g}:{game:Game}){
 const item=useMemo(burrow,[]),ref=useRef<T.Group>(null);
 const p=g.living.cache(g),h=g.standing(p);
 useEffect(()=>()=>item.dispose(),[item]);
 useFrame(()=>{
  if(g.mode==='paused')return;
  const m=ref.current!,l=g.living,t=g.calm?0:g.elapsed;
  const d=distance(g.wolf,p);
  const scale=(1-ease(l.treasureAge(g)/1.1))*ease((10-distance(g.player,p))/4);
  m.visible=scale>.01;
  m.scale.setScalar(scale);m.position.set(p.x,h-.45*ease((d-1)/5)+.047*Math.sin(t*3),p.z);
  m.rotation.y=.23*Math.sin(t*2);
 });
 return <group ref={ref}><mesh geometry={item}><meshStandardMaterial vertexColors emissive="#5e3512"/></mesh></group>;
}
export function LivingStage(props:Props){
 const g=props.game,l=g.living;
 if(g.inCave||g.flying||g.landing||g.mode==='intro'||g.mode==='menu'||g.mode==='won')return null;
 const play=g.mode==='playing'||g.mode==='paused';
 const town=!g.desert&&(g.mode==='building'||Math.abs(g.player.x+28)<24&&Math.abs(g.player.z-6)<23);
 return <>
  {play&&!g.desert&&l.phase!=='quiet'&&<Flood {...props}/>}
  {play&&(!l.cacheOpen(g)||l.treasureAge(g)<1.12)&&distance(g.player,l.cache(g))<10&&<Cache game={g}/>}
  {town&&l.kingdom.rank>0&&<Town rank={l.kingdom.rank}/>}
  {town&&l.rescued&&l.phase!=='sun'&&Math.abs(g.player.x+28)<15&&<Residents {...props}/>}
 </>;
}
