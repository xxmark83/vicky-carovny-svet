import {ShortHair} from './Marek';
import {brook,springs} from './lilies';
import {meetMira,starRoute} from './dragon';
import {den} from './chimes';
import {visitor} from './koiStory';
import {usePartyWear} from './partyWear';
import {bearing,listen,shortest} from './wolfSong';
import {useParty} from './partyModels';
import {settleBoots} from './vickyBoots';
import {poseVicky} from './partyMotion';
import {travelCoat,boot,shoulder,wrist,ribbon,hairPin} from './vickyFinery';
import {ChickenHero} from './ChickenHero';
import {introHeroAt,introCastIndex} from './cinematic';
import {groundPose} from './groundPose';
import {blink,legAngles} from './characterMotion';
import {heroPose} from './heroMotion';
import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import type {Game} from './game';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
// 3.10.0: limbs and torso are rounded almost to capsules, and the head is a little larger, for a softer storybook figure.
const tailoredGeometry=new RoundedBoxGeometry(1,1,1,3,.40);
function Box({p=[0,0,0],s=[1,1,1],c}:{p?:[number,number,number];s?:[number,number,number];c:string}){return <mesh position={p} scale={s} geometry={tailoredGeometry} castShadow receiveShadow><meshStandardMaterial color={c} roughness={.78}/></mesh>;}
import {HairLocks} from './Hair';
import {Sword} from './Sword';
const thread=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.78});
function Detail({piece}:{piece:THREE.BufferGeometry}){
 return <mesh geometry={piece} material={thread} castShadow receiveShadow/>;
}
function shirtTexture(boy:boolean){
 const canvas=document.createElement('canvas');
 canvas.width=256;
 canvas.height=192;
 const paint=canvas.getContext('2d')!;
 paint.textAlign='center';
 paint.font='900 38px sans-serif';
 paint.fillStyle=boy?'#fff5cf':'#41435b';
 paint.fillText(boy?'MAREK':'VIKOUŠEK',128,70);
 paint.font='72px sans-serif';
 paint.fillStyle=boy?'#ffcd42':'#e872a6';
 paint.fillText(boy?'★':'♥',128,145);
 const texture=new THREE.CanvasTexture(canvas);
 texture.colorSpace=THREE.SRGBColorSpace;
 return texture;
}
type HeroProps={game:Game;hero?:boolean;low?:boolean};
function VickyHero({game,hero=false,low=false,texture}:HeroProps & {texture:THREE.CanvasTexture}){
 const boy=game.character==='marek';
 const actor=useParty(boy?'marek':'vicky');
 usePartyWear(boy?null:actor,game,low);
 const tool=useRef<THREE.Group>(null),crown=useRef<THREE.Group>(null);
 const root=useRef<THREE.Group>(null),body=useRef<THREE.Group>(null),head=useRef<THREE.Group>(null),left=useRef<THREE.Group>(null),right=useRef<THREE.Group>(null),elbows=useRef<(THREE.Group|null)[]>([]),legs=useRef<(THREE.Group|null)[]>([]),knees=useRef<(THREE.Group|null)[]>([]),feet=useRef<(THREE.Group|null)[]>([]),eyes=useRef<THREE.Group>(null),hair=useRef<THREE.Group>(null),tip=useRef<THREE.Group>(null),middle=useRef<THREE.Group>(null),smile=useRef<THREE.Group>(null),surprised=useRef<THREE.Mesh>(null),brows=useRef<(THREE.Group|null)[]>([]),pupils=useRef<(THREE.Group|null)[]>([]),motion=useRef({speed:0,turn:0});
 useFrame(({clock},dt)=>{if(game.mode==='paused')return;const t=game.mode==='menu'?clock.elapsedTime:game.mode==='intro'?game.introTime:game.elapsed+game.portalTime,joy=game.mode==='won'||game.mode==='intro'&&t>=57||game.heroReaction==='joy',faceJoy=joy||hero,surprise=game.heroReaction==='surprise',determined=game.swordCharge>.25||game.heroReaction==='determined',air=game.flying||game.mode==='intro'&&introHeroAt(t,false,game.level).flying,pet=game.petTime>0&&!game.walking;const pose=heroPose(game),speed=pose.speed,phase=game.heroGait,step=pose.run,compression=Math.sin(Math.min(1,game.landingTime/.45)*Math.PI)*.16;
  if(game.mode==='intro'){const shot=introHeroAt(t,window.innerWidth/window.innerHeight<.9,game.level);root.current!.visible=introCastIndex(t)<0;root.current!.position.set(...shot.position);root.current!.scale.setScalar(.8);root.current!.rotation.set(air?.1:0,shot.yaw,Math.sin(t*1.5)*.03);}else if(hero){root.current!.visible=true;root.current!.position.set(-1.3,.05,9.5);root.current!.scale.setScalar(1.65);root.current!.rotation.set(0,-.28,0);}else{root.current!.scale.set(.8*(1+compression*.32),.8*(1-compression),.8*(1+compression*.32));root.current!.position.set(game.player.x,(game.flying||game.landing?game.floor(game.player):game.standing(game.player))+game.player.y-(pet?.12:0)+(joy?Math.abs(Math.sin(t*5))*.2:air?Math.sin(t*2)*.08:Math.abs(Math.sin(phase))*.024*speed),game.player.z);const song=game.song.shot?listen(game,t):null;
   const toWolf=actor&&pet?shortest(Math.atan2(game.wolf.x-game.player.x,game.wolf.z-game.player.z)+.49-game.player.yaw):0;
   const fish=game.dragon.shot?(game.dragon.solved?starRoute(game).spring:meetMira):game.chimes.shot?den:visitor(game)??(game.lilies.shot?(game.desert?springs[game.lilies.shot.index]:brook):null);
   const yaw=fish?bearing(game.player,fish):song?game.player.yaw+shortest(bearing(game.player,game.wolf)-game.player.yaw)*song.response*.88:actor&&pet?game.player.yaw+toWolf*THREE.MathUtils.smoothstep(game.petTime,0,.32):game.mode==='won'?Math.sin(t*2)*.5:game.player.yaw,diff=Math.atan2(Math.sin(yaw-root.current!.rotation.y),Math.cos(yaw-root.current!.rotation.y));root.current!.rotation.y+=diff*(1-Math.exp(-dt*14));root.current!.rotation.z=air?THREE.MathUtils.clamp(-diff*.2,-.22,.22):game.hurtFlash>0?Math.sin(t*30)*.05:0;root.current!.rotation.x=air?.12:0;root.current!.visible=true;}
  if(game.flying&&!hero&&game.mode!=='intro'){root.current!.rotation.set(.06,game.living.yaw,0);}
  const airborne=air||game.landing||game.player.y>0;
  const planted=!game.studio.ride&&!hero&&game.mode!=='intro'&&!airborne&&!pet;
  const boots=actor&&planted&&game.mode==='playing'&&(!joy||game.walking);
  const stride=boots&&!game.attackTime&&!game.swordCharge&&!game.hurtFlash;
  const support=planted&&!boots?groundPose(game,low,'vicky',game.player,root.current!.rotation.y,phase,Math.min(1,speed*3)):null;
  if(support)root.current!.position.y=support.y+(joy&&!actor?Math.abs(Math.sin(t*5))*.2:0);
  if(actor){
   const state=motion.current;
   const turn=shortest(game.player.yaw-root.current!.rotation.y);
   state.turn=THREE.MathUtils.damp(state.turn,stride?THREE.MathUtils.clamp(turn,-.78,.78)*speed:0,12,dt);
   state.speed=stride?THREE.MathUtils.damp(state.speed,speed,6,dt):speed;
   if(pet)root.current!.position.y+=.12;
   poseVicky(actor,game,t,air,tool.current!,crown.current!,
    stride?state.turn:0,stride?speed-state.speed:0);
   if(boots)settleBoots(root.current!,actor,game,low);
   return;
  }
  tool.current!.visible=!game.song.shot&&!game.fair.visit;
  for(let i=0;i<2;i++){
   const leg=legs.current[i]!,knee=knees.current[i]!,shoe=feet.current[i]!;
   const foot=support?.legs[i],idle=foot??legAngles(0,.66,.34,.33);
   const hip=air?.6:pet?-.65:airborne?-.36:idle.hip;
   const bend=air?-.7:pet?1.1:airborne?.82:idle.bend;
   leg.rotation.x=foot?hip:THREE.MathUtils.damp(leg.rotation.x,hip,21,dt);
   knee.rotation.x=foot?bend:THREE.MathUtils.damp(knee.rotation.x,bend,23,dt);
   shoe.rotation.set(airborne||pet?0:(foot?.pitch??0)-leg.rotation.x-knee.rotation.x,0,foot?.roll??0);
  }
  const recoil=game.attackTime>0?Math.sin((1-game.attackTime/game.attackDuration)*Math.PI*2)*(game.attackPower>1?.15:.07):0;
  body.current!.rotation.y=game.attackTime>0?Math.sin((1-game.attackTime/game.attackDuration)*Math.PI)*.28:step*.07;body.current!.rotation.x=THREE.MathUtils.damp(body.current!.rotation.x,(pet?.18:air?-.08:game.swordCharge>.25?-.06:-speed*.065)+recoil,18,dt);head.current!.rotation.x=air?-.12:joy?Math.sin(t*3)*.08:game.health<2?.1+Math.sin(t*2)*.03:0;head.current!.rotation.z=pet?.15:surprise?-.12:joy?Math.sin(t*2.5)*.06:0;head.current!.rotation.y=THREE.MathUtils.damp(head.current!.rotation.y,hero?-.08+Math.sin(t*.65)*.1:pose.look,5,dt);
  left.current!.rotation.set(game.mode==='won'?-1.8+Math.sin(t*5)*.2:game.mode==='intro'&&t>=57?-1.5+Math.sin(t*5)*.25:pose.salute?-1.9*pose.salute:pose.wave?-1.4*pose.wave:pet?-1.1:-step*.7,0,air?-1.15:pet?-.35:-.07-pose.salute*.3);right.current!.rotation.set(game.mode==='won'?-1.7:step*.5-.12,0,air?1.1:.1);
  elbows.current.forEach((arm,i)=>{if(arm)arm.rotation.x=THREE.MathUtils.damp(arm.rotation.x,game.attackTime>0&&i===1?-.15:air?-.5:pet?-.7:-(.25+speed*.38+(i===1?.15:0)),14,dt);});
  if(game.swordCharge>.25){right.current!.rotation.set(-1.4-game.swordCharge*.5,0,-.28);left.current!.rotation.z=-.35;}
  if(game.attackTime>0){const swing=Math.sin((1-game.attackTime/game.attackDuration)*Math.PI),combo=game.swingId%3;right.current!.rotation.set(combo===0?-1.5*swing:combo===1?-.6:-2*swing,combo===1?swing*1.2:0,combo===0?-1.7*swing:combo===1?-.9*swing:-.4);}
  eyes.current!.scale.y=blink(t,4.7)*(surprise?1.12:determined?.87:1);
  smile.current!.visible=!surprise;smile.current!.scale.set(faceJoy?1.13:determined?.75:.95,faceJoy?1:determined?.35:.73,1);surprised.current!.visible=surprise;
  brows.current.forEach((b,i)=>{b!.position.y=surprise?.225:determined?.155:.19;b!.rotation.z=determined?(i?-.22:.22):faceJoy?(i?.08:-.08):0;});
  pupils.current.forEach(p=>{p!.position.x=hero?Math.sin(t*.65)*.012:Math.sin(t*.5)*.007;p!.position.y=surprise?.012:0;});
  if(boy)return;
  const acceleration=(speed-motion.current.speed)/Math.max(dt,.01);motion.current.speed=THREE.MathUtils.damp(motion.current.speed,speed,7,dt);
  const turn=Math.atan2(Math.sin(game.player.yaw-root.current!.rotation.y),Math.cos(game.player.yaw-root.current!.rotation.y));motion.current.turn=THREE.MathUtils.damp(motion.current.turn,turn,8,dt);
  const sway=air?.65:.12+speed*.3+THREE.MathUtils.clamp(acceleration*.018,-.1,.14),side=THREE.MathUtils.clamp(-motion.current.turn*.65,-.35,.35);
  hair.current!.rotation.x=THREE.MathUtils.damp(hair.current!.rotation.x,sway+Math.sin(phase)*speed*.06,8,dt);hair.current!.rotation.z=THREE.MathUtils.damp(hair.current!.rotation.z,side+Math.sin(t*2)*.025,6,dt);
  middle.current!.rotation.x=THREE.MathUtils.damp(middle.current!.rotation.x,.08+Math.sin(phase-.8)*speed*.13+(air?.15:0),6,dt);middle.current!.rotation.z=THREE.MathUtils.damp(middle.current!.rotation.z,side*.6,5,dt);
  tip.current!.rotation.x=THREE.MathUtils.damp(tip.current!.rotation.x,Math.sin(phase-1.6)*speed*.18+(air?.3:.06)+compression*.5,5,dt);tip.current!.rotation.z=THREE.MathUtils.damp(tip.current!.rotation.z,side*.8,4,dt);

 },-2);
 return <group ref={root}><mesh visible={hero||game.mode==='intro'} position={[0,.025,0]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[.6,16]}/><meshBasicMaterial color="#183426" transparent opacity={.18} depthWrite={false}/></mesh>
 {actor?<group scale={1.25}>
  <primitive object={actor.scene} dispose={null}/>
  <group ref={tool}><Sword game={game}/></group>
  <group ref={crown} visible={false}>
 {Array.from({length:7},(_,i)=>{const a=i*Math.PI/3.5;return <group key={i} position={[Math.sin(a)*.32,0,Math.cos(a)*.31]}><Box s={[.16,.12,.14]} c={i%2?'#f3b2d8':'#fff2c6'}/><Box p={[0,.07,0]} s={[.07,.05,.07]} c="#f2ce69"/></group>;})}
  </group>
 </group>:<>
 {[-1,1].map((side,i)=><group key={side} ref={el=>{legs.current[i]=el;}} position={[side*.19,.74,0]}><Box p={[0,-.17,0]} s={[.32,.36,.34]} c={boy?"#284968":"#76549c"}/><group position={[0,-.34,0]} ref={el=>{knees.current[i]=el;}}><Box p={[0,-.15,0]} s={[.28,.33,.29]} c={boy?"#213a5b":"#604382"}/><group ref={el=>{feet.current[i]=el;}} position-y={-.33}>{!boy&&<Detail piece={boot}/>}<Box p={[0,.04,.07]} s={[.35,.19,.5]} c={boy?"#dd7627":"#f49ccd"}/><Box p={[0,-.04,.08]} s={[.36,.055,.48]} c="#fff6ed"/>{[.03,.1,.17].map(z=><Box key={z} p={[0,.13,z]} s={[.2,.025,.035]} c="#fff8f0"/>)}</group></group></group>)}
 <group ref={body}>{boy?<><Box p={[0,1.43,-.068]} s={[.82,.22,.62]} c="#ec8c20"/><Box p={[0,1.48,-.104]} s={[.75,.17,.57]} c="#ffbb34"/><Box p={[0,1.37,.234]} s={[.36,.1,.047]} c="#ffc747"/><Box p={[0,.815,0]} s={[.724,.12,.48]} c="#19496d"/></>:<Detail piece={travelCoat}/>}<Box p={[0,.8,.229]} s={[.65,.025,.015]} c={boy?"#70c6df":"#f2d6e5"}/><Box p={[0,1.55,0]} s={[.24,.19,.24]} c="#f3c2a0"/><Box p={[0,1.12,0]} s={[.71,.74,.46]} c={boy?"#207cc0":"#fff8ef"}/><Box p={[0,.76,0]} s={[.74,.12,.45]} c={boy?"#203b5a":"#efdeed"}/>{[-1,1].map(side=><Box key={side} p={[side*.23,.7,.17]} s={[.14,.09,.035]} c={boy?"#df9c38":"#d7a0dd"}/>)}{[1,-1].map(side=><mesh key={side} position={[0,1.12,side*.232]} rotation={[0,side<0?Math.PI:0,0]}><planeGeometry args={[.57,.41]}/><meshStandardMaterial map={texture} alphaTest={.23} roughness={.92}/></mesh>)}
 <group ref={left} position={[-.5,1.42,0]}>{!boy&&<Detail piece={shoulder}/>}<Box p={[0,-.08,0]} s={[.3,.32,.4]} c={boy?"#207cc0":"#fff8ef"}/><Box p={[0,-.32,0]} s={[.22,.3,.25]} c="#efc09c"/><group ref={el=>{elbows.current[0]=el;}} position={[0,-.46,0]}>{!boy&&<Detail piece={wrist}/>}<Box p={[0,-.13,.03]} s={[.22,.28,.24]} c="#f5c8a4"/><Box p={[0,-.27,.035]} s={[.24,.14,.26]} c="#f5c8a4"/></group></group>
 <group ref={right} position={[.5,1.42,0]}>{!boy&&<Detail piece={shoulder}/>}<Box p={[0,-.08,0]} s={[.3,.32,.4]} c={boy?"#207cc0":"#fff8ef"}/><Box p={[0,-.32,0]} s={[.22,.3,.25]} c="#efc09c"/><group ref={el=>{elbows.current[1]=el;}} position={[0,-.46,0]}>{!boy&&<Detail piece={wrist}/>}<Box p={[0,-.14,.02]} s={[.22,.29,.24]} c="#f5c8a4"/><group ref={tool} position={[.025,-.27,.16]} rotation={[.12,.12,-.22]}><Sword game={game}/></group></group></group>
 <group ref={head} position={[0,1.9,0]} scale={1.14}><mesh scale={[.37,.415,.35]} castShadow><sphereGeometry args={[1,20,14]}/><meshStandardMaterial color="#f6c8a6" roughness={.85}/></mesh><mesh position={[0,.18,-.045]} scale={[.37,.26,.325]} castShadow><sphereGeometry args={[1,24,16]}/><meshStandardMaterial color={boy?"#60331e":"#a56f3d"} roughness={1}/></mesh>
 {boy?<ShortHair/>:<><Detail piece={hairPin}/><HairLocks kind="scalp"/><HairLocks kind="bangs"/></>}{[-1,1].map(side=><mesh key={side} position={[side*.365,-.035,0]} scale={[.055,.09,.055]}><sphereGeometry args={[1,8,6]}/><meshStandardMaterial color="#f0bd9b"/></mesh>)}
 <group ref={eyes}>{[-.15,.15].map((x,i)=><group key={x}><mesh position={[x,.025,.299]} scale={[.082,.108,.018]}><sphereGeometry args={[1,12,10]}/><meshStandardMaterial color="#fff8f1"/></mesh><group ref={el=>{pupils.current[i]=el;}}><mesh position={[x+.004,.02,.315]} scale={[.06,.088,.008]}><sphereGeometry args={[1,12,10]}/><meshStandardMaterial color={boy?"#296b77":"#986035"} roughness={.24}/></mesh><mesh position={[x+.004,.02,.323]} scale={[.036,.064,.005]}><sphereGeometry args={[1,10,8]}/><meshBasicMaterial color="#362b2a"/></mesh><mesh position={[x+.021,.05,.329]} scale={[.021,.026,.004]}><sphereGeometry args={[1,8,6]}/><meshBasicMaterial color="#fff"/></mesh><mesh position={[x-.011,-.011,.329]} scale={[.008,.009,.004]}><sphereGeometry args={[1,6,6]}/><meshBasicMaterial color="#efc997"/></mesh></group></group>)}</group>
 {[-.15,.15].map((x,i)=><group key={x} position={[x,.19,.304]} ref={el=>{brows.current[i]=el;}}><Box s={[.15,.025,.028]} c="#805431"/></group>)}
 <mesh position={[0,-.085,.322]} scale={[.028,.032,.022]}><sphereGeometry args={[1,8,6]}/><meshStandardMaterial color="#eeb698"/></mesh>
 <group ref={smile} position={[0,-.165,.301]}><mesh rotation={[0,0,Math.PI]}><torusGeometry args={[.075,.013,4,12,Math.PI]}/><meshStandardMaterial color="#ad5e70"/></mesh></group>
 <mesh ref={surprised} position={[0,-.17,.302]} scale={[.65,1,1]}><torusGeometry args={[.045,.012,4,12]}/><meshStandardMaterial color="#ad5e70"/></mesh>
 {[-.23,.23].map(x=><mesh key={x} position={[x,-.12,.241]} scale={[.056,.034,.012]}><sphereGeometry args={[1,10,6]}/><meshBasicMaterial color="#eaa6a1"/></mesh>)}
 {game.secretFound&&Array.from({length:7},(_,i)=>{const a=i*Math.PI/3.5;return <group key={i} position={[Math.sin(a)*.38,.29,Math.cos(a)*.31]}><Box s={[.16,.12,.14]} c={i%2?'#f3b2d8':'#fff2c6'}/><Box p={[0,.07,0]} s={[.07,.05,.07]} c="#f2ce69"/></group>;})}
 {!boy&&<group ref={hair} position={[.045,.27,-.31]}><Detail piece={ribbon}/><mesh scale={[.17,.19,.18]}><sphereGeometry args={[1,12,8]}/><meshStandardMaterial color="#bc874d"/></mesh><mesh position={[0,-.12,-.06]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[.16,.048,6,16]}/><meshStandardMaterial color="#52baf3" roughness={.45}/></mesh><group position={[0,-.17,-.07]}><HairLocks kind="top"/><group ref={middle} position={[0,-.43,-.03]}><HairLocks kind="middle"/><group ref={tip} position={[0,-.42,-.02]}><HairLocks kind="tip"/></group></group></group></group>}</group></group>
 </>}

 {game.flying&&game.living.rolling&&<mesh position={[0,.55,0]} rotation={[-Math.PI/2,0,0]}><torusGeometry args={[.83,.03,4,24]}/><meshBasicMaterial color="#ffdc7d"/></mesh>}
 </group>;
}

export function Hero(props:HeroProps){
 // r180 reuses sampled bindings across the fallback meshes. While a GLB
 // downloads, a rapid hero change must not invalidate the last shirt sampler.
 // Keep these two small canvases with the player slot, including chicken mode.
 const shirts=useMemo(()=>({vicky:shirtTexture(false),marek:shirtTexture(true)}),[]);
 useEffect(()=>()=>{shirts.vicky.dispose();shirts.marek.dispose();},[shirts]);
 const role=props.game.character;
 return role==='chicken'?<ChickenHero {...props}/>:<VickyHero key={role} texture={role==='marek'?shirts.marek:shirts.vicky} {...props}/>;
}
