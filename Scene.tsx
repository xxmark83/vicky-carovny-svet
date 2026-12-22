import {FieldEncounters} from './FieldEncounters';
import {worldStage} from './loading';
import {DreamVillage,HealingTreats} from './DreamVillage';
import {LivingStage,DragonSeat} from './LivingStage';
import {KingdomScenery} from './KingdomScenery';
import {FOREST_COTTAGES as villageHomes} from './forestPlaces';
import {KingdomFriends} from './KingdomFriends';
import {CrystalAltar,RoyalTreasure} from './KingdomRelics';
import {WishLights} from './WishLights';
import {TrailCompass} from './TrailCompass';
import {publishBatch} from './instanceWork';
import {Willows} from './Willows';
import {DuckFamily} from './DuckFamily';
import {FestivalVillage} from './FestivalVillage';
import {Finale} from './Finale';
import {SingingPools} from './SingingPools';
import {RiverKoi} from './RiverKoi';
import {SkyVoyage} from './SkyVoyage';
import {ButterflyGardens} from './ButterflyGardens';
import {DragonGarden} from './DragonGarden';
import {dragonCamera,starRoute} from './dragon';
import {foxCamera} from './chimes';
import {BellKeeper} from './BellKeeper';
import {gardenCamera} from './lilies';
import {visitCamera} from './koiStory';
import {reunionCamera} from './featherTrail';
import {songCamera} from './songCamera';
import {SongLights} from './SongLights';
import {VillageWorkshops} from './VillageWorkshops';
import {GladeSpirit} from './GladeSpiritView';
import {Opening,PartyEnabled,useParty,prepareArrival} from './partyModels';
import {loadForestAssets} from './AuthoredForest';
import {searchTurn} from './perception';
import {poseGuardian} from './partyMotion';
import {ForestBreeze} from './ForestBreeze';
import {lightWeather} from './mist';
import {LanternKeepers,StoryFraming} from './LanternKeepers';
import {hosts} from './lantern';
import {MirrorSource} from './MirrorSource';
import {shadowRig} from './shadowLight';
import {PondMirror} from './PondMirror';
import {SpellBloom} from './SpellBloom';
import {Footprints} from './Footprints';
import {surfacePlane} from './walkSurface';
import {blendPad,stepGame} from './controls';
import {MagicLight} from './MagicLight';
import {Beacons} from './FlightMagic';
import {SunGate} from './SunGate';
import {WebGPURenderer} from 'three/webgpu';
import {FIRST_OASIS} from './desert';
import {SculptedSentinel} from './SculptedSentinels';
import {profiles} from './graphics';
import type {Profile} from './graphics';
import type {Engine} from './engineMode';
import {AdaptiveQuality,metricsEnabled,RenderMetrics} from './RenderMetrics';
import {CASTLE,CASCADES} from './valleyLayout';
import {softAnimalGeometry} from './SoftAnimals';
import {CinematicFinish} from './CinematicFinish';
import {ValleyWorld} from './ValleyWorld';
import {ForestVillage} from './ForestVillage';
import {DesertWorld,DesertGuide} from './DesertWorld';
import {MeadowFriends} from './MeadowFriends';
import {desertCreature} from './desert';
import {introCameraAt} from './cinematic';
import {GuardianBody} from './GuardianBody';
import {animalMaterial,animalBodyMotion} from './animalMotion';
import {SoilContext,useTerrainHoles,Excavations} from './DigSurface';
import {guardAt,isGuard,isWonder} from './dreamCatalog';
import {poseDreamGuard} from './dreams';
import {MagicWorld} from './MagicWorld';
import {FieldView,FieldLights} from './FieldView';
import {CreativeMeadow} from './CreativeMeadow';
import {AdventurePolish} from './AdventurePolish';
import {MomentScenery} from './MomentScenery';
import {Wolf} from './Wolf';
import {LevelIntro} from './LevelIntro';
import {PopulationView,voxelGeometry} from './PopulationView';
import {weatherForWorld,sandForWorld,desertSky} from './weather';
import {DesertWeather} from './DesertWeather';
import {ownDevice} from './deviceLifetime';
import {trackRendererLifetime} from './rendererLifetime';
import {JewelTrail} from './JewelTrail';
import {SkyWeather} from './SkyWeather';
import {Ambience,Critters} from './Ambience';
import {Rewards} from './Rewards';
import {skyGradient} from './ambienceRates';
import {NightGlow} from './Canopy';
import {Arches} from './Arches';
import {Blooms,LanternGlow} from './Blooms';
import {Canopy,SunShafts} from './Canopy';
import {CastleCrag} from './CastleCrag';
import {Scenery,Cave,FlightDetails,LivingNature} from './Scenery';
import {EnemySignals,CombatVisuals} from './CombatVisuals';
import {Hero as Vicky} from './Hero';
import {creatureBlocks,happyCreatureBlocks} from './creatures';
import { lazy, Suspense, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Game, attackRadius, distance, cameraFraction } from './game';
import type { Input, Vec } from './game';
import {Box,Cubes,boxGeometry} from './Voxel';
import type {Block} from './world';
import {ForestDragon} from './Auri';
// Camera kicks are skipped for players who asked their device for less motion.
const calm=typeof window!=='undefined'&&!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
function Portal({position,active=true}:{position:[number,number,number];active?:boolean}){const r=useRef<THREE.Group>(null);useFrame(({clock})=>{if(r.current)r.current.rotation.z=Math.sin(clock.elapsedTime*.7)*.04;});return <group position={position}><group ref={r}><mesh position={[0,3,0]}><torusGeometry args={[2.3,.3,4,12]}/><meshStandardMaterial color="#9a9d82" roughness={1}/></mesh><mesh position={[0,3,-.12]}><circleGeometry args={[2.02,12]}/><meshBasicMaterial color={active?'#a4f8d6':'#3f6256'} transparent opacity={active?.4:.12} side={THREE.DoubleSide}/></mesh><mesh position={[0,3,0]}><torusGeometry args={[1.95,.045,3,24]}/><meshBasicMaterial color={active?'#d6ffac':'#899e87'}/></mesh></group><Box p={[-1.9,.6,0]} s={[1,1.2,1]} c="#9baf8b"/><Box p={[1.9,.6,0]} s={[1,1.2,1]} c="#9baf8b"/></group>;}
function EnemyModel({game,index}:{game:Game;index:number}){
 const root=useRef<THREE.Group>(null),body=useRef<THREE.Group>(null),telegraph=useRef<THREE.Group>(null),fill=useRef<THREE.Mesh>(null),ring=useRef<THREE.Mesh>(null),impact=useRef<THREE.Mesh>(null),bar=useRef<THREE.Mesh>(null),enchanted=useRef<THREE.Group>(null),friendly=useRef<THREE.Group>(null);const e=game.enemies[index];const scale=e.type===2?1.6:1;const plush=index<12&&index%3===1;const blocks=useMemo(()=>game.desert?desertCreature(Math.floor(index/3)%3,creatureBlocks(Math.floor(index/3)%3)):creatureBlocks(Math.floor(index/3)%3),[index,game.level]),happy=useMemo(()=>game.desert?desertCreature(Math.floor(index/3)%3,happyCreatureBlocks(Math.floor(index/3)%3)):happyCreatureBlocks(Math.floor(index/3)%3),[index,game.level]);
 const role=guardAt(game.desert,index);
 const actor=useParty(game.mode==='menu'?null:role??(game.desert?null:plush?(index===4?'panda':null):e.type===0?'sprig':null));
 const joints=useMemo(()=>animalMaterial(Math.floor(index/3)%3,false),[index]);useEffect(()=>()=>joints.material.dispose(),[joints]);
 const volume=useMemo(()=>game.desert?voxelGeometry(blocks):softAnimalGeometry(Math.floor(index/3)%3),[blocks,game.level,index]),calmVolume=useMemo(()=>game.desert?voxelGeometry(happy):softAnimalGeometry(Math.floor(index/3)%3,true),[happy,game.level,index]);useEffect(()=>()=>{volume.dispose();calmVolume.dispose();},[volume,calmVolume]);
 useFrame(({camera})=>{if(!root.current)return;
 root.current.visible=(e.hp>0||e.freed>0)&&(game.mode==='intro'||Math.hypot(camera.position.x-e.x,camera.position.z-e.z)<95);
 if(!root.current.visible)return;
 if(actor){if(isGuard(actor.role))poseDreamGuard(actor,e,game.elapsed,game.calm,game.bossPhase);else poseGuardian(actor,e,game.elapsed);}
 enchanted.current!.visible=!actor&&e.hp>0;friendly.current!.visible=!actor&&e.hp<=0;root.current.scale.setScalar(e.hp<=0?Math.min(1,e.freed/.6):1);root.current.position.set(e.x,game.floor(e),e.z);body.current!.rotation.y=e.hp<=0?Math.atan2(game.player.x-e.x,game.player.z-e.z):e.yaw+searchTurn(e,game.elapsed);const motion=animalBodyMotion(Math.floor(index/3)%3,e.gait,e.windup>0?1-e.windup/e.windupMax:0,e.hit,e.hp<=0?e.freed:0,false);joints.pose.value.set(e.gait,distance(e,game.player)<22?1:0,e.windup>0?1-e.windup/e.windupMax:0,e.hit/.3);body.current!.position.y=actor?(e.hp<=0?Math.abs(Math.sin((5-e.freed)*7))*.24:plush?.035*Math.abs(Math.sin(e.gait)):0):plush?motion.hop:e.hp<=0?Math.abs(Math.sin((5-e.freed)*7))*.35:.1+Math.abs(Math.sin(game.elapsed*3+index))*.18;body.current!.rotation.z=e.hit>0?Math.sin(e.hit*40)*.18:0;body.current!.rotation.x=e.windup>0?-.12*(1-e.windup/e.windupMax):0;const squat=game.calm?0:e.windup>0?.13*(1-e.windup/e.windupMax):e.hit>0?.12*Math.sin(e.hit*15):e.freed>0?.073*Math.cos((5-e.freed)*14):0;
 body.current!.scale.set(1+squat*.5,1-squat,1+squat*.5);
 telegraph.current!.visible=e.windup>0;telegraph.current!.scale.setScalar(e.attackKind==='charge'||e.attackKind==='bolt'?1:e.attackKind==='wave'&&e.type!==2?8:attackRadius(e));fill.current!.scale.setScalar(Math.max(.02,1-e.windup/e.windupMax));const color=e.attackKind==='wave'?'#ffdb7a':'#ff9679';(ring.current!.material as THREE.MeshBasicMaterial).color.set(color);(fill.current!.material as THREE.MeshBasicMaterial).color.set(color);impact.current!.visible=e.impact>0;impact.current!.scale.setScalar(attackRadius(e)*(1-e.impact/.45));bar.current!.visible=e.hp>0;bar.current!.scale.x=e.hp/e.maxHp;
 });const skeleton=e.type===1||e.type===2;return <group ref={root}>
 <EnemySignals enemy={e} game={game} storybook={actor?.role==='panda'}/><group ref={telegraph}><mesh ref={ring} rotation={[-Math.PI/2,0,0]} position={[0,.075,0]}><ringGeometry args={[.96,1,40]}/><meshBasicMaterial transparent opacity={.85} depthWrite={false}/></mesh><mesh ref={fill} rotation={[-Math.PI/2,0,0]} position={[0,.07,0]}><circleGeometry args={[1,40]}/><meshBasicMaterial transparent opacity={.2} depthWrite={false}/></mesh></group>
 <mesh ref={impact} rotation={[-Math.PI/2,0,0]} position={[0,.1,0]}><ringGeometry args={[.87,1,40]}/><meshBasicMaterial color="#ffe4a0" transparent opacity={.75} depthWrite={false}/></mesh>
 <group ref={body}><group scale={scale}>
 {actor&&<primitive object={actor.scene} scale={role?(e.type===2?2.03:plush?1.55:1.85):plush?1:.87} dispose={null}/>}
 <group ref={enchanted}>{actor?null:plush?<mesh geometry={volume} material={joints.material} castShadow receiveShadow/>:!game.desert&&e.type!==2?<SculptedSentinel game={game} enemy={e}/>:e.type===2?<GuardianBody game={game} enemy={e}/>:skeleton?<>
 <Box p={[0,1.73,0]} s={[.83,.72,.65]} c="#e1d9bd"/><Box p={[0,1.38,.1]} s={[.55,.16,.52]} c="#d1c9af"/>{[-.22,.22].map(x=><Box key={x} p={[x,1.78,.335]} s={[.22,.22,.035]} c="#34393b"/>)}<Box p={[0,1.57,.342]} s={[.12,.14,.035]} c="#454544"/>{[-.2,0,.2].map(x=><Box key={x} p={[x,1.41,.38]} s={[.1,.09,.06]} c="#45433b"/>)}
 <Box p={[0,.95,0]} s={[.17,.8,.18]} c="#c5bfa9"/>{[.75,.94,1.13].map(y=><group key={y}><Box p={[0,y,.08]} s={[.7,.1,.26]} c="#e8dfc5"/><Box p={[-.31,y,0]} s={[.1,.1,.4]} c="#c9c2ac"/><Box p={[.31,y,0]} s={[.1,.1,.4]} c="#c9c2ac"/></group>)}<Box p={[0,.58,0]} s={[.62,.19,.35]} c="#d2c9b0"/>{[-1,1].map(side=><group key={side}><Box p={[side*.49,1.05,.05]} s={[.15,.6,.17]} c="#ddd4b9"/><Box p={[side*.52,.7,.14]} s={[.17,.35,.16]} c="#ece3c8"/><Box p={[side*.23,.3,0]} s={[.16,.55,.18]} c="#e3d9bf"/><Box p={[side*.23,.08,.1]} s={[.24,.14,.35]} c="#c5bfac"/></group>)}
 {e.type===2&&<><Box p={[0,2.13,0]} s={[.95,.2,.76]} c="#dfb642"/>{[-.36,0,.36].map(x=><Box key={x} p={[x,2.3,0]} s={[.14,.26,.72]} c="#ffe08a"/>)}<Box p={[0,1.02,.29]} s={[.3,.32,.1]} c="#a266d1" glow={.6}/></>}
 </>:<><Box p={[0,1.73,0]} s={[.9,.85,.78]} c={game.desert?'#d4a95d':'#70a733'}/><Box p={[0,1.85,.402]} s={[.9,.12,.03]} c={game.desert?'#f3ce83':'#86be3b'}/>{[-.22,.22].map(x=><Box key={x} p={[x,1.77,.412]} s={[.18,.22,.025]} c="#173623"/>)}<Box p={[0,1.54,.418]} s={[.24,.16,.025]} c="#254027"/><Box p={[0,1.45,.418]} s={[.5,.1,.025]} c="#294528"/><Box p={[0,.99,0]} s={[.67,.74,.5]} c={game.desert?'#76bfb9':index%4===0?'#5c9130':'#69a1b7'}/>{[-.15,.15].map(x=><Box key={x} p={[x,.95,.265]} s={[.12,.17,.025]} c="#396f3c"/>)}{index%4===0?[-.22,.22].flatMap(x=>[-.18,.22].map(z=><group key={`${x}${z}`}><Box p={[x,.3,z]} s={[.28,.55,.28]} c="#639338"/><Box p={[x,.08,z+.06]} s={[.32,.16,.36]} c="#456a2d"/></group>)):[-1,1].map(side=><group key={side}><group position={[side*.45,1.26,0]} rotation={[-.7,0,side*.08]}><Box p={[0,-.26,.17]} s={[.24,.68,.25]} c="#659b35"/><Box p={[0,-.58,.25]} s={[.25,.15,.27]} c="#86b64d"/></group><Box p={[side*.19,.35,0]} s={[.28,.59,.32]} c={index%4===0?'#5f8f34':'#715c8f'}/><Box p={[side*.19,.08,.1]} s={[.32,.16,.48]} c="#4d6138"/></group>)}{index%4===0&&<Box p={[0,.99,.27]} s={[.18,.24,.03]} c="#2a5226"/>}</>}
 </group><group ref={friendly}>{actor?null:plush?<mesh geometry={calmVolume} material={joints.material} castShadow/>:!game.desert&&e.type!==2?<SculptedSentinel game={game} enemy={e} calm/>:<><Box p={[0,1,0]} s={[.65,1.3,.5]} c={skeleton?'#e3e4d2':'#b0d487'}/><Box p={[0,1.8,0]} s={[.85,.7,.7]} c={skeleton?'#f1ecdc':'#a0cf6e'}/>{[-.2,.2].map(x=><group key={x}><Box p={[x,1.84,.37]} s={[.17,.045,.04]} c="#52735c"/><Box p={[x*.9,1.82,.37]} s={[.045,.06,.04]} c="#52735c"/></group>)}<Box p={[0,1.58,.37]} s={[.18,.045,.04]} c="#ca849b"/><Box p={[0,2.45,0]} s={[.19,.19,.09]} c="#f9aecb"/></>}</group></group></group>
 <mesh position={[0,2.2*scale,0]} ref={bar}><boxGeometry args={[.9*scale,.08,.05]}/><meshBasicMaterial color="#bcdfaa"/></mesh></group>;
}
// These pieces previously had a separate geometry submission and material
// each. The lid still rotates independently. The coins retain both colours.
const altar:Block[]=[
 {p:[0,.2,0],s:[3,.4,3],c:'#a6b19a'},{p:[0,.65,0],s:[1.8,.5,1.8],c:'#91a28d'},
 {p:[0,1.2,0],s:[1,.6,1],c:'#b5bd9e'},
 {p:[-1,1,0],s:[.3,1.5,.3],c:'#869783'},{p:[1,1,0],s:[.3,1.5,.3],c:'#869783'},
];
const chestBase:Block[]=[
 {p:[0,.15,0],s:[5,.3,4],c:'#a7b79e'},{p:[0,.85,0],s:[2.2,1.2,1.4],c:'#b68b44'},
 {p:[-.78,.85,0],s:[.2,1.3,1.5],c:'#f0ca6b'},{p:[.78,.85,0],s:[.2,1.3,1.5],c:'#f0ca6b'},
];
for(const y of [.38,.7,1.02])chestBase.push({p:[0,y,.715],s:[2.15,.035,.025],c:'#82582d'},
 {p:[1.115,y,0],s:[.025,.035,1.4],c:'#82582d'});
const coins:Block[][]=[[],[]];
for(let i=0;i<20;i++)coins[i%2].push({p:[-.75+(i%5)*.35,1.43+(i%3)*.055,-.45+Math.floor(i/5)*.27],
 s:[.28,.1,.22],c:i%2?'#ffd75a':'#f1ac24'});
function BoxBatch({blocks,glow=false}:{blocks:Block[];glow?:boolean}){
 const material=useMemo(()=>new THREE.MeshStandardMaterial({roughness:.8,emissive:blocks[0].c,emissiveIntensity:glow?.5:0}),[blocks,glow]);
 useEffect(()=>()=>material.dispose(),[material]);
 return <Cubes blocks={blocks} material={material}/>;
}
function Shrine({p,active,game}:{p:Vec;active:boolean;game:Game}){const model=useParty('shrine');const ref=useRef<THREE.Mesh>(null);useFrame(({clock})=>{if(ref.current)ref.current.rotation.y=clock.elapsedTime*.4;});return <group position={[p.x,game.floor(p),p.z]}>{model?<CrystalAltar model={model} active={active} game={game}/>:<><BoxBatch blocks={altar}/><mesh position={[0,2,0]} ref={ref}><octahedronGeometry args={[.6]}/><meshStandardMaterial color={active?'#b7ffba':'#b9a3d3'} emissive={active?'#84e7b5':'#806c9e'} emissiveIntensity={.6}/></mesh></>}{active&&<mesh position={[0,3.5,0]}><cylinderGeometry args={[.18,.7,5.5,8,1,true]}/><meshBasicMaterial color="#c6ffb4" transparent opacity={.12} depthWrite={false} side={THREE.DoubleSide}/></mesh>}<mesh position={[0,.05,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[2.2,2.35,24]}/><meshBasicMaterial color={active?'#b5ffba':'#d3c2e3'}/></mesh></group>;}
function Treasure({game}:{game:Game}){const model=useParty('chest');const lid=useRef<THREE.Group>(null);useFrame((_,dt)=>{if(lid.current)lid.current.rotation.x=THREE.MathUtils.damp(lid.current.rotation.x,game.mode==='won'||game.freePlay?-1.35:0,3,dt);});return <group position={[game.layout.chest.x,game.floor(game.layout.chest),game.layout.chest.z]}>{model?<><Box p={[0,.15,0]} s={[5,.3,4]} c="#a7b79e"/><RoyalTreasure model={model} game={game}/></>:<BoxBatch blocks={chestBase}/>}{coins.map((blocks,i)=><BoxBatch key={i} blocks={blocks} glow={game.mode==='won'}/>)}{!model&&<group ref={lid} position={[0,1.45,-.7]}><Box p={[0,.2,.7]} s={[2.3,.45,1.5]} c="#d3aa51"/>{[-.78,.78].map(x=><Box key={x} p={[x,.24,.7]} s={[.2,.5,1.55]} c="#ffe190"/>)}</group>}{game.mode==='won'&&<mesh position={[0,3,0]}><cylinderGeometry args={[1.5,.6,5,12,1,true]}/><meshBasicMaterial color="#ffeab1" transparent opacity={.2} depthWrite={false} side={THREE.DoubleSide}/></mesh>}{!model&&<Box p={[0,1.35,.76]} s={[.36,.4,.12]} c="#ffe39b" glow={game.ready?.5:0}/>}<Portal position={[0,0,-5]} active={game.mode==='won'}/></group>;}
function Effects({game}:{game:Game}){const particles=useRef<THREE.InstancedMesh>(null);const o=useMemo(()=>new THREE.Object3D(),[]),tint=useMemo(()=>new THREE.Color(),[]);useFrame(({clock})=>{const t=game.mode==='menu'?clock.elapsedTime:game.elapsed+game.portalTime;
 game.particles.forEach((p,i)=>{o.position.set(p.x,p.y,p.z);o.scale.setScalar(p.size*p.life/p.max);o.rotation.set(t+i,t*2,0);o.updateMatrix();particles.current!.setMatrixAt(i,o.matrix);particles.current!.setColorAt(i,tint.set(p.color));});publishBatch(particles.current!,game.particles.length,true);
 });return <instancedMesh ref={particles} args={[boxGeometry,undefined,160]} frustumCulled={false}><meshBasicMaterial toneMapped={false}/></instancedMesh>;}
function Simulation({game,input}:{game:Game;input:React.RefObject<Input>}){
 const previous=useRef(0),padsAllowed=useRef(true);
 useFrame((_,dt)=>{
  if(document.hidden||game.mode==='craft')return;
  let pad:Gamepad|null|undefined;
  // Embedders can disable the Gamepad API through Permissions Policy.
  if(padsAllowed.current){
   try{pad=navigator.getGamepads?.().find(p=>p?.connected&&p.mapping==='standard');}
   catch{padsAllowed.current=false;}
  }
  if(!pad){
   previous.current=0;
   stepGame(game,dt,input.current);
   return;
  }
  const state=blendPad(input.current,pad,previous.current);
  const edge=state.buttons&~previous.current;
  previous.current=state.buttons;
  if(game.inDialog){
   const code=state.pause||edge&2?'Escape':edge&1?'Enter':edge&16384?'ArrowLeft':edge&32768?'ArrowRight':'';
   if(code)window.dispatchEvent(new KeyboardEvent('keydown',{code}));
   return;
  }
  if(state.pause&&(game.mode==='playing'||game.mode==='paused')){
   window.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape'}));
   return;
  }
  if(game.mode!=='playing'){stepGame(game,dt,input.current);return;}
  if(game.living.busy){
   if(edge&1){game.interact();return;}
   if(edge&2){game.living.leave(game);return;}
  }
  if(state.flight)game.toggleFlight();
  else if(state.song&&!game.living.busy)game.song.toggle(game);
  stepGame(game,dt,state.merged);
  input.current.attackTap=input.current.attackCancel=input.current.magicTap=input.current.jumpTap=input.current.interact=false;
 },-4);
 return null;
}
const lightPalette={c253844:new THREE.Color('#253844'),c3a4580:new THREE.Color('#3a4580'),c608cb1:new THREE.Color('#608cb1'),c847097:new THREE.Color('#847097'),c9cabb8:new THREE.Color('#9cabb8'),cb9c8ff:new THREE.Color('#b9c8ff'),cbcdeff:new THREE.Color('#bcdeff'),cecc994:new THREE.Color('#ecc994'),cffbe73:new THREE.Color('#ffbe73'),cffbf8c:new THREE.Color('#ffbf8c'),cffcd98:new THREE.Color('#ffcd98')};
const mistGold=new THREE.Color('#ffe3bc'),forestSky=new THREE.Color('#9bccff'),moonSky=new THREE.Color('#818dfb');
const moonKey=new THREE.Color('#90baff'),moonBounce=new THREE.Color('#685d95');
function CameraRig({game,shadowSize,calm,low}:{game:Game;shadowSize:number;calm:boolean;low:boolean}){
 const alignShadow=useMemo(shadowRig,[]);
 const cruise=useRef({active:false,roll:0});
 const lastAltitude=useRef<number|null>(null);
 const lastShadow=useRef({revision:-1,cut:-1,yaw:NaN,focus:null as unknown,light:null as THREE.DirectionalLight|null});
 const {camera,scene,gl}=useThree();const previous=useRef({game,mode:game.mode,cave:game.inCave});const sun=useRef<THREE.DirectionalLight>(null),ambient=useRef<THREE.AmbientLight>(null),hemi=useRef<THREE.HemisphereLight>(null),sky=useMemo(()=>new THREE.Color(),[]);const look=useMemo(()=>new THREE.Vector3(-1,1.8,7),[]),desiredLook=useMemo(()=>new THREE.Vector3(),[]),pos=useMemo(()=>new THREE.Vector3(),[]);
 useEffect(()=>{scene.fog=new THREE.Fog('#bad5d1',38,115);return ()=>{scene.fog=null;};},[scene]);
 useFrame((_,dt)=>{const mobile=window.innerWidth<700;const portrait=window.innerWidth/window.innerHeight<.9;
 if(game.mode==='intro'){const shot=introCameraAt(game.introTime,game.level);pos.set(...shot.position);desiredLook.set(...shot.look);}
 else if(game.mode==='building'){const a=game.build.yaw,zoom=game.build.zoom*(portrait?.93:.79);pos.set(-28+game.build.pan.x+Math.sin(a)*22*zoom,(portrait?30:24)*zoom,7+game.build.pan.z+Math.cos(a)*(portrait?29:23)*zoom);desiredLook.set(-28+game.build.pan.x,0,7+game.build.pan.z);}
 else if(game.mode==='menu'){if(portrait){pos.set(-1.4,4,22.9);desiredLook.set(.03,-1.42,9.5);}else{pos.set(-1.4,4,20.2);desiredLook.set(-1.4-Math.min(5.2,window.innerWidth/window.innerHeight*1.65),1.2,9.5);}}
 else if(game.inCave){const a=game.cameraYaw;pos.set(THREE.MathUtils.clamp(game.player.x+Math.sin(a)*5,10,24),3.8,THREE.MathUtils.clamp(game.player.z+Math.cos(a)*5,-61,-44));desiredLook.set(game.player.x-Math.sin(a)*1.5,1.4,game.player.z-Math.cos(a)*1.5);}
 else if(game.mode==='won'){const CHEST=game.layout.chest;const u=calm?.65:THREE.MathUtils.smoothstep(game.portalTime,0,6.6);
  const a=calm?0:.46-u*.76,d=(portrait?15:11.85)-2.94*u;
  pos.set(CHEST.x+Math.sin(a)*d,game.floor(CHEST)+5.93-u*2.84,CHEST.z+Math.cos(a)*d);
  desiredLook.set(CHEST.x,game.floor(CHEST)+(portrait?1.52:1.8)+u*.28,CHEST.z+.45);}
 else{const air=game.flying||game.landing;const h=(air?game.floor(game.player):surfacePlane(game,game.player,low).y)+game.player.y,a=game.cameraYaw;// Leave room below the player for the companion and the last few steps.
 const back=air?Math.cos(game.cameraPitch)*(portrait?17:11.85):(portrait?7.2:5.85);const up=air?Math.sin(game.cameraPitch)*(portrait?12:10.8):(portrait?3.95:mobile?3.45:3.1),shoulder=air?0:portrait?-.85:1.05;pos.set(game.player.x+Math.sin(a)*back+Math.cos(a)*shoulder,h+up,game.player.z+Math.cos(a)*back-Math.sin(a)*shoulder);pos.y=Math.max(pos.y,game.floor({x:pos.x,z:pos.z})+2);if(!air){const vx=Math.sin(a)*back+Math.cos(a)*shoulder,vz=Math.cos(a)*back-Math.sin(a)*shoulder;
 // Foliage fades near the hero. Solid rocks and construction still
 // shorten the camera arm even inside these newly opened views.
 const fraction=cameraFraction(game,vx,vz,back,shoulder,h,up,game.desert?.4:.74);
 pos.set(game.player.x+vx*fraction,h+up*fraction,game.player.z+vz*fraction);pos.y=Math.max(pos.y,game.floor({x:pos.x,z:pos.z})+1.5);
 // Lift the view above intervening slopes, retaining the player's chosen yaw.
 for(let i=1;i<=8;i++){const t=i/8,g=game.standing({x:game.player.x+(pos.x-game.player.x)*t,z:game.player.z+(pos.z-game.player.z)*t});pos.y=Math.max(pos.y,h+.25+(g+.3-h-.25)/t);}}
 const focus=portrait&&!air?-.22:0;
 desiredLook.set(game.player.x-Math.sin(a)*(air?3:3.3)+Math.cos(a)*focus,h+(air?(portrait?1.56:2.25):portrait?1.3:1.12),game.player.z-Math.cos(a)*(air?3:3.3)-Math.sin(a)*focus);}
 if(!['menu','intro','won'].includes(game.mode)&&!game.inCave){pos.x=THREE.MathUtils.clamp(pos.x,game.bounds.minX+4,game.bounds.maxX-4);pos.z=THREE.MathUtils.clamp(pos.z,game.bounds.minZ+4,game.bounds.maxZ-4);}
 // Open the skyline only when the player is already looking towards
 // the landmark. Leave camera yaw, crafting, landings and story shots alone.
 let vista=0;
 if(!calm&&game.mode==='playing'&&!game.inCave&&!game.flying&&!game.landing){
  const view=(x:number,z:number,reach:number)=>{
   const dx=x-game.player.x,dz=z-game.player.z,d=Math.hypot(dx,dz);
   if(d<9||d>reach)return 0;
   const dot=-(dx*Math.sin(game.cameraYaw)+dz*Math.cos(game.cameraYaw))/d;
   return THREE.MathUtils.smoothstep(dot,.64,.965)*THREE.MathUtils.smoothstep(d,9,26)
    *(1-THREE.MathUtils.smoothstep(d,reach*.61,reach));
  };
  if(game.desert)vista=Math.max(view(0,-317,92),view(52,-117,74));
  else{
   vista=Math.max(view(CASTLE.x,CASTLE.z,123),view(0,-26,68));
   const mill=villageHomes[1];
   vista=Math.max(vista,view(mill.x,mill.z-19,51)*.93*(1-THREE.MathUtils.smoothstep(distance(game.player,mill),10,23)));
   for(const c of CASCADES)vista=Math.max(vista,view(c.x,c.z,120)*.76);
  }
  const ahead=game.floor({x:game.player.x-9*Math.sin(game.cameraYaw),z:game.player.z-9*Math.cos(game.cameraYaw)})-game.floor(game.player);
  desiredLook.y+=vista*(portrait?.64:mobile?.85:1.14)+Math.min(.48,Math.max(-.36,ahead*.16));
 }
 const reveal=game.dragon.shot?.ending?game.elapsed-game.dragon.shot.at:Infinity;
 if(!calm&&(game.dragon.playingStones||reveal<1)&&game.dragon.available(game)){
  const garden=starRoute(game).spring,p=game.player,a=game.cameraYaw;
  // A higher line of sight reveals all the floor symbols. Retain the
  // player's yaw and let the existing camera damping ease into the clearing.
  const blend=1-THREE.MathUtils.smoothstep(distance(p,garden),6.3,10.5);
  const height=game.standing(p),arm=portrait?5:3.97;
  pos.x+=(p.x+Math.sin(a)*arm-pos.x)*blend;
  pos.z+=(p.z+Math.cos(a)*arm-pos.z)*blend;
  pos.y+=(height+(portrait?8.47:6.42)-pos.y)*blend;
  desiredLook.y+=(height+.98-desiredLook.y)*blend;
  desiredLook.x+=(p.x-Math.sin(a)*1.48-desiredLook.x)*blend;
  desiredLook.z+=(p.z-Math.cos(a)*1.48-desiredLook.z)*blend;
 }
 if(game.lantern.shot&&game.mode==='playing'&&!calm&&!game.inCave&&!game.flying){
  const at=hosts[game.lantern.shot.host],y=game.standing(at);
  const w=game.lantern.cameraWeight(game.elapsed);
  const pan=(game.elapsed-game.lantern.shot.at)*.09;
  const offset=(game.lantern.shot.host==='lipa'?-1:1)*(1.42-pan);
  pos.x+=(at.x+offset-pos.x)*w;
  pos.y+=(y+1.53+pan*.27-pos.y)*w;
  pos.z+=(at.z+(portrait?2.85:3.18)-pan*.48-pos.z)*w;
  desiredLook.x+=(at.x-desiredLook.x)*w;
  desiredLook.y+=(y+1.13-desiredLook.y)*w;
  desiredLook.z+=(at.z-desiredLook.z)*w;
 }
 const shot=game.mode==='playing'&&game.living.camera(game,portrait)||(!calm&&game.mode==='playing'?dragonCamera(game,portrait)??foxCamera(game,portrait)??gardenCamera(game,portrait)??reunionCamera(game,portrait)??visitCamera(game,portrait)??songCamera(game,portrait):null);
 if(shot){
  const w=shot.mix;
  // Ease in the establishing view. Cut to the reaction without passing through an actor.
  if(!shot.close||w>.01){
   pos.x+=(shot.x-pos.x)*w;pos.y+=(shot.y-pos.y)*w;pos.z+=(shot.z-pos.z)*w;
   desiredLook.x+=(shot.lookX-desiredLook.x)*w;
   desiredLook.y+=(shot.lookY-desiredLook.y)*w;
   desiredLook.z+=(shot.lookZ-desiredLook.z)*w;
   camera.position.copy(pos);look.copy(desiredLook);
  }
 }
 // Hold the frame on the ride, so a swing or a trampoline moves inside
 // the picture instead of lifting and dropping the entire camera.
 if(game.mode==='playing'&&game.studio.ride&&!game.inCave){
  const r=game.studio.ride,train=r.type==='train',angle=game.cameraYaw;
  const x=train?game.player.x:r.site.x,z=train?game.player.z:r.site.z;
  const arm=train?(portrait?6.6:5.2):(portrait?5:4.15);
  pos.set(x+Math.sin(angle)*arm,r.site.y+(train?4.1:2.55),z+Math.cos(angle)*arm);
  pos.y=Math.max(pos.y,game.floor(pos)+1.4);
  desiredLook.set(x,r.site.y+(r.type==='bounce'?1.9:1.04),z);
 }
 if(game.mode==='craft'){
  const kit=game.craft,a=kit.yaw,preview=kit.tool==='plan'?kit.anchor:null;
  const focus=preview??kit.focus,wide=!!focus&&(kit.plan==='heart'||kit.plan==='piano');
  // Give wide blueprints a little breathing room beside the camera controls.
  const pad=wide&&portrait?.83:0,dx=focus&&kit.plan==='piano'?-.5:0;
  const p=focus?{x:focus.x+dx*Math.cos(kit.turn*Math.PI/2)+pad*Math.cos(a),
   z:focus.z-dx*Math.sin(kit.turn*Math.PI/2)-pad*Math.sin(a)}:game.player;
  const frame=wide&&portrait?Math.max(1.3,Math.min(2,.76*window.innerHeight/window.innerWidth)):portrait?1.18:1;
  const wonder=focus&&isWonder(kit.plan)&&kit.tool==='plan'||kit.focus?.wonder!==undefined&&!preview;
  const nest=focus&&kit.plan==='nest'&&kit.tool!=='plan';
  const z=kit.zoom*frame*(nest?.69:wonder?.75:focus&&['villa','railway','playpark','ranch'].includes(kit.plan)?.78:1),h=game.floor(p)+(kit.cut?Math.max(0,kit.cut-2):focus?
   (wonder?1.14:kit.plan==='heart'?2.15:kit.plan==='cottage'||kit.plan==='villa'||kit.plan==='tower'?1.85:.55):Math.max(0,game.standing(p)-game.floor(p)));
  pos.set(p.x+Math.sin(a)*8.6*z,h+(nest||wonder?6.8:10.8)*z,p.z+Math.cos(a)*8.6*z);
  desiredLook.set(p.x-Math.sin(a)*(focus?0:1.25),h+.6,p.z-Math.cos(a)*(focus?0:1.25));
 }
 const tour=game.riverRide.active;
 const cut=tour!==cruise.current.active;
 cruise.current.active=tour;
 if(tour){
  const a=game.cameraYaw,back=portrait?12.4:8.55,h=game.flightY;
  const dx=Math.sin(a),dz=Math.cos(a);
  pos.set(game.player.x+dx*back,h+(portrait?4.6:3.37)-game.riverRide.pitch*4,game.player.z+dz*back);
  desiredLook.set(game.player.x-dx*5,h+1.12+game.riverRide.pitch*6,game.player.z-dz*5);
 }
 const speed=game.flying&&!calm?Math.min(1,Math.hypot(game.velocity.x,game.velocity.z)*.1):0;
 const scenic=game.desert||game.inCave?0:Math.max(Math.max(0,1-distance(game.player,CASTLE)/100),...CASCADES.map(p=>Math.max(0,1-distance(game.player,p)/85)));
 if(camera instanceof THREE.PerspectiveCamera){camera.fov=THREE.MathUtils.damp(camera.fov,game.mode==='intro'?58:tour?(portrait?72:62):game.flying?61+speed*6:portrait?59+vista*4:52+scenic*10+vista*12+Math.min(2,game.heroSpeed*.55),3,dt);camera.far=1050;camera.updateProjectionMatrix();}
 if(scene.fog instanceof THREE.Fog){scene.fog.near=THREE.MathUtils.damp(scene.fog.near,game.mode==='craft'?20:game.inCave?8:game.desert?30-sandForWorld(game)*(game.flying||game.landing?8:25):tour?39:game.mode==='intro'||game.flying?117:24,2,dt);scene.fog.far=THREE.MathUtils.damp(scene.fog.far,game.mode==='craft'?80:game.inCave?24:game.desert?305-sandForWorld(game)*(game.flying||game.landing?60:200):tour?370:game.mode==='intro'||game.flying?700:253,2,dt);}

 // The ride climbs at 48 m/s. Smooth the view relative to the saddle,
 // so normal camera damping cannot leave the rider above the screen.
 if(game.mode==='playing'&&(game.flying||game.landing)){
  if(lastAltitude.current!==null){
   const rise=game.flightY-lastAltitude.current;
   camera.position.y+=rise;look.y+=rise;
  }
  lastAltitude.current=game.flightY;
 }else lastAltitude.current=null;
 if(cut||previous.current.game!==game||previous.current.cave!==game.inCave||(previous.current.mode!==game.mode&&(game.mode==='intro'||game.mode==='playing'||game.mode==='menu'||game.mode==='craft'||game.mode==='building'))){camera.position.copy(pos);look.copy(desiredLook);}previous.current={game,mode:game.mode,cave:game.inCave};const ease=1-Math.exp(-Math.min(dt,.1)*(tour?10:4));camera.position.lerp(pos,ease);look.lerp(desiredLook,ease);camera.lookAt(look);if(!calm&&game.hurtFlash>0&&game.mode==='playing'){camera.position.x+=Math.sin(game.elapsed*80)*game.hurtFlash*.12;}if(game.shake>0&&game.mode==='playing'&&!calm){const k=game.shake*game.shake*.22;camera.position.x+=Math.sin(game.elapsed*71)*k;camera.position.y+=Math.cos(game.elapsed*93)*k*.7;}
 // Couple the horizon very slightly to the mount, never to the full roll.
 const bank=game.flying&&!calm?game.living.bankAngle*(tour?.32:.16):0;
 cruise.current.roll=cut?bank:THREE.MathUtils.damp(cruise.current.roll,bank,5,dt);
 camera.rotateZ(cruise.current.roll);
 // Publish the final view once for terrain, foliage and mirror selection.
 camera.updateMatrixWorld();
 // 3.18.0: the desert has its own sunset and night, and a gust of sand warms and thickens the haze.
 const weather=weatherForWorld(game),night=game.inCave?0:skyGradient(weather).night,sand=sandForWorld(game);sky.set(game.desert?desertSky(weather.daylight):weather.sky).lerp(lightPalette.c9cabb8,weather.overcast*(game.desert?.3:.58)).lerp(lightPalette.c3a4580,night*.6).lerp(lightPalette.cecc994,sand*(game.flying||game.landing?.2:.45));if(scene.background instanceof THREE.Color)scene.background.lerp(game.inCave?lightPalette.c253844:sky,Math.min(1,dt*1.5));if(scene.fog instanceof THREE.Fog)scene.fog.color.lerp(game.inCave?lightPalette.c253844:sky,Math.min(1,dt));
 const exposure=game.inCave?1.37:game.desert?1.02+night*.22:1.10+night*.22+weather.overcast*.07;
 gl.toneMappingExposure=THREE.MathUtils.damp(gl.toneMappingExposure,exposure,2,Math.min(dt,.1));
 if(ambient.current)ambient.current.intensity=game.inCave?.33:(game.desert?.15:.21)+weather.overcast*.17;
 if(hemi.current){
  hemi.current.intensity=(game.inCave?.47:(game.desert?1.06:1.48)+weather.daylight*.17)*(1-night*.34);
  hemi.current.color.set(game.inCave?'#9eeaff':night>.5?'#9096ff':'#c6e4ff');
  hemi.current.groundColor.set(game.desert?'#e59e61':game.inCave?'#967cac':'#dbaf86');
 }
 if(sun.current){
  // The adventure is frozen while building. Redraw sunlight for geometry
  // changes and viewpoint cuts, not for blinking gems or cursor movement.
  const kit=game.craft,last=lastShadow.current,shadow=sun.current.shadow;
  const freeze=game.mode==='craft';
  const yaw=Math.round(kit.yaw*10);
  if(freeze){
   if(shadow.autoUpdate||last.light!==sun.current||last.revision!==kit.revision||last.cut!==kit.cut||last.yaw!==yaw||last.focus!==(kit.anchor??kit.focus)){
    shadow.needsUpdate=true;
    last.revision=kit.revision;last.cut=kit.cut;last.yaw=yaw;last.focus=kit.anchor??kit.focus;last.light=sun.current;
   }
  }
  shadow.autoUpdate=!freeze;
  sun.current.intensity=(game.inCave?.2:weather.intensity)*(1-night*.32);sun.current.color.set(weather.sun).lerp(lightPalette.cffcd98,.35).lerp(lightPalette.cb9c8ff,night*.65);const p=game.mode==='intro'?{x:desiredLook.x,z:desiredLook.z}:game.player,h=game.mode==='intro'?game.floor(p):game.floor(game.player);const span=game.flying?70:game.mode==='intro'?65:low?25:29;
  alignShadow(sun.current,p,h,weather,span,shadowSize);
  if(game.desert){
   sun.current.shadow.radius*=1+night*.49+sand*.7;
   sun.current.shadow.intensity=1-night*.22-sand*.34;
   sun.current.intensity*=1+.075*(1-night)*(1-sand);
   if(hemi.current)hemi.current.color.lerp(forestSky,.4*(1-night));
   sun.current.color.lerp(lightPalette.cffbf8c,sand*.5);
  }
  if(!game.desert&&!game.inCave){
   const skyLight=lightWeather(game);
   sun.current.shadow.radius*=skyLight.shadowSoftness*(1.12+.30*night);
   sun.current.shadow.intensity=1-.29*weather.overcast-.18*skyLight.rain;
   // Low sun picks up the amber foliage. Skylight keeps the shaded
   // faces legible, with a deeper indigo fill as the sky changes.
   const clear=skyLight.sunlight*(1-skyLight.rain);
   const amber=clear*(1-night)*(.14+.34*(1-weather.daylight));
   if(scene.fog instanceof THREE.Fog)scene.fog.color.lerp(mistGold,Math.min(dt,.1)*amber);
   sun.current.intensity*=(1-.28*skyLight.rain)*(1+.32*clear);
   sun.current.color.lerp(lightPalette.cffbe73,clear*.52);
   if(hemi.current){
    hemi.current.intensity*=1-.09*clear;
    hemi.current.color.copy(forestSky).lerp(moonSky,night);
    hemi.current.groundColor.lerp(lightPalette.c847097,clear*.48);
   }
   if(ambient.current)ambient.current.intensity*=1-clear*.38;
   sun.current.color.lerp(lightPalette.cbcdeff,skyLight.rain*.73);
   // Smoothly hand the key light from the sun to cool moonlight.
   sun.current.color.lerp(moonKey,night*.90);
   if(hemi.current)hemi.current.groundColor.lerp(moonBounce,night);
   if(hemi.current)hemi.current.groundColor.lerp(lightPalette.c608cb1,skyLight.rain*.7);
  }else sun.current.shadow.intensity=1;
 }
 },-3);
 // Replace the shadow owner when its resolution changes. On r180 the WebGL2
 // backend can retain bindings to a disposed depth texture after an in-place resize.
 return <><ambientLight ref={ambient} intensity={.24}/><hemisphereLight ref={hemi} args={['#c9eaff','#526d37',.85]}/><directionalLight key={shadowSize} ref={sun} position={[14,25,12]} intensity={2.8} color="#ffe2ab" castShadow shadow-mapSize={[shadowSize,shadowSize]} shadow-camera-left={-24} shadow-camera-right={24} shadow-camera-top={24} shadow-camera-bottom={-24} shadow-camera-near={1} shadow-camera-far={400} shadow-bias={-.00015} shadow-normalBias={.045} shadow-radius={3}/></>;
}

// These subtrees read live simulation values in useFrame. HUD text updates
// do not change their structure or require rebinding all the mirror layers.
const LandscapeView=memo(ValleyWorld);
const VillageView=memo(ForestVillage);
const ArchView=memo(Arches);
const WeatherView=memo(SkyWeather);

function GameScene({game,input,profile,reduced,driver}:{driver?:React.ReactElement;game:Game;input:React.RefObject<Input>;profile:Profile;reduced:boolean}){
 const low=!profiles[profile].detail,mask=useTerrainHoles(game);
 return <SoilContext.Provider value={mask}><Excavations game={game} low={low}/><color attach="background" args={[game.inCave?'#253844':'#acd8ed']}/>{driver??<Simulation game={game} input={input}/>}<LivingStage game={game} low={low}/><MagicWorld game={game} calm={reduced}/><WishLights game={game} low={low}/><FieldLights game={game}/><FieldView game={game} calm={reduced}/>{game.mode!=='menu'&&<DreamVillage game={game} calm={reduced} low={low}/>}<CameraRig game={game} low={low} shadowSize={profiles[profile].shadow} calm={reduced}/>{game.inCave?<Cave game={game}/>:<>{game.desert?<><DesertWorld game={game} low={low}/><Beacons game={game} points={[[-8,11,-279],[8,11,-279],[0,14,-279]]}/><DesertGuide game={game}/><PopulationView game={game} low={low}/><ForestDragon game={game}/><LivingNature game={game} low={low}/><WeatherView game={game} low={low}/><DesertWeather game={game} low={low}/></>:<><LandscapeView low={low} game={game} calm={reduced}/><PondMirror game={game} profile={profile}/><MirrorSource><Willows game={game} low={low} calm={reduced}/><DuckFamily game={game} low={low} calm={reduced}/></MirrorSource><VillageView game={game} low={low}/><VillageWorkshops game={game} low={low} calm={reduced}/><FestivalVillage game={game} low={low} calm={reduced}/><RiverKoi game={game} low={low} calm={reduced}/><GladeSpirit game={game} low={low} calm={reduced}/><SongLights game={game} low={low} calm={reduced}/><ForestBreeze game={game} low={low} calm={reduced}/><LanternKeepers game={game} low={low} calm={reduced}/><CreativeMeadow game={game} calm={reduced}/><Scenery game={game}/><AdventurePolish game={game} low={low}/><MomentScenery game={game}/><PopulationView game={game} low={low}/><ForestDragon game={game}/><WeatherView game={game} low={low}/><Blooms game={game} low={low}/><LanternGlow game={game}/><Canopy game={game} low={low}/><SunShafts game={game} low={low} calm={reduced}/><CastleCrag game={game} low={low}/><NightGlow game={game}/><ArchView game={game} low={low}/><LivingNature game={game} low={low}/><MeadowFriends game={game}/></>}<KingdomScenery game={game} low={low} calm={reduced}/><FieldEncounters game={game} calm={reduced}/><KingdomFriends game={game} low={low} calm={reduced}/><SingingPools game={game} low={low} calm={reduced}/><SunGate game={game}/><FlightDetails game={game}/><SkyVoyage game={game} low={low} calm={reduced}/><JewelTrail game={game}/>{game.enemies.map((_,i)=><EnemyModel key={i} game={game} index={i}/>)}{game.layout.shrines.map((p,i)=>game.desert&&i===FIRST_OASIS?null:<Shrine key={i} p={p} active={game.shrines.has(i)} game={game}/>)}<HealingTreats game={game} calm={reduced}/><Treasure game={game}/>{game.mode==='won'&&<Finale game={game} calm={reduced}/>} <CombatVisuals game={game}/></>}{game.mode==='intro'&&<LevelIntro game={game}/>}<><MirrorSource><StoryFraming game={game} calm={reduced}><DragonSeat game={game}><Vicky game={game} low={low} hero={game.mode==='menu'}/></DragonSeat></StoryFraming><StoryFraming game={game} calm={reduced} wolf><Wolf game={game} low={low} hero={game.mode==='menu'}/></StoryFraming><BellKeeper game={game} calm={reduced}/></MirrorSource>{!game.inCave&&(game.mode==='playing'||game.mode==='paused')&&<><DragonGarden game={game} low={low} calm={reduced}/><ButterflyGardens game={game} low={low} calm={reduced}/></>}<Effects game={game}/><TrailCompass game={game} low={low} calm={reduced}/><SpellBloom game={game} low={low} reduced={reduced}/><MagicLight game={game} count={reduced?48:profiles[profile].motes} reduced={reduced}/><Footprints game={game} low={low} calm={reduced}/><Ambience game={game} low={low}/><Critters game={game} low={low}/><Rewards game={game} low={low}/></></SoilContext.Provider>;}
function RendererHealth({onError}:{onError:()=>void}){const {gl}=useThree();useEffect(()=>{const lost=(e:Event)=>{e.preventDefault();onError();};gl.domElement.addEventListener('webglcontextlost',lost);return ()=>gl.domElement.removeEventListener('webglcontextlost',lost);},[gl,onError]);return null;}
const PerformancePanel=lazy(()=>import('./PerformancePanel'));
let webGPUDeviceFailed=false;

export default function Scene({game,input,profile,driver,engine='optimized',reduced=calm,detailedCast=true,onReady,onRecover,onError,onSlow}:{driver?:React.ReactElement;game:Game;input:React.RefObject<Input>;profile:Profile;reduced?:boolean;detailedCast?:boolean;engine?:Engine;onReady:(backend:string)=>void;onRecover?:()=>void;onError:()=>void;onSlow:()=>void}){
 // Start the foreground downloads during adapter setup. Distant props wait
 // until the first frame and never hold the play button or inputs hostage.
 const [opening,setOpening]=useState(true);
 const ready=useCallback((backend:string)=>{setOpening(false);onReady(backend);},[onReady]);
 useEffect(()=>{
  if(!opening)return;
  const done=detailedCast?prepareArrival(game.character):undefined;
  if(!game.desert)void loadForestAssets().catch(()=>{});
  return done;
 },[opening,game.character,game.desert,detailedCast]);
 const [profiler,setProfiler]=useState(()=>new URLSearchParams(location.search).get('perf')==='1');
 const closePanel=useCallback(()=>setProfiler(false),[]);
 useEffect(()=>{
  const toggle=()=>setProfiler(value=>!value);
  const hotkey=(event:KeyboardEvent)=>{if(event.code==='F8'&&!event.repeat){event.preventDefault();toggle();}};
  window.addEventListener('keydown',hotkey);
  window.addEventListener('vicky-profiler',toggle);
  return ()=>{window.removeEventListener('keydown',hotkey);window.removeEventListener('vicky-profiler',toggle);};
 },[]);
 const [fallback,setFallback]=useState(()=>webGPUDeviceFailed||new URLSearchParams(location.search).get('backend')==='webgl');
 const recovery=useRef(onRecover);
 useEffect(()=>{recovery.current=onRecover;},[onRecover]);
 const rendererFactory=useCallback(async({canvas}:{canvas:EventTarget})=>{
  const renderer=new WebGPURenderer({canvas:canvas as HTMLCanvasElement,antialias:false,trackTimestamp:metricsEnabled&&!fallback,powerPreference:'high-performance',forceWebGL:fallback});
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  await renderer.init();
  if(renderer.domElement.isConnected)worldStage();
  trackRendererLifetime(renderer);
  const native='isWebGPUBackend' in renderer.backend;
  renderer.domElement.dataset.renderer=native?'WebGPU':'WebGL2';
  if(!native&&'trackTimestamp' in renderer.backend)renderer.backend.trackTimestamp=false;
  if(native){
   const {device}=renderer.backend as unknown as {device:GPUDevice};
   const data=renderer.domElement.dataset;
   data.maxTexture=String(device.limits.maxTextureDimension2D);
   data.timestamp=device.features.has('timestamp-query')?'yes':'no';
   data.storage=String(device.limits.maxStorageBufferBindingSize);
   const closed=ownDevice(renderer,device);
   const handleLoss=renderer.onDeviceLost.bind(renderer);
   renderer.onDeviceLost=info=>{
    if(closed())return;
    handleLoss(info);
    if(renderer.domElement.isConnected&&!fallback){
     webGPUDeviceFailed=true;
     recovery.current?.();
     setFallback(true);
    }
   };
  }
  // Fiber accepts async renderer factories. Its public renderer props still use the WebGL shape.
  return renderer as unknown as THREE.WebGLRenderer;
 },[fallback]);
 return <Canvas key={String(fallback)} shadows="percentage" dpr={Math.min(window.devicePixelRatio,profiles[profile].dpr)} camera={{position:[8,6.2,18],fov:55,near:.1,far:150}} gl={rendererFactory} fallback={<div className="webgl-error">{game.info.title} — interaktivní 3D scéna.</div>}>
  <RendererHealth onError={onError}/>
  {profiler&&<Suspense fallback={null}><PerformancePanel game={game} profile={profile} engine={engine} close={closePanel}/></Suspense>}
  {metricsEnabled&&<RenderMetrics game={game}/>}
  <AdaptiveQuality engine={engine} game={game} profile={profile} onSlow={onSlow}/>
  <Opening.Provider value={opening}><PartyEnabled.Provider value={detailedCast}><GameScene driver={driver} game={game} input={input} profile={profile} reduced={reduced}/></PartyEnabled.Provider></Opening.Provider>
  <CinematicFinish engine={engine} detailedCast={detailedCast} game={game} profile={profile} strength={reduced?0:profiles[profile].bloom} onReady={ready}/>
 </Canvas>;
}
