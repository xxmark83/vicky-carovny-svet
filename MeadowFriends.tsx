import {useMemo,useEffect,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import type {Game} from './game';
import {happyCreatureBlocks} from './creatures';
import {animalMaterial} from './animalMotion';
import {voxelGeometry} from './PopulationView';
import {FRIEND_CAST,FOREST_FRIENDS,meadowVisitor,visitorSpot} from './friends';
import {desertCreature} from './desert';
import {BUILD_LOT,FENCE,type BuildCell} from './building';
import type {Vec} from './map';

// Find real enclosures from the fence layout. Moving or removing a fence
// releases its visitors. No separate plot data survives a child's undo.
export function pens(cells:BuildCell[]){
 const fence=new Set(cells.filter(c=>c.kind===FENCE&&c.y===0).map(c=>c.x*32+c.z));
 const spots:Vec[]=[];
 if(fence.size<19)return spots;
 for(let x=2;x<16;x++)for(let z=2;z<16;z++)for(let turn=0;turn<4;turn++){
  const p=(u:number,v:number)=>{
   for(let i=0;i<turn;i++)[u,v]=[v,-u];
   return fence.has((x+u)*32+z+v);
  };
  if(![-3,-2,-1,0,1,2,3].every(i=>p(i,-2)&&(i===0||p(i,2)))||
   ![-1,0,1].every(i=>p(-3,i)&&p(3,i)))continue;
  spots.push({x:x+BUILD_LOT.x+.5,z:z+BUILD_LOT.z+.5});break;
 }
 return spots;
}
function Visitor({game,kind,pen,slot}:{game:Game;kind:number;pen?:Vec;slot:number}){
 const ref=useRef<THREE.Mesh>(null),base=kind%FOREST_FRIENDS;
 const geometry=useMemo(()=>voxelGeometry(kind<7?happyCreatureBlocks(kind):desertCreature(base,happyCreatureBlocks(base))),[kind,base]);
 const joint=useMemo(()=>animalMaterial(base,false),[base]);
 useEffect(()=>()=>{geometry.dispose();joint.material.dispose();},[geometry,joint]);
 useFrame(()=>{
  const mesh=ref.current!;mesh.visible=meadowVisitor(game,kind);if(!mesh.visible)return;
  const p=visitorSpot(kind,game.meadowTime);
  if(pen){
   const t=game.meadowTime*.46+slot*2.094;
   p.x=pen.x+.97*Math.cos(t);p.z=pen.z+.86*Math.sin(t);p.yaw=-t;
  }
  if(game.canMove(p)){mesh.position.set(p.x,game.standing(p),p.z);mesh.rotation.y=p.yaw;}
  else if(mesh.position.lengthSq()===0)mesh.visible=false;
  joint.pose.value.set(p.t*4,1,0,0);
 });
 return <mesh ref={ref} geometry={geometry} material={joint.material} castShadow visible={false}/>;
}
export function MeadowFriends({game}:{game:Game}){
 const sites=useMemo(()=>pens(game.build.cells),[game.build.cells]);
 const visitors=FRIEND_CAST.map((_,kind)=>kind).filter(i=>game.friends.has(i));
 return <>{FRIEND_CAST.map((_,kind)=>{
  const slot=visitors.indexOf(kind);
  return kind>=7&&slot<0?null:<Visitor key={kind} game={game} kind={kind} slot={slot} pen={slot>=0?sites[Math.floor(slot/3)]:undefined}/>;
 })}</>;
}
