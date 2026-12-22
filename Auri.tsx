import {Dream,DragonNests} from './FlightMagic';
import {nearbyNest,roosts} from './nests';
import {useParty} from './partyModels';
import {poseAuri} from './partyMotion';
import {useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import {forestPoint} from './valleyLayout';
import type {Game} from './game';
import {blink} from './characterMotion';
import {auriBody,auriEye,auriHead,auriHeart,auriLeg,auriTail,auriWing} from './auriMesh';

const trailAnchors=[{x:0,z:-25},{x:-34,z:-88},{x:24,z:-153},{x:-30,z:-218},{x:0,z:-294}];
const forestAnchors=trailAnchors.map(forestPoint);
const scaleMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.72});
const eyeMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.45});
const wingMaterial=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.82});

export function ForestDragon({game}:{game:Game}){
 const root=useRef<T.Group>(null),torso=useRef<T.Group>(null),head=useRef<T.Group>(null);
 const wings=useRef<(T.Group|null)[]>([]),tails=useRef<(T.Group|null)[]>([]);
 const eyes=useRef<(T.Group|null)[]>([]),legs=useRef<(T.Group|null)[]>([]);
 const heart=useRef<T.MeshStandardMaterial>(null);
 const target=useMemo(()=>new T.Vector3(),[]);
 const actor=useParty('auri');
 const field=game.craft.field(game),home=game.build;
 const sites=useMemo(()=>[
  ...(!game.desert?roosts(home.cells,true):[]),...roosts(field.cells)
 ],[game.desert,field.cells,home.cells]);
 // A preview shows the woven bowl too, but only the saved anchors attract Auri.
 const meadow=game.mode==='building';
 const preview=meadow&&home.plan==='nest'?home.preview:
  game.mode==='craft'&&game.craft.tool==='plan'&&game.craft.plan==='nest'&&game.craft.validPreview?game.craft.preview:null;
 const display=useMemo(()=>preview?[...sites,...roosts(preview,meadow)]:sites,[preview,meadow,sites]);
 const dream=useRef<T.Sprite>(null);
 const sleep=useRef({key:'',age:0});
 const menuTime=useRef(0);
 const direct=useRef(false);
 useFrame(({clock},dt)=>{
  const dragon=root.current!;
  if(game.mode==='paused')return;
  const intro=game.mode==='intro',won=game.mode==='won',menu=game.mode==='menu',building=game.mode==='building';
  const t=menu?clock.elapsedTime:intro?game.introTime:building?game.meadowTime:game.elapsed+game.portalTime;
  const zone=game.currentZone,first=zone===0,player=game.player;
  const anchor=(game.desert?trailAnchors:forestAnchors)[zone];
  const nearby=first||Math.hypot(anchor.x-player.x,anchor.z-player.z)<24;
  const radius=first?5:8;
  const orbit=t*.16,wx=Math.sin(orbit),wz=Math.cos(orbit);
  const x=(nearby?player.x+11:anchor.x)+wx*radius;
  const z=(nearby?player.z-27:anchor.z)+wz*5;
  let yaw=Math.atan2(wz*radius,-wx*5),scale=1,planted=0;
  let flap=Math.sin(t*3.1)*.43+.06;
  let pitch=Math.cos(t*3.1)*.07,bank=Math.sin(orbit)*.18;
  target.set(x,game.floor({x,z})+(first?12:18)+Math.sin(t*.8)*1.2,z);
  if(menu){
   menuTime.current+=Math.min(.08,dt);
   const portrait=window.innerWidth/window.innerHeight<.9;
   const glide=game.calm?1:T.MathUtils.smoothstep(menuTime.current,0,2.7);
   const dist=1-glide;
   target.set((portrait?1.25:1.4)+dist*6, (portrait?2.82:3.72)+dist*3.1+(game.calm?0:Math.sin(t*2.4)*.13),7.6-dist*8);
   yaw=-.67+Math.sin(t*.72)*.11;pitch=.12;bank=-.15*dist;scale=portrait?.39:.49;
  }else menuTime.current=0;
  if(won){
   const p={x:game.layout.chest.x+3.8,z:game.layout.chest.z-1};
   target.set(p.x+Math.sin(t)*.25,game.floor(p)+2.5+Math.sin(t*2)*.14,p.z);
   yaw=Math.sin(t)*.15;
   scale=.65;
   pitch=bank=0;
  }
  if(intro){
   const closing=t>53;
   const p=closing?{x:0,z:game.layout.chest.z+25}:{x:9,z:-30};
   target.set(p.x,game.floor(p)+(closing?3.5:25),p.z);
   yaw=closing?-.3:1.4;
   scale=closing?.65:.85;
   bank=0;
  }
  if(building&&game.build.cells.length){
   target.set(-28+Math.sin(t*.18)*15,14,7+Math.cos(t*.18)*15);
   yaw=Math.atan2(Math.cos(t*.18),-Math.sin(t*.18));
   scale=.7;
  }
  if(game.auriLanding){
   const {x,z,age}=game.auriLanding;
   const fall=Math.max(0,1-age/1.5),rise=Math.max(0,(age-5.5)/2.5);
   target.set(x,game.floor({x,z})+.845+12*(fall*fall+rise*rise),z);
   yaw=Math.atan2(player.x-x,player.z-z);
   scale=.8;
   planted=T.MathUtils.smoothstep(age,1.09,1.56)*(1-T.MathUtils.smoothstep(age,5.25,5.8));
   flap=T.MathUtils.lerp(Math.sin(t*4.4)*.50+.1,-.27,planted);
   pitch=-fall*.28+rise*.32;
   bank=0;
  }
  const site=nearbyNest(game,sites);
  const rest=sleep.current;
  let dreaming=0;
  if(dream.current)dream.current.visible=false;
  if(site){
   const key=site.x+':'+site.y+':'+site.z;
   if(rest.key!==key){rest.key=key;rest.age=0;}
   rest.age+=Math.min(.1,dt);
   const fall=game.calm?0:1-T.MathUtils.smoothstep(rest.age,0,3.15);
   const a=fall*6.28+.5,r=fall*3.1;
   dreaming=T.MathUtils.smoothstep(rest.age,game.calm?0:3,game.calm?.32:4.15);
   const breath=game.calm?0:Math.sin(rest.age*2.1)*.025*dreaming;
   target.set(site.x+Math.sin(a)*r,site.y+.87+fall*4.8+breath,site.z+Math.cos(a)*r);
   scale=.43+.19*fall;planted=1-T.MathUtils.smoothstep(fall,0,.24);
   yaw=fall>.15?a-1.57:Math.atan2(player.x-site.x,player.z-site.z);
   if(building||game.mode==='craft')yaw=building?game.build.yaw:game.craft.yaw;
   pitch=.06+.35*dreaming;bank=-.27*fall+.1*dreaming;
   flap=Math.sin(rest.age*7)*.44;
   if(dream.current){
    dream.current.visible=dreaming>.12;
    dream.current.position.set(.98,2.23+breath*5,0);
    dream.current.material.opacity=dreaming;
   }
  }else{rest.key='';rest.age=0;}
  // Auri is the mount. Reuse his rig and wing masks in both worlds.
  if(game.flying&&!intro&&!menu&&!won){
   const ride=game.living;
   dragon.position.set(player.x,game.flightY-.57+ride.lift,player.z);
   dragon.rotation.set(0,ride.yaw,0);
   dragon.scale.setScalar(.91);
   torso.current!.rotation.set(.045-game.riverRide.pitch,0,ride.bankAngle+(game.calm?0:ride.spin),'YXZ');
   if(actor){
    poseAuri(actor,t,Math.sin(t*5.2)*.49+.08,0);
    heart.current!.emissiveIntensity=ride.rolling?2.3:.78;
    return;
   }
   for(let i=0;i<2;i++){
    wings.current[i]!.rotation.set(.08,(i?1:-1)*.08,(i?1:-1)*.49*Math.sin(t*5.2));
    tails.current[i]!.rotation.y=Math.sin(t*2.7-i)*.21;
   }
   return;
  }
  const exact=intro||menu||!!game.auriLanding;
  if(intro||(exact&&!direct.current))dragon.position.copy(target);
  else dragon.position.lerp(target,1-Math.exp(-dt*(exact?18:2.9)));
  direct.current=exact;
  const turn=Math.atan2(Math.sin(yaw-dragon.rotation.y),Math.cos(yaw-dragon.rotation.y));
  dragon.rotation.y+=turn*(1-Math.exp(-dt*(exact?10:4.5)));
  dragon.scale.setScalar(T.MathUtils.damp(dragon.scale.x,scale,8,dt));
  torso.current!.rotation.x=T.MathUtils.damp(torso.current!.rotation.x,pitch,8,dt);
  const tilt=torso.current!.rotation.z;
  torso.current!.rotation.z=tilt+Math.atan2(Math.sin(bank-tilt),Math.cos(bank-tilt))*(1-Math.exp(-8*dt));
  if(actor){
   poseAuri(actor,site?rest.age:t,flap,planted);
   if(actor.face)actor.face.close.value=Math.max(dreaming,1-blink(t,5.3,.73));
   if(dreaming){actor.shape[2]*=1-dreaming*.88;actor.shape[3]+=dreaming*.31;}
   heart.current!.emissiveIntensity=.24+game.shrines.size/3*(1.15+.18*Math.sin(t*3));
   return;
  }
  head.current!.rotation.x=Math.sin(t*2.7)*.07-pitch*.5-planted*.12;
  head.current!.rotation.y=Math.sin(t*1.6)*.11*(1-planted);
  const lid=blink(t,5.3,.73);
  for(let i=0;i<2;i++){
   const side=i===0?-1:1,wing=wings.current[i]!;
   wing.rotation.z=side*flap;
   wing.rotation.x=Math.cos(t*3.1)*.12*(1-planted)+planted*.16;
   wing.rotation.y=side*(.10+planted*.93);
   eyes.current[i]!.scale.y=lid*(1-.98*dreaming);
  }
  for(let i=0;i<legs.current.length;i++){
   const raised=Math.sin(t*3.1+i*.7)*.10+(i%2?.54:-.46);
   legs.current[i]!.rotation.x=T.MathUtils.lerp(raised,0,planted);
  }
  for(let i=0;i<tails.current.length;i++){
   tails.current[i]!.rotation.y=Math.sin(t*2.4-i*.64)*(.18-planted*.095)+turn*.1;
   tails.current[i]!.rotation.x=Math.sin(t*2.3-i*.56)*.10+planted*.09;
  }
  const restored=game.shrines.size/3;
  heart.current!.emissiveIntensity=.20+restored*(1.15+.18*Math.sin(t*3));
 });
 return <>
  {display.length>0&&!game.inCave&&game.mode!=='menu'&&game.mode!=='intro'&&<DragonNests sites={display}/>}
  <group ref={root} position={[0,6.2,-25]}>
  {sites.length>0&&<Dream sprite={dream}/>}
  <group ref={torso}>
   {actor?<group position={[0,.41,-.86]}>
    <primitive object={actor.scene} scale={4.5} dispose={null}/>
    <mesh geometry={auriHeart} position={[0,-.23,1.49]} scale={.65}>
     <meshStandardMaterial ref={heart} vertexColors roughness={.53} emissive="#ffc783"/>
    </mesh>
   </group>:<>
   <mesh geometry={auriBody} material={scaleMaterial} castShadow receiveShadow/>
   <group position={[0,.53,1.37]} ref={head}>
    <mesh geometry={auriHead} material={scaleMaterial} castShadow/>
    {[-1,1].map((side,i)=><group key={side} position={[side*.373,.255,.545]}
     rotation-y={side*.49} ref={node=>{eyes.current[i]=node;}}>
     <mesh geometry={auriEye} material={eyeMaterial}/>
    </group>)}
   </group>
   <mesh geometry={auriHeart} position={[0,-.255,1.38]}>
    <meshStandardMaterial ref={heart} vertexColors roughness={.53} emissive="#ffc783"/>
   </mesh>
   {[-1,1].flatMap((side,i)=>[-.65,.59].map((z,j)=><group key={i*2+j}
    position={[side*.39,-.48,z]} rotation-z={side*.13} ref={node=>{legs.current[i*2+j]=node;}}>
    <mesh geometry={auriLeg} material={scaleMaterial} castShadow/>
   </group>))}
   {[-1,1].map((side,i)=><group key={side} position={[side*.35,.29,-.20]}
    scale-x={side} ref={node=>{wings.current[i]=node;}}>
    <mesh geometry={auriWing.skin} material={wingMaterial} castShadow/>
    <mesh geometry={auriWing.ribs} material={scaleMaterial}/>
   </group>)}
   <group position={[0,.02,-1.03]} ref={node=>{tails.current[0]=node;}}>
    <mesh geometry={auriTail[0]} material={scaleMaterial} castShadow/>
    <group position={[0,.015,-.81]} ref={node=>{tails.current[1]=node;}}>
     <mesh geometry={auriTail[1]} material={scaleMaterial} castShadow/>
     <group position={[0,.015,-.69]} ref={node=>{tails.current[2]=node;}}>
      <mesh geometry={auriTail[2]} material={scaleMaterial} castShadow/>
     </group>
    </group>
   </group>
   </>}
  </group>
 </group></>;
}
