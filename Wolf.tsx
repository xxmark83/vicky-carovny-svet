import {charms} from './discovery';
import {brook,springs} from './lilies';
import {ribbonJewel} from './gardenArt';
import {meetMira,starRoute} from './dragon';
import {marker} from './starGarden';
import {den} from './chimes';
import {visitor} from './koiStory';
import {usePartyWear} from './partyWear';
import {goldenFeather} from './DuckFamily';
import {glades,listen,shortest} from './wolfSong';
import {useParty} from './partyModels';
import {poseWolf,scarfPin} from './partyMotion';
import {wolfResponse,hosts} from './lantern';
import {atmosphereForWorld} from './weather';
import {forestPoint} from './valleyLayout';
import {introCastIndex} from './cinematic';
import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import type {Game} from './game';
import {groundPose} from './groundPose';
import {blink,footArc,legAngles} from './characterMotion';
import {wolfBody,wolfEar,wolfEye,wolfHead,wolfUpperLeg,wolfLowerLeg,wolfPaw,wolfTail} from './wolfMesh';
const coat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.89});
import {WolfCrown} from './WishLights';
export function Wolf({game,hero=false,low=false}:{game:Game;hero?:boolean;low?:boolean}){
 const root=useRef<THREE.Group>(null),tail=useRef<THREE.Group>(null),head=useRef<THREE.Group>(null);
 const charm=charms[game.discoveryCharm-1],token=useRef<THREE.Mesh>(null);
 const tokenShape=useMemo(()=>charm?marker(charm.shape):null,[charm]);
 useEffect(()=>()=>tokenShape?.dispose(),[tokenShape]);
 const star=useRef<THREE.Mesh>(null),starShape=useMemo(()=>marker(2),[]);
 useEffect(()=>()=>starShape.dispose(),[starShape]);
 const jewel=useRef<THREE.Mesh>(null);
 const count=game.lilies.solved.size;
 const pendant=useMemo(()=>ribbonJewel(game.desert,count),[game.desert,count]);
 useEffect(()=>()=>pendant.dispose(),[pendant]);
 const feather=useRef<THREE.Group>(null),keepsake=useMemo(()=>goldenFeather(),[]);
 useEffect(()=>()=>keepsake.dispose(),[keepsake]);
 const actor=useParty('wolf');
 usePartyWear(actor,game,low);
 const badge=useRef<THREE.Group>(null),brooch=useRef<THREE.Group>(null);
 const legs=useRef<(THREE.Group|null)[]>([]),knees=useRef<(THREE.Group|null)[]>([]),paws=useRef<(THREE.Group|null)[]>([]),ears=useRef<(THREE.Group|null)[]>([]),eyes=useRef<(THREE.Group|null)[]>([]);
 const previous=useRef({x:game.wolf.x,z:game.wolf.z}),gait=useRef(0),pace=useRef(0);

 const attention=useMemo(()=>new THREE.Vector3(),[]);
 const reaction=useRef({curve:0,turn:0,eager:0});
 useEffect(()=>{
  previous.current={x:game.wolf.x,z:game.wolf.z};
  reaction.current={curve:0,turn:0,eager:0};
  root.current?.position.set(game.wolf.x,game.floor(game.wolf),game.wolf.z);
 },[game]);

 useFrame(({clock},dt)=>{
  const model=root.current;
  if(!model||game.mode==='paused')return;
  const t=game.mode==='menu'?clock.elapsedTime:game.mode==='intro'?game.introTime:game.mode==='building'?game.meadowTime:game.elapsed+game.portalTime;
  const dx=game.wolf.x-previous.current.x,dz=game.wolf.z-previous.current.z;
  const step=Math.hypot(dx,dz),travelled=Math.min(dt*8,step);
  pace.current=THREE.MathUtils.damp(pace.current,Math.min(1,travelled/Math.max(dt,.001)/4),8,dt);
  gait.current+=travelled*4.8;
  previous.current.x=game.wolf.x;previous.current.z=game.wolf.z;
  const song=listen(game,t);
  const fish=visitor(game);
  if(game.dragon.shot){
   const p=game.dragon.solved?starRoute(game).spring:meetMira;
   song.target=Math.atan2(p.x-game.wolf.x,p.z-game.wolf.z);
   song.response=song.weight=1;
   song.tip=.33*Math.sin((t-game.dragon.shot.at)*2.65);
   song.ears=.95;song.answer=.94;
  }
  if(game.chimes.shot){
   song.target=Math.atan2(den.x-game.wolf.x,den.z-game.wolf.z);
   song.response=song.weight=1;
   song.tip=.23*Math.sin((t-game.chimes.shot.at)*2.65);
   song.ears=.98;song.answer=.65;
  }
  if(game.lilies.shot){
   const s=game.lilies.shot,p=game.desert?springs[s.index]:brook;
   song.target=Math.atan2(p.x-game.wolf.x,p.z-game.wolf.z);
   song.response=song.weight=1;
   song.tip=.25*Math.sin((t-s.at)*2.65);
   song.ears=.83;song.answer=.72;
  }
  if(fish){
   song.target=Math.atan2(fish.x-game.wolf.x,fish.z-game.wolf.z);
   song.response=song.weight=1;
   song.tip=.21*Math.sin((fish.age-1.42)*2.22);
   song.ears=.7;
   song.answer=.62;
  }
  const mood=game.wolfMood,happy=mood==='happy',resting=game.mode==='building'&&game.meadowWolf.resting;
  const roll=mood==='roll'?Math.PI*1.7+Math.sin(t*5)*.4:0;
  let support:ReturnType<typeof groundPose>|null=null;
  model.rotation.order='YXZ';
  model.rotation.x=0;
  model.rotation.z=THREE.MathUtils.damp(model.rotation.z,roll,6,dt);
  model.visible=game.mode!=='intro'||t>=57&&introCastIndex(t)<0;
  if(game.mode==='intro'){
   const p=game.desert?{x:1.2,z:-278.8}:forestPoint({x:1.2,z:-278.8});
   model.position.set(p.x,game.standing(p),p.z);
   model.rotation.y=-.3;
   model.scale.setScalar(1);
  }else if(hero){
   model.position.set(1.46,0,9.5);
   model.rotation.y=-.35;
   model.scale.setScalar(1.4);
  }else{
   model.scale.y=THREE.MathUtils.damp(model.scale.y,resting?.65:1,7,dt);
   model.scale.x=model.scale.z=THREE.MathUtils.damp(model.scale.z,resting?.86:1,7,dt);
   const songTurn=shortest(song.target-game.wolf.yaw)*song.response*(fish?1:.84);
   const turn=game.wolf.yaw+songTurn-model.rotation.y;
   model.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*12));
   if(game.mode==='playing'&&mood!=='roll'&&mood!=='play'){
    support=groundPose(game,low,'wolf',game.wolf,model.rotation.y,game.wolfGait,Math.min(1,game.wolfSpeed/1.35));
    model.rotation.x=support.pitch;
   }
   const ground=support?.y??(game.inCave?0:game.standing(game.wolf));
   const bounce=happy?Math.abs(Math.sin(t*8))*.24:support?0:Math.abs(Math.sin(gait.current))*pace.current*.035;
   model.position.set(game.wolf.x,ground+bounce-(resting?.19:0),game.wolf.z);
  }
  model.position.y+=(1-Math.cos(model.rotation.z))*.75;
  attention.set(game.player.x-model.position.x,0,game.player.z-model.position.z);
  const idle=game.mode==='playing'&&game.wolfSpeed<.25&&!resting&&!game.flying;
  const behavior=wolfResponse(t,game.petTime,idle,low||!idle?0:atmosphereForWorld(game).rain);
  const seeking=idle&&game.lantern.stage===1&&game.petTime<=0&&!game.inCave;
  if(seeking){
   const goal=game.player.z>-9?{x:0,z:-12}:hosts.knot;
   attention.set(goal.x-model.position.x,0,goal.z-model.position.z);
  }
  const flower=brooch.current!;
  flower.visible=game.song.notes.size>0;
  flower.position.set(0,.84,.511);
  if(flower.visible)flower.children.forEach((stone,i)=>{stone.visible=game.song.notes.has(i);});
  badge.current!.visible=game.lantern.stage===2;
  badge.current!.position.set(0,.91,.26);
  badge.current!.rotation.y=Math.sin(t*3)*.14;
  const gift=feather.current!;
  gift.visible=game.trail.complete&&(!game.trail.shot||game.elapsed-game.trail.shot.at>3.32);
  gift.position.set(0,.9,.51);
  const localTurn=Math.atan2(attention.x,attention.z)-model.rotation.y;
  const watching=seeking||resting||mood==='sniff'||mood==='pet'||mood==='wait'||mood==='protect'||mood==='happy';
  // Use the actual path tangent, not the next navigation waypoint. Lateral
  // velocity is continuous through a U-turn and zero on a teleport.
  const follow=game.mode==='playing'&&mood==='follow'&&!game.flying&&!hero&&!seeking;
  const pose=reaction.current;
  const lateral=follow&&step>.0001&&step<=dt*8?
   (dx*Math.cos(model.rotation.y)-dz*Math.sin(model.rotation.y))/step:0;
  pose.curve=THREE.MathUtils.damp(pose.curve,lateral*THREE.MathUtils.smoothstep(game.wolfSpeed,.3,2.4)*(1-song.weight),13,dt);
  // When the child catches up, check in over the nearer shoulder. Let
  // authored cues and interactions take priority over incidental glances.
  const nearby=follow?(1-THREE.MathUtils.smoothstep(attention.lengthSq(),4,14))*
   (1-THREE.MathUtils.smoothstep(game.wolfSpeed,.18,1.3)):0;
  const glance=nearby*THREE.MathUtils.smoothstep(Math.sin(t*1.37),-.6,.45);
  const facing=watching&&!hero?THREE.MathUtils.clamp(shortest(localTurn),-.6,.6):
   Math.sin(t*1.1)*.07+glance*Math.sin(localTurn)*.72;
  const focus=THREE.MathUtils.lerp(facing,THREE.MathUtils.clamp(shortest(song.target-model.rotation.y),-.88,.88),song.weight);
  pose.turn=THREE.MathUtils.damp(pose.turn,focus+.43*pose.curve,14,dt);
  const turn=pose.turn;
  pose.eager=THREE.MathUtils.damp(pose.eager,happy?1:behavior.rub,12,dt);
  const trinket=token.current;
  if(trinket){
   trinket.position.set(.235,.844,.603);
   trinket.rotation.z=game.calm?0:Math.sin(t*2.7)*.14;
  }
  const award=star.current!;
  award.visible=game.dragon.solved&&(!game.dragon.shot||t-game.dragon.shot.at>=4.37);
  award.rotation.z=.12*Math.sin(t*2.9)+.24*Math.sin(game.wolfGait)*Math.min(1,game.wolfSpeed/3);
  award.position.set(-.247,.82,.59);
  const pin=jewel.current!;
  pin.visible=game.lilies.solved.size>0&&(!game.lilies.shot||t-game.lilies.shot.at>=2.5);
  pin.rotation.z=.12*Math.sin(t*3)+.29*Math.sin(game.wolfGait)*Math.min(1,game.wolfSpeed/3);
  pin.position.set(0,.82,.59);
  if(actor){
   if(mood==='pet'&&behavior.rub&&!game.walking){
    const d=Math.hypot(attention.x,attention.z);
    const approach=THREE.MathUtils.clamp(d-.88,0,1.5)*behavior.rub/Math.max(.01,d);
    model.position.x+=attention.x*approach;model.position.z+=attention.z*approach;
   }
   poseWolf(actor,game,t,turn,resting,behavior,song,pose.curve,hero&&!game.calm?.86:pose.eager);
   if(trinket||flower.visible||badge.current!.visible||gift.visible||pin.visible||award.visible){
    scarfPin(actor,flower.position);
    if(trinket){
     trinket.position.copy(flower.position);
     trinket.position.x+=.178;trinket.position.y-=.036;trinket.position.z+=.048;
    }
    award.position.copy(flower.position);award.position.x-=.167;award.position.z+=.046;award.position.y-=.036;
    pin.position.copy(flower.position);pin.position.z+=.047;pin.position.y-=.051;
    gift.position.copy(flower.position);
    badge.current!.position.copy(flower.position);
    badge.current!.position.z-=.463;
   }
   return;
  }
  head.current!.rotation.y=turn;
  tail.current!.rotation.x=THREE.MathUtils.damp(tail.current!.rotation.x,resting?-.46:.24+behavior.rub*.28,8,dt);
  tail.current!.rotation.y=THREE.MathUtils.lerp(Math.sin(t*5),Math.sin(t*11),pose.eager)*
   (resting?.035:.24+.44*pose.eager+.28*song.answer)+.31*pose.curve;
  const nod=resting?.55:mood==='protect'?-.22:mood==='sniff'?.32:mood==='wait'?-.35:mood==='pet'?-.15:mood==='play'?-.25:mood==='alert'?-.12:Math.sin(t*2)*.035;
  head.current!.rotation.x=THREE.MathUtils.damp(head.current!.rotation.x,nod-.67*song.howl-.16*song.answer,10,dt);
  head.current!.rotation.z=THREE.MathUtils.damp(head.current!.rotation.z,happy?Math.sin(t*5)*.1:behavior.tilt+song.tip,15,dt);
  for(let i=0;i<4;i++){
   const leg=legs.current[i]!,knee=knees.current[i]!,paw=paws.current[i]!;
   const foot=support?.legs[i];
   if(foot){
    leg.rotation.x=foot.hip;
    knee.rotation.x=foot.bend;
    paw.rotation.set(foot.pitch-support!.pitch-foot.hip-foot.bend,0,foot.roll);
    continue;
   }
   paw.rotation.z=0;
   const front=i%2===1;
   const arc=footArc(gait.current+(i===0||i===3?0:Math.PI),pace.current,.17,.11,.57);
   const pose=legAngles(arc.z,.49-arc.lift,.25,.26,front?1:-1);
   leg.rotation.x=THREE.MathUtils.damp(leg.rotation.x,resting?(front?-.95:1.04):pose.hip,18,dt);
   knee.rotation.x=THREE.MathUtils.damp(knee.rotation.x,resting?(front?1.12:-1.3):pose.bend,20,dt);
   paw.rotation.x=resting?0:-leg.rotation.x-knee.rotation.x;
  }
  const listening=mood==='sniff'||mood==='alert'||mood==='protect';
  const lid=blink(t,4.7,1.3)*(1-behavior.rub*.92)*(1-song.howl*.95);
  for(let i=0;i<2;i++){
   const side=i===0?-1:1,ear=ears.current[i],eye=eyes.current[i];
   if(ear){
    const tilt=side*((listening||seeking?.07:.23)+behavior.rub*.54+behavior.shake*.2)+(resting?side*.25:0)+(i===Math.floor(t/3)%2?behavior.twitch:0);
    ear.rotation.z=THREE.MathUtils.damp(ear.rotation.z,-tilt+side*song.ears*.45,9,dt);
    ear.rotation.x=Math.sin(t*2.7+i*2)*.045+(resting?-.32:listening?.14:0);
   }
   if(eye)eye.scale.y=THREE.MathUtils.damp(eye.scale.y,resting?.09:lid,32,dt);
  }
 });
 return <group ref={root}>
  {game.build.starUnlocked&&game.build.sunUnlocked&&<WolfCrown game={game}/>}
  <mesh visible={hero||game.mode==='intro'} position={[0,.025,0]} rotation={[-Math.PI/2,0,0]} scale={[.7,1,1]}>
   <circleGeometry args={[.9,16]}/><meshBasicMaterial color="#19372a" transparent opacity={.17} depthWrite={false}/>
  </mesh>
  {game.wolfMood==='pet'&&<mesh position={[0,1.9,0]} rotation={[0,0,Math.PI/4]}>
   <boxGeometry args={[.2,.2,.07]}/><meshBasicMaterial color="#ffb4d5"/>
  </mesh>}
  {tokenShape&&<mesh ref={token} geometry={tokenShape} scale={.32} rotation-y={.25}>
   <meshStandardMaterial color={charm.tint} emissive={charm.tint} emissiveIntensity={.5} roughness={.3} metalness={.21}/>
  </mesh>}
  <mesh ref={star} scale={.29} visible={false} geometry={starShape}>
   <meshStandardMaterial color="#ffd560" emissive="#ffc137" emissiveIntensity={.71} roughness={.24} metalness={.3}/>
  </mesh>
  <mesh ref={jewel} visible={false} geometry={pendant}>
   <meshStandardMaterial vertexColors emissive={game.desert?'#ff9b23':'#44e8ea'} emissiveIntensity={.42} metalness={.24} roughness={.21}/>
  </mesh>
  <group ref={feather} visible={false}>
   <mesh position={[.391,.109,-.213]} rotation={[0,1.26,.64]} scale={.65} geometry={keepsake}>
    <meshStandardMaterial vertexColors emissive="#ffb132" emissiveIntensity={.36}/>
   </mesh>
  </group>
  <group ref={brooch} visible={false}>
   {glades.map((p,i)=>{
    const a=i*Math.PI/2+Math.PI*.25;
    return <mesh key={i} position={[Math.sin(a)*.062,Math.cos(a)*.062,0]} rotation-z={-a} scale={[.041,.062,.032]}>
     <octahedronGeometry/><meshStandardMaterial color={p.color} emissive={p.color} emissiveIntensity={.61} roughness={.3}/>
    </mesh>;
   })}
  </group>
  <group ref={badge} position={[0,.91,.26]} visible={false}>
   <mesh position-z={.463} rotation-z={Math.PI/4} scale={[.112,.112,.057]}>
    <octahedronGeometry/><meshStandardMaterial color="#ffcc47" emissive="#ffbd39" emissiveIntensity={1.35}/>
   </mesh>
   {[-1,1].map(s=><mesh key={s} position={[s*.393,.015,-.015]} rotation={[0,s*1.35,Math.PI/4]} scale={[.11,.11,.05]}>
    <octahedronGeometry/><meshStandardMaterial color="#ffe798" emissive="#f19131" emissiveIntensity={1.6}/>
   </mesh>)}
  </group>
  {actor?<primitive object={actor.scene} dispose={null}/>:<>
  <mesh geometry={wolfBody} material={coat} castShadow receiveShadow/>
  {[-.205,.205].flatMap((x,xi)=>[-.405,.335].map((z,zi)=><group key={`${x}:${z}`} ref={el=>{legs.current[xi*2+zi]=el;}} position={[x,.587,z]}>
   <mesh geometry={wolfUpperLeg} material={coat} castShadow/>
   <group position-y={-.25} ref={el=>{knees.current[xi*2+zi]=el;}}>
    <mesh geometry={wolfLowerLeg} material={coat} castShadow/>
    <group position-y={-.26} ref={el=>{paws.current[xi*2+zi]=el;}}>
     <mesh geometry={wolfPaw} material={coat} castShadow/>
    </group>
   </group>
  </group>))}
  <group ref={head} position={[0,1.025,.32]} scale={1.04}>
   <mesh geometry={wolfHead} material={coat} castShadow/>
   {[-1,1].map((side,i)=><group key={side}>
    <group ref={el=>{ears.current[i]=el;}} position={[side*.216,.295,.13]}>
     <mesh geometry={wolfEar} scale={[side,1,1]} material={coat} castShadow/>
    </group>
    <group ref={el=>{eyes.current[i]=el;}} position={[side*.197,.101,.455]} rotation={[0,side*.44,0]}>
     <mesh geometry={wolfEye} material={coat}/>
    </group>
   </group>)}
  </group>
  <group ref={tail} position={[0,.79,-.545]} rotation={[.24,0,0]}>
   <mesh geometry={wolfTail} material={coat} castShadow/>
  </group>
  </>}
 </group>;
}
