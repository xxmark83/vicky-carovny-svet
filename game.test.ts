import {FIRST_OASIS,oasisChannelProgress} from './desert.ts';
import {softAnimalGeometry} from './SoftAnimals.ts';
import {forestPoint,BRIDGE,CASTLE,VALLEY_REVISION,valleyElevation,valleyWaterSurface} from './valleyLayout.ts';
import {PerspectiveCamera,Vector3} from 'three';
import {revealPassage,updateMoments,bloomStrength,momentSanctuary} from './moments.ts';
import {happyCreatureBlocks} from './creatures.ts';
import {voxelGeometry} from './PopulationView.tsx';
import {ANIMAL_KINDS} from './creatures.ts';
import {GROUND_TOTAL,AIR_TOTAL,updateCrowd,shootBall} from './population.ts';
import {gladeBlocks} from './world.ts';
import {mountainHeight,mountainMeshData,RIDGE_DISTANCE} from './mountains.ts';
import {weatherAt} from './weather.ts';
import {CAVE,FLIGHT_RINGS,SCENES} from './adventure.ts';
import {findRoute} from './navigation.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, GEMS, SHRINES, CHEST, OBSTACLES, PATH, groundHeight, validateSave, distance, WORLD_BOUNDS,FLIGHT_Y,INTRO_SECONDS,NEW_GLADES, type Input, type Vec } from './game.ts';
import { createLandscape } from './world.ts';
import {groundMeshData} from './Ground.tsx';
import {FOREST_COTTAGES,FOREST_GARDENS,cottageBlocked} from './forestPlaces.ts';
import {creatureBlocks} from './creatures.ts';
const idle=():Input=>({x:0,z:0,attack:false,jump:false,magic:false,interact:false});
test('village houses block walking and landing without covering objectives or bridge',()=>{
 const g=new Game();for(const h of FOREST_COTTAGES){assert.equal(g.canMove(h),false);assert.equal(g.canMove({x:h.x,z:h.z+4.7}),true);}
 for(const p of [...GEMS,...SHRINES,CHEST,BRIDGE])assert.equal(cottageBlocked(p),false);
 g.mode='playing';Object.assign(g.player,FOREST_COTTAGES[0]);g.flying=true;g.flightY=FLIGHT_Y;g.toggleFlight();assert.ok(g.landingGoal);assert.equal(g.canMove(g.landingGoal!),true);
 const desert=new Game(undefined,'desert');for(const h of FOREST_COTTAGES)assert.equal(desert.canMove(h),h.x>=desert.bounds.minX&&h.x<=desert.bounds.maxX&&h.z>=desert.bounds.minZ&&h.z<=desert.bounds.maxZ&&!desert.layout.obstacles.some(o=>distance(o,h)<o.radius+.38));
});
test('optional gardening gives feedback without altering story progress and is unavailable in flight or danger',()=>{
 const g=new Game();g.mode='playing';g.enemies.forEach(e=>e.hp=0);g.crowd.forEach(e=>e.hp=0);Object.assign(g.player,FOREST_GARDENS[0]);
 assert.equal(g.nearbyAction,'Zalít zahrádku');const before=g.save();g.interact();assert.equal(g.gardenBloom?.index,0);assert.ok(g.gardenBloom!.until>g.elapsed);assert.deepEqual(g.save(),before);
 assert.equal(g.gardenAction,-1);g.elapsed+=5;assert.equal(g.gardenAction,0);g.flying=true;assert.equal(g.gardenAction,-1);g.flying=false;g.enemies[0].hp=3;Object.assign(g.enemies[0],g.player);assert.equal(g.gardenAction,-1);
 const desert=new Game(undefined,'desert');Object.assign(desert.player,FOREST_GARDENS[0]);assert.equal(desert.gardenAction,-1);
});
test('older forest saves inside a newly added cottage relocate to safe ground',()=>{
 const g=new Game();const saved=g.save();saved.player={...FOREST_COTTAGES[0]};const restored=new Game(saved);assert.ok(restored.canMove(restored.player));assert.equal(restored.gems.size,g.gems.size);assert.equal(restored.shrines.size,g.shrines.size);
});
test('pause freezes gameplay and jump lands',()=>{const g=new Game();g.mode='playing';g.update(.05,{...idle(),jump:true});assert.ok(g.player.y>0);g.mode='paused';const before=g.save();for(let i=0;i<30;i++)g.update(.05,{...idle(),z:-1});assert.deepEqual(g.save(),before);g.mode='playing';for(let i=0;i<40;i++)g.update(.05,idle());assert.equal(g.player.y,0);});
test('diamonds are collected once, and save roundtrip preserves checkpoints',()=>{const g=new Game();g.mode='playing';Object.assign(g.player,GEMS[0]);g.update(.05,idle());g.update(.05,idle());assert.equal(g.gems.size,1);g.enemies[0].hp=0;const data=g.save();assert.ok(validateSave(data));const restored=new Game(data);assert.deepEqual(restored.save(),data);assert.equal(validateSave({...data,gems:[300]}),false);});
test('river requires bridge and boundaries block movement',()=>{const g=new Game();assert.equal(g.canMove({x:0,z:BRIDGE.z}),false);assert.equal(g.canMove(BRIDGE),true);assert.equal(g.canMove({x:WORLD_BOUNDS.maxX+1,z:0}),false);});
test('attack cooldown, damage grace, healing and recovery work',()=>{const g=new Game();g.mode='playing';Object.assign(g.player,g.enemies[0].home);g.update(.05,{...idle(),attack:true});const hp=g.enemies[0].hp;g.update(.05,{...idle(),attack:true});assert.equal(g.enemies[0].hp,hp);g.damage();const health=g.health;g.damage();assert.equal(g.health,health);g.gems.add(0);g.health=0;g.mode='lost';g.continue();assert.equal(g.health,5);assert.equal(g.gems.size,1);assert.equal(g.mode,'playing');});
test('chest cannot win early; shrines require local enemies defeated',()=>{const g=new Game();Object.assign(g.player,CHEST);g.interact();assert.notEqual(g.mode,'won');Object.assign(g.player,SHRINES[0]);g.interact();assert.equal(g.shrines.size,0);g.enemies.forEach(e=>e.hp=0);g.interact();assert.equal(g.shrines.size,1);assert.deepEqual(g.checkpoint,SHRINES[0]);});
// Traverse the actual collision map with A*, then fight using normal controls.
function route(g:Game,goal:Vec):Vec[]{const path=findRoute(g.player,goal,p=>g.canMove(p),14000,!g.desert);assert.ok(path.length,`No route to ${JSON.stringify(goal)}`);return path;}
function walk(g:Game,goal:Vec,retries=0,magic=true){assert.ok(retries<8,'Too many checkpoint recoveries on one route');for(const p of route(g,goal)){let stuck=0;while(distance(g.player,p)>.3&&stuck++<100){const dx=p.x-g.player.x,dz=p.z-g.player.z,d=Math.hypot(dx,dz);g.update(.05,{...idle(),x:dx/d,z:dz/d,attack:true,magic});if(g.mode==='lost'){g.continue();walk(g,goal,retries+1,magic);return;}}assert.ok(stuck<100,`Stuck near ${JSON.stringify(p)} player=${JSON.stringify(g.player)} mode=${g.mode} vel=${JSON.stringify(g.velocity)}`);}}
function completeRoute(magic:boolean,level:'forest'|'desert'='forest'){const g=new Game(undefined,level);const {gems:GEMS,shrines:SHRINES,chest:CHEST}=g.layout;g.mode='playing';for(let i=0;i<GEMS.length;i++){walk(g,GEMS[i],0,magic);for(let j=0;j<50;j++)g.update(.05,{...idle(),attack:true,magic});for(let s=0;s<SHRINES.length;s++)if(!g.shrines.has(s)&&distance(g.player,SHRINES[s])<45){walk(g,SHRINES[s],0,magic);for(let j=0;j<300;j++)g.update(.05,{...idle(),attack:true,magic,interact:true});g.interact();}}
 for(const e of g.enemies)if(e.hp>0){walk(g,e.home,0,magic);for(let i=0;i<600&&e.hp>0;i++){if(g.rootsActive){for(const r of g.roots)if(r.hp>0){walk(g,r,0,magic);for(let k=0;k<25;k++)g.update(.05,{...idle(),attack:true});}walk(g,e,0,magic);}else if(distance(g.player,e)>3.3){walk(g,e,0,magic);}g.update(.05,{...idle(),attack:true,magic});if(g.mode==='lost'){g.continue();walk(g,e.home,0,magic);}}}
 for(let s=0;s<3;s++)if(!g.shrines.has(s)){walk(g,SHRINES[s],0,magic);g.interact();}walk(g,CHEST,0,magic);g.interact();assert.equal(g.gems.size,10);assert.equal(g.defeated,13);assert.equal(g.shrines.size,3);assert.equal(g.mode,'won');console.log(`Simulated completion: ${Math.round(g.elapsed)}s, ${g.defeated} enemies, ${g.gems.size} gems`);
}
test('full playable route reaches all gems, all shrines and the winning chest',()=>completeRoute(true));
test('mobile sword alone completes the entire mission without a hidden keyboard spell',()=>completeRoute(false));

test('quick touch taps survive until the next simulation frame',()=>{const g=new Game();g.mode='playing';const input={...idle(),magicTap:true};g.update(.05,input);assert.ok(g.magicCooldown>0);assert.equal(input.magicTap,false);});

test('guardian alternates strike and wave, and hits do not erase its warning',()=>{
 const g=new Game();g.mode='playing';g.enemies.slice(0,12).forEach(e=>e.hp=0);const boss=g.enemies[12];Object.assign(g.player,{x:boss.x,z:boss.z+2});boss.cooldown=0;g.update(.05,idle());assert.equal(boss.attackKind,'strike');assert.ok(boss.windup>0);const windup=boss.windup;g.hitEnemy(boss,1);assert.equal(boss.windup,windup);
 Object.assign(g.player,{x:boss.x+8,z:boss.z});for(let i=0;i<75;i++)g.update(.05,idle());assert.equal(g.health,5);Object.assign(g.player,{x:boss.x,z:boss.z+4});boss.cooldown=0;g.update(.05,idle());assert.equal(boss.attackKind,'wave');assert.equal(boss.windupMax,1.4);
});
test('golden wave hits inside its radius but a timed jump avoids it',()=>{
 function wave(jump:boolean){const g=new Game();g.mode='playing';g.enemies.slice(0,12).forEach(e=>e.hp=0);const e=g.enemies[12];Object.assign(g.player,{x:e.x+4,z:e.z});e.attackKind='wave';e.windup=.2;for(let i=0;i<5;i++)g.update(.05,{...idle(),jump:i===0&&jump});return g;}
 assert.equal(wave(false).health,4);assert.equal(wave(true).health,5);
});
test('all three shrine stories preserve existing version-one saves',()=>{
 const g=new Game();g.enemies.forEach(e=>e.hp=0);for(let i=0;i<3;i++){Object.assign(g.player,SHRINES[i]);g.interact();assert.equal(g.shrines.size,i+1);assert.ok(g.message.length>30);assert.equal(g.wolfMood,'happy');}const restored=new Game(g.save());assert.equal(restored.shrines.size,3);assert.match(restored.story,/Zlatý poklad/);assert.deepEqual(restored.save(),g.save());
});
test('small joystick drift is ignored and movement stops smoothly',()=>{
 const g=new Game();g.mode='playing';const x=g.player.x;for(let i=0;i<20;i++)g.update(.05,{...idle(),x:.05});assert.equal(g.player.x,x);for(let i=0;i<10;i++)g.update(.05,{...idle(),x:1});assert.ok(g.player.x>x);for(let i=0;i<20;i++)g.update(.05,idle());assert.ok(Math.abs(g.velocity.x)<.001);assert.equal(g.walking,false);
});
test('victory celebration runs without changing the completed game or accepting attacks',()=>{
 const g=new Game();g.mode='playing';g.enemies.forEach(e=>e.hp=0);GEMS.forEach((_,i)=>g.gems.add(i));SHRINES.forEach((_,i)=>g.shrines.add(i));Object.assign(g.player,CHEST);g.interact();const save=g.save();for(let i=0;i<120;i++)g.update(.05,{...idle(),attack:true,x:1});assert.equal(g.mode,'won');assert.ok(g.portalTime>=5);assert.deepEqual(g.save(),save);assert.ok(g.particles.length<=160);
});


test('dense forest relocates an old save out of a new trunk while preserving progress',()=>{
 const old=new Game().save();const tree=OBSTACLES.find(o=>o.kind==='tree')!;old.player={x:tree.x,z:tree.z};old.gems=[0,2];old.dead=[0,1];old.shrines=[0];old.elapsed=123;old.checkpoint={...SHRINES[0]};assert.ok(validateSave(old));const restored=new Game(old);assert.ok(restored.canMove(restored.player));assert.ok(distance(restored.player,old.player)<=13);assert.deepEqual([...restored.gems],old.gems);assert.equal(restored.defeated,2);assert.deepEqual(restored.checkpoint,old.checkpoint);assert.equal(restored.elapsed,123);
});
test('valley rises to the castle, keeps gentle mission approaches and has off-trail hills',()=>{
 assert.ok(groundHeight(CASTLE)>=94);assert.ok(groundHeight(CHEST)>90);assert.ok(PATH.some(p=>groundHeight(p)>60));
 for(const p of [...GEMS,...SHRINES,CHEST]){assert.ok(new Game().canMove(p));assert.ok(Math.abs(groundHeight(p)-valleyElevation(p.z))<3);}
 for(let x=-190;x<200;x+=17)for(let z=20;z>-520;z-=19){const h=groundHeight({x,z});assert.ok(Number.isFinite(h)&&h>=0&&h<140);}
});
test('both graphics modes produce bounded positive world geometry and mobile uses fewer blocks',()=>{
 const count=(low:boolean)=>{const chunks=createLandscape(low);let n=0;for(const chunk of chunks){assert.ok(chunk.blocks.length);for(const b of chunk.blocks){assert.ok(b.p.every(Number.isFinite));assert.ok(b.s.every(v=>Number.isFinite(v)&&v>0));const [x,z]=chunk.key.split(':').map(Number);assert.equal(Math.floor(b.p[0]/28),x);assert.equal(Math.floor(b.p[2]/28),z);n++;}}return n;};const high=count(false),low=count(true);assert.ok(low<high*.9);console.log(`Landscape blocks: ${high} detailed, ${low} mobile; collision objects: ${OBSTACLES.length}`);
});

test('walking is exactly forty percent faster and camera relative',()=>{const g=new Game();g.mode='playing';for(let i=0;i<20;i++)g.update(.05,{...idle(),z:-1});assert.ok(Math.abs(g.velocity.z+2.6*1.4)<.001);g.velocity={x:0,z:0};g.cameraYaw=Math.PI/2;for(let i=0;i<20;i++)g.update(.05,{...idle(),z:-1});assert.ok(g.velocity.x<-3.63);assert.ok(Math.abs(g.velocity.z)<.001);});
test('free flight crosses river, preserves progress and cannot farm ground objectives',()=>{const g=new Game();g.mode='playing';Object.assign(g.player,GEMS[0]);g.toggleFlight();for(let i=0;i<80;i++)g.update(.05,{...idle(),attack:true,magic:true,interact:true});assert.equal(g.gems.size,0);assert.equal(g.magicCooldown,0);assert.equal(g.defeated,0);assert.equal(g.flightY,FLIGHT_Y);Object.assign(g.player,{x:0,z:BRIDGE.z+10});for(let i=0;i<40;i++)g.update(.05,{...idle(),z:-1});assert.ok(g.player.z<BRIDGE.z-7);assert.equal(g.health,5);const save=g.save();assert.ok(validateSave(save));const restored=new Game(save);assert.equal(restored.flying,true);assert.deepEqual(restored.save(),save);assert.equal(validateSave({...save,flight:{y:NaN,yaw:0,pitch:.4}}),false);});
test('one flight plane ignores height inputs, pauses and lands on nearby safe earth',()=>{const g=new Game();g.mode='playing';g.toggleFlight();for(let i=0;i<200;i++)g.update(.05,{...idle(),rise:true});assert.equal(g.flightY,FLIGHT_Y);for(let i=0;i<50;i++)g.update(.05,{...idle(),fall:true,jump:true});assert.equal(g.flightY,FLIGHT_Y);g.mode='paused';const before=g.save();g.update(.05,{...idle(),rise:true,x:1});assert.deepEqual(g.save(),before);g.mode='playing';Object.assign(g.player,{x:0,z:BRIDGE.z});g.toggleFlight();assert.equal(g.landing,true);for(let i=0;i<160;i++)g.update(.05,idle());assert.equal(g.landing,false);assert.equal(g.player.y,0);assert.equal(g.flying,false);assert.ok(g.canMove(g.player));});
test('off trail meadows provide lateral exploration across rising terrain',()=>{const g=new Game();g.mode='playing';Object.assign(g.player,{x:12,z:-18});const x=g.player.x;for(let i=0;i<60;i++)g.update(.05,{...idle(),x:1});assert.ok(g.player.x>x+10);assert.ok(groundHeight({x:120,z:-150})>groundHeight({x:0,z:12})+10);assert.ok(PATH.some(p=>groundHeight(p)>1));});

test('terrain draws only exposed finite surfaces at the shared cube scale',()=>{const chunks=groundMeshData();let triangles=0;for(const c of chunks){assert.equal(c.positions.length,c.colors.length);assert.equal(c.uvs.length,c.positions.length/3*2);assert.equal(c.positions.length%9,0);assert.ok(c.positions.every(Number.isFinite));assert.ok(c.colors.every(v=>v>=0&&v<=1));triangles+=c.positions.length/9;}assert.ok(triangles<350000);assert.ok(triangles>100000);console.log(`Terrain visible triangles: ${triangles}`);});
test('three supplied creatures use small voxels at a consistent character scale',()=>{for(let i=0;i<3;i++){const blocks=creatureBlocks(i);assert.ok(blocks.length>200);assert.ok(blocks.every(b=>b.s.every(v=>v===.115)&&b.p.every(Number.isFinite)));const height=Math.max(...blocks.map(b=>b.p[1]));assert.ok(height>1.8&&height<2.2);}});

test('guardian second phase shields damage until all three roots are destroyed',()=>{const g=new Game();const b=g.enemies[12];g.hitEnemy(b,50,'magic');assert.equal(g.bossPhase,2);assert.equal(b.hp,6);assert.equal(g.rootsActive,true);g.hitEnemy(b,3);assert.equal(b.hp,6);g.roots.forEach((r,i)=>{g.hitRoot(i,2);assert.equal(r.hp,0);});assert.equal(g.rootsActive,false);g.hitEnemy(b,6);assert.equal(b.hp,0);assert.ok(validateSave(g.save()));});
test('panda front shield reduces sword hits and its back is vulnerable',()=>{const g=new Game(),p=g.enemies[4];p.yaw=0;Object.assign(g.player,{x:p.x,z:p.z+2});g.hitEnemy(p,1);assert.ok(Math.abs(p.hp-3.7)<.001);p.hp=4;Object.assign(g.player,{x:p.x,z:p.z-2});g.hitEnemy(p,1);assert.equal(p.hp,2);assert.ok(p.guard>0);});
test('cow locks its charge direction, then stuns after rushing',()=>{const g=new Game();g.mode='playing';g.enemies.forEach(e=>{if(e.id!==1)e.hp=0;});const e=g.enemies[1];Object.assign(g.player,{x:e.x,z:e.z+6});e.cooldown=0;g.update(.05,idle());assert.equal(e.attackKind,'charge');const aim={...e.aim};Object.assign(g.player,{x:e.x+5,z:e.z+6});for(let i=0;i<22;i++)g.update(.05,idle());assert.deepEqual(e.aim,aim);for(let i=0;i<21;i++)g.update(.05,idle());assert.ok(e.stunned>0);assert.equal(g.health,5);});
test('skeleton fires a visible bolt which a sword can cancel',()=>{const g=new Game();g.mode='playing';g.enemies.forEach(e=>{if(e.id!==3)e.hp=0;});const e=g.enemies[3];Object.assign(g.player,{x:e.x,z:e.z+6});e.cooldown=0;for(let i=0;i<25;i++)g.update(.05,idle());assert.equal(g.projectiles.length,1);const bolt=g.projectiles[0];Object.assign(g.player,{x:bolt.x,z:bolt.z+1});g.update(.05,{...idle(),attackTap:true});assert.equal(g.projectiles.length,0);assert.equal(g.health,5);});
test('blue wave expands and a timed jump avoids damage',()=>{function wave(jump:boolean){const g=new Game();g.mode='playing';g.enemies.forEach(e=>e.hp=0);g.projectiles=[{x:0,z:8,y:.2,vx:0,vz:0,life:2.4,kind:'wave',radius:.2,previousRadius:0,hit:false}];for(let i=0;i<23;i++)g.update(.05,{...idle(),jumpTap:jump&&i===15});return g;}assert.equal(wave(false).health,4);assert.equal(wave(true).health,5);});
test('waterfall cave gives an optional cosmetic reward and preserves progress in saves',()=>{const g=new Game();g.mode='playing';Object.assign(g.player,CAVE.entry);g.interact();assert.equal(g.inCave,true);assert.equal(g.floor(g.player),0);g.toggleFlight();assert.equal(g.flying,false);walk(g,CAVE.treasure);g.interact();assert.equal(g.secretFound,true);assert.equal(g.gems.size,0);assert.equal(g.shrines.size,0);assert.equal(g.defeated,0);const s=g.save();assert.ok(validateSave(s));assert.deepEqual(new Game(s).save(),s);walk(g,CAVE.exit);g.interact();assert.equal(g.inCave,false);assert.equal(g.secretFound,true);assert.ok(distance(g.player,CAVE.entry)<3);assert.equal(validateSave({...s,player:undefined}),false);});
test('flight rings are optional, preserve save data and never add mandatory gems',()=>{const g=new Game();g.mode='playing';g.toggleFlight();for(const r of FLIGHT_RINGS){Object.assign(g.player,r);g.flightY=r.y-1;g.flightTargetY=r.y-1;g.update(.05,idle());}assert.equal(g.flightRings.size,3);assert.equal(g.gems.size,0);assert.equal(g.defeated,0);assert.ok(validateSave(g.save()));assert.deepEqual(new Game(g.save()).flightRings,g.flightRings);g.mode='paused';const elapsed=g.elapsed,projectiles=JSON.stringify(g.projectiles);g.update(.05,idle());assert.equal(g.elapsed,elapsed);assert.equal(JSON.stringify(g.projectiles),projectiles);});
test('wolf navigation crosses the bridge around the blocked river',()=>{const g=new Game(),start={x:BRIDGE.x-5,z:BRIDGE.z+10},end={x:BRIDGE.x-5,z:BRIDGE.z-10};const path=findRoute(start,end,p=>g.canMove(p));assert.ok(path.length>0);assert.ok(path.some(p=>Math.abs(p.x-BRIDGE.x)<5.3&&Math.abs(p.z-BRIDGE.z)<7));assert.ok(path.every(p=>g.canMove(p)));g.mode='playing';Object.assign(g.wolf,start);Object.assign(g.player,{x:BRIDGE.x-5,z:BRIDGE.z-12});for(let i=0;i<160;i++){g.update(.05,idle());assert.ok(g.canMove(g.wolf));}assert.ok(g.wolf.z<BRIDGE.z-7);});
test('eight optional clearings can all be visited without altering mission totals',()=>{const g=new Game();g.mode='playing';g.enemies.forEach(e=>e.hp=0);for(const p of SCENES){Object.assign(g.player,p);g.update(.05,idle());}assert.equal(g.visitedScenes.size,8);assert.equal(g.shrines.size,0);});

test('legacy saves without adventure fields keep their original mission progress',()=>{const g=new Game();g.gems.add(1);g.shrines.add(0);g.enemies[0].hp=0;const legacy=g.save();delete legacy.adventure;delete legacy.guardian;assert.ok(validateSave(legacy));const restored=new Game(legacy);assert.equal(restored.gems.size,1);assert.equal(restored.shrines.size,1);assert.equal(restored.defeated,1);assert.equal(restored.secretFound,false);assert.equal(restored.flightRings.size,0);assert.ok(restored.canMove(restored.wolf));});

test('wolf can plan a catch-up route across the whole forest after a long flight',()=>{const g=new Game();const path=findRoute(g.wolf,{x:CHEST.x,z:CHEST.z+3},p=>g.canMove(p));assert.ok(path.length>200);assert.ok(path.every(p=>g.canMove(p)));assert.ok(distance(path.at(-1)!,{x:CHEST.x,z:CHEST.z+3})<2);assert.ok(path.some(p=>Math.abs(p.z-BRIDGE.z)<7&&Math.abs(p.x-BRIDGE.x)<5.3));});

test('400 by 550 metre valley retains six accessible themed glades',()=>{assert.equal((WORLD_BOUNDS.maxX-WORLD_BOUNDS.minX)*(WORLD_BOUNDS.maxZ-WORLD_BOUNDS.minZ),400*550);const g=new Game();for(const p of NEW_GLADES){assert.ok(g.canMove(p));assert.ok(Math.abs(p.x)>70);assert.ok(findRoute({x:0,z:12},p,q=>g.canMove(q)).length>0);}assert.ok(gladeBlocks().length>100);});
test('seven imported animal types have ten ground copies and at least twenty air copies',()=>{const g=new Game(),ground=g.crowd.filter(e=>!e.air),air=g.crowd.filter(e=>e.air);assert.equal(ground.length+g.enemies.length,GROUND_TOTAL);assert.ok(GROUND_TOTAL>=Math.ceil(13*4.5));assert.equal(air.length,AIR_TOTAL);assert.equal(AIR_TOTAL,GROUND_TOTAL*6);for(let i=0;i<ANIMAL_KINDS.length;i++){assert.equal(ground.filter(e=>e.kind===i).length,10);assert.ok(air.filter(e=>e.kind===i).length>=20);const b=creatureBlocks(i);assert.ok(b.length>150);assert.ok(b.every(b=>b.s.every(n=>n===.115)));}assert.equal(g.enemies.length,13);assert.equal(g.ready,false);});
test('roaming animals move across terrain and remain inside the bounded map',()=>{const g=new Game();g.mode='playing';g.player={...g.player,x:0,z:12};const from=g.crowd.map(e=>({x:e.x,z:e.z}));for(let i=0;i<600;i++)updateCrowd(g,.05);assert.ok(g.crowd.filter((e,i)=>distance(e,from[i])>5).length>500);for(const e of g.crowd){assert.ok(e.x>=WORLD_BOUNDS.minX&&e.x<=WORLD_BOUNDS.maxX&&e.z>=WORLD_BOUNDS.minZ&&e.z<=WORLD_BOUNDS.maxZ);if(!e.air)assert.ok(g.canMove(e));}assert.equal(g.health,5);assert.equal(g.defeated,0);});
test('crowd separation follows live positions across cell seams, map edges and removals',()=>{
 for(const level of ['forest','desert'] as const){
  const g=new Game(undefined,level);g.mode='playing';
  for(const e of g.crowd)e.hp=0;
  const flock=g.crowd.filter(e=>e.air).slice(0,5);
  const {minX,maxX,minZ,maxZ}=g.bounds;
  for(const [x,z] of [[0,0],[minX+2,minZ+2],[maxX-2,maxZ-2]]){
   const offsets=[[-.01,.14],[.25,-.2],[-.35,-.3],[.03,.22],[.42,.5]];
   for(const [i,e] of flock.entries())Object.assign(e,{
    x:x+offsets[i][0],z:z+offsets[i][1],hp:2,kind:0,school:0,goal:{x:x+8,z:z+3}
   });
   // A stationary ground animal shares the cell but must not steer the flock.
   Object.assign(g.crowd[0],{x,z,hp:2,stun:1});
   for(let tick=0;tick<3;tick++){
    if(tick===1)flock[1].hp=0;
    const expected=flock.filter(e=>e.hp>0).map(e=>({...e}));
    // Independent all-pairs reference. Keep the ordering from the start
    // of this tick even when earlier animals cross into another cell.
    const order=[...expected].sort((a,b)=>Math.floor(a.x/3)-Math.floor(b.x/3)||Math.floor(a.z/3)-Math.floor(b.z/3));
    for(const e of expected){
     let dx=0,dz=0;
     for(const other of order){
      const d=distance(e,other);
      if(d<=.01||d>=2.8)continue;
      const weight=(2.8-d)/2.8;
      dx+=(e.x-other.x)/d*weight;dz+=(e.z-other.z)/d*weight;
     }
     const length=distance(e,e.goal),fromX=e.x,fromZ=e.z;
     const heading=Math.atan2((e.goal.x-e.x)/length+dx*.85,(e.goal.z-e.z)/length+dz*.85);
     e.x+=Math.sin(heading)*(.05*2.3);e.z+=Math.cos(heading)*(.05*2.3);
     e.yaw=Math.atan2(e.x-fromX,e.z-fromZ);
    }
    updateCrowd(g,.05);
    for(const e of expected){
     const actual=g.crowd[e.id];
     assert.deepEqual([actual.x,actual.z,actual.yaw],[e.x,e.z,e.yaw]);
    }
   }
  }
 }
});
test('sword balls hit air foes, optional defeats save and do not alter story progress',()=>{const g=new Game();g.mode='playing';g.flying=true;g.flightY=FLIGHT_Y;g.player.y=FLIGHT_Y;g.crowd.forEach(e=>e.hp=0);const e=g.crowd.find(e=>e.air)!;e.hp=2;e.x=0;e.z=2;e.goal={x:0,z:2};for(let j=0;j<2;j++){shootBall(g);for(let i=0;i<10;i++)updateCrowd(g,.05);}assert.equal(e.hp,0);assert.equal(g.defeated,0);const save=g.save();assert.ok(validateSave(save));assert.equal(new Game(save).crowd[e.id].hp,0);assert.equal(validateSave({...save,roamDead:[568]}),false);assert.ok(g.swordBalls.length<=16);});
test('air attacks can hurt only flying Vicky, with grace between hits',()=>{const g=new Game();g.mode='playing';g.flying=true;g.player.y=FLIGHT_Y;g.damage();assert.equal(g.health,5);g.damage(true);assert.equal(g.health,4);g.damage(true);assert.equal(g.health,4);g.flying=false;g.invulnerable=0;g.damage(true);assert.equal(g.health,4);});
test('minute-long cinematic waits for Play and never advances mission state',()=>{const g=new Game();g.beginIntro();const saved=g.save();g.playIntro();assert.equal(g.mode,'intro');for(let i=0;i<1200;i++)g.update(.05,idle());assert.ok(g.introTime>59.9);g.update(.1,idle());assert.equal(g.introTime,INTRO_SECONDS);assert.equal(INTRO_SECONDS,60);assert.deepEqual(g.save(),saved);g.playIntro();assert.equal(g.mode,'playing');assert.equal(g.elapsed,0);});
test('continuous mountain ridges enclose all edges and corners above flight',()=>{const b=WORLD_BOUNDS;for(let z=b.minZ;z<=b.maxZ;z+=3)for(const x of [b.minX-RIDGE_DISTANCE,b.maxX+RIDGE_DISTANCE])assert.ok(mountainHeight(x,z)>FLIGHT_Y+20);for(let x=b.minX-RIDGE_DISTANCE;x<=b.maxX+RIDGE_DISTANCE;x+=3)for(const z of [b.minZ-RIDGE_DISTANCE,b.maxZ+RIDGE_DISTANCE])assert.ok(mountainHeight(x,z)>FLIGHT_Y+20);for(const x of [b.minX,b.maxX])for(const z of [b.minZ,b.maxZ])assert.ok(Math.abs(mountainHeight(x,z)-groundHeight({x,z}))<.2);const m=mountainMeshData();assert.equal(m.positions.length,m.colors.length);assert.ok(m.positions.every(Number.isFinite));assert.ok(m.colors.every(n=>Number.isFinite(n)&&n>=0&&n<=1));assert.ok(m.positions.length/9<60000);});
test('waterfall cliff blocks walking but preserves the secret doorway',()=>{const g=new Game();assert.equal(g.canMove(forestPoint({x:17,z:-52})),false);assert.equal(g.canMove(CAVE.entry),true);g.mode='playing';Object.assign(g.player,CAVE.entry);g.update(.05,{...idle(),interact:true});assert.equal(g.inCave,true);});
test('weather includes morning/day/evening and clear/overcast with gradual light changes',()=>{const samples=Array.from({length:360},(_,t)=>weatherAt(t));assert.equal(new Set(samples.map(w=>w.label)).size,3);assert.ok(samples.some(w=>w.overcast>.95));assert.ok(samples.some(w=>w.overcast<.05));for(let i=1;i<samples.length;i++)assert.ok(Math.abs(samples[i].intensity-samples[i-1].intensity)<.06);});
test('wolf settles while Vicky swings and no longer changes follow side with her sword',()=>{const g=new Game();g.mode='playing';g.enemies.forEach(e=>e.hp=0);for(let i=0;i<160;i++)g.update(.05,idle());const p={...g.wolf};for(let i=0;i<100;i++){g.player.yaw=i%2?0:Math.PI;g.update(.05,{...idle(),attack:true});}assert.ok(distance(p,g.wolf)<.05);});
test('legacy flight height migrates to the common combat plane and cave saves spawn valid ground animals',()=>{const g=new Game();let s=g.save();s.flight={y:24,yaw:.5,pitch:.6};const restored=new Game(s);assert.equal(restored.flightY,FLIGHT_Y);s={...g.save(),player:{...CAVE.spawn},adventure:{cave:true,secret:false,rings:[],scenes:[],encounters:[]}};const cave=new Game(s);assert.equal(cave.inCave,true);cave.inCave=false;assert.ok(cave.crowd.filter(e=>!e.air).every(e=>cave.canMove(e)));});

// Upgrade 1.6: use the same control path as a tap or a held mobile sword.
test('a short sword tap strikes once; a hold automatically charges stronger attacks',()=>{
 const g=new Game();g.mode='playing';g.enemies.forEach(e=>e.hp=0);g.crowd.forEach(e=>e.hp=0);
 g.update(.05,{...idle(),attackTap:true});assert.equal(g.swingId,1);assert.equal(g.attackPower,1);
 for(let i=0;i<35;i++)g.update(.05,idle());assert.equal(g.swingId,1);assert.equal(g.swordCharge,0);
 for(let i=0;i<23;i++)g.update(.05,{...idle(),attack:true});assert.equal(g.swingId,3);assert.equal(g.attackPower,3);
 const swings=g.swingId;g.update(.05,idle());for(let i=0;i<30;i++)g.update(.05,idle());assert.equal(g.swingId,swings);
});
test('pause, pointer cancellation and changing flight mode discard a pending golden charge',()=>{
 for(const cancel of ['pause','pointer','flight']){const g=new Game();g.mode='playing';for(let i=0;i<15;i++)g.update(.05,{...idle(),attack:true});assert.ok(g.swordCharge>.6);
 if(cancel==='pause'){g.mode='paused';g.update(.05,{...idle(),attack:true});g.mode='playing';}else if(cancel==='pointer')g.update(.05,{...idle(),attackCancel:true});else g.toggleFlight();
 assert.equal(g.swordCharge,0);assert.equal(g.swordBuffer,0);const before=g.swingId;for(let i=0;i<30;i++)g.update(.05,idle());assert.equal(g.swingId,before);}
});
test('golden sword breaks panda guard but never bypasses the guardian roots',()=>{
 const g=new Game();g.mode='playing';g.enemies.forEach(e=>{if(e.id!==4)e.hp=0;});g.crowd.forEach(e=>e.hp=0);const p=g.enemies[4];Object.assign(g.player,{x:p.x,z:p.z+2});p.yaw=0;
 for(let i=0;i<24;i++)g.update(.05,{...idle(),attack:true});assert.ok(p.hp<=1);assert.ok(g.attackPower>1);
 const b=g.enemies[12];b.hp=6;g.bossPhase=2;g.roots.forEach(r=>r.hp=2);g.hitEnemy(b,99,'charged');assert.equal(b.hp,6);
});
test('charged air shot aims at the nearest flying animal and releases it in one hit',()=>{
 const g=new Game();g.mode='playing';g.flying=true;g.flightY=FLIGHT_Y;g.player.y=FLIGHT_Y;g.crowd.forEach(e=>e.hp=0);const e=g.crowd.find(e=>e.air)!;Object.assign(e,{hp:2,x:3,z:18,goal:{x:3,z:18},cooldown:50});shootBall(g,3);
 for(let i=0;i<12;i++)updateCrowd(g,.05);assert.equal(e.hp,0);assert.ok(e.freed>4);assert.equal(g.heroReaction,'joy');assert.equal(g.defeated,0);assert.equal(g.flightY,FLIGHT_Y);
 const saved=g.save();assert.equal(new Game(saved).crowd[e.id].hp,0);assert.equal(new Game(saved).crowd[e.id].freed,0);
});
function isolatedAnimal(kind:number,air=false){const g=new Game();g.mode='playing';g.enemies.forEach(e=>e.hp=0);g.crowd.forEach(e=>e.hp=0);Object.assign(g.player,{x:70,z:0,y:air?FLIGHT_Y:0});g.flying=air;g.flightY=air?FLIGHT_Y:0;const e=g.crowd.find(e=>e.kind===kind&&e.air===air)!;Object.assign(e,{x:70,z:-2,hp:2,cooldown:0,goal:{x:70,z:-2},yaw:0});return {g,e};}
test('roaming cow warns, locks its direction, rushes and rests; a sidestep avoids it',()=>{
 const {g,e}=isolatedAnimal(0);updateCrowd(g,.05);assert.ok(e.windup>=1.4);const aim={...e.aim};Object.assign(g.player,{x:75,z:0});for(let i=0;i<31;i++)updateCrowd(g,.05);assert.deepEqual(e.aim,aim);assert.ok(e.rush>0);for(let i=0;i<20;i++)updateCrowd(g,.05);assert.ok(e.stun>0);assert.equal(g.health,5);
});
test('cat circles and bunny hops with a distinct pace; panda protects its front',()=>{
 const cat=isolatedAnimal(6),bunny=isolatedAnimal(5);cat.e.cooldown=20;bunny.e.cooldown=20;
 for(let i=0;i<12;i++){cat.g.elapsed+=.05;bunny.g.elapsed+=.05;updateCrowd(cat.g,.05);updateCrowd(bunny.g,.05);}assert.ok(Math.abs(cat.e.x-70)>.3);assert.ok(distance(cat.e,bunny.e)>.3);
 const {g,e}=isolatedAnimal(1);g.update(.05,{...idle(),attackTap:true});assert.ok(Math.abs(e.hp-1.65)<.001);assert.ok(e.guard>0);
});
test('only one ground crowd attack warning is active; other layers and sanctuaries stay safe',()=>{
 const {g,e}=isolatedAnimal(0);const herd=g.crowd.filter(a=>!a.air).slice(0,12);herd.forEach((a,i)=>Object.assign(a,{hp:2,x:e.x+(i%3)*.1,z:e.z+Math.floor(i/3)*.1,cooldown:0}));updateCrowd(g,.05);assert.equal(herd.filter(a=>a.windup>0).length,1);g.flying=true;g.flightY=FLIGHT_Y;updateCrowd(g,.05);assert.equal(herd.filter(a=>a.windup>0).length,0);
 g.flying=false;Object.assign(g.player,SHRINES[0]);herd.forEach(a=>Object.assign(a,{x:g.player.x,z:g.player.z,cooldown:0}));updateCrowd(g,.05);assert.equal(herd.filter(a=>a.windup>0).length,0);assert.equal(g.health,5);
});
test('blue animal fires a slow visible shot, and sheep creates an avoidable wave',()=>{
 for(const kind of [2,4]){const {g,e}=isolatedAnimal(kind);for(let i=0;i<34;i++)updateCrowd(g,.05);assert.equal(g.crowdAttacks.length,1);assert.equal(g.crowdAttacks[0].kind,kind===2?'bolt':'wave');assert.equal(g.health,5);assert.equal(e.windup,0);g.toggleFlight();assert.equal(g.crowdAttacks.length,0);}
});
test('landing creates a small dust puff and a brief happy wolf reaction',()=>{
 const g=new Game();g.mode='playing';g.toggleFlight();for(let i=0;i<70;i++)g.update(.05,idle());g.toggleFlight();for(let i=0;i<100&&g.landing;i++)g.update(.05,idle());assert.equal(g.landing,false);assert.equal(g.player.y,0);assert.ok(g.particles.some(p=>p.color==='#ead8a9'));assert.equal(g.wolfMood,'happy');assert.equal(g.heroReaction,'joy');
});

// Upgrade 1.8: optional story moments never gate mission progress or movement.
test('wolf reveals the passage once, leaves movement live and saves the discovery',()=>{const g=new Game();g.mode='playing';g.enemies.forEach(e=>e.hp=0);Object.assign(g.player,{x:CAVE.entry.x,z:CAVE.entry.z+4});Object.assign(g.wolf,{x:CAVE.entry.x-2,z:CAVE.entry.z+3});g.update(.05,idle());assert.equal(g.passageOpen,true);assert.ok(g.passageReveal>5);assert.match(g.message,/tajný průchod/);const event=g.eventId;revealPassage(g);assert.equal(g.eventId,event);const before={...g.player};for(let i=0;i<10;i++)g.update(.05,{...idle(),x:-1});assert.ok(distance(before,g.player)>1);const restored=new Game(g.save());assert.equal(restored.passageOpen,true);assert.equal(restored.passageReveal,0);});
test('awakening each shrine lights its own nature and does not replay on load',()=>{const g=new Game();g.enemies.forEach(e=>e.hp=0);for(let i=0;i<3;i++){Object.assign(g.player,SHRINES[i]);assert.equal(bloomStrength(g,SHRINES[i]),0);g.interact();assert.equal(g.shrinePulse[i],8);assert.ok(bloomStrength(g,SHRINES[i])>.99);}const restored=new Game(g.save());assert.deepEqual(restored.shrinePulse,[0,0,0]);assert.ok(bloomStrength(restored,SHRINES[1])>.3);g.mode='paused';const before=[...g.shrinePulse];g.update(.05,idle());assert.deepEqual(g.shrinePulse,before);});
test('Auri lands before the finale after three lights with no compulsory wait',()=>{const g=new Game();g.mode='playing';g.shrines=new Set([0,1,2]);Object.assign(g.player,forestPoint({x:0,z:-266}));g.update(.05,idle());assert.equal(g.auriMet,true);assert.ok(g.auriLanding);assert.ok(g.canMove(g.auriLanding));assert.ok(momentSanctuary(g));assert.equal(g.defeated,0);assert.equal(g.gems.size,0);const before={...g.player};for(let i=0;i<10;i++)g.update(.05,{...idle(),x:-1});assert.ok(distance(before,g.player)>1);assert.equal(g.mode,'playing');const saved=g.save();const restored=new Game(saved);assert.equal(restored.auriMet,true);assert.equal(restored.auriLanding,null);g.mode='paused';const age=g.auriLanding!.age;g.update(.05,idle());assert.equal(g.auriLanding!.age,age);g.mode='playing';updateMoments(g,8);assert.equal(g.auriLanding,null);updateMoments(g,.05);assert.equal(g.auriLanding,null);});
test('flight and unfinished shrines do not trigger the grounded Auri visit',()=>{const g=new Game();g.mode='playing';Object.assign(g.player,forestPoint({x:0,z:-266}));updateMoments(g,.05);assert.equal(g.auriMet,false);g.shrines=new Set([0,1,2]);g.flying=true;updateMoments(g,.05);assert.equal(g.auriMet,false);});
test('legacy saves migrate optional moments and reject corrupt moment fields',()=>{const g=new Game(),save=g.save();delete save.moments;assert.ok(validateSave(save));assert.equal(new Game(save).passageOpen,false);save.adventure!.secret=true;assert.equal(new Game(save).passageOpen,true);assert.equal(validateSave({...save,moments:{passage:'yes',auri:false}}),false);});
test('all seven sculpted species have a full side silhouette at the existing cube scale',()=>{for(let k=0;k<7;k++){const b=creatureBlocks(k),width=Math.max(...b.map(v=>v.p[0]))-Math.min(...b.map(v=>v.p[0])),depth=Math.max(...b.map(v=>v.p[2]))-Math.min(...b.map(v=>v.p[2]));assert.ok(width>.7);assert.ok(depth>.7);assert.ok(b.every(v=>v.s.every(n=>n===.115)));assert.ok(happyCreatureBlocks(k).some(v=>v.c==='#ed91b5'));}});
test('voxel animal geometry removes shared faces without deleting exterior faces',()=>{const blocks=[{p:[0,.0575,0] as [number,number,number],s:[.115,.115,.115] as [number,number,number],c:'#ffffff'},{p:[.115,.0575,0] as [number,number,number],s:[.115,.115,.115] as [number,number,number],c:'#ffffff'}];const mesh=voxelGeometry(blocks);assert.equal(mesh.getAttribute('position').count,60);mesh.dispose();for(let k=0;k<7;k++){const b=creatureBlocks(k),geo=voxelGeometry(b);assert.ok(geo.getAttribute('position').count<b.length*36*.4);assert.ok(geo.getAttribute('position').count>1000);geo.dispose();}});
test('curse fragments come from the animal volume and the happy animal stays visible',()=>{const g=new Game();g.mode='playing';const e=g.crowd.find(e=>!e.air&&e.kind===0)!;Object.assign(g.player,{x:e.x,z:e.z+1.7});g.enemies.forEach(e=>e.hp=0);g.crowd.forEach(other=>{if(other!==e)other.hp=0;});g.update(.05,{...idle(),attack:true});for(let i=0;i<24;i++)g.update(.05,{...idle(),attack:true});assert.equal(e.hp,0);assert.ok(e.freed>4);const shell=g.particles.filter(p=>p.color==='#b897df'||p.color==='#755795');assert.ok(shell.length>=20);assert.ok(new Set(shell.map(p=>p.y.toFixed(2))).size>3);assert.equal(g.defeated,13);});

test('nearby roaming combat hides the pet prompt until the animal is freed',()=>{const g=new Game();g.mode='playing';g.enemies.forEach(e=>e.hp=0);g.crowd.forEach(e=>e.hp=0);Object.assign(g.player,{x:0,z:12});Object.assign(g.wolf,{x:-1,z:12});const e=g.crowd[0];Object.assign(e,{x:0,z:14,hp:2});assert.equal(g.nearbyAction,'');g.interact();assert.equal(g.petTime,0);e.hp=0;assert.equal(g.nearbyAction,'Pohladit vlka');g.interact();assert.ok(g.petTime>0);});

// 1.9: help must respect traversable routes, combat, pauses and existing saves.
import {guideTarget,updateGuidance} from './guidance.ts';
import {guardianCue} from './guardian.ts';
import {heroPose} from './heroMotion.ts';
import {vistaBlocks} from './vistas.ts';
function quietGame(){const g=new Game();g.mode='playing';g.enemies.forEach(e=>e.hp=0);g.crowd.forEach(e=>e.hp=0);g.passageOpen=true;g.messageUntil=-1;return g;}
test('a hesitant child gets a bounded walkable paw route and one hint, without changing objectives',()=>{const g=quietGame();for(let i=0;i<270;i++)g.update(.05,idle());assert.ok(g.guide.until>g.elapsed);assert.ok(g.guide.path.length);assert.ok(g.guide.path.every(p=>g.canMove(p)));assert.equal(g.voiceHintId,1);assert.equal(g.gems.size,0);const initial={...g.player};for(let i=0;i<15;i++)g.update(.05,{...idle(),x:1});assert.ok(distance(initial,g.player)>1);for(let i=0;i<100;i++)g.update(.05,idle());assert.equal(g.voiceHintId,1);});
test('help routes across the real bridge rather than pointing across unwalkable river',()=>{const g=quietGame();g.gems=new Set([0,1,2,3,4]);g.shrines.add(0);Object.assign(g.player,{x:32,z:-142});g.guide.idle=13;g.elapsed=100;updateGuidance(g,.05);assert.ok(g.guide.path.length);assert.ok(g.guide.path.every(p=>g.canMove(p)));assert.ok(g.guide.path.some(p=>Math.abs(p.z-BRIDGE.z)<7&&Math.abs(p.x-BRIDGE.x)<5.3));});
test('a locked shrine points to its living guard instead of asking the child to activate it',()=>{const g=quietGame();Object.assign(g.player,{x:SHRINES[0].x,z:SHRINES[0].z+10});g.gems=new Set([0,1,2,3]);g.enemies[2].hp=3;const target=guideTarget(g);assert.ok(distance(target,g.enemies[2])<.1);assert.notEqual(target.label,'Probuď svatyni');});
test('combat dismisses paws, pauses freeze hint timers and old saves need no new fields',()=>{const g=quietGame();g.guide.until=100;g.guide.path=[{x:0,z:8}];g.crowd[0].hp=2;Object.assign(g.crowd[0],{x:0,z:14});updateGuidance(g,.05);assert.equal(g.guide.until,0);assert.equal(g.guide.path.length,0);g.mode='paused';g.guide.cooldown=19;g.update(.05,idle());assert.equal(g.guide.cooldown,19);const save=g.save();assert.ok(validateSave(save));assert.deepEqual(new Game(save).save(),save);});
test('flying hints ask for landing and never put ground paws in the air',()=>{const g=quietGame();g.flying=true;g.flightY=FLIGHT_Y;g.guide.idle=13;updateGuidance(g,.05);assert.match(g.voiceHint,/Přistaň/);assert.equal(g.guide.path.length,0);});
test('hero celebrates gems and raises her hand at a shrine while movement stays instant',()=>{const g=quietGame();Object.assign(g.player,GEMS[0]);g.update(.05,idle());assert.equal(g.heroGesture,'gem');Object.assign(g.player,SHRINES[0]);g.interact();assert.equal(g.heroGesture,'shrine');g.heroGestureTime=1.2;assert.ok(heroPose(g).salute>.9);g.update(.05,{...idle(),x:1});assert.ok(g.velocity.x>0);assert.equal(heroPose(g).salute,0);g.mode='paused';const remaining=g.heroGestureTime;g.update(.05,idle());assert.equal(g.heroGestureTime,remaining);});
test('guardian telegraphs, recovers in a visible opening, and stays shielded until roots break',()=>{const g=quietGame(),b=g.enemies[12];b.hp=12;Object.assign(g.player,{x:0,z:b.z+2});b.cooldown=0;g.update(.05,idle());assert.equal(guardianCue(g).kind,'dodge');Object.assign(g.player,{x:8,z:b.z});for(let i=0;i<24;i++)g.update(.05,idle());assert.equal(guardianCue(g).kind,'hit');const hp=b.hp;g.hitEnemy(b,1);assert.ok(b.hp<hp);g.hitEnemy(b,20);assert.equal(guardianCue(g).kind,'roots');assert.equal(b.hp,6);g.hitEnemy(b,20);assert.equal(b.hp,6);g.roots.forEach((_,i)=>g.hitRoot(i,2));assert.equal(guardianCue(g).kind,'hit');assert.ok(b.stunned>=2.8);assert.equal(b.windup,0);});
test('victory blooms spread only after earned victory and remain frozen in completed save',()=>{const g=quietGame();assert.equal(g.finaleBloom,0);g.gems=new Set(GEMS.map((_,i)=>i));g.shrines=new Set([0,1,2]);Object.assign(g.player,CHEST);g.interact();assert.equal(g.mode,'won');const save=g.save();for(let i=0;i<70;i++)g.update(.05,idle());assert.equal(g.finaleBloom,1);assert.deepEqual(g.save(),save);});
test('three authored vistas are bounded and keep shrine interaction centers clear',()=>{for(let i=0;i<3;i++){const blocks=vistaBlocks(i);assert.ok(blocks.length>90&&blocks.length<1000);for(const b of blocks){assert.ok(b.p.every(Number.isFinite));assert.ok(b.s.every(n=>n>0));assert.ok(b.p[0]>WORLD_BOUNDS.minX&&b.p[0]<WORLD_BOUNDS.maxX);assert.ok(b.p[2]>WORLD_BOUNDS.minZ&&b.p[2]<WORLD_BOUNDS.maxZ);if(i>0)assert.ok(SHRINES.every(s=>distance({x:b.p[0],z:b.p[2]},s)>=3.8));}}});

import {CreativeBuild,BUILD_LOT,BUILD_SAVE,validateBuild,meadowSanctuary,supportedCells} from './building.ts';
import {CREATIVE_MEADOW} from './map.ts';
import {waterfallRocks} from './landscapeDetails.ts';
import {animalBodyMotion,animalMaterial} from './animalMotion.ts';
test('creative cubes snap to a bounded lattice, require support and reject overwrites',()=>{const b=new CreativeBuild();assert.equal(b.place({x:0,y:1,z:0,kind:0}),false);assert.equal(b.place({x:0,y:0,z:0,kind:1}),true);assert.equal(b.place({x:0,y:0,z:0,kind:2}),false);assert.equal(b.place({x:0,y:1,z:0,kind:3}),true);assert.equal(b.place({x:1,y:1,z:0,kind:4}),true);for(const c of [{x:-1,y:0,z:0,kind:1},{x:18,y:0,z:0,kind:1},{x:0,y:8,z:0,kind:1},{x:0,y:0,z:0,kind:9},{x:.1,y:0,z:0,kind:1}])assert.equal(b.place(c),false);assert.equal(b.cells.length,3);});
test('removing a support returns disconnected cubes and undo restores the whole structure',()=>{const b=new CreativeBuild();for(let y=0;y<3;y++)b.place({x:2,y,z:2,kind:2});b.place({x:3,y:2,z:2,kind:3});b.remove({x:2,y:0,z:2,kind:2});assert.equal(b.cells.length,0);b.undo();assert.equal(b.cells.length,4);assert.ok(validateBuild(b.save()));b.undo();assert.equal(b.cells.length,3);});
test('creative save roundtrip is independent of story reset and malformed saves cannot create huge meshes',()=>{const b=new CreativeBuild();b.place({x:5,y:0,z:6,kind:4});const g=new Game();g.build=b;g.gems.add(0);const restored=new CreativeBuild(JSON.parse(JSON.stringify(b.save())));assert.deepEqual(restored.save(),b.save());assert.notEqual(BUILD_SAVE,'vicky-forest-save-v1');assert.equal(new Game().build.cells.length,0);assert.equal(b.cells.length,1);for(const data of [null,{version:1,cells:[{x:2,y:3,z:2,kind:0}]},{version:1,cells:[b.cells[0],b.cells[0]]},{version:1,cells:new Array(BUILD_LOT.limit+1).fill(b.cells[0])},{version:2,cells:[]},{version:1,cells:[{x:0,y:NaN,z:0,kind:0}]}]){assert.equal(validateBuild(data),false);assert.equal(new CreativeBuild(data).cells.length,0);}});
test('creative limit stops growth without losing an existing house or undo',()=>{const b=new CreativeBuild();for(let y=0;y<Math.ceil(BUILD_LOT.limit/324);y++)for(let x=0;x<18;x++)for(let z=0;z<18;z++)b.place({x,y,z,kind:1});assert.equal(b.cells.length,BUILD_LOT.limit);assert.ok(validateBuild(b.save()));assert.equal(b.place({x:0,y:7,z:0,kind:1}),false);assert.ok(b.history.length<=50);b.undo();assert.equal(b.cells.length,BUILD_LOT.limit-1);});
test('building freezes the adventure and returns Vicky to a free position with progress intact',()=>{const g=new Game();g.mode='playing';Object.assign(g.player,CREATIVE_MEADOW);g.gems.add(0);const before=g.save();assert.ok(g.enterBuild());const frozen=g.save(),health=g.health;for(let i=0;i<100;i++)g.update(.05,{...idle(),attack:true,x:1,jump:true});g.damage();assert.equal(g.mode,'building');assert.deepEqual(g.save(),frozen);assert.equal(g.health,health);g.build.place({x:9,y:0,z:9,kind:1});g.leaveBuild();assert.equal(g.mode,'playing');assert.ok(g.canMove(g.player));assert.equal(g.gems.size,1);assert.equal(g.elapsed,before.elapsed);assert.ok(distance(g.player,CREATIVE_MEADOW)<3);});
test('meadow is reachable, flat, protected and never required to finish the story',()=>{const g=new Game();g.mode='playing';assert.ok(findRoute(g.player,CREATIVE_MEADOW.gate,p=>g.canMove(p)).length);for(let x=-37;x<-19;x++)for(let z=-2;z<16;z++){assert.equal(groundHeight({x,z}),0);assert.ok(g.canMove({x,z}));}Object.assign(g.player,CREATIVE_MEADOW.gate);assert.equal(g.enterBuild(),true);g.leaveBuild();Object.assign(g.player,{x:0,z:-80});assert.equal(g.enterBuild(),false);assert.equal(g.gems.size,0);assert.equal(g.ready,false);assert.ok(g.crowd.filter(e=>!e.air).every(e=>!meadowSanctuary(e)));Object.assign(g.player,CREATIVE_MEADOW);g.damage();assert.equal(g.health,5);});
test('menu building restores menu camera and never writes a meadow position into the adventure',()=>{const g=new Game(),before=g.save();assert.ok(g.enterBuild());assert.deepEqual(g.save(),before);g.leaveBuild();assert.equal(g.mode,'menu');assert.deepEqual(g.save(),before);});
test('flight chooses an empty column rather than landing through a creative roof',()=>{const g=new Game();g.mode='playing';g.build.place({x:9,y:0,z:9,kind:1});g.build.place({x:9,y:1,z:9,kind:1});g.build.place({x:10,y:1,z:9,kind:1});Object.assign(g.player,{x:-26.5,z:7.5});g.toggleFlight();assert.equal(g.canLand,false);g.toggleFlight();assert.ok(g.landingGoal);assert.equal(g.build.blocksColumn(g.landingGoal!),false);});
test('new cliffs and cascades keep finite geometry and the cave mouth clear at ground height',()=>{const b=waterfallRocks();assert.ok(b.length>700&&b.length<2000);for(const c of b){assert.ok(c.p.every(Number.isFinite));assert.ok(c.s.every(n=>n>0));if(c.p[1]<3&&Math.abs(c.p[0]-17)<2.5)assert.ok(c.p[2]<-46||c.p[2]>-42);}const g=new Game();assert.ok(g.canMove(CAVE.entry));});
test('species gait and shared nearby joints are finite in walking, warning, hit and happy poses',()=>{for(let kind=0;kind<7;kind++){for(let i=0;i<30;i++){const m=animalBodyMotion(kind,i*.3,.7,.2,0,false);assert.ok(Object.values(m).every(Number.isFinite));assert.ok(m.hop<.4);}const a=animalMaterial(kind,true),b=animalMaterial(kind,false);assert.notEqual(a.material.customProgramCacheKey(),b.material.customProgramCacheKey());a.material.dispose();b.material.dispose();}assert.notDeepEqual(animalBodyMotion(1,1,1,0,0,false),animalBodyMotion(5,1,1,0,0,false));});

test('opening the meadow through gameplay stops the frame, and construction cannot trap the wolf',()=>{const g=new Game();g.mode='playing';Object.assign(g.player,{x:-28,z:8});Object.assign(g.wolf,{x:-28.5,z:5.5});g.update(.05,{...idle(),interact:true});assert.equal(g.mode,'building');assert.equal(g.gems.size,0);g.build.place({x:8,y:0,z:7,kind:1});g.leaveBuild();assert.ok(g.canMove(g.player));assert.ok(g.canMove(g.wolf));assert.equal(g.mode,'playing');const before=g.save();g.ensureBuildExit();assert.deepEqual(g.save(),before);});

import {introCameraAt,introHeroAt,introCastIndex,INTRO_CAST,introCaption} from './cinematic.ts';
import {DEFAULT_PREFERENCES,FOREST_LEVEL} from './levelConfig.ts';
import {HOUSE_BLUEPRINT} from './building.ts';
import {MUSIC_STEP_SECONDS,scoreStep} from './soundtrack.ts';
test('cinematic stays above terrain, tours actual map and presents every cast member',()=>{const cast=new Set<number>();for(let t=0;t<=60;t+=.1){const c=introCameraAt(t),h=introHeroAt(t);assert.ok([...c.position,...c.look,...h.position,h.yaw].every(Number.isFinite));assert.ok(c.position[1]>=groundHeight({x:c.position[0],z:c.position[2]})+5-.001);assert.ok(c.position[0]>WORLD_BOUNDS.minX&&c.position[0]<WORLD_BOUNDS.maxX);assert.ok(c.position[2]>WORLD_BOUNDS.minZ&&c.position[2]<WORLD_BOUNDS.maxZ);const i=introCastIndex(t);if(i>=0)cast.add(i);assert.ok(introCaption(t).title.length>3);}assert.equal(cast.size,INTRO_CAST.length);assert.equal(introCastIndex(43),-1);assert.equal(introCastIndex(60),-1);assert.equal(introHeroAt(60).flying,false);assert.equal(introCameraAt(-10).position[2],introCameraAt(0).position[2]);});
test('intro clamps a hidden-tab-sized delta and skipping cannot change progress',()=>{const g=new Game();g.beginIntro();const save=g.save();g.update(400,idle());assert.equal(g.introTime,.1);g.introTime=INTRO_SECONDS;g.playIntro();assert.equal(g.mode,'playing');assert.deepEqual(g.save(),save);});
test('fresh preferences request music, effects and high graphics, with unchanged mission totals',()=>{assert.equal(DEFAULT_PREFERENCES.sound,true);assert.equal(DEFAULT_PREFERENCES.music,true);assert.equal(DEFAULT_PREFERENCES.quality,'high');assert.equal(FOREST_LEVEL.objectives.diamonds,GEMS.length);assert.equal(FOREST_LEVEL.objectives.shrines,SHRINES.length);});
test('original adventure score has distinct percussion, bass, harmony and bounded playable notes',()=>{const voices=new Set<string>();let energetic=0,quiet=0;for(let i=0;i<256;i++){const s=scoreStep(i,true),q=scoreStep(i,false);energetic+=s.notes.length;quiet+=q.notes.length;for(const n of s.notes){voices.add(n.voice);assert.ok(n.midi>=40&&n.midi<108);assert.ok(n.gain>0&&n.gain<=.1);assert.ok(n.length>0&&n.length<2);}if(i%16===0)assert.equal(s.kick,true);}assert.equal(voices.size,4);assert.ok(energetic>quiet);assert.ok(MUSIC_STEP_SECONDS>.1&&MUSIC_STEP_SECONDS<.2);});
test('guardian retries retain broken roots and reduced curse strength without losing discoveries',()=>{const g=new Game();g.mode='playing';g.hitEnemy(g.enemies[12],6,'magic');g.hitRoot(0,2);g.hitRoot(1,1);g.enemies[0].hp=1;g.gems.add(0);g.shrines.add(0);g.mode='lost';g.continue();assert.equal(g.bossPhase,2);assert.equal(g.enemies[12].hp,6);assert.deepEqual(g.roots.map(r=>r.hp),[0,1,2]);assert.equal(g.enemies[0].hp,1);assert.equal(g.gems.size,1);assert.equal(g.shrines.size,1);assert.equal(g.health,5);assert.ok(g.invulnerable>=3);assert.equal(g.enemies[12].windup,0);assert.ok(validateSave(g.save()));});
test('jump landing sets a brief squash and stops idle running at a wall',()=>{const g=quietGame();g.update(.05,{...idle(),jumpTap:true});let landed=false;for(let i=0;i<30;i++){g.update(.05,idle());if(g.player.y===0&&g.landingTime>0)landed=true;}assert.ok(landed);Object.assign(g.player,{x:WORLD_BOUNDS.maxX,z:24});for(let i=0;i<100;i++)g.update(.05,{...idle(),x:1});assert.ok(heroPose(g).speed<.01);});
test('star material unlocks only after completing the existing chest requirements',()=>{const g=new Game();assert.equal(g.build.canPlace({x:1,y:0,z:1,kind:5}),false);g.mode='playing';Object.assign(g.player,CHEST);g.interact();assert.equal(g.build.starUnlocked,false);g.enemies.forEach(e=>e.hp=0);GEMS.forEach((_,i)=>g.gems.add(i));SHRINES.forEach((_,i)=>g.shrines.add(i));g.interact();assert.equal(g.mode,'won');assert.equal(g.build.starUnlocked,true);assert.equal(g.build.place({x:1,y:0,z:1,kind:5}),true);const restored=new CreativeBuild(g.build.save());assert.equal(restored.cells[0].kind,5);assert.ok(validateBuild(restored.save()));});
test('meadow camera pan remains bounded and picture guide does not mutate saved blocks',()=>{const b=new CreativeBuild();b.place({x:1,y:0,z:1,kind:2});const save=b.save();for(let i=0;i<100;i++)b.panBy(10,-10);assert.deepEqual(b.pan,{x:7,z:-7});b.inspiration=true;assert.deepEqual(b.save(),save);assert.ok(HOUSE_BLUEPRINT.length>60);assert.ok(HOUSE_BLUEPRINT.every(c=>c.x>=0&&c.x<18&&c.z>=0&&c.z<18&&c.y>=0&&c.y<8));b.resetView();assert.deepEqual(b.pan,{x:0,z:0});assert.equal(b.zoom,1);assert.deepEqual(b.save(),save);});
import {weatherForWorld} from './weather.ts';
test('victory gently clears the weather and house preview has only exposed faces',()=>{const g=new Game();g.elapsed=235;const original=weatherForWorld(g);g.mode='won';assert.deepEqual(weatherForWorld(g),original);g.portalTime=3;const end=weatherForWorld(g);assert.equal(end.overcast,0);assert.ok(end.intensity>3);assert.equal(g.elapsed,235);assert.ok(/^#[a-f0-9]{6}$/.test(end.sky));const blocks=HOUSE_BLUEPRINT.map(c=>({p:[c.x+.5,c.y+.5,c.z+.5] as [number,number,number],s:[1,1,1] as [number,number,number],c:'#f0b8cd'}));const outer=voxelGeometry(blocks,false,1),full=voxelGeometry(blocks,true,1);assert.ok(outer.getAttribute('position').count<full.getAttribute('position').count*.5);outer.dispose();full.dispose();assert.equal(supportedCells(HOUSE_BLUEPRINT).length,HOUSE_BLUEPRINT.length);});

import {DESERT_SECRET,DESERT_OBSTACLES,desertCreature,desertHeight,DESERT_CAST} from './desert.ts';
import {storySaveKey} from './levelConfig.ts';
import {updatePersonality} from './personality.ts';
test('desert sword-only route completes all objectives through its own collision map',()=>completeRoute(false,'desert'));
test('two worlds have independent save keys, routes and objectives with legacy forest compatibility',()=>{const f=new Game(),d=new Game(undefined,'desert');assert.notEqual(storySaveKey(f.level),storySaveKey(d.level));assert.notDeepEqual(d.layout.gems,f.layout.gems);assert.notDeepEqual(d.layout.path,f.layout.path);d.gems.add(3);d.shrines.add(1);Object.assign(d.player,d.layout.shrines[1]);d.checkpoint={...d.player};const saved=d.save();assert.ok(validateSave(saved));assert.deepEqual(new Game(saved).save(),saved);assert.equal(new Game(saved,'forest').gems.size,0);const legacy=f.save();delete legacy.level;assert.equal(new Game(legacy).level,'forest');assert.equal(validateSave({...saved,level:'unknown'}),false);});
test('desert objectives, optional medal and local guards are reachable without a forest bridge',()=>{const g=new Game(undefined,'desert');for(const p of [...g.layout.gems,...g.layout.shrines,...g.layout.heals,...g.layout.homes,DESERT_SECRET,g.layout.chest]){assert.ok(g.canMove(p));const path=findRoute(g.player,p,v=>g.canMove(v),12000,false);assert.ok(path.length,JSON.stringify(p));assert.ok(path.every(v=>g.canMove(v)));}assert.ok(g.canMove({x:0,z:-152}));assert.equal(g.canMove({x:52,z:-117}),false);assert.ok(DESERT_OBSTACLES.length>100);});
test('desert oases gate their own guards and checkpoint, secret never gates the chest',()=>{const g=new Game(undefined,'desert');g.mode='playing';Object.assign(g.player,g.layout.shrines[0]);g.interact();assert.equal(g.shrines.size,0);g.enemies.forEach(e=>e.hp=0);g.interact();assert.equal(g.shrines.size,1);assert.deepEqual(g.checkpoint,g.layout.shrines[0]);Object.assign(g.player,DESERT_SECRET);assert.equal(g.nearbyAction,'Odkrýt sluneční medailon');g.interact();assert.equal(g.secretFound,true);assert.equal(new Game(g.save()).secretFound,true);});
test('desert terrain has walkable dunes and level geometry uses the existing small voxel size',()=>{let max=0;for(let x=-80;x<=80;x+=5)for(let z=-310;z<20;z+=5){const h=desertHeight({x,z});assert.ok(h>=0&&h<8);max=Math.max(max,h);}assert.ok(max>4);for(const kind of [0,1,2]){const b=desertCreature(kind,creatureBlocks(kind));assert.ok(b.length>100);assert.ok(b.every(v=>v.s.every(n=>n===.115)));const z=b.map(v=>v.p[2]);assert.ok(Math.max(...z)-Math.min(...z)>.6);assert.ok(voxelGeometry(b).getAttribute('position').count>0);}});
test('desert cinematic covers its own animals and terrain while simulation stays frozen',()=>{const g=new Game(undefined,'desert');g.beginIntro();for(let i=0;i<600;i++)g.update(.1,idle());assert.equal(g.introTime,60);assert.equal(g.elapsed,0);assert.equal(g.health,5);assert.match(introCaption(0,'desert').title,/poušť/);assert.equal(introCaption(19,'desert').title,DESERT_CAST[0].name);for(let t=0;t<=60;t+=.5){const p=introCameraAt(t,'desert').position;assert.ok(p[1]>=desertHeight({x:p[0],z:p[2]})+5);assert.ok(p.every(Number.isFinite));}g.playIntro();assert.equal(g.mode,'playing');assert.match(g.message,/oázy/);});
test('desert flight fires, bounds, lands and retains flight save independently of forest builds',()=>{const g=new Game(undefined,'desert');g.mode='playing';g.toggleFlight();for(let i=0;i<80;i++)g.update(.05,idle());assert.equal(g.flightY,40);const hp=g.crowd.reduce((n,e)=>n+e.hp,0);g.update(.05,{...idle(),attackTap:true});assert.ok(g.swordBalls.length>0||g.crowd.reduce((n,e)=>n+e.hp,0)<hp);const restored=new Game(g.save());assert.equal(restored.level,'desert');assert.equal(restored.flying,true);g.toggleFlight();for(let i=0;i<150&&g.landing;i++)g.update(.05,idle());assert.equal(g.player.y,0);assert.equal(g.landing,false);assert.ok(g.canMove(g.player));assert.equal(g.enterBuild(),false);});
test('guidance dismisses immediately on meaningful progress without changing collected objectives',()=>{const g=quietGame();updateGuidance(g,.05);g.guide.until=100;g.guide.path=[{x:0,z:8}];g.guide.idle=13;g.gems.add(0);updateGuidance(g,.05);assert.equal(g.guide.until,0);assert.equal(g.guide.path.length,0);assert.equal(g.guide.idle,.05);assert.equal(g.gems.size,1);});
test('wolf plays only when safe and idle, and builder inspection never changes story clock or blocks',()=>{const g=quietGame();g.friendIdle=8.5;updatePersonality(g,.05);assert.equal(g.wolfMood,'roll');g.attackTime=.2;updatePersonality(g,.05);assert.equal(g.friendIdle,0);const menu=new Game();menu.build.place({x:8,y:0,z:8,kind:1});menu.enterBuild();const save=menu.save(),build=menu.build.save(),before={...menu.wolf};for(let i=0;i<100;i++)menu.update(.05,idle());assert.ok(distance(before,menu.wolf)>.1);assert.ok(menu.canMove(menu.wolf));assert.deepEqual(menu.save(),save);assert.deepEqual(menu.build.save(),build);});

test('small desert facial features survive voxelization on the shared lattice',()=>{for(const [kind,color] of [[0,'#26373b'],[1,'#343740'],[2,'#253f4d']] as const){const blocks=desertCreature(kind,[]);const eyes=blocks.filter(b=>b.c===color);assert.ok(eyes.some(b=>b.p[0]<0)&&eyes.some(b=>b.p[0]>0),`kind ${kind} keeps both eyes`);assert.ok(eyes.every(b=>b.s.every(n=>n===.115)));}assert.ok(desertCreature(2,[]).filter(b=>b.c==='#f4d881').length>=2);});

test('desert reunion keeps Vicky inside a portrait frame with no random cactus foreground',()=>{const shot=introCameraAt(60,'desert'),hero=introHeroAt(60,true,'desert'),camera=new PerspectiveCamera(58,390/844,.1,550);camera.position.set(...shot.position);camera.lookAt(...shot.look);camera.updateMatrixWorld();const face=new Vector3(...hero.position).add(new Vector3(0,1.5,0)).project(camera);assert.ok(Math.abs(face.x)<.65&&Math.abs(face.y)<.55);assert.ok(DESERT_OBSTACLES.every(o=>distance(o,{x:0,z:-280})>=12));});

import {SoundQueue,coalesceSounds,soundLayers} from './soundDesign.ts';
import type {SoundKind} from './soundDesign.ts';
import {chooseCzechVoice,spokenText,milestoneSpeech} from './speech.ts';
import {updateSword} from './swordCombat.ts';
test('one sword action preserves swing, impact and liberation instead of overwriting them',()=>{
 for(const level of ['forest','desert'] as const){const g=new Game(undefined,level);g.mode='playing';g.crowd.forEach(e=>e.hp=0);g.enemies.slice(1).forEach(e=>e.hp=0);const e=g.enemies[0];Object.assign(g.player,{x:e.x,z:e.z+1});e.hp=1;g.soundQueue.clear();updateSword(g,.05,idle(),true);const events=g.soundQueue.drain();assert.deepEqual(events.map(e=>e.kind),['swing','impact','defeat','animal']);assert.equal(e.hp,0);assert.deepEqual(g.soundQueue.drain(),[]);}
});
test('shield contact rings without playing an ordinary impact; roots have their own cue',()=>{
 const g=new Game();g.mode='playing';const e=g.enemies[4];Object.assign(g.player,{x:e.x,z:e.z+1});e.yaw=0;g.hitEnemy(e,1);assert.ok(g.soundQueue.drain().some(e=>e.kind==='shield'));g.bossPhase=2;g.roots[0].hp=2;g.hitRoot(0);assert.equal(g.soundQueue.drain()[0].kind,'root');
});
test('flight launches and projectile contacts use shot feedback, with the right desert animal reply',()=>{
 const g=new Game(undefined,'desert');g.mode='playing';g.toggleFlight();assert.equal(g.soundQueue.drain()[0].kind,'takeoff');g.flightY=g.flightPlane;g.player.y=g.flightPlane;g.crowd.forEach(e=>e.hp=0);const e=g.crowd.find(e=>e.air)!;Object.assign(e,{x:g.player.x,z:g.player.z-3,hp:1,kind:0});g.player.yaw=Math.PI;updateSword(g,.05,idle(),true);assert.equal(g.soundQueue.drain()[0].kind,'shot');updateCrowd(g,.1);const hit=g.soundQueue.drain();assert.ok(hit.some(e=>e.kind==='impact'));assert.ok(hit.some(e=>e.kind==='defeat'));assert.equal(hit.find(e=>e.kind==='animal')?.animal,7);
});
test('area attacks coalesce repeated cues and a bounded queue cannot build up stale sound',()=>{
 const q=new SoundQueue();q.emit('swing');for(let i=0;i<12;i++){q.emit('impact');q.emit('defeat');q.emit('animal',i%7);}const batch=q.drain();assert.equal(batch[0].kind,'swing');const sounds=coalesceSounds(batch);assert.equal(sounds.filter(e=>e.kind==='impact').length,1);assert.equal(sounds.filter(e=>e.kind==='defeat').length,1);assert.equal(sounds.filter(e=>e.kind==='animal').length,1);for(let i=0;i<1000;i++)q.emit('shot');assert.equal(q.drain().length,64);q.emit('gem');q.clear();assert.equal(q.drain().length,0);
});
test('all effect envelopes stay short, finite and bounded; shots and hits have distinct layers',()=>{
 const kinds:SoundKind[]=['swing','charged','shot','chargedShot','impact','shield','defeat','animal','root','gem','magic','shrine','win','hurt','heal','jump','boss','secret','ring','story','wolf','takeoff','land'];
 for(const kind of kinds)for(let animal=0;animal<10;animal++)for(let variation=0;variation<3;variation++){const layers=soundLayers({kind,animal},variation);assert.ok(layers.length>0&&layers.length<=8);for(const n of layers){assert.ok(Number.isFinite(n.from)&&Number.isFinite(n.to));assert.ok(n.from>20&&n.to>20&&n.from<8000&&n.to<8000);assert.ok(n.gain>0&&n.gain<=.23);assert.ok(n.length>.04&&n.at>=0&&n.length+n.at<1.5);}}
 assert.notDeepEqual(soundLayers({kind:'swing'}),soundLayers({kind:'shot'}));assert.notDeepEqual(soundLayers({kind:'impact'}),soundLayers({kind:'shield'}));assert.notDeepEqual(soundLayers({kind:'animal',animal:0}),soundLayers({kind:'animal',animal:6}));
});
test('narration waits for Czech voices and never falls back to Slovak or English',()=>{
 const en={name:'Samantha',lang:'en-US',localService:true,default:true},sk={...en,name:'Laura',lang:'sk-SK'},cs={...en,name:'Zuzana',lang:'cs-CZ',default:false},remote={...cs,name:'Czech Online',localService:false};assert.equal(chooseCzechVoice([en,sk]),undefined);assert.equal(chooseCzechVoice([remote,cs,sk]),cs);assert.equal(chooseCzechVoice([remote]),remote);assert.equal(chooseCzechVoice([]),undefined);assert.equal(spokenText('Auri: Vikoušku, najdi 10 diamantů a probuď 3 svatyně.'),'Vikoušku, najdi deset diamantů a probuď tři svatyně.');
});
test('voices celebrate milestones but rapid sword hits and intermediate gems do not chatter',()=>{
 assert.ok(milestoneSpeech('shrine',0));assert.ok(milestoneSpeech('gem',1));assert.ok(milestoneSpeech('gem',10));assert.equal(milestoneSpeech('gem',2),false);assert.equal(milestoneSpeech('impact',1),false);const g=new Game();g.say('Auri: Vikoušku, světlo je zpátky!','shrine');const id=g.voiceHintId;g.emitSound('impact');g.say('Vikoušek: Kouzlo se rozpadlo!','defeat');assert.equal(g.voiceHintId,id);assert.match(g.voiceHint,/Vikoušku/);
});

test('old forest coordinates migrate once while current saves, cave interiors and desert positions stay stable',()=>{
 const save=new Game().save();delete save.landscape;save.player={x:-40,z:-87};save.checkpoint={x:-40,z:-87};save.gems=[0,1];save.shrines=[0];const g=new Game(save);assert.deepEqual(g.checkpoint,forestPoint(save.checkpoint));assert.equal(g.save().landscape,VALLEY_REVISION);assert.deepEqual(new Game(g.save()).save(),g.save());assert.equal(g.gems.size,2);
 const desert=new Game(undefined,'desert');assert.equal(desert.bounds.maxX,87.5);assert.equal(desert.flightPlane,40);assert.deepEqual(new Game(desert.save()).save(),desert.save());
 const cave=new Game().save();delete cave.landscape;cave.adventure!.cave=true;cave.player={...CAVE.spawn};assert.deepEqual(new Game(cave).player.x,CAVE.spawn.x);assert.deepEqual(new Game(cave).checkpoint,forestPoint(cave.checkpoint));
});
test('main walking route has meaningful length and castle remains below flight and enclosing peaks',()=>{
 const length=PATH.slice(1).reduce((n,p,i)=>n+distance(p,PATH[i]),0);assert.ok(length>=600&&length<950,`route ${length}m`);assert.ok(groundHeight(CASTLE)+37<FLIGHT_Y);assert.ok(SHRINES.every(p=>groundHeight(p)<100));
});

test('rounded animal meshes retain finite body-part centers, vertex colors and recognizable scale',()=>{for(let k=0;k<7;k++){const g=softAnimalGeometry(k),happy=softAnimalGeometry(k,true);for(const mesh of [g,happy]){const positions=mesh.getAttribute('position'),centers=mesh.getAttribute('cubeCenter'),colors=mesh.getAttribute('color');assert.equal(positions.count,centers.count);assert.equal(colors.count,positions.count);assert.ok([...positions.array].every(Number.isFinite));mesh.computeBoundingBox();assert.ok(mesh.boundingBox!.max.y>1.5&&mesh.boundingBox!.max.y<2.7);assert.ok(mesh.boundingBox!.max.z-mesh.boundingBox!.min.z>1);}g.dispose();happy.dispose();}});

import {forestLookLayout,inForestLook} from './forestLookLayout.ts';
test('the full forest art pass stays bounded and has a predictable mobile geometry budget',()=>{
 const high=forestLookLayout(false),low=forestLookLayout(true);
 assert.ok(high.stones.length>2200&&high.stones.length<4200);
 assert.ok(high.plants.length>2000&&high.plants.length<6000);
 assert.ok(low.plants.length<high.plants.length*.4);
 assert.deepEqual(low.stones,high.stones);
 for(const group of Object.values(high))for(const p of group){assert.ok(inForestLook(p));assert.ok([p.x,p.y,p.z,p.yaw,p.size].every(Number.isFinite));assert.ok(p.size>0);}
});
test('new forest plants leave gems, shrines and the secret doorway readable',()=>{
 const {plants,rocks}=forestLookLayout();
 for(const p of [...plants,...rocks]){assert.ok(GEMS.every(g=>distance(g,p)>=2));assert.ok(SHRINES.every(s=>distance(s,p)>=4));assert.ok(Math.hypot(p.x-25,p.z+46)>=5);}
 const g=new Game();assert.equal(g.layout.gems.length,10);assert.equal(g.layout.shrines.length,3);assert.equal(g.enemies.length,13);
});

import {chickenGeometry} from './chickenGeometry.ts';
import {characterKind} from './characters.ts';
test('alternate character defaults safely and does not change story progress or movement rules',()=>{
 assert.equal(characterKind('chicken'),'chicken');for(const v of [null,undefined,'unknown',{},'vicky'])assert.equal(characterKind(v),'vicky');
 for(const level of ['forest','desert'] as const){const human=new Game(undefined,level),bird=new Game(undefined,level);bird.character='chicken';human.mode=bird.mode='playing';
  for(let i=0;i<90;i++){human.update(1/60,{...idle(),z:-1});bird.update(1/60,{...idle(),z:-1});}
  assert.deepEqual(bird.save(),human.save());assert.equal(bird.player.x,human.player.x);assert.equal(bird.player.z,human.player.z);
  human.toggleFlight();bird.toggleFlight();assert.equal(bird.flying,human.flying);assert.equal(bird.flightTargetY,human.flightTargetY);
 }
});
test('the chicken sculpt has finite coloured geometry and a bounded mesh budget',()=>{
 const meshes=chickenGeometry();let total=0;
 try{for(const mesh of Object.values(meshes)){const p=mesh.getAttribute('position'),c=mesh.getAttribute('color');assert.ok(p.count>0);assert.equal(p.count,c.count);for(const n of p.array)assert.ok(Number.isFinite(n));assert.ok(mesh.boundingSphere!.radius>0);total+=p.count;}
  assert.ok(total<80000);assert.ok(meshes.head.boundingBox!.max.y>.8);assert.ok(meshes.tail.boundingBox!.min.z<-1.4);assert.ok(meshes.eyes.boundingBox!.max.x>.4);
 }finally{Object.values(meshes).forEach(m=>m.dispose());}
});

import {CHILD_COMBAT} from './combatBudget.ts';
test('clustered story guards take turns and warnings remain readable for a child',()=>{
 const g=new Game();g.mode='playing';g.crowd.forEach(e=>e.hp=0);Object.assign(g.player,{x:70,z:-40});g.enemies.forEach((e,i)=>Object.assign(e,{x:70+i*.15,z:-42,home:{x:70+i*.15,z:-42},hp:i<6?2:0,cooldown:0,stunned:0}));
 let sawWarning=false;for(let frame=0;frame<140;frame++){g.update(.05,idle());const warnings=g.enemies.filter(e=>e.windup>0||e.charge>0);assert.ok(warnings.length<=CHILD_COMBAT.groundAttackers);if(warnings.length){sawWarning=true;assert.ok(warnings[0].windupMax>=CHILD_COMBAT.minimumWarning);}}
 assert.ok(sawWarning);
});
test('hurt grace preserves health during a readable recovery interval',()=>{const g=quietGame();g.damage();assert.equal(g.health,4);for(let i=0;i<40;i++){g.update(.05,idle());g.damage();}assert.equal(g.health,4);assert.ok(g.invulnerable>0);});
test('full-valley detail reaches the castle while leaving water and bridge clear',()=>{
 const {stones,plants}=forestLookLayout();assert.ok(stones.some(p=>p.z<-440));assert.ok(plants.some(p=>p.z<-440));for(const p of [...stones,...plants]){assert.equal(valleyWaterSurface(p),undefined);assert.ok(Math.abs(p.z-BRIDGE.z)>=12);}
});
import {Friends,FRIEND_CAST,FOREST_FRIENDS,friendId,validateFriends,meadowVisitor,visitorSpot} from './friends.ts';
import {attackCrowd} from './population.ts';
import {inBuildLot as lotContains} from './building.ts';
test('a freed animal becomes a lasting friend and only the first of its kind is announced',()=>{
 const g=new Game();g.friends=new Friends();g.mode='playing';const [first,second]=g.crowd.filter(e=>!e.air&&e.kind===4);
 for(const e of [first,second]){Object.assign(e,{x:g.player.x+1,z:g.player.z});}
 const voice=g.voiceHintId;attackCrowd(g,3,5);
 assert.equal(first.hp,0);assert.ok(g.friends.has(4));assert.equal(g.friends.size,1);assert.equal(g.newFriend?.id,4);assert.equal(g.voiceHintId,voice+1);assert.match(g.voiceHint,/Ovečka/);
 if(second.hp>0)attackCrowd(g,3,5);assert.equal(g.friends.freed[4],2);assert.equal(g.friends.size,1);assert.equal(g.voiceHintId,voice+1);
});
test('story animals join the same collection and the story save never carries it',()=>{
 const g=new Game();g.friends=new Friends();g.mode='playing';const cow=g.enemies[1];g.hitEnemy(cow,99);
 assert.equal(cow.hp,0);assert.ok(g.friends.has(0));assert.equal(g.friends.size,1);assert.equal('friends' in g.save(),false);
 const skeleton=g.enemies[3];g.hitEnemy(skeleton,99);assert.equal(g.friends.size,1);
 const again=new Game();again.friends=g.friends;assert.ok(again.friends.has(0));
});
test('desert animals get their own album places and broken saves are ignored',()=>{
 assert.deepEqual([0,1,2,3,6].map(k=>friendId(k,true)),[7,8,9,3,6]);assert.deepEqual([0,2,6].map(k=>friendId(k,false)),[0,2,6]);assert.equal(FRIEND_CAST.length,10);
 const f=new Friends();assert.equal(f.add(8),true);assert.equal(f.add(8),false);assert.equal(f.add(99),false);const copy=new Friends(JSON.parse(JSON.stringify(f.save())));assert.deepEqual(copy.freed,f.freed);
 for(const bad of [null,{version:2,freed:f.freed},{version:1,freed:[1,2]},{version:1,freed:FRIEND_CAST.map(()=>-1)},'x'])assert.equal(validateFriends(bad),false);assert.equal(new Friends({version:1,freed:[1]}).size,0);
});
test('meadow friends stroll inside the safe meadow, around the building lot',()=>{
 const g=new Game();g.friends=new Friends();for(let k=0;k<FOREST_FRIENDS;k++)assert.equal(meadowVisitor(g,k),false);
 g.friends.add(1);assert.equal(meadowVisitor(g,1),true);assert.equal(meadowVisitor(g,5),false);g.build.place({x:1,y:0,z:1,kind:1});assert.equal(meadowVisitor(g,5),true);g.build.undo();
 for(let k=0;k<FOREST_FRIENDS;k++)for(let t=0;t<400;t+=1.7){const p=visitorSpot(k,t);assert.ok(distance(p,CREATIVE_MEADOW)<CREATIVE_MEADOW.r);assert.ok(meadowSanctuary(p));assert.equal(lotContains(p),false);}
});
import {BUILD_KINDS,FRIEND_GIFTS,giftAt,STAR_KIND,SUN_KIND,STAIR_KIND,ROOF_KIND,LANTERN_KIND} from './building.ts';
test('friends bring new cubes as gifts and the palette always shows one next present',()=>{
 const b=new CreativeBuild();b.friends=new Friends();
 for(let k=0;k<5;k++)assert.equal(b.unlocked(k),true);for(let k=5;k<=SUN_KIND;k++)assert.equal(b.unlocked(k),false);assert.equal(b.unlocked(BUILD_KINDS.length),false);
 assert.deepEqual(b.nextGift(),{kind:6,missing:1});assert.equal(b.place({x:1,y:0,z:1,kind:6}),false);assert.match(b.notice,/kamarád/);assert.equal(b.cells.length,0);
 b.friends.add(4);assert.equal(b.unlocked(6),true);assert.equal(b.place({x:1,y:0,z:1,kind:6}),true);assert.deepEqual(b.nextGift(),{kind:7,missing:1});
 for(const id of [0,1,2,3,5,6])b.friends.add(id);for(const g of FRIEND_GIFTS)assert.equal(b.unlocked(g.kind),true);assert.equal(b.nextGift(),null);
 assert.equal(b.unlocked(STAR_KIND),false);assert.equal(b.unlocked(SUN_KIND),false);assert.match(b.lockedNotice(SUN_KIND),/pouště/);b.sunUnlocked=true;assert.equal(b.place({x:2,y:0,z:1,kind:SUN_KIND}),true);
 assert.ok(validateBuild(JSON.parse(JSON.stringify(b.save()))));assert.deepEqual(FRIEND_GIFTS.map(g=>giftAt(g.friends)),FRIEND_GIFTS.map(g=>g.kind));assert.equal(giftAt(4),-1);
 assert.equal(new Set(BUILD_KINDS.map(k=>k.name)).size,BUILD_KINDS.length);
});
test('the first new friend announces its gift cube and the desert treasure unlocks the sun cube',()=>{
 const g=new Game();g.friends=new Friends();g.build.friends=g.friends;g.mode='playing';
 assert.equal(g.befriend(4),true);assert.equal(g.newFriend?.gift,6);assert.match(g.voiceHint,/Voda/);
 assert.equal(g.befriend(4),false);assert.equal(g.befriend(3),true);assert.equal(g.newFriend?.gift,7);assert.equal(g.befriend(5),true);assert.equal(g.newFriend?.gift,8);assert.equal(g.befriend(6),true);assert.equal(g.newFriend?.gift,-1);
 const d=new Game(undefined,'desert');d.friends=new Friends();d.mode='playing';d.enemies.forEach(e=>e.hp=0);d.layout.gems.forEach((_,i)=>d.gems.add(i));[0,1,2].forEach(i=>d.shrines.add(i));Object.assign(d.player,d.layout.chest);d.interact();
 assert.equal(d.mode,'won');assert.equal(d.build.sunUnlocked,true);assert.equal(d.build.starUnlocked,false);
});
import {introSeen,markIntroSeen} from './levelConfig.ts';
import {SHAKE,segmentDistance} from './game.ts';
test('the film is remembered per world and its last shot stands clear of tree crowns',()=>{
 assert.equal(introSeen(null,'forest'),false);const a=markIntroSeen(null,'forest');assert.equal(introSeen(a,'forest'),true);assert.equal(introSeen(a,'desert'),false);
 const b=markIntroSeen(a,'desert');assert.equal(introSeen(b,'forest'),true);assert.equal(introSeen(b,'desert'),true);assert.equal(markIntroSeen(b,'desert'),b);assert.equal(markIntroSeen('junk,forest','forest'),'forest');
 const cam=introCameraAt(60),hero=introHeroAt(60),c={x:cam.position[0],z:cam.position[2]},h={x:hero.position[0],z:hero.position[2]};
 for(const o of OBSTACLES.filter(o=>o.kind==='tree'))assert.ok(distance(o,c)>4.5);for(const o of OBSTACLES)assert.ok(segmentDistance(o,c,h)>2);assert.ok(distance(c,h)>6&&distance(c,h)<14);
});
test('felt moments kick the camera and the kick always settles',()=>{
 const g=new Game();g.mode='playing';assert.equal(g.shake,0);g.emitSound('swing');assert.equal(g.shake,0);g.emitSound('gem');assert.equal(g.shake,SHAKE.gem);g.emitSound('defeat');g.emitSound('gem');assert.equal(g.shake,SHAKE.defeat);
 for(let i=0;i<30;i++)g.update(.05,idle());assert.equal(g.shake,0);for(const v of Object.values(SHAKE))assert.ok(v>0&&v<=.6);
});
import {atmosphereAt,atmosphereForWorld,rainAt,RAINBOW_LAG} from './weather.ts';
test('gentle rain falls only under the heaviest cloud and a rainbow follows while it clears',()=>{
 const samples=Array.from({length:1300},(_,t)=>({t,w:weatherAt(t),a:atmosphereAt(t)}));
 for(const {w,a} of samples){for(const v of [a.rain,a.rainbow,a.glow])assert.ok(v>=0&&v<=1);if(w.overcast<.8)assert.equal(a.rain,0);if(a.rainbow>.05)assert.ok(a.rain<.95&&w.daylight>.15);if(a.glow>.5)assert.ok(w.daylight<.4);if(w.daylight>.5)assert.equal(a.glow,0);}
 for(let i=1;i<samples.length;i++)for(const k of ['rain','rainbow','glow'] as const)assert.ok(Math.abs(samples[i].a[k]-samples[i-1].a[k])<.12);
 const rainy=samples.filter(s=>s.a.rain>.05).length/samples.length;assert.ok(rainy>.1&&rainy<.3);assert.ok(samples.some(s=>s.a.rain===1));assert.ok(samples.some(s=>s.a.rainbow>.9));assert.ok(samples.some(s=>s.a.glow===1));
 const first=samples.find(s=>s.a.rainbow>.5)!;assert.ok(rainAt(first.t-RAINBOW_LAG)>.5&&first.a.rain<.5);
});
test('rain stays out of the desert, cave, menu and building meadow, and victory ends with a rainbow',()=>{
 const wet=Array.from({length:400},(_,t)=>t).find(t=>atmosphereAt(t+45).rain===1)!,dusk=Array.from({length:400},(_,t)=>t).find(t=>atmosphereAt(t+45).glow===1)!;
 const g=new Game();g.mode='playing';g.elapsed=wet;assert.equal(atmosphereForWorld(g).rain,1);const before=g.save(),walkable=g.canMove(g.player);
 for(const mode of ['menu','building','intro'] as const){g.mode=mode;assert.equal(atmosphereForWorld(g).rain,0);}g.mode='paused';assert.equal(atmosphereForWorld(g).rain,1);
 g.mode='playing';g.inCave=true;assert.deepEqual(atmosphereForWorld(g),{rain:0,rainbow:0,glow:0});g.inCave=false;
 g.mode='won';g.portalTime=0;assert.equal(atmosphereForWorld(g).rain,1);g.portalTime=3;assert.deepEqual(atmosphereForWorld(g),{rain:0,rainbow:1,glow:0});
 g.mode='playing';g.portalTime=0;assert.deepEqual(g.save(),before);assert.equal(g.canMove(g.player),walkable);
 const d=new Game(undefined,'desert');d.mode='playing';for(let t=0;t<700;t+=5){d.elapsed=t;const a=atmosphereForWorld(d);assert.equal(a.rain,0);assert.equal(a.rainbow,0);}d.elapsed=dusk+45;assert.equal(atmosphereForWorld(d).glow,1);
});
import {ambienceRates,skyGradient,AMBIENCE_CAP} from './ambienceRates.ts';
test('ambient particles appear only where they belong and stay within a small budget',()=>{
 const base={mode:'playing',walking:true,grounded:true,speed:4,rain:0,daylight:.8,forestAir:true,low:false};const r=ambienceRates(base);
 assert.ok(r.dust>0&&r.pollen>0&&r.leaf>0&&r.sparkle>0);assert.equal(r.splash,0);
 assert.equal(ambienceRates({...base,walking:false}).dust,0);assert.equal(ambienceRates({...base,grounded:false}).dust,0);
 const wet=ambienceRates({...base,rain:1});assert.ok(wet.splash>0);assert.equal(wet.pollen,0);
 const cave=ambienceRates({...base,forestAir:false});assert.equal(cave.pollen,0);assert.equal(cave.leaf,0);assert.ok(cave.dust>0);
 for(const mode of ['paused','building','intro','won']){const q=ambienceRates({...base,rain:1,mode});assert.deepEqual([q.dust,q.splash,q.leaf,q.sparkle],[0,0,0,0]);}
 const low=ambienceRates({...base,rain:1,low:true});for(const k of ['dust','splash','leaf','sparkle'] as const)assert.equal(low[k],wet[k]/2);
 // Every kind lives at most six seconds, so the busiest moment must fit the instance budget.
 const busiest=ambienceRates({...base,speed:99,rain:.5});assert.ok(busiest.dust*.55+busiest.splash*.4+busiest.pollen*5+busiest.leaf*6+busiest.sparkle*.9+12<AMBIENCE_CAP);
});
test('the sky deepens overhead by day, turns violet at dusk and greys under cloud without jumps',()=>{
 const hex=(c:string)=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));const day=skyGradient({daylight:1,overcast:0}),dusk=skyGradient({daylight:0,overcast:0}),grey=skyGradient({daylight:1,overcast:1});
 assert.ok(hex(day.zenith)[2]>hex(day.zenith)[0]+100);assert.ok(hex(dusk.zenith)[0]>hex(day.zenith)[0]);const g=hex(grey.zenith);assert.ok(Math.max(...g)-Math.min(...g)<Math.max(...hex(day.zenith))-Math.min(...hex(day.zenith)));
 assert.ok(grey.glow<day.glow&&day.glow<dusk.glow&&dusk.glow<=.5);
 let prev=hex(skyGradient(weatherAt(0)).zenith);for(let t=1;t<720;t++){const now=hex(skyGradient(weatherAt(t)).zenith);for(let i=0;i<3;i++)assert.ok(Math.abs(now[i]-prev[i])<6);prev=now;}
});
import {bloomLayout,lanternLights,BLOOM_COLORS,BLOOM_CELL} from './bloomLayout.ts';
import {pathDistance as bloomPathDistance,GEMS as BLOOM_GEMS,SHRINES as BLOOM_SHRINES,CHEST as BLOOM_CHEST} from './map.ts';
import {inBuildLot as bloomBuildLot} from './building.ts';
import {valleyWaterSurface as bloomWater} from './valleyLayout.ts';
import {groundHeight as bloomGround} from './terrain.ts';
test('blossoms line the forest trail and meadows without covering the path, water, building lot or goals',()=>{
 const cells=bloomLayout(),all=cells.flatMap(c=>c.blooms),low=bloomLayout(true).flatMap(c=>c.blooms);
 assert.ok(all.length>6000&&all.length<14000);assert.ok(low.length<all.length*.3&&low.length>800);assert.deepEqual(bloomLayout().map(c=>c.blooms.length),cells.map(c=>c.blooms.length));
 for(const c of cells)for(const b of c.blooms){assert.ok(Math.abs(b.x-c.x)<=BLOOM_CELL/2&&Math.abs(b.z-c.z)<=BLOOM_CELL/2);assert.ok(bloomPathDistance(b)>2.5);assert.equal(bloomWater(b),undefined);assert.ok(!bloomBuildLot(b,2));assert.ok(Math.hypot(b.x-BLOOM_CHEST.x,b.z-BLOOM_CHEST.z)>6);assert.ok(Math.abs(b.y-bloomGround(b))<1e-9);assert.ok(b.color>=0&&b.color<BLOOM_COLORS.length);}
 for(const g of BLOOM_GEMS)assert.ok(all.every(b=>Math.hypot(b.x-g.x,b.z-g.z)>=1.6));for(const s of BLOOM_SHRINES)assert.ok(all.every(b=>Math.hypot(b.x-s.x,b.z-s.z)>=4));
 assert.ok(all.filter(b=>bloomPathDistance(b)<6).length>all.length*.3);assert.equal(new Set(all.map(b=>b.color)).size,BLOOM_COLORS.length);
 // Decoration only: a new game has exactly the obstacles and walkable ground it had before.
 const g=new Game();assert.ok(all.slice(0,400).every(b=>g.layout.obstacles.every(o=>o.x!==b.x||o.z!==b.z)));
 const lights=lanternLights();assert.ok(lights.length>15&&lights.length<120);for(const l of lights){const d=bloomPathDistance(l);assert.ok(d>1.5&&d<4.6);assert.ok(Math.abs(l.y-bloomGround(l)-2.7)<1e-9);}
});
import {canopyLayout,sunShaftSpots,CANOPY_COLORS,CANOPY_CELL} from './canopyLayout.ts';
test('blossom, moss and vines dress only real trees near the trail and sunbeams stay anchored to the world',()=>{
 const g=new Game(),before=JSON.stringify(g.layout.obstacles),cells=canopyLayout(g.layout.obstacles),all=cells.flatMap(c=>c.puffs),low=canopyLayout(g.layout.obstacles,true).flatMap(c=>c.puffs);
 assert.equal(JSON.stringify(g.layout.obstacles),before);assert.ok(all.length>2000&&all.length<6000);assert.ok(low.length<all.length*.3&&low.length>200);assert.deepEqual(canopyLayout(g.layout.obstacles).map(c=>c.puffs.length),cells.map(c=>c.puffs.length));
 const trees=g.layout.obstacles.filter(o=>o.kind==='tree');
 for(const c of cells)for(const p of c.puffs){assert.ok(Math.abs(p.x-c.x)<=CANOPY_CELL/2&&Math.abs(p.z-c.z)<=CANOPY_CELL/2);assert.ok(p.color>=0&&p.color<CANOPY_COLORS.length&&p.size>0&&p.flat>0);}
 for(const p of all.filter((_,i)=>i%7===0))assert.ok(trees.some(t=>Math.hypot(t.x-p.x,t.z-p.z)<3.4&&bloomPathDistance(t)<=16));
 assert.equal(canopyLayout(g.layout.obstacles.filter(o=>o.kind!=='tree')).length,0);
 const here={x:3,z:-40},a=sunShaftSpots(here),b=sunShaftSpots({x:4,z:-41});assert.ok(a.length>2&&a.length<=49);assert.ok(sunShaftSpots(here,true).length<=a.length);for(const s of a){assert.ok(s.fade>0&&s.fade<=1);assert.ok(Math.hypot(s.x-here.x,s.z-here.z)<34);}
 // A step of the heroine must not move the beams she already sees.
 const shared=a.filter(s=>b.some(t=>t.x===s.x&&t.z===s.z));assert.ok(shared.length>=Math.min(a.length,b.length)-3);
});
import {cragLayout,bridgeDress,CRAG_FALLS,CRAG_TONES,BRIDGE_HALF_WIDTH} from './cragLayout.ts';
import {FOREST_BOUNDS as CRAG_BOUNDS,CASTLE as CRAG_CASTLE,BRIDGE as CRAG_BRIDGE} from './valleyLayout.ts';
test('the castle crag and its waterfalls stand beyond the walkable world and the bridge keeps its full width',()=>{
 const g=new Game(),crags=cragLayout();assert.ok(crags.length>40&&crags.length<70);assert.deepEqual(cragLayout(),crags);
 for(const c of crags){assert.ok(c.z+c.d*.62<CRAG_BOUNDS.minZ);assert.ok(!g.canMove({x:c.x,z:c.z}));assert.ok(c.tone>=0&&c.tone<CRAG_TONES.length&&c.h>4);}
 assert.equal(CRAG_FALLS.length,2);for(const f of CRAG_FALLS){assert.ok(f.z<CRAG_BOUNDS.minZ&&!g.canMove({x:f.x,z:f.z}));assert.ok(Math.abs(f.x-CRAG_CASTLE.x)>25);assert.ok(crags.every(c=>c.z<f.z-1||Math.abs(c.x-f.x)>f.width*.5+3.5));}
 assert.ok(crags.some(c=>c.h>30));
 const d=bridgeDress();assert.equal(d.lamps.length,4);assert.equal(d.arches.length,3);for(const s of d.stones)assert.ok(Math.abs(s.x-CRAG_BRIDGE.x)-s.w*.62>=4.9);for(const l of d.lamps)assert.ok(Math.abs(l.x-CRAG_BRIDGE.x)>BRIDGE_HALF_WIDTH);for(const a of d.arches)assert.ok(a.y+a.radius<d.y+.2);
 // The deck is exactly as walkable as before the stone was added.
 for(let dx=-4;dx<=4;dx+=2)for(let dz=-9;dz<=9;dz+=3)assert.ok(g.canMove({x:CRAG_BRIDGE.x+dx,z:CRAG_BRIDGE.z+dz}));
});
import {forestRelief,legacyGroundHeight,RELIEF_HEIGHT} from './terrain.ts';
import {MEADOWS as RELIEF_MEADOWS,PATH as RELIEF_PATH,GEMS as RELIEF_GEMS,SHRINES as RELIEF_SHRINES,CHEST as RELIEF_CHEST,ENEMY_HOMES as RELIEF_HOMES} from './map.ts';
import {FOREST_COTTAGES as RELIEF_COTTAGES} from './forestPlaces.ts';
import {OBSTACLES as RELIEF_OBSTACLES} from './game.ts';
test('knolls and hollows reshape the open forest floor without moving a tree, a goal or the trail',()=>{
 let changed=0,up=0,down=0,steepest=0;for(let x=-196;x<198;x+=4)for(let z=10;z>-518;z-=4){const p={x,z},r=forestRelief(p),d=groundHeight(p)-legacyGroundHeight(p);assert.ok(Math.abs(r)<=RELIEF_HEIGHT);assert.ok(Math.abs(d)<=RELIEF_HEIGHT+.01);if(Math.abs(d)>.3){changed++;if(d>0)up++;else down++;}steepest=Math.max(steepest,Math.abs(groundHeight({x:x+1,z})-groundHeight({x:x-1,z}))/2-Math.abs(legacyGroundHeight({x:x+1,z})-legacyGroundHeight({x:x-1,z}))/2);}
 assert.ok(changed>3000);assert.ok(up>changed*.3&&down>changed*.3);assert.ok(steepest<.75);
 // The trail, every goal, the meadows, cottages and the cave keep the ground they had.
 for(let i=1;i<RELIEF_PATH.length;i++)for(let t=0;t<=1;t+=.05){const a=RELIEF_PATH[i-1],b=RELIEF_PATH[i],p={x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t};for(const off of [-3,0,3])assert.ok(Math.abs(groundHeight({x:p.x+off,z:p.z})-legacyGroundHeight({x:p.x+off,z:p.z}))<.05);}
 for(const p of [...RELIEF_GEMS,...RELIEF_SHRINES,RELIEF_CHEST,...RELIEF_MEADOWS,...RELIEF_COTTAGES,{x:17,z:-46},{x:17,z:-59},{x:-28,z:7}])for(const [dx,dz] of [[0,0],[3,0],[0,3],[-3,-3]])assert.ok(Math.abs(forestRelief({x:p.x+dx,z:p.z+dz}))<.05);
 for(const h of RELIEF_HOMES)for(const [dx,dz] of [[0,0],[5,0],[0,-5]])assert.ok(Math.abs(forestRelief({x:h.x+dx,z:h.z+dz}))<.05);
 // Obstacles are still placed by the old ground, so walking and old saves are untouched.
 const g=new Game();assert.equal(g.layout.obstacles,RELIEF_OBSTACLES);assert.equal(RELIEF_OBSTACLES.length,3697);
 const saved=g.save(),again=new Game(JSON.parse(JSON.stringify(saved)));assert.deepEqual(again.save(),saved);assert.ok(again.canMove(again.player));
});
import {archLayout,gateLayout,boughPoint,GATE_HALF_WIDTH} from './archLayout.ts';
test('old trees arch over the trail only from trees that already block walking, and shrine gates leave the path open',()=>{
 const g=new Game(),arches=archLayout(g.layout.obstacles),trees=g.layout.obstacles.filter(o=>o.kind==='tree');assert.ok(arches.length>=6&&arches.length<=14);assert.deepEqual(archLayout(g.layout.obstacles),arches);
 for(const a of arches){for(const t of [a.a,a.b]){assert.ok(trees.some(o=>o.x===t.x&&o.z===t.z));assert.ok(!g.canMove(t));assert.ok(bloomPathDistance(t)>=4.8);}
  // The bough and its lanterns hang well above the heroine and the walking camera.
  for(let t=0;t<=1;t+=.1){const p=boughPoint(a,t);assert.ok(p.y-bloomGround(p)>5.5);}assert.equal(a.lanterns.length,2);for(const l of a.lanterns)assert.ok(l.y-bloomGround(l)>3.6);}
 const gates=gateLayout();assert.equal(gates.length,3);for(const q of gates){assert.ok(bloomPathDistance(q)<.01&&g.canMove(q));for(const side of [-1,1]){const col={x:q.x+Math.cos(q.yaw)*GATE_HALF_WIDTH*side,z:q.z-Math.sin(q.yaw)*GATE_HALF_WIDTH*side};assert.ok(bloomPathDistance(col)>2.6);}assert.ok(BLOOM_SHRINES.some(s=>Math.hypot(s.x-q.x,s.z-q.z)<16&&Math.hypot(s.x-q.x,s.z-q.z)>6));}
 assert.equal(g.layout.obstacles.length,3697);
});
import {sandAt,sandForWorld,desertSky} from './weather.ts';
import {desertDune} from './desert.ts';
test('desert sand gusts stay in the open desert during play, start calm and fade for the victory',()=>{
 assert.equal(sandAt(0),0);let calm=0,full=0,prev=sandAt(0);for(let t=1;t<720;t++){const s=sandAt(t);assert.ok(s>=0&&s<=1&&Math.abs(s-prev)<.2);if(s===0)calm++;if(s>.95)full++;prev=s;}assert.ok(calm>360&&full>60);
 const gust=[...Array(720).keys()].find(t=>sandAt(t)===1)!;assert.ok(gust>35);
 const d=new Game(undefined,'desert');d.elapsed=gust;for(const mode of ['menu','intro','building'] as const){d.mode=mode;assert.equal(sandForWorld(d),0);}d.mode='playing';assert.equal(sandForWorld(d),1);d.mode='paused';assert.equal(sandForWorld(d),1);
 d.mode='won';d.portalTime=0;assert.equal(sandForWorld(d),1);d.portalTime=3;assert.equal(sandForWorld(d),0);
 const f=new Game();f.mode='playing';f.elapsed=gust;assert.equal(sandForWorld(f),0);
 assert.equal(desertSky(1),'#9ddce8');assert.equal(desertSky(.5),'#9ddce8');assert.notEqual(desertSky(.3),desertSky(.1));
});
test('the drawn dunes never stray more than a tenth of a metre from the ground the heroine walks on',()=>{
 for(let x=-85;x<=85;x+=3.7)for(let z=-315;z<=25;z+=3.7){const smooth=desertDune({x,z});assert.ok(smooth>=0&&Math.abs(smooth-desertHeight({x,z}))<=.1+1e-9);}
});

test('the meadow wolf reaches an open shelter and reacts to roof removal, undo and reload',()=>{
 const g=new Game();
 assert.ok(g.enterBuild());
 const settle=(game:Game)=>{
  for(let i=0;i<420;i++)game.update(.05,idle());
 };
 // A simple open shelter supported on one side, with two free squares below the roof.
 for(const [x,y,z] of [[11,0,9],[11,1,9],[11,2,9],[12,2,9],[13,2,9]]){
  assert.ok(g.build.place({x,y,z,kind:1}));
 }
 settle(g);
 assert.ok(g.meadowWolf.resting);
 assert.equal(g.wolf.x,BUILD_LOT.x+13);
 assert.equal(g.wolf.z,BUILD_LOT.z+9.5);

 assert.ok(g.build.remove({x:12,y:2,z:9,kind:1}));
 g.update(.05,idle());
 assert.equal(g.meadowWolf.resting,false);
 g.build.undo();
 settle(g);
 assert.ok(g.meadowWolf.resting);

 const reloaded=new Game();
 reloaded.build=new CreativeBuild(g.build.save());
 assert.ok(reloaded.enterBuild());
 settle(reloaded);
 assert.ok(reloaded.meadowWolf.resting);
 assert.deepEqual(reloaded.build.save(),g.build.save());
});

test('the meadow wolf cannot enter the blueprint house with a sealed door',()=>{
 const g=new Game();
 const door=[8,9].flatMap(x=>[0,1].map(y=>({x,y,z:11,kind:1})));
 // Remove the roof overhang so only the sealed interior can qualify as shelter.
 const wallsAndRoof=HOUSE_BLUEPRINT.filter(c=>c.x>=6&&c.x<=11&&c.z>=6&&c.z<=11);
 const cells=[...wallsAndRoof,...door];
 assert.ok(validateBuild({version:1,cells}));
 g.build=new CreativeBuild({version:1,cells});
 assert.ok(g.enterBuild());
 for(let i=0;i<420;i++)g.update(.05,idle());
 assert.equal(g.meadowWolf.resting,false);
});

test('the first desert sluice sends water to the pond after its guards are freed',()=>{
 const g=new Game(undefined,'desert');
 g.mode='playing';
 Object.assign(g.player,g.layout.shrines[FIRST_OASIS]);
 g.interact();
 assert.equal(g.shrines.has(FIRST_OASIS),false);
 assert.equal(oasisChannelProgress(false,0),0);

 g.enemies.forEach(e=>e.hp=0);
 g.update(.05,{...idle(),interact:true});
 assert.ok(g.shrines.has(FIRST_OASIS));
 assert.match(g.message,/stavidlo/);
 for(let i=0;i<20;i++)g.update(.05,idle());
 const half=oasisChannelProgress(true,g.shrinePulse[FIRST_OASIS]);
 assert.ok(half>0&&half<.82);
 for(let i=0;i<40;i++)g.update(.05,idle());
 assert.equal(oasisChannelProgress(true,g.shrinePulse[FIRST_OASIS]),1);

 const reloaded=new Game(g.save());
 assert.equal(reloaded.shrines.has(FIRST_OASIS),true);
 assert.equal(oasisChannelProgress(true,reloaded.shrinePulse[FIRST_OASIS]),1);
 assert.deepEqual(reloaded.checkpoint,g.layout.shrines[FIRST_OASIS]);
});


test('meadow pieces keep their rotation through undo and restore, alongside legacy cubes',()=>{
 const legacy={x:4,y:0,z:4,kind:1};
 const b=new CreativeBuild({version:1,cells:[legacy]});
 b.selectPiece(STAIR_KIND);
 b.rotatePiece();
 const stairs={x:5,y:0,z:4,kind:STAIR_KIND,turn:b.turn};
 const roof={x:4,y:1,z:4,kind:ROOF_KIND,turn:3};
 const lantern={x:5,y:1,z:4,kind:LANTERN_KIND};
 for(const cell of [stairs,roof,lantern])assert.ok(b.place(cell));
 const save=b.save();
 assert.deepEqual(new CreativeBuild(JSON.parse(JSON.stringify(save))).save(),save);
 assert.deepEqual(save.cells[0],legacy);
 assert.equal(save.cells[1].turn,1);
 b.remove(stairs);
 b.undo();
 assert.deepEqual(b.save(),save);
 assert.equal(validateBuild({version:1,cells:[{...stairs,turn:4}]}),false);
 assert.equal(validateBuild({version:1,cells:[{...lantern,y:0,turn:1}]}),false);
});

test('the meadow wolf recognizes roof pieces as shelter but not lanterns',()=>{
 const g=new Game();
 assert.ok(g.enterBuild());
 for(const y of [0,1,2])assert.ok(g.build.place({x:11,y,z:9,kind:1}));
 for(const x of [12,13])assert.ok(g.build.place({x,y:2,z:9,kind:LANTERN_KIND}));
 for(let i=0;i<420;i++)g.update(.05,idle());
 assert.equal(g.meadowWolf.resting,false);
 g.build.remove({x:12,y:2,z:9,kind:LANTERN_KIND});
 for(const x of [12,13])assert.ok(g.build.place({x,y:2,z:9,kind:ROOF_KIND,turn:2}));
 for(let i=0;i<420;i++)g.update(.05,idle());
 assert.ok(g.meadowWolf.resting);
});

import {compassMark} from './compassMark';
test('the trail inlay points toward the goal in all quadrants and clears nearby interactions',()=>{
 const player={x:3,z:-5};
 assert.equal(compassMark(player,player),null);
 assert.equal(compassMark(player,{x:9,z:-5}),null);
 for(const dx of [-8,0,8])for(const dz of [-9,0,9]){
  if(!dx&&!dz)continue;
  const mark=compassMark(player,{x:player.x+dx,z:player.z+dz})!;
  const length=Math.hypot(dx,dz);
  assert.ok(Math.abs(Math.hypot(mark.x-player.x,mark.z-player.z)-3.35)<1e-6);
  assert.ok(Math.abs(-Math.sin(mark.yaw)-dx/length)<1e-6);
  assert.ok(Math.abs(-Math.cos(mark.yaw)-dz/length)<1e-6);
 }
});

import {heroLine} from './characters.ts';
import {WorldCraft,Field,baseY,crystalOf,craftAreas,craftKey,limit as fieldLimit} from './worldCraft.ts';
import {surfacePlane} from './walkSurface.ts';

test('Marek shares the human movement clock and uses Czech names and agreement',()=>{
 assert.equal(characterKind('marek'),'marek');
 assert.equal(heroLine('marek','Vikoušku, dokázala jsi to!'),'Marku, dokázal jsi to!');
 assert.equal(heroLine('marek','Vikoušek a její vlk'),'Marek a jeho vlk');
 for(const level of ['forest','desert'] as const){
  const a=new Game(undefined,level),b=new Game(undefined,level);
  b.character='marek';a.startAdventure();b.startAdventure();
  for(let i=0;i<24;i++)for(const g of [a,b])g.update(.032,{...idle(),z:-1});
  assert.deepEqual(a.player,b.player);assert.equal(a.heroGait,b.heroGait);
  assert.deepEqual(a.save(),b.save());
 }
});
test('field construction freezes the simulation and preserves progression and position',()=>{
 const g=new Game();g.startAdventure();g.gems.add(1);const before=g.save();
 assert.ok(g.craft.begin(g));g.update(.05,{...idle(),attack:true,z:-1});g.damage();
 assert.equal(g.health,5);assert.deepEqual(g.save(),before);
 g.craft.finish(g);assert.equal(g.mode,'playing');assert.deepEqual(g.save(),before);
 g.toggleFlight();assert.equal(g.craft.begin(g),false);
});
test('forest, cave and desert keep independent buildings and share mined materials',()=>{
 const data=new Map<string,string>();
 const store={getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>{data.set(key,value);return true;}};
 const craft=new WorldCraft(store);
 for(const a of craftAreas){
  const g=new Game(undefined,a==='desert'?'desert':'forest');g.craft=craft;g.startAdventure();
  if(a==='cave'){g.inCave=true;Object.assign(g.player,CAVE.spawn);}
  assert.ok(craft.begin(g));assert.ok(!craft.unlocked(g,crystalOf(a)));
  assert.ok(craft.mine(g));assert.ok(!craft.mine(g));assert.ok(craft.unlocked(g,crystalOf(a)));
  const options=craft.candidates(g);assert.ok(options.length>=15);
  assert.ok(craft.edit(g,{...options[0],kind:crystalOf('forest')}));
  assert.equal(g.build.cells.length,0);assert.ok(validateSave(g.save()));
 }
 const restored=new WorldCraft(store);
 for(const a of craftAreas){
  assert.ok(restored.fields[a].mined);assert.equal(restored.fields[a].cells.length,1);
  assert.deepEqual(restored.fields[a].cells,craft.fields[a].cells);assert.ok(data.has(craftKey(a)));
 }
});
test('ground, attached sides, doorways, collision, removal and undo use the same grid',()=>{
 const g=new Game(),c=g.craft;g.startAdventure();c.begin(g);
 const p={x:0,z:9,y:0,kind:1};assert.equal(baseY('forest',p),0);
 assert.equal(c.edit(g,{...p,y:1}),false);assert.ok(c.edit(g,p));assert.ok(g.canMove(p));
 assert.equal(surfacePlane(g,p,false).y,1);
 assert.ok(c.edit(g,{...p,y:1}));assert.equal(g.canMove(p),false);
 assert.ok(c.edit(g,{...p,y:2}));assert.ok(c.edit(g,{...p,y:2,x:1}));assert.ok(g.canMove({x:1,z:9}));
 c.erase=true;assert.ok(c.edit(g,p));assert.equal(c.field(g).cells.length,0);
 c.undo(g);assert.equal(c.field(g).cells.length,4);assert.equal(g.canMove(p),false);
 c.finish(g);g.toggleFlight();Object.assign(g.player,{x:0,z:9});assert.equal(g.canLand,false);
 g.toggleFlight();assert.ok(g.landingGoal&&!c.field(g).column(g.landingGoal));
});
test('quest objects, player, wolf, pools, remote cells and locked parts stay protected',()=>{
 const g=new Game();g.startAdventure();const c=g.craft;c.begin(g);
 assert.ok(!c.allowed(g,g.player)&&!c.allowed(g,g.wolf));
 assert.equal(c.canPlace(g,{x:0,z:9,y:0,kind:crystalOf('forest')}),false);
 assert.equal(c.canPlace(g,{x:0,z:9,y:0,kind:5}),false);
 assert.equal(c.allowed(g,{x:11,z:12}),false);
 for(const q of [...g.layout.shrines,...g.layout.gems,g.layout.chest]){
  Object.assign(g.player,{x:q.x,z:q.z+3});assert.equal(c.allowed(g,q),false);
 }
 g.inCave=true;Object.assign(g.player,CAVE.spawn);g.caveBoards=3;
 assert.equal(c.allowed(g,{x:17,z:-52}),false);assert.equal(c.allowed(g,CAVE.exit),false);
 assert.ok(!c.candidates(g).some(p=>Math.abs(p.x-17)<=2));
});
test('invalid construction saves do not crash or replace the adventure',()=>{
 const cell={x:0,z:9,y:0,kind:2};
 for(const cells of [[null],[cell,cell],[{...cell,y:80}],[{...cell,x:1000}],[{...cell,kind:999}],Array(fieldLimit+1).fill(cell)]){
  assert.deepEqual(new Field('forest',JSON.stringify({version:1,cells})).cells,[]);
 }
 assert.equal(new Field('forest','{broken').cells.length,0);
 const g=new Game();g.craft=new WorldCraft({getItem:()=>null,setItem:()=>false});
 g.startAdventure();g.craft.begin(g);assert.ok(g.craft.edit(g,cell));assert.equal(g.craft.storageError,true);
});
test('the forest crystal also unlocks the original meadow without changing old drawings',()=>{
 const g=new Game();g.startAdventure();const kind=crystalOf('forest');
 const tile={x:3,z:4,y:0,kind};
 assert.equal(g.build.canPlace(tile),false);
 g.craft.begin(g);assert.ok(g.craft.mine(g));g.craft.finish(g);
 assert.ok(g.build.place(tile));assert.deepEqual(new CreativeBuild(g.build.save()).cells,[tile]);
 assert.equal(g.build.unlocked(crystalOf('desert')),false);
});

import {design,homeSite,plans,stroke,type Plan} from './plans.ts';
import {oreOf,heightLimit,reach} from './worldCraft.ts';
import {cellKey as key14} from './building.ts';

test('all plans snap, rotate, keep an open entrance and undo as a single edit',()=>{
 const center={x:8,y:0,z:8,kind:1};
 for(const plan of Object.keys(plans) as Plan[])for(let turn=0;turn<4;turn++){
  const b=new CreativeBuild(),parts=design(plan,center,turn);
  assert.equal(new Set(parts.map(key14)).size,parts.length);
  assert.ok(b.stamp(parts),plan);assert.ok(validateBuild(b.save()));
  assert.equal(b.stamp(parts),false);assert.equal(b.cells.length,parts.length);
  b.undo();assert.equal(b.cells.length,0);b.redo();assert.deepEqual(b.cells,parts);
  b.undo();b.place(center);b.redo();assert.deepEqual(b.cells,[center]);
 }
});
test('mining progress survives reloading and unlocks all three new materials across areas',()=>{
 const data=new Map<string,string>(),store={getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>{data.set(key,value);return true;}};
 const craft=new WorldCraft(store);
 for(const a of craftAreas){
  const g=new Game(undefined,a==='desert'?'desert':'forest');g.startAdventure();g.craft=craft;
  if(a==='cave'){g.inCave=true;Object.assign(g.player,CAVE.spawn);}
  assert.ok(!craft.chip(g));assert.ok(craft.begin(g));assert.ok(craft.chip(g));assert.ok(craft.chip(g));
  assert.equal(new WorldCraft(store).fields[a].chips,2);assert.ok(!craft.unlocked(g,oreOf(a)));
  assert.ok(craft.chip(g));assert.ok(!craft.chip(g));assert.ok(g.build.unlocked(oreOf(a)));
 }
 const loaded=new WorldCraft(store);
 for(const a of craftAreas)assert.ok(loaded.unlocked(new Game(),oreOf(a)));
 assert.equal(new Field('cave',JSON.stringify({version:1,chips:123,cells:[]})).chips,0);
});
test('plans avoid objectives, fit in both worlds and allow the hero to enter the cottage',()=>{
 for(const level of ['forest','desert'] as const){
  const g=new Game(undefined,level);g.startAdventure();const c=g.craft;c.begin(g);
  c.selectPlan(g,'cottage');const center=c.anchor!;
  assert.ok(c.validPreview);assert.equal(c.preview.length,58);assert.equal(c.field(g).cells.length,0);
  assert.ok(c.commit(g));assert.ok(g.canMove(center));assert.ok(g.canMove({...center,z:center.z+1}));assert.ok(!g.canMove({...center,x:center.x+2}));
  c.undo(g);assert.equal(c.field(g).cells.length,0);c.undo(g,true);assert.equal(c.field(g).cells.length,58);
  const restored=new Field(level,c.field(g).save());assert.deepEqual(restored.cells,c.field(g).cells);
  c.selectPlan(g,'tower');c.showPlan(g,{x:0,z:12,kind:1,y:0});assert.ok(!c.commit(g));assert.equal(c.field(g).cells.length,58);
 }
});
test('drag tools have atomic undo and never partially paint through protected positions',()=>{
 const g=new Game();g.startAdventure();const c=g.craft;c.begin(g);const a={x:0,z:9,y:0,kind:1};
 c.resetTool('line');c.trace(g,a,{...a,z:6});assert.equal(c.preview.length,4);assert.ok(c.commit(g));
 c.undo(g);assert.equal(c.field(g).cells.length,0);
 c.resetTool('floor');c.trace(g,a,{...a,x:1,z:7});assert.equal(c.preview.length,6);
 assert.ok(c.commit(g));assert.equal(c.field(g).cells.length,6);
 c.undo(g);c.resetTool('floor');c.trace(g,a,{...a,z:12,x:1});assert.ok(!c.commit(g));assert.equal(c.field(g).cells.length,0);
 assert.equal(stroke(a,{...a,x:99},'floor').length,0);
 c.cut=1;assert.ok(!c.fits(g,[a,{...a,y:1}]));
 assert.equal(reach,10);assert.equal(heightLimit('forest'),12);assert.equal(heightLimit('cave'),4);
});
test('legacy saves and all 1800 connected pieces are kept with the new limits',()=>{
 const legacy={version:1,mined:true,cells:[{x:0,z:9,y:0,kind:2}]};
 const f=new Field('forest',JSON.stringify(legacy));assert.equal(f.chips,0);assert.equal(f.mined,true);
 const cells=[];for(let i=0;i<1800;i++){
  const p={x:(i%15)-7,z:Math.floor(i/15)%10+1};
  cells.push({...p,y:baseY('forest',p)+Math.floor(i/150),kind:1});
 }
 assert.equal(new Field('forest',JSON.stringify({...legacy,cells})).cells.length,1800);
});
test('steps reach the second storey from below but a tall column still blocks entry from the side',()=>{
 const g=new Game();g.startAdventure();const f=g.craft.field(g);
 f.replace([{x:0,z:9,y:0,kind:STAIR_KIND},{x:0,z:8,y:0,kind:2},{x:0,z:8,y:1,kind:STAIR_KIND}]);
 assert.ok(f.canStep({x:0,z:8.55},{x:0,z:8.4}));
 assert.ok(!f.canStep({x:1,z:8},{x:.49,z:8}));
 Object.assign(g.player,{x:0,z:8.55});g.move(g.player,0,-.2);assert.ok(Math.abs(g.player.z-8.35)<1e-6);
 assert.ok(g.standing(g.player)>1);
});

import {RAINBOW} from './building.ts';
import {layerHeight,pitLimit,validPits} from './earth.ts';

test('a pick removes a built cube before it can lower the ground, with separate undo steps',()=>{
 const g=new Game();g.startAdventure();const c=g.craft;c.begin(g);
 const p={x:0,z:9,y:0,kind:1},f=c.field(g);
 assert.ok(c.edit(g,p));assert.ok(!c.dig(g,p));c.erase=true;assert.ok(c.edit(g,p));
 assert.equal(f.pits.length,0);assert.ok(c.dig(g,p));assert.equal(f.pit(p)?.depth,1);
 c.undo(g);assert.equal(f.pits.length,0);assert.equal(f.cells.length,0);
 c.undo(g);assert.equal(f.cells.length,1);c.undo(g,true);c.undo(g,true);assert.equal(f.pit(p)?.depth,1);
 assert.ok(!c.canPlace(g,p));assert.ok(!c.fits(g,[p]));
 assert.ok(c.dig(g,p,true));assert.ok(c.canPlace(g,p));assert.ok(c.edit(g,p));
 assert.equal(f.pits.length,0);assert.equal(f.future.length,0);
});
test('three soil layers, a permanent reward and independent saves in each adventure area',()=>{
 const data=new Map<string,string>(),store={getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>{data.set(key,value);return true;}};
 const craft=new WorldCraft(store);
 for(const a of craftAreas){
  const g=new Game(undefined,a==='desert'?'desert':'forest');g.startAdventure();g.craft=craft;
  if(a==='cave'){g.inCave=true;Object.assign(g.player,CAVE.spawn);}
  assert.ok(craft.begin(g));const first=craft.candidates(g)[0],before=surfacePlane(g,first,false).y;
  for(let i=1;i<=3;i++){
   assert.ok(craft.dig(g,first));assert.equal(craft.field(g).pit(first)?.depth,i);
   assert.ok(Math.abs(before-surfacePlane(g,first,false).y-i*layerHeight)<1e-6);
  }
  assert.ok(!craft.dig(g,first));assert.ok(craft.unlocked(g,RAINBOW));
  craft.undo(g);assert.ok(craft.unlocked(g,RAINBOW));craft.undo(g,true);
  craft.finish(g);assert.ok(!craft.dig(g,first,true));assert.ok(g.canMove(first));
 }
 const loaded=new WorldCraft(store);for(const a of craftAreas)assert.equal(loaded.fields[a].pits[0].depth,3);
 assert.ok(loaded.unlocked(new Game(),RAINBOW));
});
test('hero can walk down and out even from adjacent deep holes, without jumping or damage',()=>{
 const g=new Game();g.startAdventure();const c=g.craft;c.begin(g);
 const p={x:0,z:9,y:0,kind:1};for(let x=0;x<=1;x++)for(let d=0;d<3;d++)assert.ok(c.dig(g,{...p,x}));
 c.finish(g);const hp=g.health;Object.assign(g.player,{x:0,z:10});
 for(let i=0;i<20;i++)g.move(g.player,0,-.05);
 assert.ok(g.standing(g.player)<-1.5);assert.ok(g.canMove(g.player));
 for(let i=0;i<20;i++)g.move(g.player,0,-.05);
 assert.ok(Math.abs(g.player.z-8)<.001);assert.ok(g.standing(g.player)>-.1);
 assert.equal(g.health,hp);assert.equal(g.player.y,0);
});
test('digging protects the player, wolf, objectives, cave bridge and out-of-reach positions',()=>{
 const g=new Game();g.startAdventure();const c=g.craft;c.begin(g);
 for(const q of [g.player,g.wolf,{x:15,z:12},g.layout.chest,...g.layout.shrines,...g.layout.gems]){
  const p={x:Math.round(q.x),z:Math.round(q.z)};
  if(q!==g.player&&q!==g.wolf&&q.x!==15)Object.assign(g.player,{x:p.x,z:p.z+3});
  assert.equal(c.dig(g,{...p,y:baseY('forest',p),kind:0}),false);
 }
 g.inCave=true;g.caveBoards=3;Object.assign(g.player,CAVE.spawn);assert.ok(!c.dig(g,{x:17,z:-53,y:0,kind:0}));
 assert.equal(c.fields.forest.pits.length+c.fields.cave.pits.length,0);
});
test('the meadow has the same digging, refill, building, undo, reward and save rules',()=>{
 const b=new CreativeBuild(),p={x:7,z:7,kind:1,y:0};
 assert.ok(!b.unlocked(RAINBOW));assert.ok(!b.dig({...p,x:-1}));assert.ok(!b.dig({...p,y:1}));
 for(let i=1;i<=3;i++)assert.ok(b.dig(p));
 assert.equal(b.flash?.prize,true);assert.equal(b.pit(p)?.depth,3);assert.ok(!b.dig(p));
 assert.ok(!b.place(p));assert.ok(!b.stamp([p]));b.undo();assert.equal(b.pit(p)?.depth,2);b.redo();
 const saved=new CreativeBuild(b.save());assert.ok(saved.unlocked(RAINBOW));assert.equal(saved.pit(p)?.depth,3);
 const g=new Game();g.build=saved;const q={x:BUILD_LOT.x+p.x+.5,z:BUILD_LOT.z+p.z+.5};
 assert.ok(g.standing(q)<-1.5);assert.ok(surfacePlane(g,q,false).y<-1.5);
 for(let i=1;i<=3;i++)assert.ok(saved.dig(p,true));
 assert.ok(!saved.dig(p,true));assert.ok(saved.place({...p,kind:RAINBOW}));assert.ok(!saved.dig(p));
 assert.ok(validateBuild(saved.save()));assert.ok(g.standing(q)>-.1);
});
test('invalid or overlapping holes never destroy a valid adventure save',()=>{
 const p={x:0,z:9,depth:3};
 for(const pits of [[null],[p,p],[{...p,depth:9}],[{...p,x:1.2}],new Array(pitLimit+1).fill(p)])assert.ok(!validPits(pits,()=>true));
 for(const pits of [[p],[{...p,depth:99}],[{...p,x:1000}],[null]]){
  const f=new Field('forest',JSON.stringify({version:1,cells:[{x:0,z:9,y:0,kind:2}],pits}));
  assert.equal(f.cells.length,1);assert.equal(f.pits.length,0);
 }
});

test('building cues distinguish timber, stone, rainbow and the first treasure',()=>{
 const samples=(animal:number)=>soundLayers({kind:'construct',animal});
 assert.notDeepEqual(samples(1),samples(2));assert.notDeepEqual(samples(2),samples(RAINBOW));
 assert.ok(soundLayers({kind:'treasure'}).length>=6);
 assert.notDeepEqual(soundLayers({kind:'dig',animal:1}),soundLayers({kind:'dig',animal:3}));
});

test('three-high walls follow one axis, stay atomic, and obey layer and support checks',()=>{
 const g=new Game();g.startAdventure();const c=g.craft;c.begin(g);const a={x:0,z:9,y:0,kind:1};
 c.resetTool('wall');c.trace(g,a,{...a,x:1,z:6});
 assert.equal(c.preview.length,12);assert.ok(c.preview.every(p=>p.x===0));
 assert.ok(c.commit(g));assert.equal(c.field(g).cells.length,12);
 c.undo(g);assert.equal(c.field(g).cells.length,0);
 c.resetTool('wall');c.cut=2;c.trace(g,a,{...a,z:6});assert.ok(!c.commit(g));assert.equal(c.field(g).cells.length,0);
 const b=new CreativeBuild(),parts=stroke({...a,x:3},{...a,x:8},'wall');
 assert.equal(parts.length,18);assert.ok(b.stamp(parts));b.undo();assert.equal(b.cells.length,0);
 assert.ok(!b.stamp(stroke({...a,y:10},{...a,y:10},'wall')));
});
test('a visit from the forest workshop returns to the saved story position',()=>{
 const g=new Game();g.startAdventure();const from={...g.player};
 assert.ok(g.craft.begin(g));assert.ok(g.enterBuild());assert.equal(g.mode,'building');
 assert.deepEqual(g.save().player,{x:from.x,z:from.z});
 g.leaveBuild();assert.equal(g.mode,'playing');assert.deepEqual(g.player,from);
 const d=new Game(undefined,'desert');d.startAdventure();assert.ok(d.craft.begin(d));assert.ok(!d.enterBuild());
});
test('the flower gate and pavilion are placeable, walkable and reversible in both worlds',()=>{
 for(const level of ['forest','desert'] as const)for(const plan of ['gate','pavilion'] as const){
  const g=new Game(undefined,level);g.startAdventure();const c=g.craft;c.begin(g);
  c.selectPlan(g,plan);assert.ok(c.validPreview,level+' '+plan);const center=c.anchor!;
  assert.ok(c.commit(g));assert.ok(g.canMove(center));
  assert.ok(g.canMove({...center,z:center.z+1}));c.undo(g);assert.equal(c.field(g).cells.length,0);
 }
});

import {finishId,MusicTrail,musical,noteCode,paintCells,pigments,patterns} from './paint.ts';
import {batchKey} from './paintMaterial.ts';

test('dyes preserve shapes, rotation, support, and older unpainted saves',()=>{
 const b=new CreativeBuild();b.stamp(design('cottage',{x:9,y:0,z:9,kind:1},0));
 const before=b.save(),roof=b.cells.find(c=>c.kind===13)!;
 b.paint='brush';b.dye=finishId(1,5);assert.ok(b.colour(roof));
 const after=b.save();assert.equal(after.cells.length,before.cells.length);
 assert.deepEqual(b.at(roof),{...roof,finish:13});assert.ok(validateBuild(after));
 assert.deepEqual(new CreativeBuild(JSON.parse(JSON.stringify(after))).save(),after);
 b.undo();assert.deepEqual(b.save(),before);b.redo();assert.deepEqual(b.save(),after);
 for(const finish of [-1,32,1.4,'1',null])assert.ok(!validateBuild({...before,cells:[{x:4,y:0,z:4,kind:1,finish}]}));
});
test('a paint bucket only follows matching face neighbours up to the edit boundary',()=>{
 const p={x:1,y:0,z:8,kind:2};
 const cells=[p,{...p,y:1},{...p,x:2,y:1},{...p,x:3,y:1},{...p,z:7,kind:1},{...p,z:9,finish:3},{...p,x:0,z:7}];
 const changed=paintCells(cells,p,21,true,c=>c.x<3)!;
 assert.equal(changed.size,3);assert.equal(changed.cells.filter(c=>c.finish===21).length,3);
 assert.deepEqual(changed.cells.slice(3),cells.slice(3));assert.equal(cells.filter(c=>c.finish===21).length,0);
 assert.equal(paintCells(cells,p,21,false)?.size,1);assert.equal(paintCells(cells,p,88,true),undefined);
});
test('piano keys, playing by foot, saving, and repainting work without changing story progress',()=>{
 for(const level of ['forest','desert','cave'] as const){
  const g=new Game(undefined,level==='desert'?'desert':'forest');g.startAdventure();
  if(level==='cave'){g.inCave=true;Object.assign(g.player,CAVE.spawn);}
  const c=g.craft;assert.ok(c.begin(g));c.selectPlan(g,'piano');
  assert.ok(c.validPreview,level);assert.ok(c.commit(g));const f=c.field(g),first=f.cells[0];
  assert.ok(f.cells.every(musical));assert.equal(new Set(f.cells.map(batchKey)).size,1);
  assert.deepEqual(new Field(level,f.save()).cells,f.cells);
  c.paint='bucket';c.dye=0;assert.ok(c.colour(g,first));
  assert.equal(f.cells.filter(musical).length,7);c.undo(g);assert.equal(f.cells.filter(musical).length,8);
  c.finish(g);g.soundQueue.clear();assert.equal(c.music.playing,false);
  for(const cell of f.cells){
   Object.assign(g.player,{x:cell.x,z:cell.z});
   g.playStep(false);assert.equal(g.soundQueue.drain().length,0);
   g.playStep(true);g.playStep(true);
   assert.deepEqual(g.soundQueue.drain(),[{kind:'construct',animal:noteCode(cell.finish!)}]);
  }
  assert.equal(g.gems.size,0);assert.equal(g.shrines.size,0);
 }
});
test('the eight pitches are distinct and playback is bounded and cancels on edits',()=>{
 const cells=Array.from({length:20},(_,i)=>({x:i,y:0,z:1,kind:3,finish:finishId(3,i%8)}));
 const music=new MusicTrail();music.start(cells);
 assert.equal(music.step(cells,100),cells[4]);assert.equal(music.step(cells,200),undefined);
 assert.equal(music.step(cells,410),cells[5]);assert.equal(music.step([...cells],800),undefined);
 assert.ok(!music.playing);
 assert.equal(new Set(pigments.map((_,i)=>soundLayers({kind:'construct',animal:noteCode(i)})[0].from)).size,8);
 assert.equal(patterns.length*pigments.length,32);
});

import {MagicBook,bookKey,figure,validFigure,helpers,spells,along} from './magicBook.ts';
import {pens} from './MeadowFriends.tsx';
import {DOOR,SAPLING} from './building.ts';

test('five editable helpers keep their heart and save their own pattern across worlds',()=>{
 const db=new Map<string,string>(),store={getItem:(k:string)=>db.get(k)??null,setItem:(k:string,v:string)=>{db.set(k,v);return true;}};
 const album=new MagicBook(store);
 for(const [id] of helpers.entries()){
  const f=figure(id);assert.ok(validFigure(f));
  f.hue=(id+3)%8;f.rows[0]='3'+f.rows[0].slice(1);assert.ok(album.awaken(f));
  assert.deepEqual(new MagicBook(store).current,f);f.rows.fill('.........');assert.ok(!album.awaken(f));
 }
 assert.equal(Object.keys(new MagicBook(store).figures).length,5);
 db.set(bookKey,JSON.stringify({v:1,active:1,figures:{1:{id:1,rows:['.']}}}));
 assert.equal(new MagicBook(store).active,-1);
});
test('treasure rooms require distinct deep digs and preserve rewards after filling, undo and reload',()=>{
 const db=new Map(),store={getItem:(k:string)=>db.get(k)??null,setItem:(k:string,v:string)=>{db.set(k,v);return true;}};
 const g=new Game();g.startAdventure();g.book=new MagicBook(store);g.craft.begin(g);
 const points=g.craft.candidates(g).slice(0,7);assert.equal(g.book.open(1),false);
 for(const [i,p] of points.entries()){
  for(let n=0;n<3;n++)assert.ok(g.craft.dig(g,p));
  assert.equal(g.book.count,Math.min(i+1,6));g.craft.undo(g);
  assert.ok(g.craft.dig(g,p));assert.equal(g.book.count,Math.min(i+1,6));
  if(i===1){assert.ok(g.book.open(1));assert.ok(!g.book.open(1));}
  if(i===3){assert.ok(g.book.open(2));assert.equal(g.book.active,0);}
 }
 const after=new MagicBook(store);assert.equal(after.count,6);assert.equal(after.loot,3);assert.equal(after.room,false);
});
test('spells use one slot each, do not spend building blocks, grant a real shield and respect pause',()=>{
 const g=new Game();g.startAdventure();g.crowd=[];const m=g.magic;
 assert.ok(m.cast(g,'wall'));g.invulnerable=0;g.damage();assert.equal(g.health,5);
 assert.ok(m.cast(g,'wall'));assert.equal(m.structures.length,1);
 assert.ok(m.cast(g,'ice'));assert.ok(m.speed(g)>1);
 g.mode='paused';assert.equal(m.cast(g,'gate'),false);g.update(.05,idle());assert.equal(g.elapsed,0);g.mode='playing';
 assert.ok(m.cast(g,'tower'));assert.ok(m.cast(g,'bridge'));assert.ok(m.cast(g,'spring'));
 assert.ok(!m.cast(g,'gate'));assert.ok(g.player.vy>10);
 for(let i=0;i<41;i++)g.update(.05,idle());
 const start={...g.player};assert.ok(m.cast(g,'gate'));assert.ok(distance(start,g.player)>=2);assert.ok(g.canMove(g.player));
 assert.equal(m.structures.length,spells.length);assert.equal(g.craft.field(g).cells.length,0);
 g.flying=true;assert.ok(!m.cast(g,'wall'));g.flying=false;g.elapsed=60;m.tick(g,.05);assert.equal(m.structures.length,1);
});
test('bridge crosses the river on foot and remains underneath until the player reaches land',()=>{
 const g=new Game();g.startAdventure();Object.assign(g.player,{x:55,z:BRIDGE.z+9,yaw:Math.PI});
 const from={...g.player},river=along(from,Math.PI,8);assert.ok(!g.canMove(river));assert.ok(g.magic.cast(g,'bridge'));assert.ok(g.canMove(river));
 for(let n=0;n<32;n++)g.move(g.player,0,-.25);
 assert.ok(distance(g.player,river)<.1);assert.ok(!g.magic.cast(g,'bridge'));assert.ok(Number.isFinite(surfacePlane(g,g.player,false).y));
 for(let n=0;n<36;n++)g.move(g.player,0,-.25);
 assert.ok(Math.abs(g.player.z-BRIDGE.z)>7);assert.ok(g.canMove(g.player));
 const c=new Game();c.mode='playing';c.inCave=true;Object.assign(c.player,{x:17,z:-50});assert.ok(c.magic.cast(c,'bridge'));assert.equal(c.caveBoards,3);assert.ok(c.canMove({x:17,z:-54}));
});
test('triple combo is earned by three connections and clears nearby magic',()=>{
 const g=new Game();g.startAdventure();g.crowd=[];
 const e=g.enemies[0];Object.assign(e,{x:0,z:10,hp:8,maxHp:8});for(let i=0;i<3;i++){g.attackCooldown=0;g.elapsed+=.6;updateSword(g,.05,idle(),true);}
 assert.equal(g.magic.blast.at,g.elapsed);assert.equal(g.magic.combo,0);assert.equal(e.hp,4);assert.ok(g.magic.slow>0);
 g.elapsed+=4;g.magic.strike(g);g.elapsed+=2;g.magic.strike(g);assert.equal(g.magic.combo,1);
});
test('helpers protect, heal, find and pull diamonds, release a curse and fly with the hero',()=>{
 const g=new Game();g.startAdventure();g.crowd=[];
 g.book.awaken(figure(1));g.damage();assert.equal(g.health,5);g.invulnerable=0;g.damage();assert.equal(g.health,4);
 g.book.awaken(figure(4));g.magic.tick(g,.05);assert.equal(g.health,5);
 g.book.awaken(figure(3));g.magic.tick(g,.05);assert.ok(g.magic.sniff);
 g.book.awaken(figure(2));Object.assign(g.player,{x:GEMS[0].x,z:GEMS[0].z+5});g.update(.05,idle());assert.ok(g.gems.has(0));
 g.book.awaken(figure(0));g.magic.nextAid=0;const e=g.enemies[0];Object.assign(e,{x:g.player.x+1,z:g.player.z+1});const life=e.hp;g.magic.tick(g,.05);assert.ok(e.hp<life);
 const h=new Game();h.startAdventure();h.book.awaken(figure(0));h.flying=true;h.flightY=h.flightPlane;
 const bird=h.crowd.find(a=>a.air)!;bird.x=h.player.x;bird.z=h.player.z-6;h.magic.tick(h,.05);assert.equal(h.swordBalls.length,1);
});
test('a tower rescues a nearby animal but never removes the guardian shield',()=>{
 const g=new Game();g.startAdventure();assert.ok(g.magic.cast(g,'tower'));const tower=g.magic.structures[0];g.elapsed=1;
 const animal=g.crowd.find(e=>!e.air)!;g.crowd=[animal];Object.assign(animal,{x:tower.x+2,z:tower.z,hp:1,kind:0});g.magic.tick(g,.05);assert.equal(animal.hp,0);
 const b=g.enemies[12];Object.assign(b,{x:tower.x,z:tower.z});g.hitEnemy(b,99);g.elapsed+=4;g.magic.tick(g,.05);assert.equal(b.hp,6);assert.equal(g.rootsActive,true);
});
test('both final storms allow a wall, a spring crystal, the treasure and postgame building',()=>{
 for(const level of ['forest','desert'] as const){
  const g=new Game(undefined,level);g.startAdventure();g.crowd=[];g.enemies.slice(0,12).forEach(e=>e.hp=0);
  const boss=g.enemies[12];Object.assign(g.player,{x:boss.x,z:boss.z+4});g.gems=new Set(g.layout.gems.map((_,i)=>i));g.shrines=new Set([0,1,2]);
  g.magic.tick(g,.05);g.elapsed+=3.1;g.magic.tick(g,.05);assert.ok(g.magic.stormWarning>0);
  g.magic.cast(g,'wall');g.elapsed+=3;g.invulnerable=0;g.magic.tick(g,.05);assert.equal(g.health,5);
  g.hitEnemy(boss,10);g.magic.tick(g,.05);assert.ok(g.magic.crystal);assert.ok(g.magic.cast(g,'spring'));
  for(let i=0;i<35;i++)g.update(.05,idle());assert.ok(g.magic.crystalClaimed);assert.equal(g.rootsActive,false);
  g.hitEnemy(boss,8);Object.assign(g.player,g.layout.chest);g.interact();assert.equal(g.mode,'won');g.explore();assert.equal(g.mode,'playing');assert.ok(g.freePlay);
  assert.ok(validateSave(g.save()));const after=new Game(g.save());assert.ok(after.freePlay);after.mode='playing';assert.ok(after.craft.begin(after));
 }
});
test('living home opens the doorway and removing a fence returns friends to the meadow',()=>{
 const lot=new CreativeBuild(),origin={x:9,y:0,z:9,kind:0};
 assert.ok(lot.stamp(design('lodge',origin,0)));const door=lot.cells.find(c=>c.kind===DOOR)!;
 assert.ok(!lot.blocksWalking({x:BUILD_LOT.x+door.x+.5,z:BUILD_LOT.z+door.z+.5}));
 const pen=design('pen',origin,0);assert.equal(pens(pen).length,1);assert.equal(pens(pen.slice(1)).length,0);
 const g=new Game();g.startAdventure();g.enterBuild();g.mode='building';assert.ok(g.build.stamp(design('orchard',origin,0)));
 assert.ok(g.build.cells.some(c=>c.kind===SAPLING));for(let i=0;i<440;i++)g.update(.05,idle());assert.equal(g.book.growth,3);
});

test('home plans leave separate plots, working gates and a clear path to the front door',()=>{
 for(const order of [ ['lodge','pen','orchard','pond','fountain','cup'], ['cup','pond','fountain','orchard','pen','lodge'] ] as Plan[][]){
  const g=new Game();g.startAdventure();
  for(const id of order){
   const q=homeSite(g.build,id);assert.ok(q,id);
   assert.ok(g.build.stamp(design(id,q,0)),id);
   if(id==='pen')for(let turn=0;turn<4;turn++)assert.equal(pens(design(id,q,turn)).length,1);
  }
  g.visitHome();
  const door=g.build.cells.find(c=>c.kind===DOOR)!;
  assert.equal(g.player.x,BUILD_LOT.x+door.x+.5);
  for(let z=g.player.z;z>BUILD_LOT.z+door.z-.5;z-=.12)assert.ok(g.canMove({x:g.player.x,z}));
 }
});
test('repeated casting cannot raise a bridge or carry wall protection away',()=>{
 const g=new Game();g.startAdventure();assert.ok(g.magic.cast(g,'bridge'));const height=g.standing(g.player);
 for(let i=0;i<4;i++){assert.ok(g.magic.cast(g,'bridge'));assert.equal(g.standing(g.player),height);}
 assert.ok(g.magic.cast(g,'wall'));assert.ok(g.magic.protection(g));g.player.x+=10;assert.ok(!g.magic.protection(g));
});

import {askWolf,countProjects,Journey,nextStep} from './journey.ts';
test('wolf help gives a route and a single spoken hint, respecting free exploration and reduced motion',()=>{
 const g=quietGame();g.calm=true;const yaw=g.cameraYaw;const spoken=g.voiceHintId;
 assert.equal(askWolf(g),true);assert.ok(g.guide.path.length);assert.equal(g.cameraYaw,yaw);
 assert.equal(g.voiceHintId,spoken+1);assert.ok(g.guide.until>g.elapsed);
 g.freePlay=true;assert.equal(askWolf(g),false);assert.match(nextStep(g),/postavíme/);
});
test('wolf suggests a landing in flight and never traces a walking route through the sky',()=>{
 const g=quietGame();g.flying=true;
 assert.equal(askWolf(g),true);assert.match(g.voiceHint,/Přistaň/);assert.deepEqual(g.guide.path,[]);
 g.mode='paused';assert.equal(askWolf(g),false);
});
test('tower challenge counts only consecutive blocks within one world',()=>{
 const cells=Array.from({length:6},(_,y)=>({x:2,y,z:2,kind:1,finish:24}));
 assert.deepEqual(countProjects([cells]),[0,5,6]);
 assert.deepEqual(countProjects([cells.slice(0,3),cells.slice(3)]),[0,5,3]);
 assert.equal(countProjects([cells.filter(c=>c.y!==2)])[2],3);
});
test('badges survive undo and a fresh visit, and are not awarded twice',()=>{
 let value:string|null=null;
 const store={getItem:()=>value,setItem:(_key:string,v:string|null)=>{value=v;return true;}};
 const g=quietGame(),journey=new Journey(store);
 journey.inspect(g);assert.equal(journey.earned,0);
 assert.ok(g.build.stamp([0,1,2].map(x=>({x:x+2,y:0,z:2,kind:4}))));
 journey.inspect(g);assert.equal(journey.earned,1);assert.equal(journey.fresh,0);
 g.build.undo();journey.inspect(g);assert.equal(journey.counts[0],0);assert.equal(journey.earned,1);
 const resumed=new Journey(store);assert.equal(resumed.earned,1);
 g.build.redo();resumed.inspect(g);assert.equal(resumed.fresh,-1);
 value='99999';assert.equal(new Journey(store).earned,0);
});

import {nearbyNest,roosts} from './nests.ts';
test('Magic Edition: three separate gates unlock one persistent plan in both worlds',()=>{
 const data=new Map<string,string>(),store={getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>{data.set(key,value);return true;}};
 for(const level of ['forest','desert'] as const){
  const g=new Game(undefined,level);g.startAdventure();g.book=new MagicBook(store);g.craft=new WorldCraft(store);
  const c=g.craft;
  if(!g.desert){
   assert.ok(c.begin(g));c.selectPlan(g,'nest');assert.equal(c.validPreview,false);c.finish(g);
  }
  g.toggleFlight();
  for(const i of [1,1,0,2]){
   const r=g.layout.rings[i];Object.assign(g.player,r);g.flightY=r.y-1;g.flightTargetY=r.y-1;g.update(.05,idle());
   assert.equal(g.sky.newNest,i===2);
   if(i!==2&&!g.desert)assert.equal(g.book.skyBadges,0);
  }
  assert.equal(g.flightRings.size,3);assert.equal(g.gems.size,0);
  assert.equal(new MagicBook(store).skyBadges,g.desert?3:1);
  assert.ok(validateSave(g.save()));
  g.toggleFlight();
  for(let i=0;i<200&&(g.flying||g.landing);i++)g.update(.05,idle());
  assert.ok(!g.flying&&!g.landing);
  assert.ok(c.begin(g));assert.equal(c.plan,'nest');assert.ok(c.validPreview,level+' plan near final gate');
  assert.ok(c.commit(g));const f=c.field(g),sites=roosts(f.cells);assert.equal(sites.length,1);
  assert.equal(nearbyNest(g,sites),sites[0]);
  assert.deepEqual(roosts(new WorldCraft(store).field(g).cells),sites);
  c.undo(g);assert.equal(roosts(f.cells).length,0);c.undo(g,true);assert.deepEqual(roosts(f.cells),sites);
  const anchor=f.cells.find(cell=>cell.nest)!;
  c.erase=true;assert.ok(c.edit(g,anchor));assert.equal(roosts(f.cells).length,0);
  c.undo(g);assert.deepEqual(roosts(f.cells),sites);
  c.finish(g);assert.equal(nearbyNest(g,sites),sites[0]);
  g.flying=true;assert.equal(nearbyNest(g,sites),undefined);
 }
});
test('Magic Edition: meadow nest keeps its anchor, lock and independent undo history',()=>{
 const g=new Game();g.startAdventure();g.visitHome();g.book.awardNest(false);g.sky.newNest=true;
 assert.ok(g.enterBuild());const b=g.build;
 assert.equal(b.plan,'nest');assert.equal(g.sky.newNest,false);
 assert.ok(b.stamp(b.preview));
 const sites=roosts(b.cells,true);assert.equal(sites.length,1);assert.equal(nearbyNest(g,sites),sites[0]);
 assert.deepEqual(roosts(new CreativeBuild(b.save()).cells,true),sites);
 b.undo();assert.deepEqual(roosts(b.cells,true),[]);
 g.leaveBuild();g.inCave=true;g.mode='playing';g.craft.begin(g);g.craft.selectPlan(g,'nest');assert.equal(g.craft.validPreview,false);
});
