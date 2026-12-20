import {bunny} from './outdoors';
import {useFrame} from '@react-three/fiber';
import {useMemo,useRef} from 'react';
import * as T from 'three';
import type {Game} from './game';
import {useParty} from './partyModels';
import {surfacePlane} from './walkSurface';
import {greeting,nearestSpark,type Friend} from './kingdomMotion';

type Props={game:Game;low:boolean;calm:boolean};
type Site=[number,number,number];
const forest:Record<'hare'|'hedgehog',Site[]>={
 hare:[[bunny.x,bunny.z,1.21],[27.5,-13.6,1.23],[-71.6,-122,1.13],[63.2,-218,1.17],[-31,-403,1.23]],
 hedgehog:[[-2.15,-7,1.02],[16,-20,.98],[102.8,-100,.98],[57.5,-258,1.13],[-73.6,-370,1.08]]
};
const dunes:Site[]=[[2.05,7.3,1.47],[-23,-56,1.62],[27,-166,1.54],[-21.5,-235,1.51],[4,-285,1.43]];
// Separate nearby habitats, so both guests can stay in view when
// the camera turns at the fork. More distant clearings share their rig.
const harePatches=[forest.hare.slice(0,1),forest.hare.slice(1)];
const hedgehogPatches=[forest.hedgehog.slice(0,1),forest.hedgehog.slice(1)];
const dunePatches=[dunes.filter((_,i)=>i%2===0),dunes.filter((_,i)=>i%2===1)];
const feet={hare:.476,hedgehog:.462,tortoise:.303};
const damp=T.MathUtils.damp;

function MeadowGuest({game,kind,sites,low,calm}:Props&{kind:Friend;sites:Site[]}){
 const actor=useParty(kind),root=useRef<T.Group>(null),wisps=useRef<T.InstancedMesh>(null);
 const state=useMemo(()=>({index:-1,attention:0,turn:0,seen:-1,clock:0,o:new T.Object3D()}),[]);
 useFrame(({camera},dt)=>{
  if(!actor||!root.current||!wisps.current||game.mode==='paused')return;
  const g=root.current,w=wisps.current;
  g.visible=w.visible=false;
  if(game.mode!=='playing'||game.flying||game.landing||game.inCave)return;
  // A single animated rig per group is shared across distant patches.
  // Choose only within viewing range, without retaining distant puppets.
  let index=-1,min=low?20:33;
  for(let i=0;i<sites.length;i++){
   const [x,z]=sites[i],d=Math.hypot(x-camera.position.x,z-camera.position.z);
   if(d<min){min=d;index=i;}
  }
  if(index<0)return;
  const [x,z,size]=sites[index],t=game.elapsed;
  const near=Math.hypot(game.player.x-x,game.player.z-z);
  if(state.index!==index){state.index=index;state.seen=-1;state.attention=0;state.turn=0;state.clock=0;}
  if(near>6)state.seen=-1;
  if(near<4.2&&state.seen!==index&&game.attackTime<=0){
   state.seen=index;state.clock=t;
  }
  const alert=1-T.MathUtils.smoothstep(near,2.1,6.1);
  state.attention=damp(state.attention,alert,5,dt);
  const a=state.attention,look=Math.atan2(game.player.x-x,game.player.z-z);
  const u=greeting(kind,t+index*.93,a,calm);
  const idle=.25*Math.sin(t*.79+index);
  const aim=Math.atan2(Math.sin(look)*a+Math.sin(idle)*(1-a),Math.cos(look)*a+Math.cos(idle)*(1-a));
  state.turn+=Math.atan2(Math.sin(aim-state.turn),Math.cos(aim-state.turn))*(1-Math.exp(-dt*5.4));
  const steady=calm?0:u.step;
  if(kind==='hare'){
   actor.shape[0]=.24+.17*steady+.48*a;actor.shape[1]=.22-.19*steady+.32*a;
   actor.shape[2]=u.beat*.4-.27*a;
  }else{
   actor.shape[0]=.32*steady+.55*a;
   actor.shape[1]=kind==='tortoise'?steady*(1-a):.32*u.beat+.45*a;
  }
  g.visible=true;g.position.set(x+u.dx,0,z);
  const floor=surfacePlane(game,g.position,low).y;
  g.position.y=floor+size*feet[kind]+u.lift;
  g.rotation.set(0,state.turn,u.tilt,'YXZ');
  g.scale.setScalar(size);
  const snack=t-game.outdoors.fedAt;
  if(sites===harePatches[0]&&snack>=0&&snack<2.8&&!calm){
   if(snack<1.6)g.rotation.x=.18+.16*Math.sin(snack*12);
   else g.position.y+=.32*Math.abs(Math.sin((snack-1.6)*Math.PI/.6));
  }
  const age=t-state.clock;
  if(state.seen!==index||age<0||age>3.1||calm)return;
  // A brief, non-blocking sparkle points to an uncollected gem. There
  // is no new counter, forced hunt, save field or input mode.
  const goal=nearestSpark(g.position,game.layout.gems,game.gems);
  if(!goal)return;
  const dx=goal.x-g.position.x,dz=goal.z-z,k=Math.min(1,5.6/Math.max(.001,Math.hypot(dx,dz)));
  w.visible=true;w.count=0;
  for(let i=0;i<7;i++){
   const p=(age-i*.12)/2.12;
   if(p<=0||p>=1)continue;
   const o=state.o,arc=Math.sin(p*Math.PI);
   o.position.set(g.position.x+dx*k*p,floor+.83+arc*1.1,z+dz*k*p);
   o.scale.setScalar((i===0?.12:.079)*Math.sqrt(arc));o.rotation.set(.22,p*5,i*.62);
   o.updateMatrix();w.setMatrixAt(w.count++,o.matrix);
  }
  w.visible=w.count>0;if(w.visible)w.instanceMatrix.needsUpdate=true;
 });
 if(!actor)return null;
 return <>
  <group ref={root} visible={false} dispose={null}><primitive object={actor.scene}/></group>
  <instancedMesh ref={wisps} args={[undefined,undefined,7]} visible={false} frustumCulled={false}>
   <octahedronGeometry args={[1]}/><meshBasicMaterial color="#9bffff" toneMapped={false}/>
  </instancedMesh>
 </>;
}

function SkyGuardian({game,calm}:Props){
 const actor=useParty('dragon'),root=useRef<T.Group>(null);
 const pose=useMemo(()=>({flying:false,start:0,x:0,z:0,yaw:0,goal:new T.Vector3()}),[]);
 useFrame((_,dt)=>{
  if(!actor||!root.current||game.mode==='paused')return;
  const g=root.current,p=game.player,t=game.elapsed;
  const flight=game.mode==='playing'&&game.flying&&!game.landing;
  const atCourt=game.mode==='playing'&&!game.landing&&!game.flying&&p.z<game.layout.chest.z+53;
  if(flight&&!pose.flying){
   pose.start=t;pose.x=p.x;pose.z=p.z;pose.yaw=game.cameraYaw;
  }
  pose.flying=flight;
  if(!flight&&!atCourt){g.visible=false;return;}
  const phase=flight?t-pose.start:t;
  const wing=calm?.12:Math.sin(phase*3.48),bank=phase*.33;
  if(flight){
   // A level pass across the flight lane, seen above and to the side of
   // the rings. Smooth pursuit instead of parenting the dragon to the camera.
   const turn=game.cameraYaw-pose.yaw;
   pose.yaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*.95));
   const yaw=pose.yaw;
   const across=14.5*Math.sin(bank-1.42),ahead=24+6*Math.cos(bank-1.42);
   pose.x=damp(pose.x,p.x,2.1,dt);pose.z=damp(pose.z,p.z,2.1,dt);
   pose.goal.set(pose.x+Math.cos(yaw)*across-Math.sin(yaw)*ahead,
    game.flightPlane+7.25+1.1*Math.sin(bank*1.65)+.27*wing,
    pose.z-Math.sin(yaw)*across-Math.cos(yaw)*ahead);
   g.rotation.y=yaw+Math.atan2(14.5*Math.cos(bank-1.42),6*Math.sin(bank-1.42));
   g.scale.setScalar(12.1);
  }else{
   const arc=bank*.65,home=game.layout.chest;
   pose.goal.set(home.x+18*Math.sin(arc),game.floor(home)+12.5+2.7*Math.sin(2*arc)+.26*wing,home.z+11+5*Math.cos(arc));
   g.rotation.y=Math.atan2(18*Math.cos(arc),-5*Math.sin(arc));g.scale.setScalar(11.5);
  }
  g.position.copy(pose.goal);g.visible=true;
  g.rotation.z=calm?0:.14*Math.sin(bank);g.rotation.x=.075*wing;
  actor.shape[0]=wing*.84;actor.shape[1]=calm?0:Math.sin(phase*3.48-.94);
  actor.shape[2]=calm?0:Math.sin(phase*1.78);actor.shape[3]=Math.sin(bank-.45);
  actor.shape[4]=wing*wing;
  actor.material.emissive.setRGB(.37,.26,.41);
 });
 return actor?<group ref={root} visible={false} dispose={null}><primitive object={actor.scene}/></group>:null;
}
export function KingdomFriends(props:Props){
 return <>
  {props.game.desert?dunePatches.map((sites,i)=><MeadowGuest key={i} {...props} kind="tortoise" sites={sites}/>):<>
   {harePatches.map((sites,i)=><MeadowGuest key={'h'+i} {...props} kind="hare" sites={sites}/>)}
   {hedgehogPatches.map((sites,i)=><MeadowGuest key={'p'+i} {...props} kind="hedgehog" sites={sites}/>)}
  </>}
  <SkyGuardian {...props}/>
 </>;
}
