import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,validateSave} from './game.ts';
import {BRIDGE} from './valleyLayout.ts';
import {CAVE} from './adventure.ts';
import {caveWalkable,panelCenter,spans} from './crystalBridge.ts';
import {profileKeys,profiles,savedProfile,budgetRatio,ResolutionBudget,frameStats} from './graphics.ts';
import {blendPad,stepGame} from './controls.ts';
import {clearApproach,perceive} from './perception.ts';
import {surfaceAt,waterMix} from './soundscape.ts';
import {footArc,legAngles} from './characterMotion.ts';
import {random} from './map.ts';

const idle=()=>({x:0,z:0,attack:false,jump:false,magic:false,interact:false});
test('all profiles migrate, fit limits, downshift and recover with hysteresis',()=>{
 assert.equal(savedProfile('low',false),'performance');
 assert.equal(savedProfile('high',true),'high');
 assert.equal(savedProfile(null,true),'balanced');
 assert.equal(profileKeys.length,5);
 for(const key of profileKeys){
  assert.ok(budgetRatio(key,4096,3200,3,4096)<=1);
  const max=profiles[key].dpr,budget=new ResolutionBudget();
  let ratio:number=max;
  for(let i=0;i<720;i++)ratio=budget.sample(.04,ratio,max,key);
  if(key==='cinematic')assert.equal(ratio,max);
  else assert.ok(ratio<max&&ratio>=profiles[key].floor);
  const low=ratio;
  if(key!=='cinematic')assert.equal(low,profiles[key].floor);
  for(let i=0;i<800;i++)ratio=budget.sample(.015,ratio,max,key);
  assert.ok(key==='cinematic'||ratio>low);
 }
 const stats=frameStats([...Array(99).fill(10),100])!;
 assert.equal(stats.low1,10);assert.equal(stats.p99Ms,10);assert.equal(stats.frames,100);
});
test('walking, installing each span and reloading leads to the wreath and back',()=>{
 let game=new Game();game.mode='playing';Object.assign(game.player,CAVE.entry);game.interact();
 assert.ok(game.inCave);
 const old=game.save();delete old.moments!.boards;old.player=panelCenter(1);
 const restored=new Game(old);assert.ok(restored.canMove(restored.player));assert.equal(restored.caveBoards,0);
 old.moments!.boards=4;assert.ok(!validateSave(old));
 for(let i=0;i<spans;i++){
  assert.ok(!game.canMove(panelCenter(i)));
  for(let j=0;j<90&&!game.canBuildPanel;j++)stepGame(game,1/30,{...idle(),z:-1});
  assert.ok(game.canBuildPanel);game.health=2;
  stepGame(game,.05,{...idle(),interact:true});
  assert.equal(game.caveBoards,i+1);assert.ok(game.canMove(panelCenter(i)));
  assert.equal(surfaceAt(game),i?'wood':'stone');
  const saved=game.save();assert.ok(validateSave(saved));
  game=new Game(saved);game.mode='playing';
 }
 for(let i=0;i<45;i++)game.update(1/30,{...idle(),z:-1});
 game.interact();assert.ok(game.secretFound);
 for(let i=0;i<110;i++)game.update(1/30,{...idle(),z:1});
 game.interact();assert.ok(!game.inCave);
});
test('240 deterministic traversals validate both banks, restored deck and burst budgets',()=>{
 const rng=random(99226),g=new Game();
 g.inCave=true;g.mode='playing';
 for(let i=0;i<240;i++){
  const side=i%2?1:-1,x=17+side*(2.1+4*rng());
  const dt=[1/30,1/60,1/120,.05][i%4];
  g.caveBoards=i%4;
  for(let z=-49;z>=-60;z-=dt*3.64){
   assert.ok(caveWalkable({x,z},g.caveBoards));
   assert.equal(g.canMove({x:17,z}),z>=-51-2*g.caveBoards||z<=-57);
  }
  g.burst({x,z:-54},'#ddccbb',95);g.animateParticles(dt);
  assert.ok(g.particles.length<=160);
 }
 for(let i=0;i<100;i++)g.animateParticles(.02);
 assert.equal(g.particles.length,0);
});
test('solid cover hides the player, memory expires and story gives a longer warning',()=>{
 const g=new Game();g.mode='playing';
 const enemy=g.enemies[3];Object.assign(enemy,{x:10,z:BRIDGE.z+9});
 Object.assign(g.player,{x:10,z:BRIDGE.z+12});
 assert.ok(perceive(g,enemy).visible);
 Object.assign(g.player,{x:10,z:BRIDGE.z-9});g.elapsed=1;
 assert.ok(!clearApproach(g,enemy,g.player));assert.ok(!perceive(g,enemy).visible);
 assert.equal(perceive(g,enemy).goal.z,BRIDGE.z+12);
 g.elapsed=5;assert.notEqual(perceive(g,enemy).goal.z,BRIDGE.z-9);
 const warning=(story:boolean)=>{
  const q=new Game();q.mode='playing';q.difficulty=story?'story':'adventure';
  q.enemies.forEach(e=>{if(e.id!==1)e.hp=0;});
  const cow=q.enemies[1];cow.cooldown=0;Object.assign(q.player,{x:cow.x,z:cow.z+6});
  q.update(.05,idle());return cow.windup;
 };
 assert.ok(warning(true)>warning(false));
});
test('frame subdivision consumes a single tap and standard pad buttons trigger on edges',()=>{
 const game=new Game();game.mode='playing';
 stepGame(game,.14,{...idle(),attackTap:true});assert.equal(game.swingId,1);
 const pad={axes:[.08,-1,.4],buttons:Array.from({length:16},(_,i)=>({pressed:[0,1,4,9].includes(i)}))} as Gamepad;
 const first=blendPad(idle(),pad,0),held=blendPad(idle(),pad,first.buttons);
 assert.equal(first.merged.x,0);assert.ok(first.merged.z<-.99);
 assert.ok(first.pause&&first.flight&&first.merged.interact&&first.merged.jumpTap);
 assert.ok(!held.pause&&!held.flight&&!held.merged.interact&&!held.merged.jumpTap);
});
test('water follows actual map coordinates, camera orientation and restored oases',()=>{
 const g=new Game();Object.assign(g.player,BRIDGE);
 assert.equal(surfaceAt(g),'wood');assert.ok(waterMix(g).gain>0);
 Object.assign(g.player,{x:CAVE.entry.x-3,z:CAVE.entry.z});const right=waterMix(g).x;
 g.cameraYaw=Math.PI;assert.ok(right>0&&waterMix(g).x<0);
 const d=new Game(undefined,'desert');Object.assign(d.player,d.layout.shrines[0]);
 assert.equal(waterMix(d).gain,0);d.shrines.add(0);assert.ok(waterMix(d).gain>0);
});

test('200 cave runs at mixed frame rates place three spans, collect the prize and exit',()=>{
 const rng=random(84201);
 for(let i=0;i<200;i++){
  const g=new Game();
  g.mode='playing';g.difficulty=i%2?'story':'adventure';
  Object.assign(g.player,CAVE.entry);g.interact();
  g.player.x+=rng()*2.9-1.45;
  g.health=2;g.magicCooldown=10;
  let delay=0,elapsed=0;
  while(g.inCave&&elapsed<14){
   const dt=[1/30,1/60,1/120,.08][i%4]*(.7+rng()*.6);
   const build=g.canBuildPanel&&delay<=0;
   const claim=g.player.z<=-58.5&&!g.secretFound;
   const exit=g.secretFound&&g.player.z>=-47.6;
   stepGame(g,dt,{...idle(),z:g.secretFound?1:-1,interact:build||claim||exit});
   if(build)delay=.25+rng()*.65;
   delay-=dt;elapsed+=dt;
   assert.ok(g.canMove(g.player),'valid footing at run '+i);
  }
  assert.ok(!g.inCave&&g.secretFound&&g.caveBoards===3,'completed run '+i);
  assert.equal(g.health,5);
  assert.equal(g.magicCooldown,0);
  assert.ok(validateSave(g.save()));
 }
});

test('walking keeps the foot down during contact and bends both joint orientations without overextension',()=>{
 const fullTurn=2*Math.PI;
 for(let i=0;i<120;i++){
  const t=i/120;
  const foot=footArc(t*fullTurn,1,.21,.15);
  assert.equal(foot.lift===0,t<.62);
  assert.ok(Math.abs(foot.z)<=.21+.0001);
 }
 for(const direction of [1,-1]){
  const {hip,bend}=legAngles(.14,.55,.34,.33,direction);
  assert.equal(Math.sign(bend),direction);
  assert.ok(Math.abs(.34*Math.sin(hip)+.33*Math.sin(hip+bend)+.14)<.00001);
  assert.ok(Math.abs(.34*Math.cos(hip)+.33*Math.cos(hip+bend)-.55)<.00001);
  assert.ok(Number.isFinite(legAngles(100,100,.34,.33,direction).bend));
 }
});
import {surfacePlane,offset} from './walkSurface.ts';
import {rigs,stride,advanceFeet} from './footsteps.ts';
import {groundPose} from './groundPose.ts';
import {VALLEY_FOOTBRIDGES,valleyElevation} from './valleyLayout.ts';
import {desertDune,desertHeight} from './desert.ts';
import {followPoint,updateWolf} from './companion.ts';
import {soundLayers} from './soundDesign.ts';

test('visual ground follows both triangulations of the dunes, not the quantized collision surface',()=>{
 const g=new Game(undefined,'desert');
 for(const low of [true,false]){
  const h=low?2.5:1.25,x=-112+Math.round(103/h)*h,z=-342+Math.round(308/h)*h;
  const a=desertDune({x,z}),b=desertDune({x:x+h,z}),c=desertDune({x,z:z+h}),d=desertDune({x:x+h,z:z+h});
  for(const [u,v,y] of [[.25,.25,a*.5+b*.25+c*.25],[.75,.75,d*.5+b*.25+c*.25],[.5,.5,(b+c)*.5]]){
   const p={x:x+h*u,z:z+h*v};
   assert.ok(Math.abs(surfacePlane(g,p,low).y-y)<1e-8);
   assert.equal(g.floor(p),desertHeight(p));
  }
 }
});

test('boots and paws use the actual top of boards including the last row',()=>{
 const g=new Game();
 for(const sign of [-1,1]){
  const p={x:BRIDGE.x,z:BRIDGE.z+sign*10.3};
  assert.equal(surfaceAt(g,p),'wood');
  assert.equal(surfacePlane(g,p,false).y,valleyElevation(BRIDGE.z)+.275);
  for(const b of VALLEY_FOOTBRIDGES){
   const p={x:b.x+sign*13.4,z:b.z};
   assert.equal(surfaceAt(g,p),'wood');
   assert.equal(surfacePlane(g,p,true).y,b.y+.175);
  }
 }
 g.inCave=true;g.caveBoards=3;
 assert.deepEqual(surfacePlane(g,panelCenter(0),false),{y:0,dx:0,dz:0});
});

test('ground contact cancels forward motion for each stride at full speed',()=>{
 for(const walker of ['vicky','wolf','chicken'] as const){
  const r=rigs[walker];
  for(let i=0;i<100;i++){
   const distance=i/100*2*r.scale*r.reach;
   const arc=stride(walker,0,distance*r.rate,1);
   assert.equal(arc.lift,0);
   assert.ok(Math.abs(distance+arc.z*r.scale-r.reach*r.scale)<1e-7);
  }
 }
});

test('ankle height matches the dune on both uphill and downhill steps and joints stay finite',()=>{
 const g=new Game(undefined,'desert');
 for(const low of [true,false])for(const walker of ['vicky','chicken','wolf'] as const){
  const r=rigs[walker];
  let maxError=0;
  for(let f=0;f<120;f++){
   const center={x:-12,z:-31+f*.01},yaw=f%2?Math.PI:0,phase=f/120*2*r.scale*r.reach*r.rate;
   const pose=groundPose(g,low,walker,center,yaw,phase,1);
   assert.ok(pose.legs.every(leg=>Object.values(leg).every(Number.isFinite)));
   const foot=pose.legs[0];
   const legHeight=r.hip-r.upper*foot.stretch*Math.cos(foot.hip)-r.lower*Math.cos(foot.hip+foot.bend);
   const legZ=(walker==='wolf'?-.405:0)-r.upper*foot.stretch*Math.sin(foot.hip)-r.lower*Math.sin(foot.hip+foot.bend);
   const y=pose.y+r.scale*(legHeight*Math.cos(pose.pitch)-legZ*Math.sin(pose.pitch));
   const z=r.scale*(legHeight*Math.sin(pose.pitch)+legZ*Math.cos(pose.pitch));
   const ankle=offset(center,yaw,-r.scale*r.side,z),ground=surfacePlane(g,ankle,low);
   const sole=r.sole*r.scale*Math.hypot(1,ground.dx,ground.dz);
   maxError=Math.max(maxError,Math.abs(y-ground.y-sole));
  }
  assert.ok(maxError<.01,walker+' maximum ankle error '+maxError);
 }
});

test('a contact has a fixed world position regardless of time step and emits a surface sound once',()=>{
 const g=new Game(undefined,'desert');g.mode='playing';
 const results=[];
 for(const n of [24,48,96,144]){
  g.heroGait=0;g.tracks.length=0;g.soundQueue.clear();
  Object.assign(g.player,{x:0,z:12,yaw:Math.PI});
  for(let i=0;i<n;i++){
   const before={...g.player};g.player.z-=3.6/n;g.elapsed+=1/n;
   advanceFeet(g,'vicky',before,1/n,true);
  }
  assert.deepEqual(g.soundQueue.drain(),Array(4).fill({kind:'step',surface:'sand'}));
  assert.equal(g.tracks.length,4);
  results.push(g.tracks.map(p=>[p.x.toFixed(5),p.z.toFixed(5)]));
 }
 for(const result of results)assert.deepEqual(result,results[0]);
 const layers=(['sand','grass','stone','wood'] as const).map(surface=>JSON.stringify(soundLayers({kind:'step',surface})));
 assert.equal(new Set(layers).size,4);
});

test('jump, flight, standing still and pressing against a solid wall make no walking sounds',()=>{
 const g=new Game();g.mode='playing';g.inCave=true;g.caveBoards=0;
 Object.assign(g.player,{x:17,z:-51,y:0,yaw:Math.PI});Object.assign(g.wolf,{x:15,z:-48});
 for(let i=0;i<20;i++)g.update(.05,{...idle(),z:-1});
 assert.equal(g.heroGait,0);
 assert.equal(g.soundQueue.drain().filter(e=>e.kind==='step').length,0);
 g.inCave=false;Object.assign(g.player,{x:0,z:12});Object.assign(g.wolf,{x:-1.6,z:13});
 for(let i=0;i<10;i++)g.update(.05,{...idle(),jump:i===0,z:-1});
 assert.ok(g.player.y>0);
 assert.equal(g.soundQueue.drain().filter(e=>e.kind==='step').length,0);
 g.toggleFlight();
 for(let i=0;i<24;i++)g.update(.05,{...idle(),z:-1});
 assert.ok(g.flying);
 assert.equal(g.soundQueue.drain().filter(e=>e.kind==='step').length,0);
 assert.equal(g.tracks.filter(p=>p.walker!=='wolf').length,0);
});

test('the wolf stays inside the rail and follows across all three installed spans',()=>{
 const g=new Game();g.mode='playing';g.inCave=true;g.caveBoards=3;g.wolfHeading=Math.PI;
 Object.assign(g.wolf,{x:15.55,z:-48,yaw:Math.PI});
 for(let i=0;i<75;i++){
  Object.assign(g.player,{x:17,z:-49-i*.147});
  Object.assign(g.velocity,{x:0,z:-3.5});g.elapsed+=.04;
  updateWolf(g,.04);
  assert.ok(g.canMove(g.wolf));
  if(g.wolf.z< -51&&g.wolf.z> -57)assert.ok(g.wolf.x>15.45&&g.wolf.x<18.55);
 }
 assert.ok(g.wolf.z< -57);
 g.inCave=false;
 Object.assign(g.player,{x:BRIDGE.x-4.9,z:BRIDGE.z});
 assert.ok(Math.abs(followPoint(g).x-BRIDGE.x)<=4.2+1e-8);
 for(const b of VALLEY_FOOTBRIDGES){
  Object.assign(g.player,{x:b.x,z:b.z-2.2});g.wolfHeading=Math.PI/2;
  assert.ok(Math.abs(followPoint(g).z-b.z)<=2);
 }
});

test('only soft ground retains prints, the trail is bounded and checkpoint reset clears it',()=>{
 const g=new Game(undefined,'desert');g.mode='playing';
 for(let i=0;i<1000;i++){
  const p={...g.wolf};g.wolf.z-=.2;g.elapsed+=.05;
  advanceFeet(g,'wolf',p,.05,true);
 }
 assert.equal(g.tracks.length,72);
 assert.ok(g.tracks.every(t=>t.walker==='wolf'&&t.surface==='sand'&&g.elapsed-t.time<13));
 assert.ok(!('tracks' in g.save()));
 g.continue();assert.equal(g.tracks.length,0);
 const forest=new Game();forest.mode='playing';forest.inCave=true;forest.caveBoards=3;
 Object.assign(forest.player,{x:17,z:-52,yaw:Math.PI});
 for(let i=0;i<60;i++){
  const p={...forest.player};forest.player.z-=.1;
  advanceFeet(forest,'vicky',p,.05,true);
 }
 assert.equal(forest.tracks.length,0);
 const events=forest.soundQueue.drain();
 assert.ok(events.some(e=>e.surface==='wood')&&events.some(e=>e.surface==='stone'));
});

test('pavement lifts the sole at the forest entrance but leaves grass untouched',()=>{
 const g=new Game();
 const road=surfacePlane(g,{x:0,z:12},true),grass=surfacePlane(g,{x:5,z:12},false);
 assert.ok(road.y>.07&&road.y<.09);
 assert.equal(grass.y,0);
});

test('the rear paw registers in the front print without leaving a double image',()=>{
 const g=new Game(undefined,'desert');g.mode='playing';g.wolf.yaw=Math.PI;
 for(let i=0;i<60;i++){
  const p={...g.wolf};g.wolf.z-=.18;
  g.elapsed+=.05;advanceFeet(g,'wolf',p,.05,true);
 }
 assert.ok(g.tracks.length>=15&&g.tracks.length<=18);
 for(let i=1;i<g.tracks.length;i++)
  assert.ok(Math.hypot(g.tracks[i].x-g.tracks[i-1].x,g.tracks[i].z-g.tracks[i-1].z)>.2);
});

import {welcomeGrove,woodlandFloor,vergeSites,entranceTrees,trailLamps} from './groves.ts';
import {basins,riverBank} from './riverbank.ts';
import {cottageCraft,bridgeCraft,castleCraft,cottageColors} from './valleyCraft.ts';
import {FOREST_COTTAGES,reservedForestPlace} from './forestPlaces.ts';
import {inBuildLot} from './building.ts';
import {valleyWaterSurface} from './valleyLayout.ts';
import {waterGeometry} from './waterGeometry.ts';
import {spellMotion,sparkleEnvelope} from './spellMotion.ts';

test('flowering boughs use existing forest trees and the trail planting respects reserved areas',()=>{
 const game=new Game(),trees=game.layout.obstacles,selected=entranceTrees(trees);
 assert.ok(selected.length>=4);
 assert.equal(new Set(selected).size,selected.length);
 for(const tree of selected){
  assert.ok(trees.includes(tree));
  assert.equal(tree.kind,'tree');
  assert.ok(Math.abs(tree.x)>7);
 }
 const sites=vergeSites();
 assert.ok(sites.length>90);
 assert.deepEqual(sites,vergeSites());
 for(const p of sites){
  assert.equal(valleyWaterSurface(p),undefined);
  assert.ok(!reservedForestPlace(p,1)&&!inBuildLot(p,2));
  assert.ok(Math.abs(p.z-BRIDGE.z)>=13);
 }
});

test('indexed scenery has valid attributes and bounded budgets for both detail levels',()=>{
 const game=new Game(),trees=game.layout.obstacles;
 const original=JSON.stringify(trees);
 assert.equal(new Set(cottageColors.map(p=>p[0])).size,FOREST_COTTAGES.length);
 let high=0;
 for(const low of [false,true]){
  const pieces=[
   welcomeGrove(trees,low),...woodlandFloor(low),
   ...basins.map((_,i)=>riverBank(i,low)),
   ...FOREST_COTTAGES.flatMap((_,i)=>cottageCraft(i,low)),
   ...bridgeCraft(),...castleCraft(),...trailLamps()
  ];
  let triangles=0,bytes=0;
  for(const g of pieces){
   const count=g.attributes.position.count;
   assert.ok(g.boundingSphere&&g.boundingSphere.radius>0);
   assert.ok(g.index&&g.index.count%3===0);
   assert.ok(g.index.array.every(v=>v>=0&&v<count));
   triangles+=g.index.count/3;bytes+=g.index.array.byteLength;
   for(const a of Object.values(g.attributes)){
    assert.equal(a.count,count);
    assert.ok(a.array.every(Number.isFinite));
    bytes+=a.array.byteLength;
   }
   g.dispose();
  }
  assert.ok(triangles<(low?160000:225000));
  assert.ok(bytes<(low?15:20)*1024*1024);
  if(low)assert.ok(triangles<high*.8);else high=triangles;
 }
 assert.equal(JSON.stringify(trees),original);
});

test('cascade UVs run up the curtain and downstream across only the receiving pool',()=>{
 const g=waterGeometry([{p:[4,8,-2],fall:true,w:4,h:8},{p:[4,4,0],pool:true,w:6,h:4},{p:[4,4,4],w:6,h:4}]);
 const {position,uv,waterFlow,normal}=g.attributes;
 assert.equal(position.count,18);
 for(let i=0;i<18;i++){
  assert.equal(uv.getX(i),position.getX(i)-4);
  assert.equal(uv.getY(i),i<6?position.getY(i)-4:position.getZ(i)+(i<12?2:-2));
  assert.equal(waterFlow.getX(i),Number(i<6));
  assert.equal(waterFlow.getY(i),Number(i>=6&&i<12));
  assert.equal(waterFlow.getW(i),i>=6&&i<12?8:0);
  assert.equal(i<6?normal.getZ(i):normal.getY(i),1);
 }
 g.dispose();
});

test('spell visuals follow the original radius for two seconds and respect reduced motion',()=>{
 assert.equal(spellMotion(0,false),null);
 assert.equal(spellMotion(10,false),null);
 for(let i=0;i<200;i++){
  const t=i/100,a=spellMotion(12-t,false)!,b=spellMotion(12-t,true)!;
  assert.ok(Math.abs(a.radius-(1+4*t))<1e-8);
  assert.ok(a.radius<9&&a.radius===b.radius);
  assert.equal(b.turn,0);
  assert.ok(a.opacity>b.opacity&&a.opacity<=1&&b.opacity>=0);
  assert.ok(sparkleEnvelope(t)>=0&&sparkleEnvelope(t)<=1);
 }
 assert.equal(sparkleEnvelope(-.1),0);
 assert.equal(sparkleEnvelope(1.35),0);
});

import {DirectionalLight,Frustum,Matrix4,PerspectiveCamera,Vector3} from 'three';
import {treeGeometry} from './scripts/tree-crowns.mjs';
import {activePond,mirrors} from './pondLight.ts';
import {groundShade,shadowRig} from './shadowLight.ts';
import * as gear from './vickyFinery.ts';
import * as wolfParts from './wolfMesh.ts';
import {auriHead,auriBody} from './auriMesh.ts';

test('forest species have distinct silhouettes and consistent roots, heights and LOD budgets',()=>{
 const heights=new Set<number>();
 for(let i=0;i<3;i++){
  const near=treeGeometry(i,false),far=treeGeometry(i,true);
  heights.add(near.boundingBox!.max.y);
  assert.ok(near.index!.count/3<4000);
  assert.ok(far.index!.count/3<=260);
  assert.ok(Math.abs(near.boundingBox!.max.y-far.boundingBox!.max.y)<.8);
  for(const g of [near,far]){
   assert.ok(g.boundingBox!.min.y<=0&&g.boundingBox!.max.y>8);
   assert.ok(g.index!.array.every((k:number)=>k<g.attributes.position.count));
   for(const a of Object.values(g.attributes) as {array:Float32Array}[])
    assert.ok(a.array.every(Number.isFinite));
   g.dispose();
  }
 }
 assert.equal(heights.size,3);
});

test('directional shadow tracks the solar angle and lands on the texel grid on all profiles',()=>{
 const sun=new DirectionalLight(),align=shadowRig(),weather={sunX:42,sunY:76,sunZ:-38};
 const direction=new Vector3(42,76,-28),right=new Vector3(0,1,0).cross(direction).normalize();
 const up=direction.clone().cross(right).normalize();
 for(const profile of profileKeys){
  const size=profiles[profile].shadow,unit=58/size;
  for(let i=0;i<80;i++){
   const p={x:-44.55+i*.019,z:-339.5+i*.097};
   align(sun,p,43.2,weather,29,size);
   assert.ok(sun.position.clone().sub(sun.target.position).distanceTo(direction)<1e-10);
   assert.ok(sun.target.position.distanceTo(new Vector3(p.x,43.2,p.z-10))<unit);
   for(const v of [right,up]){
    const q=sun.target.position.dot(v)/unit;
    assert.ok(Math.abs(q-Math.round(q))<1e-8);
   }
  }
 }
 sun.dispose();
});

test('baked ground shade falls off gradually and overlapping tree roots cannot black out the trail',()=>{
 const t={x:0,z:0,height:12,kind:'tree'};
 const shade=groundShade([t],2);
 assert.ok(shade(0,0)<shade(-2,0)&&shade(-2,0)<shade(-4,0));
 assert.equal(shade(-6,0),1);
 assert.equal(groundShade(Array(10).fill(t),2)(0,0),.49);
 assert.equal(groundShade([{...t,kind:'rock'}],2)(0,0),1);
});

test('a water reflection requires an in-view nearby pool and a camera above the surface',()=>{
 const camera=new PerspectiveCamera(55,16/9,.1,1000);
 const project=()=>{
  camera.updateMatrixWorld();
  const frustum=new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  return activePond(camera.position,frustum);
 };
 for(const [i,p] of mirrors.entries()){
  camera.position.set(p.x,p.y+3,p.z+p.d/2+4);
  camera.lookAt(p.x,p.y,p.z);
  assert.deepEqual(project(),{selected:i,weight:1});
  camera.position.y=p.y-.1;
  assert.notEqual(project().selected,i);
  camera.position.y=p.y+40;
  assert.notEqual(project().selected,i);
  camera.position.y=p.y+3;
  camera.lookAt(p.x,p.y,p.z+100);
  assert.notEqual(project().selected,i);
 }
});

test('new costume, fur and scale pieces remain indexed, coloured and inside per-character budgets',()=>{
 const models=[gear,wolfParts,{auriBody,auriHead}];
 for(const [i,parts] of models.entries()){
  let triangles=0;
  for(const g of Object.values(parts)){
   const v=g.attributes.position;
   assert.ok(g.index&&g.index.count%3===0);
   assert.ok(g.index.array.every(k=>k<v.count));
   triangles+=g.index.count/3;
   assert.equal(v.count,g.attributes.color.count);
   assert.equal(v.count,g.attributes.normal.count);
   for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
  }
  assert.ok(triangles<[7500,16000,9000][i]);
 }
});

import {lanternRoute,hosts,wolfResponse,shotLength,masksSpeaker} from './lantern.ts';
import {lightWeather,noiseTile,breezeAt,sampleCount} from './mist.ts';

test('forest handoffs survive reload, do not claim shrine progress and need no extra save slot',()=>{
 const g=new Game();g.mode='playing';
 const old=g.save();
 assert.ok(!('lantern' in old)&&validateSave(old));
 assert.equal(new Game(old).lantern.stage,0);
 assert.ok(!validateSave({...old,lantern:3}));
 assert.ok(!validateSave({...old,lantern:'1'}));
 Object.assign(g.player,{x:-.4,z:4.7});
 assert.equal(g.nearbyAction,'Oslovit Lípu');
 g.interact();
 assert.equal(g.lantern.stage,1);
 assert.equal(g.lantern.shot?.host,'lipa');
 assert.equal(g.lantern.cameraWeight(g.elapsed),0);
 assert.equal(g.lantern.cameraWeight(g.elapsed+2),1);
 assert.equal(g.lantern.cameraWeight(g.elapsed+shotLength),0);
 for(let i=0;i<55;i++)g.update(.05,idle());
 assert.match(g.message,/^Vlk: Haf!/);
 assert.equal(g.nearbyAction,'Přeskočit rozhovor');
 g.interact();
 assert.equal(g.lantern.shot,null);
 const mid=g.save();assert.ok(validateSave(mid));
 const loaded=new Game(mid);loaded.mode='playing';
 assert.equal(loaded.lantern.stage,1);
 assert.equal(loaded.lantern.shot,null);
 Object.assign(loaded.player,{x:31.25,z:-10});
 assert.equal(loaded.nearbyAction,'Vrátit světlušku');
 loaded.interact();
 assert.equal(loaded.lantern.stage,2);
 assert.equal(loaded.lantern.shot?.host,'knot');
 for(let i=0;i<116;i++)loaded.update(.05,idle());
 assert.equal(loaded.lantern.shot,null);
 assert.notEqual(loaded.nearbyAction,'Vrátit světlušku');
 assert.equal(new Game(loaded.save()).lantern.stage,2);
 assert.deepEqual(loaded.save().gems,old.gems);
 assert.deepEqual(loaded.save().shrines,old.shrines);
 assert.deepEqual(loaded.save().checkpoint,old.checkpoint);
});

test('firefly route stays on accessible ground and does not compete with danger or flight',()=>{
 const g=new Game();g.mode='playing';
 for(let i=1;i<lanternRoute.length;i++)for(let j=0;j<=60;j++){
  const a=lanternRoute[i-1],b=lanternRoute[i],f=j/60;
  assert.ok(g.canMove({x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f}));
 }
 Object.assign(g.player,hosts.lipa);
 assert.ok(g.lantern.action(g));
 g.flying=true;assert.ok(!g.lantern.action(g));g.flying=false;
 g.inCave=true;assert.ok(!g.lantern.action(g));g.inCave=false;
 Object.assign(g.enemies[0],hosts.lipa);assert.ok(!g.lantern.action(g));
 const d=new Game(undefined,'desert');d.mode='playing';
 Object.assign(d.player,hosts.lipa);assert.ok(!d.lantern.action(d));
});

test('moving, panning and jumping immediately return control, pause freezes the shot',()=>{
 for(const delta of [{z:-1},{turn:.7},{jump:true},{attackTap:true},{magicTap:true}]){
  const g=new Game();g.mode='playing';Object.assign(g.player,{x:-.4,z:4.7});
  g.interact();g.mode='paused';g.update(.05,idle());
  assert.equal(g.lantern.shot?.host,'lipa');
  g.mode='playing';g.update(.05,{...idle(),...delta});
  assert.equal(g.lantern.shot,null);
  assert.equal(g.lantern.stage,1);
 }
});

test('volumetric sampling scales only on native forest profiles and follows the shower',()=>{
 assert.deepEqual(profileKeys.map(p=>sampleCount(p,true,true)),[0,0,5,8,12]);
 for(const p of profileKeys){
  assert.equal(sampleCount(p,false,true),0);
  assert.equal(sampleCount(p,true,false),0);
 }
 const g=new Game();g.mode='playing';
 const clear=lightWeather(g);
 g.elapsed=111;const rain=lightWeather(g);
 assert.ok(rain.rain>.9&&rain.falloff>clear.falloff&&rain.sunlight<clear.sunlight);
 assert.ok(rain.shadowSoftness>clear.shadowSoftness);
 g.inCave=true;
 assert.equal(lightWeather(g).falloff,0);
 assert.equal(lightWeather(g).rain,0);
 const n=noiseTile();
 assert.equal(n.length,128**2);assert.deepEqual(noiseTile(),n);
 assert.ok(Math.max(...n)-Math.min(...n)>120);
});

test('wind and wolf gestures are deterministic, bounded and react to petting and rain',()=>{
 for(let i=0;i<3600;i++){
  const t=i*.1;
  assert.ok(breezeAt(t)>.2&&breezeAt(t)<1.5);
  const a=wolfResponse(t,0,true,1);
  assert.ok(Math.abs(a.tilt)<.34&&a.rub===0);
 }
 assert.equal(wolfResponse(2,1,false,0).rub,1);
 assert.equal(wolfResponse(7,0,true,1).shake,1);
 assert.equal(wolfResponse(7,0,true,0).shake,0);
});

test('portrait cutaway clears a restored wolf without hiding figures behind the host',()=>{
 const eye={x:-3.21,z:5.4};
 assert.ok(masksSpeaker(eye,hosts.lipa,{x:-2.4,z:4.2},1.06));
 assert.ok(!masksSpeaker(eye,hosts.lipa,{x:1.1,z:4.7},.84));
 assert.ok(!masksSpeaker(eye,hosts.lipa,{x:-2.06,z:.8},1.06));
});

import {gladeRadius,glades,hartMeshes,spiritPose} from './gladeSpirit.ts';
import {cascadeCraft,sprayArc} from './cascadeCraft.ts';
import {workshop,windAngle,drops,hub} from './villageWorkshop.ts';
import {CASCADES} from './valleyLayout.ts';

test('forest spirit stays out of the walking line and the gaze never snaps around backwards',()=>{
 const game=new Game();
 assert.equal(glades.length,4);
 for(const p of glades){
  assert.ok(game.canMove(p));
  assert.equal(valleyWaterSurface(p),undefined);
  assert.equal(spiritPose(0,0,p.yaw,0,false).visibility,0);
  assert.equal(spiritPose(0,3,p.yaw,0,false).visibility,1);
  assert.equal(spiritPose(0,gladeRadius,p.yaw,0,false).visibility,0);
  let previousTurn:number|undefined;
  for(let i=0;i<720;i++){
   const yaw=i*Math.PI/360;
   const args=[Math.cos(yaw)*6,Math.sin(yaw)*6,p.yaw,i/30,false] as const;
   const pose=spiritPose(...args);
   assert.deepEqual(pose,spiritPose(...args));
   if(previousTurn!==undefined)assert.ok(Math.abs(pose.turn-previousTurn)<.04);
   previousTurn=pose.turn;
   assert.ok(Math.abs(pose.turn)<.94&&Math.abs(pose.tilt)<.52);
   assert.ok(pose.approach>=0&&pose.approach<=1);
  }
  for(const other of glades)if(other!==p)assert.ok(Math.hypot(p.x-other.x,p.z-other.z)>2*gladeRadius);
 }
});

test('cascade gardens, workshops and spirit geometry fit both detail budgets',()=>{
 const game=new Game(),before=JSON.stringify(game.layout.obstacles);
 for(const low of [false,true]){
  const pieces=[
   ...hartMeshes(),
   ...CASCADES.flatMap((c,i)=>[cascadeCraft(i,low),sprayArc(c.width)]),
   ...FOREST_COTTAGES.flatMap((_,i)=>workshop(i,low))
  ];
  let tris=0,bytes=0;
  for(const g of pieces){
   const n=g.attributes.position.count;
   assert.ok(g.boundingSphere&&g.boundingSphere.radius>0);
   assert.equal(g.attributes.normal.count,n);
   assert.ok(g.index&&g.index.count%3===0);
   assert.ok(g.index.array.every(k=>k>=0&&k<n));
   tris+=g.index.count/3;bytes+=g.index.array.byteLength;
   for(const a of Object.values(g.attributes)){
    assert.equal(a.count,n);
    assert.ok(a.array.every(Number.isFinite));
    bytes+=a.array.byteLength;
   }
   g.dispose();
  }
  assert.ok(tris<(low?60000:100000));
  assert.ok(bytes<(low?5.5:7.8)*1024*1024);
 }
 assert.equal(JSON.stringify(game.layout.obstacles),before);
});

test('workshop mechanisms clear the route and calm motion remains continuous',()=>{
 for(const [x,y] of drops)assert.ok(Math.abs(x)>4&&y>.71+1.6);
 assert.ok(hub[0]-1.25>4&&hub[1]-1.25>1.65);
 for(let i=0;i<4;i++)for(let j=0;j<600;j++){
  const t=j*.6;
  const speed=(calm:boolean)=>Math.abs(windAngle(t+1/60,i,calm)-windAngle(t,i,calm))*60;
  assert.ok(speed(false)<1&&speed(true)<speed(false)*.3);
  assert.equal(windAngle(t,i,false),windAngle(t,i,false));
 }
});

import {listen,songLength} from './wolfSong.ts';
import {songCamera} from './songCamera.ts';
const clearings=[[0,12],[0,-22],[60.8,-222],[144,-310]];
function reachClearing(g:Game,i:number){
 if(i===1)g.enemies[0].hp=0;
 const [x,z]=clearings[i];
 g.mode='playing';g.walking=false;
 Object.assign(g.player,{x,z,y:0,yaw:Math.PI,vy:0});
 Object.assign(g.wolf,{x:x-1.6,z:z+.58,yaw:Math.PI});
 g.wolfHeading=Math.PI;g.wolfMood='follow';g.wolfMoodTime=0;
 g.guide.until=0;
 assert.equal(g.song.offer(g),i);
}

test('wolf song survives the opening guide and gives control back at every clearing',()=>{
 const g=new Game();
 for(const i of [1,3,2,0]){
  reachClearing(g,i);g.guide.opening=true;g.guide.idle=11.6;g.friendIdle=7.85;
  g.song.toggle(g);
  const oldX=g.player.x,oldZ=g.player.z,elapsed=g.elapsed;
  for(let n=0;n<118;n++){
   g.update(.05,idle());
   if(n<110)assert.ok(g.song.shot,'cut short at '+i+' '+n);
   if(n===23){
    assert.ok(listen(g,g.elapsed).howl>.94);
    g.mode='paused';g.update(.05,{...idle(),x:1});
    assert.ok(Math.abs(g.elapsed-elapsed-1.2)<1e-6);
    assert.ok(g.song.shot);g.mode='playing';
   }
  }
  assert.equal(g.player.x,oldX);assert.equal(g.player.z,oldZ);
  assert.equal(g.song.shot,null);
  assert.ok(g.song.notes.has(i));
  const queue=g.soundQueue.drain();
  assert.equal(queue.filter(s=>s.kind==='howl').length,1);
  assert.equal(queue.filter(s=>s.kind===(i===0?'chorus':'chime')).length,1);
 }
 assert.equal(g.song.complete,true);
 const h=new Game(g.save());
 assert.equal(h.song.shot,null);assert.equal(h.song.complete,true);
 reachClearing(h,0);h.interact();
 assert.ok(h.petTime>0&&h.soundQueue.drain().some(s=>s.kind==='chorus'));
});

test('wolf song is optional, resumable in any order and never grants duplicate notes',()=>{
 const g=new Game();
 const order=(ids:number[]):number[][]=>ids.length===0?[[]]:ids.flatMap(i=>order(ids.filter(j=>i!==j)).map(p=>[i,...p]));
 const orders=order([0,1,2,3]);assert.equal(orders.length,24);
 for(const path of orders){
  g.song.notes.clear();
  for(const [j,i] of path.entries()){
   reachClearing(g,i);
   for(let twice=0;twice<2;twice++){
    g.song.toggle(g);g.elapsed+=2.2;
    g.song.tick(g,idle());g.song.tick(g,idle());
    const queue=g.soundQueue.drain();
    assert.deepEqual(queue.map(s=>s.kind),['howl',j===3?'chorus':'chime']);
    assert.ok(validateSave(g.save()));
    assert.equal(g.song.notes.size,j+1);
    g.song.toggle(g);
   }
  }
  assert.equal(g.song.complete,true);
 }
 const save=g.save();
 for(const notes of [[-1],[4],[0,0],[.5],null,'1',{}])assert.equal(validateSave({...save,notes}),false);
 delete save.notes;
 assert.ok(validateSave(save));assert.equal(new Game(save).song.notes.size,0);
});

test('wolf song interruption preserves controls, the guide, higher priority interactions and progress',()=>{
 const g=new Game();
 for(const input of [{x:-.12},{z:1},{turn:-1},{jumpTap:true},{jump:true},{magicTap:true},
  {attackTap:true},{magic:true},{attack:true},{interact:true}]){
  reachClearing(g,0);g.song.toggle(g);g.elapsed+=1;g.song.tick(g,{...idle(),...input});
  assert.equal(g.song.shot,null);
  assert.equal(g.song.notes.size,0);
 }
 g.song.toggle(g);g.cameraYaw+=.05;g.song.tick(g,idle());assert.equal(g.song.shot,null);
 g.song.toggle(g);g.elapsed+=2.12;g.song.tick(g,idle());g.update(.05,{...idle(),z:-1});
 assert.equal(g.song.shot,null);assert.deepEqual([...g.song.notes],[0]);assert.ok(g.walking);
 reachClearing(g,0);g.song.toggle(g);g.toggleFlight();assert.equal(g.song.shot,null);
 for(const blocked of [{inCave:true},{desert:true},{flying:true},{landing:true},{mode:'building'},{mode:'menu'},
  {attackTime:.2},{swordHeld:true},{petTime:1},{hurtFlash:.5},{walking:true}]){
  const h=new Game(undefined,blocked.desert?'desert':'forest');h.mode='playing';
  if(!blocked.desert)Object.assign(h,blocked);h.song.toggle(h);assert.equal(h.song.shot,null);
 }
 const h=new Game();reachClearing(h,0);h.song.toggle(h);
 Object.assign(h.enemies[0],{x:h.player.x+3,z:h.player.z});h.song.tick(h,idle());assert.equal(h.song.shot,null);
 h.song.toggle(h);assert.equal(h.song.shot,null);
});

test('wolf song lenses keep their targets in front, with continuous aiming outside the cut',()=>{
 const g=new Game();
 for(let i=0;i<4;i++)for(const portrait of [true,false]){
  reachClearing(g,i);g.song.toggle(g);
  const s=g.song.shot!;
  let prev:ReturnType<typeof songCamera>=null;
  for(let frame=0;frame<348;frame++){
   g.elapsed=s.at+frame*songLength/348;
   const cam=songCamera(g,portrait)!;
   assert.ok(Number.isFinite(cam.x+cam.y+cam.z+cam.lookY));
   assert.ok(cam.y>=g.floor(cam)+1.13&&cam.mix>=0&&cam.mix<=1);
   if(prev&&prev.close===cam.close)assert.ok(Math.hypot(cam.x-prev.x,cam.z-prev.z)<.06);
   const pose=listen(g,g.elapsed);
   assert.ok(pose.weight>=0&&pose.weight<=1&&Number.isFinite(pose.target));
   prev=cam;
  }
  g.song.stop();
 }
});

test('wolf song has four distinct replies, a bounded cadence and one gamepad edge',()=>{
 const pad={axes:[0,0,0,0],buttons:Array.from({length:10},(_,i)=>({pressed:i===5}))} as Gamepad;
 const hit=blendPad(idle(),pad,0);assert.ok(hit.song&&!blendPad(idle(),pad,hit.buttons).song);
 const notes=glades.map((_,animal)=>soundLayers({kind:'chime',animal})[0].from);
 assert.equal(new Set(notes).size,4);
 for(const kind of ['howl','chime','chorus'] as const)for(let animal=0;animal<4;animal++){
  const layers=soundLayers({kind,animal});
  assert.ok(layers.every(l=>l.length>0&&l.gain>0&&l.gain<.13&&l.at+l.length<2&&
    l.from>0&&l.to>0&&(l.attack??.007)<.45*l.length));
 }
});

test('wolf song waits for the grove guardian and returns once freed',()=>{
 const g=new Game();g.mode='playing';
 Object.assign(g.player,{x:0,z:-22});
 Object.assign(g.wolf,{x:-1.6,z:-21.42});
 assert.equal(g.song.offer(g),-1);
 g.song.toggle(g);assert.equal(g.song.shot,null);
 g.enemies[0].hp=0;
 assert.equal(g.song.offer(g),1);
 g.song.toggle(g);assert.ok(g.song.shot);
});


import {stalls} from './lanternFair.ts';
import {barrow,villager,hedgehog,skyLantern} from './fairArt.ts';

function atFair(g:Game,i:number){
 g.mode='playing';
 const p=stalls[i];
 Object.assign(g.player,{x:p.x,z:p.z+2.3});
 Object.assign(g.wolf,{x:p.x-1.42,z:p.z+3});
 assert.ok(g.canMove(g.player));
 assert.equal(g.fair.near(g),i);
}

test('Lantern fair • all four markets can be approached and the residents stay on walkable paths',()=>{
 const g=new Game();
 assert.equal(stalls.length,4);
 for(const [i,p] of stalls.entries()){
  atFair(g,i);
  assert.match(g.nearbyAction,/Hádanka/);
  for(let n=0;n<=40;n++){
   const u=n/40;
   assert.ok(g.canMove({x:p.x-p.side*u*2.32,z:p.z+.42*Math.sin(Math.PI*u)-u*.8}));
  }
 }
});

test('Lantern fair • each of 24 visit orders, hints, freeze, replay and reload keeps the reward unique',()=>{
 const order=(ids:number[]):number[][]=>ids.length?ids.flatMap(i=>order(ids.filter(j=>j!==i)).map(rest=>[i,...rest])):[[]];
 const routes=order([0,1,2,3]);assert.equal(routes.length,24);
 for(const route of routes){
  let g=new Game();
  for(const [n,i] of route.entries()){
   atFair(g,i);
   stepGame(g,.11,{...idle(),interact:true});
   const start=g.elapsed,player={...g.player};
   assert.equal(g.fair.active,i);assert.equal(g.fair.spoken,stalls[i].clue);
   assert.equal(g.mode,'paused');
   for(let j=0;j<20;j++)stepGame(g,.1,{...idle(),z:-1,attack:true,jump:true});
   assert.deepEqual(g.player,player);assert.equal(g.elapsed,start);
   g.fair.choose(g,(stalls[i].answer+1)%3);
   assert.equal(g.fair.spoken,stalls[i].hint);assert.ok(g.fair.missed>=0);assert.equal(g.fair.stars.size,n);assert.equal(g.fair.release,null);
   g.fair.choose(g,stalls[i].answer);
   assert.equal(g.mode,'playing');assert.equal(g.fair.active,-1);
   assert.equal(g.fair.release?.index,i);
   assert.equal(g.soundEvent,n===3?'secret':'chime');
   assert.equal(g.fair.stars.size,n+1);
   assert.equal(g.fair.complete,n===3);
   assert.equal(g.gems.size+g.shrines.size+g.defeated,0);
   assert.ok(g.fair.visit);
   g.interact();assert.equal(g.fair.visit,null);
   g.interact();assert.equal(g.fair.active,i);g.fair.choose(g,stalls[i].answer);
   assert.equal(g.soundEvent,'chime');assert.equal(g.fair.stars.size,n+1);
   const save=JSON.parse(JSON.stringify(g.save()));
   assert.ok(validateSave(save));g=new Game(save);
   assert.deepEqual([...g.fair.stars],route.slice(0,n+1));
   assert.equal(g.fair.active,-1);assert.equal(g.fair.release,null);
  }
  assert.ok(g.fair.complete);
 }
});

test('Lantern fair • rejects damaged progress and desert rewards, accepts pre-festival saves',()=>{
 const g=new Game();
 const old=g.save();assert.equal(old.stalls,undefined);assert.ok(validateSave(old));
 assert.equal(new Game(old).fair.stars.size,0);
 for(const stalls of [[1,1],[4],[-1],[1.2],['2'],null,'0',{}])assert.equal(validateSave({...old,stalls}),false);
 const desert=new Game(undefined,'desert');assert.equal(validateSave({...desert.save(),stalls:[0]}),false);
 atFair(g,2);g.interact();
 for(const n of [3,-1,NaN,1.3])g.fair.choose(g,n);
 assert.equal(g.fair.active,2);assert.equal(g.fair.missed,-1);assert.equal(g.fair.stars.size,0);
 g.fair.close(g);g.fair.choose(g,0);assert.equal(g.fair.stars.size,0);assert.equal(g.mode,'playing');
});

test('Lantern fair • leaves the original handoff, safety and controls in charge',()=>{
 const g=new Game();
 atFair(g,0);
 for(const key of ['inCave','flying','landing','swordHeld'] as const){
  g[key]=true;assert.equal(g.fair.open(g),false);g[key]=false;
 }
 for(const key of ['attackTime','hurtFlash','petTime'] as const){
  g[key]=1;assert.equal(g.fair.open(g),false);g[key]=0;
 }
 g.player.y=1;assert.equal(g.fair.open(g),false);g.player.y=0;
 Object.assign(g.enemies[0],{x:g.player.x+8,z:g.player.z});assert.equal(g.fair.open(g),false);
 g.enemies[0].hp=0;
 Object.assign(g.player,{x:stalls[0].x+3,z:stalls[0].z});
 g.lantern.stage=1;assert.equal(g.nearbyAction,'Vrátit světlušku');
 g.interact();assert.equal(g.lantern.stage,2);assert.equal(g.fair.active,-1);
 assert.equal(g.fair.open(g),false);
 g.interact();assert.equal(g.lantern.shot,null);
 g.interact();assert.equal(g.fair.active,0);g.fair.close(g);
 const desert=new Game(undefined,'desert');desert.mode='playing';Object.assign(desert.player,g.player);
 assert.equal(desert.fair.near(desert),-1);
});

test('Lantern fair • geometry fits a small, finite indexed batch on both detail levels',()=>{
 for(const low of [false,true])for(const i of [0,1,2,3]){
  const cart=barrow(i,low),body=villager(i);
  const geos=[cart.wood,cart.paper,hedgehog(),skyLantern(),...Object.values(body)];
  let triangles=0;
  for(const geo of geos){
   assert.ok(geo.index);assert.ok(geo.boundingSphere&&Number.isFinite(geo.boundingSphere.radius));
   assert.equal(geo.attributes.position.count,geo.attributes.color.count);
   assert.ok(geo.attributes.position.array.every(Number.isFinite));
   triangles+=geo.index!.count/3;geo.dispose();
  }
  assert.ok(triangles<12000,String(triangles));assert.equal(cart.lamps.length,6);
 }
});

import {familyAt,featherAt,home,lastStep,leadAt,nest,reunionCamera,shore} from './featherTrail.ts';
import {riparianArt,ivyDoor} from './willowArt.ts';
import {duckArt} from './duckArt.ts';
import {vistaBlocks} from './vistas.ts';

function shoreGame(){
 const g=new Game();
 g.mode='playing';g.elapsed=19;g.guide.opening=false;
 Object.assign(g.player,shore);g.trail.step=lastStep;
 return g;
}

test('Feather lanes stay navigable through the garden and the wolf waits at the water',()=>{
 const g=new Game(),rails= vistaBlocks(0).filter(b=>b.c==='#d8b578');
 assert.equal(rails.length,8);
 for(let i=0;i<=1000;i++){
  const s=i*lastStep/1000;
  for(const p of [featherAt(s),leadAt(s)]){
   assert.ok(g.canMove(p));
   for(const b of rails){
    if(Math.abs(b.p[2]-p.z)<.35)assert.ok(Math.abs(b.p[0]-p.x)>b.s[0]/2+.3);
   }
  }
 }
 assert.deepEqual(leadAt(lastStep+9),leadAt(lastStep));
});

test('Feather trail waits, resumes, can be left behind and does not hijack the main objective',()=>{
 const g=new Game();g.mode='playing';Object.assign(g.player,nest);
 assert.equal(g.nearbyAction,'Pomoci káčátku');
 g.interact();
 for(let i=0;i<80;i++)g.trail.tick(g,.05,idle());
 const step=g.trail.step;
 assert.ok(step>2.55&&step<3);
 Object.assign(g.player,{x:0,z:10});
 g.trail.tick(g,.05,idle());
 assert.equal(g.trail.step,step);assert.equal(g.trail.goal(g),null);
 assert.equal(g.trail.direction(g),null);
 Object.assign(g.player,featherAt(step+1));g.trail.tick(g,.05,idle());
 assert.ok(g.trail.step>step);assert.equal(g.target().label,'S Pírkem k vodopádu');
 const saved=g.save();
 assert.equal(saved.feather,Math.floor(g.trail.step));
 assert.equal(new Game(saved).trail.step,saved.feather);
});

test('Feather saves reject fractional, foreign and out-of-range steps without breaking earlier saves',()=>{
 const saved=new Game().save();
 assert.equal(saved.feather,undefined);assert.equal(new Game(saved).trail.step,-1);
 for(const feather of [null,NaN,-1,home+1,2.4,'26',false,{}])assert.equal(validateSave({...saved,feather}),false);
 for(let i=0;i<=home;i++)assert.ok(validateSave({...saved,feather:i}));
 const desert=new Game(undefined,'desert');
 assert.equal(validateSave({...desert.save(),feather:home}),false);
});

test('Feather reunion protects the actors, speaks only once and can be replayed after reload',()=>{
 const g=shoreGame();g.interact();assert.ok(g.trail.shot);
 const before=JSON.stringify(g.enemies),health=g.health;
 g.mode='paused';g.update(.05,idle());assert.equal(g.elapsed,19);
 g.mode='playing';
 for(let i=0;i<122;i++)g.update(.05,idle());
 assert.equal(JSON.stringify(g.enemies),before);assert.equal(g.health,health);
 const events=g.soundQueue.drain().map(e=>e.kind);
 for(const key of ['splash','peep','chime'] as const)assert.equal(events.filter(x=>x===key).length,1);
 const restored=new Game(g.save());
 assert.ok(restored.trail.complete);assert.equal(restored.trail.shot,null);
 for(let i=0;i<12;i++)g.update(.05,idle());
 assert.equal(g.trail.shot,null);assert.equal(g.nearbyAction,'Přehrát setkání');
 g.interact();assert.ok(g.trail.shot);
 g.update(.05,{...idle(),interact:true});
 assert.equal(g.trail.shot,null);assert.equal(g.save().feather,home);
});

test('Feather reunion yields to danger, flight, cave entry and active controls',()=>{
 const g=shoreGame();
 Object.assign(g.enemies[0],{x:g.player.x-3,z:g.player.z});
 assert.equal(g.trail.offer(g),'');
 g.interact();assert.equal(g.trail.shot,null);
 const cave=shoreGame();
 Object.assign(cave.player,{x:CAVE.entry.x,z:CAVE.entry.z+2.55});
 assert.equal(cave.nearbyAction,'Vstoupit za vodopád');cave.interact();
 assert.ok(cave.inCave);assert.equal(cave.trail.shot,null);
 const h=shoreGame();h.flying=true;assert.equal(h.trail.offer(h),'');
 for(const action of [{z:1},{jump:true},{magic:true},{attack:true},{turn:1}]){
  const scene=shoreGame();scene.interact();assert.ok(scene.trail.shot);
  scene.update(.05,{...idle(),...action});
  assert.equal(scene.trail.shot,null);assert.ok(scene.trail.complete);
 }
});

test('Feather poses and camera remain finite from splash through the idle loop',()=>{
 const g=shoreGame();g.interact();
 for(let i=0;i<=640;i++){
  g.elapsed=19+i/100;
  const pose=familyAt(g.elapsed,home,i/100);
  assert.ok(pose.hop>=0&&pose.hop<=.74);
  const a=reunionCamera(g,false)!,b=reunionCamera(g,true)!;
  assert.ok([a.x,a.y,a.z,a.lookX,a.lookZ,b.x,b.y,b.z,pose.swim].every(Number.isFinite));
  if(i>=330)assert.ok(pose.child.x>pose.mother.x+1);
 }
 assert.deepEqual(familyAt(25,home,6.4),familyAt(25,home));
});

test('Feather characters and willow batches shrink on mobile and have finite bounds',()=>{
 const totals=[];
 for(const low of [false,true]){
  const art=[...Object.values(duckArt(false,low)),...Object.values(duckArt(true,low)),ivyDoor(1),ivyDoor(-1),
   ...Array.from({length:basins.length+2},(_,i)=>riparianArt(i,low)).flat()];
  let tris=0;
  for(const g of art){
   const radius=g.boundingSphere!.radius;
   assert.ok(Number.isFinite(radius)&&radius>0);
   assert.equal(g.attributes.color.count,g.attributes.position.count);
   tris+=g.index!.count/3;g.dispose();
  }
  totals.push(tris);
 }
 assert.ok(totals[0]<270000&&totals[1]<totals[0]*.63,JSON.stringify(totals));
});

import {InstancedMesh} from 'three';
import {forestBatch,forestTier} from './forestBatch.ts';
import {leafShadows,sunWindow} from './canopyLight.ts';

test('forest canopy has a deterministic tile, fades under cloud and disappears in rain',()=>{
 const a=leafShadows();
 assert.deepEqual(a,leafShadows());assert.equal(a.length,256*256);
 assert.ok(a.filter(v=>v>210).length>4000);
 assert.ok(a.filter(v=>v<80).length>3000);
 assert.equal(sunWindow(1,0,0),1);assert.equal(sunWindow(.1,0,0),0);
 assert.equal(sunWindow(.9,.2,1),0);
 assert.ok(sunWindow(.84,.9,0)<sunWindow(.84,.1,0));
 for(let d=0;d<=100;d++)for(let c=0;c<=100;c++){
  const value=sunWindow(d*.01,c*.01,.35);
  assert.ok(value>=0&&value<=1);
 }
});

test('forest LOD keeps near offscreen casters, guards transitions and retains long views in flight',()=>{
 for(const low of [false,true]){
  const edge=low?26:44;
  assert.equal(forestTier(edge-1,low,0,false,false),2);
  assert.equal(forestTier(edge+1,low,2,true,false),2);
  assert.equal(forestTier(edge+4,low,2,true,false),1);
  assert.equal(forestTier(edge+1,low,1,true,false),1);
  assert.equal(forestTier(200,low,0,false,false),0);
  assert.equal(forestTier(320,low,0,true,false),0);
  assert.equal(forestTier(320,low,0,true,true),1);
  assert.equal(forestTier(800,low,0,true,true),0);
 }
});

test('forest instance compaction follows the camera without stale matrices or duplicate crowns',()=>{
 const z=[-9,11,-65,72,-300],draw=forestBatch(z.map((depth,i)=>({
  p:[0,0,depth],s:[1,1,1],c:i===2?'#fe344a':'#ffe6c9'
 })));
 const near=new InstancedMesh(undefined,undefined,z.length),far=new InstancedMesh(undefined,undefined,z.length);
 const camera=new PerspectiveCamera(55,1.5,.1,1050);
 camera.position.y=4.5;
 const values=(m:InstancedMesh)=>Array.from({length:m.count},(_,i)=>{
  const mat=new Matrix4();m.getMatrixAt(i,mat);return mat.elements[14];
 });
 for(let i=0;i<1000;i++){
  const back=i%2===1,air=i%3===0;
  camera.rotation.y=back?Math.PI:0;camera.updateMatrixWorld();
  draw(camera,near,far,true,air);
  assert.deepEqual(values(near),[-9,11]);
  assert.deepEqual(values(far),back?[72]:air?[-65,-300]:[-65]);
  const rev=far.instanceMatrix.version;draw(camera,near,far,true,air);
  assert.equal(far.instanceMatrix.version,rev);
 }
 camera.rotation.y=0;camera.position.z=-180;camera.updateMatrixWorld();draw(camera,near,far,true,false);
 assert.equal(near.visible,false);assert.equal(near.count,0);
 assert.deepEqual(values(far),[-300]);
});

import {visitor,visitCamera,visitLength,visitLine} from './koiStory.ts';
import {koi,shoal} from './koiArt.ts';
import {signArch,offering} from './marketCraft.ts';
import {riverTile,riverRidges} from './riverLight.ts';

test('Koi • each answer reaches the wolf, saves once and restores without a camera',()=>{
 for(let i=0;i<4;i++){
  const g=new Game();atFair(g,i);g.elapsed=203;
  g.interact();g.fair.choose(g,(stalls[i].answer+1)%3);assert.equal(g.fair.visit,null);
  g.fair.choose(g,stalls[i].answer);assert.equal(g.fair.visit?.index,i);
  assert.match(g.nearbyAction,/Přeskočit/);
  const old=g.enemies.map(e=>[e.x,e.z,e.hp]),player={...g.player},wolf={...g.wolf};
  g.soundQueue.clear();
  for(let f=0;f<105;f++){
   g.update(.05,idle());
   const fish=visitor(g)!;
   assert.ok(fish&&Number.isFinite(fish.y)&&fish.size>=0&&fish.size<=1);
   if(f===52){
    assert.ok(Math.hypot(wolf.x-fish.x,wolf.z-fish.z)<1.17);
    assert.match(visitLine(g),/čumáčku/);
    const saved=JSON.parse(JSON.stringify(g.save()));
    assert.ok(validateSave(saved));assert.deepEqual(saved.stalls,[i]);
    const loaded=new Game(saved);
    assert.equal(loaded.fair.visit,null);assert.ok(loaded.fair.stars.has(i));
   }
   for(const portrait of [true,false]){
    const shot=visitCamera(g,portrait)!;
    assert.ok(shot.y>g.floor(shot)&&shot.mix>=0&&shot.mix<=1);
    assert.ok([shot.x,shot.y,shot.z,shot.lookX,shot.lookY,shot.lookZ].every(Number.isFinite));
   }
  }
  assert.deepEqual(g.enemies.map(e=>[e.x,e.z,e.hp]),old);
  assert.deepEqual(g.wolf,wolf);assert.deepEqual(g.player,player);
  assert.deepEqual(g.soundQueue.drain().map(e=>e.kind),['peep','chime']);
  assert.ok(g.elapsed<203+visitLength);
  stepGame(g,.15,idle());assert.equal(g.fair.visit,null);
  assert.equal(visitCamera(g,false),null);
 }
});

test('Koi • pause and all skip routes preserve the reward and release control',()=>{
 for(const control of [{interact:true},{x:.3},{z:-1},{turn:.29},{attackTap:true},{jumpTap:true},{magicTap:true},{yaw:.13}]){
  const g=new Game();atFair(g,0);g.elapsed=14;
  g.interact();g.fair.choose(g,1);
  assert.ok(g.fair.visit);
  g.mode='paused';stepGame(g,.11,idle());assert.equal(g.elapsed,14);
  g.mode='playing';if(control.yaw)g.cameraYaw+=control.yaw;
  stepGame(g,.05,{...idle(),...control});
  assert.equal(g.fair.visit,null);
  assert.equal(g.mode,'playing');assert.equal(g.fair.active,-1);
  assert.equal(g.fair.stars.size,1);
  if(control.attackTap)assert.ok(g.attackTime>0);
  if(control.jumpTap)assert.ok(g.player.y>0);
 }
 const far=new Game();atFair(far,0);far.wolf.x+=16;
 far.interact();far.fair.choose(far,1);
 assert.equal(far.fair.visit,null);assert.ok(far.fair.stars.has(0));
});

test('Koi • fish follow their own basin, quiet mode prevents leaps and impact rings',()=>{
 for(const [b,p] of basins.entries())for(let i=0;i<4;i++){
  let jumped=false,wave=false;
  for(let f=0;f<480;f++){
   const t=f/30,pos=shoal(i,b,t,false),quiet=shoal(i,b,t,true);
   assert.ok(pos.z>p.z&&pos.z<p.z+p.length&&Math.abs(pos.x-p.x)<p.width*.5);
   assert.ok(quiet.y<p.y&&quiet.ripple===0&&quiet.pitch===0);
   if(pos.y>p.y+.6)jumped=true;
   if(pos.ripple>.4)wave=true;
  }
  assert.ok(jumped&&wave);
 }
});

test('Koi • finite indexed ornaments, tail morphs, root weights and periodic water tile',()=>{
 const tile=riverTile(),field=riverRidges();
 assert.deepEqual(tile.image.data,field);assert.equal(field.length,65536);
 assert.ok(field.some(x=>x===255)&&field.some(x=>x<5));tile.dispose();
 for(const low of [false,true]){
  const gate=welcomeGrove(new Game().layout.obstacles,low);
  const sway=gate.attributes.sway.array;
  assert.ok(sway.some(x=>x===0)&&sway.some(x=>x===1)&&sway.every(x=>x>=0&&x<=1));gate.dispose();
  for(let i=0;i<4;i++){
   const g=koi(i,low),pieces=[g,...signArch(i,low),offering(i)];
   assert.equal(g.morphAttributes.position.length,2);
   for(const a of g.morphAttributes.position){
    assert.ok(a.count===g.attributes.position.count&&a.array.every(Number.isFinite));
    assert.ok(a.array.some(n=>Math.abs(n)>.08));
   }
   let triangles=0;
   for(const part of pieces){
    const n=part.attributes.position.count;
    assert.ok(part.boundingSphere&&part.boundingSphere.radius>0);
    assert.ok(part.index!.array.every(v=>v<n));
    for(const a of Object.values(part.attributes))assert.ok(a.count===n&&a.array.every(Number.isFinite));
    triangles+=part.index!.count/3;part.dispose();
   }
   assert.ok(triangles<(low?6500:9500),String(triangles));
  }
 }
});

import {brook,springs,gardenCamera,revealTime} from './lilies.ts';
import {songGarden,lilyPad, ribbonJewel,oasisBlossoms} from './gardenArt.ts';
import {bazaar,temple,springBanks} from './sunCraft.ts';
import {understory} from './understory.ts';
import {searchTurn} from './perception.ts';

function poolGame(i=-1){
 const g=new Game(undefined,i<0?'forest':'desert'),p=i<0?brook:springs[i];
 g.mode='playing';g.elapsed=62;
 Object.assign(g.player,{x:p.x,z:p.z+3.36});
 Object.assign(g.wolf,{x:p.x-1.6,z:p.z+4.4});
 if(i<0)g.fair.stars.add(2);
 else{
  g.shrines.add(i);
  for(const e of g.enemies)if(Math.hypot(e.x-p.x,e.z-p.z)<20)e.hp=0;
 }
 return g;
}

test('Pools • a saved lantern or restored spring unlocks a melody, with no penalty for a missed note',()=>{
 const seen=new Set<string>();
 for(const i of [-1,0,1,2]){
  const g=poolGame(i),song=g.lilies;
  assert.ok(g.canMove(g.player));assert.ok(g.nearbyAction);
  g.interact();assert.equal(song.active,Math.max(i,0));
  seen.add(song.pattern.join(''));
  for(const [k,n] of song.pattern.entries()){
   song.choose(g,(n+1)%3);assert.ok(song.help);assert.equal(song.cursor,k);
   assert.equal(g.health,5);assert.equal(g.elapsed,62);
   const interrupted=new Game(g.save());assert.equal(interrupted.lilies.active,-1);
   assert.equal(interrupted.lilies.solved.size,0);
   song.choose(g,n);
  }
  assert.equal(song.solved.size,1);assert.equal(g.mode,'playing');assert.ok(song.shot);
  const old=g.save();assert.ok(validateSave(old));
  const loaded=new Game(old);assert.equal(loaded.lilies.shot,null);
  assert.deepEqual([...loaded.lilies.solved],[Math.max(i,0)]);
  assert.ok(validateSave({...old,lilies:undefined}));
  assert.ok(!validateSave({...old,lilies:[0,0]}));
  assert.ok(!validateSave({...old,lilies:[-1]}));
  assert.ok(!validateSave({...old,lilies:[3]}));
  assert.ok(!validateSave({...old,lilies:[0],shrines:[],stalls:undefined}));
  const frozen=JSON.stringify(g.enemies);
  for(let f=0;f<112;f++){
   for(const mobile of [false,true])assert.ok(Object.values(gardenCamera(g,mobile)!).every(v=>typeof v==='boolean'||Number.isFinite(v)));
   stepGame(g,.05,idle());
  }
  assert.equal(JSON.stringify(g.enemies),frozen);
  assert.equal(g.nearbyAction,'Přeskočit příběh');g.interact();assert.equal(song.shot,null);
  assert.equal(g.lilies.solved.size,1);
 }
 assert.equal(seen.size,4);
});
test('Pools • cave, duck handoff, replay, locked pools and unsafe encounters keep their priority',()=>{
 const g=poolGame();
 g.fair.stars.clear();assert.equal(g.lilies.near(g),-1);
 g.fair.stars.add(3);g.trail.step=25;
 assert.equal(g.nearbyAction,'Zavolat maminku');
 g.trail.step=26;g.player.x=21.4;assert.equal(g.nearbyAction,'Přehrát setkání');
 g.player.x=22.2;assert.equal(g.nearbyAction,'Zahrát na lekníny');
 Object.assign(g.player,CAVE.entry);assert.equal(g.nearbyAction,'Vstoupit za vodopád');
 g.interact();assert.equal(g.inCave,true);assert.equal(g.lilies.active,-1);
 const d=poolGame(2);d.shrines.clear();assert.equal(d.lilies.near(d),-1);
 d.shrines.add(2);Object.assign(d.enemies[0],{...d.player,hp:3});assert.equal(d.lilies.near(d),-1);
});
test('Pools • dismissal, repeated play and all four time steps preserve rewards',()=>{
 for(const rate of [15,30,60,120]){
  const g=poolGame();
  g.interact();g.lilies.close(g);assert.equal(g.mode,'playing');assert.equal(g.lilies.solved.size,0);
  for(let j=0;j<2;j++){
   g.interact();for(const n of g.lilies.pattern)g.lilies.choose(g,n);
   assert.ok(g.lilies.shot);
   if(j===0)stepGame(g,1/rate,{...idle(),x:1});
   else for(let k=0;k<rate*(revealTime+.15);k++)stepGame(g,1/rate,idle());
   assert.equal(g.lilies.shot,null);assert.equal(g.lilies.solved.size,1);
  }
 }
});
test('Courtyard • all generated decorations have finite attributes, indices and bounds',()=>{
 for(const g of [bazaar(),temple(),...[0,1,2].flatMap(i=>[lilyPad(i),oasisBlossoms(i),springBanks(i,false),
  springBanks(i,true),ribbonJewel(true,i+1)]),ribbonJewel(false,1),understory(true),understory(false),
  ...[true,false].flatMap(low=>[songGarden(true,low),songGarden(false,low)])]){
  for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));
  assert.ok(g.boundingSphere&&g.boundingSphere.radius>0);
  assert.ok(g.index&&g.index.array.every(v=>v>=0&&v<g.attributes.position.count));
  assert.ok(g.index.count/3<20000);g.dispose();
 }
});
test('Guardians • search gesture follows lost sight, ceases on warning and fades to patrol',()=>{
 const g=new Game(),e=g.enemies[0];Object.assign(e,{x:0,z:0});g.player.x=0;g.player.z=6;
 g.canMove=()=>true;g.floor=()=>0;
 assert.ok(perceive(g,e).visible);
 g.canMove=p=>p.z<2||p.z>3;g.elapsed=3;
 assert.equal(perceive(g,e).visible,false);
 assert.ok(Math.abs(searchTurn(e,3.55))>.1);
 e.windup=.8;assert.equal(searchTurn(e,3.55),0);e.windup=0;
 assert.equal(searchTurn(e,5),0);
});


import {den,foxCamera} from './chimes.ts';
import {hearBell} from './chimeScore.ts';
import {terrainVisibility,groundMeshData,renderedGroundHeight} from './Ground.tsx';
import {stoneWear,pavingStone} from './ForestLook.tsx';
import {forestLookLayout,pavingLift} from './forestLookLayout.ts';

test('forest paths blend into their banks across shared ground vertices',()=>{
 const seen=new Map<number,number[]>(),seams=new Set<number>();
 for(const {positions,colors} of groundMeshData()){
  for(let i=0;i<positions.length;i+=3){
   const x=positions[i],z=positions[i+2];
   if(x < -6||x>6||z!==12)continue;
   const color=colors.slice(i,i+3);
   if(seen.has(x)){assert.deepEqual(color,seen.get(x));seams.add(x);}
   seen.set(x,color);
  }
 }
 assert.ok(seams.has(0));
 const red=(x:number)=>seen.get(x)![0];
 for(const side of [-1,1]){
  assert.ok(red(0)>red(side*2)&&red(side*2)>red(side*4));
  assert.ok(seen.get(side*4)![1]>red(side*4));
 }
});

test('paving wears at the edges while stones stay seated on the rendered terrain',()=>{
 const geometry=pavingStone(),positions=geometry.attributes.position;
 assert.ok(geometry.index!.count/3<=60);
 assert.equal(positions.count,geometry.attributes.color.count);
 geometry.computeBoundingBox();
 assert.ok(geometry.boundingBox!.min.y<-.1);
 const top=geometry.boundingBox!.max.y;
 const g=new Game();
 for(const p of forestLookLayout().stones){
  const wear=stoneWear(p);
  assert.ok(wear>=0&&wear<=1);
  if(p.z<13&&Math.abs(p.x)<.8&&p.z>=0)assert.equal(wear,0);
  assert.ok(Math.abs(renderedGroundHeight(p)+pavingLift(p)-surfacePlane(g,p,false).y)<1e-8);
  assert.ok(pavingLift(p)>=.025+top*p.size-1e-6);
 }
 geometry.dispose();
});

import {BoxGeometry,Mesh} from 'three';
test('Cink • optional mission is recoverable, skippable and cannot trap an existing save',()=>{
 for(const level of ['forest','desert'] as const){
  const g=new Game(undefined,level);g.mode='playing';
  assert.equal(g.chimes.offer(g),'');assert.equal(g.save().chimes,undefined);
  Object.assign(g.player,{x:0,z:9.3});g.interact();
  assert.ok(g.chimes.shot);assert.ok(g.chimes.line(g).includes('Cink'));
  g.song.toggle(g);assert.equal(g.song.shot,null);
  const save=g.save();assert.equal(save.chimes,1);
  assert.equal(new Game(save).chimes.shot,null);
  for(const chimes of [NaN,-1,6,null,'1',true,1.3])assert.ok(!validateSave({...save,chimes}));
  g.elapsed+=1.2;assert.ok(foxCamera(g,true));
  g.update(.01,{...idle(),turn:1});assert.equal(g.chimes.shot,null);
  g.flying=true;Object.assign(g.player,g.chimes.target(g));g.chimes.collect(g);
  assert.equal(g.chimes.step,1);assert.equal(g.chimes.lead(g),undefined);g.flying=false;
  for(let i=1;i<=3;i++){
   const p=g.chimes.target(g);assert.ok(g.canMove(p));
   Object.assign(g.player,p);g.chimes.collect(g);
   assert.equal(g.chimes.step,i+1);
  }
  Object.assign(g.player,den);
  assert.equal(g.nearbyAction,'Vrátit zvonky');g.interact();assert.equal(g.chimes.step,5);
  g.toggleFlight();assert.equal(g.chimes.shot,null);assert.equal(hearBell(g),null);
 }
});
test('Cink • the sound source is in world space, occluded and stops after the return',()=>{
 const g=new Game();g.mode='playing';g.chimes.step=1;g.cameraYaw=0;g.canMove=()=>true;
 const a=hearBell(g)!;assert.ok(a.volume>0&&a.pan>0);
 g.cameraYaw=Math.PI;assert.ok(Math.abs(hearBell(g)!.pan+a.pan)<.00001);
 g.canMove=()=>false;assert.ok(hearBell(g)!.volume<a.volume*.5);
 g.chimes.step=5;assert.equal(hearBell(g),null);
});
test('Cink • wolf waits, looks back, resumes and yields to danger',()=>{
 const g=new Game();g.mode='playing';g.chimes.step=1;
 Object.assign(g.wolf,{x:0,z:6});g.canMove=()=>true;
 assert.equal(g.chimes.lead(g),g.wolf);g.player.z=10;
 assert.equal(g.chimes.lead(g),g.wolf);g.player.z=8;
 assert.notEqual(g.chimes.lead(g),g.wolf);
 Object.assign(g.enemies[0],{x:0,z:6,hp:3});
 assert.equal(g.chimes.lead(g),undefined);
});
test('Guardians • a detour around cover uses only the last seen position, then expires',()=>{
 const g=new Game(),e=g.enemies[0];
 Object.assign(e,{x:0,z:0});g.floor=()=>0;g.canMove=()=>true;
 Object.assign(g.player,{x:0,z:7});assert.ok(perceive(g,e).visible);
 g.canMove=p=>Math.abs(p.x)>1.4||p.z<2||p.z>3.1;
 g.elapsed=.3;g.player.z=8;
 const q=perceive(g,e);
 assert.ok(!q.visible&&q.goal.z<7);
 g.elapsed=.8;g.player.z=11;
 assert.deepEqual(perceive(g,e).goal,q.goal);
 g.elapsed=3.1;assert.notEqual(perceive(g,e).goal,q.goal);
});
test('Terrain • view-depth fog culling preserves straddling tiles and long flight vistas',()=>{
 const camera=new PerspectiveCamera(55,1.6,.1,1050);camera.updateMatrixWorld();
 const tiles=[-60,-260,-350,60].map(z=>{
  const box=new BoxGeometry(56,1,56).translate(0,0,z);box.computeBoundingBox();return new Mesh(box);
 });
 const refresh=terrainVisibility();
 refresh(camera,245,tiles);assert.deepEqual(tiles.map(t=>t.visible),[true,true,false,true]);
 refresh(camera,700,tiles);assert.deepEqual(tiles.map(t=>t.visible),[true,true,true,true]);
 camera.rotation.y=Math.PI;camera.updateMatrixWorld();refresh(camera,245,tiles);
 assert.deepEqual(tiles.map(t=>t.visible),[true,true,true,true]);
});
test('Canopy • fine, solid and distant crowns are mutually exclusive with hysteresis',()=>{
 const blocks=[-7,-23,-35,-82].map(z=>({p:[0,0,z] as [number,number,number],s:[1,1,1] as [number,number,number],c:'#fff'}));
 const draw=forestBatch(blocks),cam=new PerspectiveCamera(60,1.7,.1,1050);
 const [leaves,solid,far]=Array.from({length:3},()=>new InstancedMesh(undefined,undefined,4));
 cam.position.y=4.5;
 for(const z of [0,-5,-3,-1,0]){
  cam.position.z=z;cam.updateMatrixWorld();draw(cam,leaves,far,false,false,solid);
  assert.equal(leaves.count+solid.count+far.count,4);
  assert.equal(leaves.count,z===-5||z===-3?2:1);assert.equal(far.count,1);
 }
});

import {skyArch,skyIsles} from './skyArt.ts';

test('sky trail uses real controls, returns the camera after each arch and preserves every saved feather',()=>{
 for(const level of ['forest','desert'] as const){
  let g=new Game(undefined,level);g.mode='playing';g.toggleFlight();
  for(let i=0;i<3;i++){
   const target=g.sky.next(g);
   assert.ok(target>=0&&!g.flightRings.has(target));
   stepGame(g,.05,{...idle(),interact:true});
   assert.equal(g.sky.course,target);
   let frames=0;
   while(g.sky.course>=0&&frames++<790)stepGame(g,.05,idle());
   assert.equal(g.mode,'playing');assert.equal(g.sky.course,-1);
   assert.ok(g.flightRings.has(target));assert.equal(g.flightRings.size,i+1);
   assert.equal(g.gems.size,0);assert.equal(g.shrines.size,0);
   const save=g.save();assert.ok(validateSave(save));
   g=new Game(save);g.mode='playing';
   assert.equal(g.sky.course,-1);assert.equal(g.flightRings.size,i+1);
   assert.ok(g.flying);
  }
  assert.equal(g.sky.offer(g),'');assert.equal(g.sky.next(g),-1);
  assert.equal(g.sky.scout(g),null);
  g.toggleFlight();
  for(let i=0;i<260&&g.landing;i++)stepGame(g,.05,idle());
  assert.ok(!g.flying&&!g.landing);
  const p=g.layout.gems[0];
  Object.assign(g.player,{x:p.x,z:p.z+3});
  assert.equal(g.sky.scout(g),p);
  g.gems.add(0);assert.notEqual(g.sky.scout(g),p);
  g.inCave=true;assert.equal(g.sky.scout(g),null);
 }
});

test('sky trail respects manual input, pause, camera rotation, landing and reload',()=>{
 const g=new Game();g.mode='playing';assert.equal(g.sky.offer(g),'');
 g.toggleFlight();
 for(const cancel of [{x:1},{z:-1},{turn:.42},{interact:true},{attackTap:true},{jumpTap:true},{magicTap:true}]){
  g.interact();assert.ok(g.sky.course>=0);
  stepGame(g,.08,{...idle(),...cancel});assert.equal(g.sky.course,-1);
 }
 g.interact();g.cameraYaw+=.14;stepGame(g,.05,idle());assert.equal(g.sky.course,-1);
 g.interact();const t=g.elapsed;g.mode='paused';stepGame(g,.15,idle());assert.equal(g.elapsed,t);
 g.mode='playing';assert.equal(new Game(g.save()).sky.course,-1);
 g.toggleFlight();assert.equal(g.sky.course,-1);assert.equal(g.sky.offer(g),'');
});

test('sky gateways keep the low profile under 4700 triangles and distinct bird and gate calls',()=>{
 for(const d of [false,true])for(let i=0;i<3;i++){
  const cost=[true,false].map(low=>{
   let count=0;
   for(const make of [skyArch,skyIsles]){
    const shape=make(d,i,low);
    for(const key of ['position','normal','color'])assert.ok(shape.getAttribute(key).array.every(Number.isFinite));
    count+=shape.index!.count/3;shape.dispose();
   }
   return count;
  });
  assert.ok(cost[0]<4700&&cost[0]<cost[1]&&cost[1]<5800);
 }
 assert.notDeepEqual(soundLayers({kind:'peep',animal:21}),soundLayers({kind:'peep',animal:22}));
 const scores=[1,2,3].map(animal=>soundLayers({kind:'ring',animal}));
 assert.ok(scores[0].length<scores[2].length);
 assert.equal(new Set(scores.map(l=>l[1].from)).size,3);
});

import {starRoute,meetMira} from './dragon.ts';
import {springGarden,marker,moonPad,constellation} from './starGarden.ts';

test('dragon progress is optional, bounded and never restores a locked camera',()=>{
 const g=new Game();
 const old=g.save();assert.ok(!('dragon' in old)&&validateSave(old));
 for(const dragon of [-1,.3,8,NaN,null,'6'])assert.equal(validateSave({...old,dragon}),false);
 for(let dragon=0;dragon<=7;dragon++){
  const saved={...old,dragon};assert.ok(validateSave(saved));
  const loaded=new Game(saved);
  assert.equal(loaded.dragon.stage,dragon);assert.ok(!loaded.dragon.shot);
  assert.equal(loaded.dragon.solved,dragon===7);
 }
});
test('Míra waits during danger and cancels the scene on takeoff',()=>{
 const g=new Game();g.mode='playing';Object.assign(g.player,meetMira);
 g.hurtFlash=.1;assert.equal(g.dragon.offer(g),'');
 g.hurtFlash=0;assert.equal(g.dragon.offer(g),'Pomoci Míře');
 g.interact();assert.ok(g.dragon.shot);
 g.toggleFlight();assert.ok(!g.dragon.shot&&g.flying);
 assert.equal(g.dragon.stage,1);assert.equal(g.dragon.lead(g),undefined);
});
test('wrong stone hints once without resetting progress, final scene waits for safe release',()=>{
 for(const level of ['forest','desert'] as const){
  const g=new Game(undefined,level);g.mode='playing';const q=g.dragon;
  q.stage=5;const r=starRoute(g);
  Object.assign(g.player,r.stones[r.order[2]]);q.advance(g);
  assert.match(g.message,/Haf/);g.message='';q.advance(g);
  assert.equal(g.message,'');assert.equal(q.stage,5);
  Object.assign(g.player,q.target(g));q.advance(g);assert.equal(q.stage,6);
  Object.assign(g.player,q.target(g));g.hurtFlash=.2;q.advance(g);assert.equal(q.stage,6);
  g.hurtFlash=0;q.advance(g);assert.equal(q.stage,7);assert.ok(q.shot);
  g.elapsed+=.1;q.tick(g,{...idle(),x:1});assert.ok(q.shot);
  q.tick(g,idle());q.tick(g,{...idle(),x:1});assert.ok(!q.shot);
  Object.assign(g.player,r.spring);assert.ok(q.open(g)&&q.shot);
  g.elapsed+=7;q.tick(g,idle());assert.ok(!q.shot&&q.solved);
 }
});
test('observatories and lights have valid, bounded geometry on both budgets',()=>{
 for(const desert of [false,true]){
  const high=springGarden(desert,false),low=springGarden(desert,true);
  assert.ok(low.index!.count<=high.index!.count);
  for(const geo of [low,high,constellation(),...[0,1,2].flatMap(i=>[marker(i),moonPad(i)])]){
   assert.ok(geo.index!.count>0&&geo.index!.count<120000);
   const p=geo.getAttribute('position');
   assert.ok(geo.index!.array.every(i=>i<p.count));
   assert.ok(p.array.every(Number.isFinite));
   assert.equal(geo.getAttribute('color').count,p.count);
   geo.dispose();
  }
 }
});

import {statSync} from 'node:fs';
import {bloomGeometry} from './petals.ts';
import {dialogue,articulation,voiceURL,StoryPlayer} from './dialogue.ts';
import {voices} from './voiceClips.ts';

test('animated wildflowers merge identical attribute sets and stay within the mobile budget',()=>{
 const g=bloomGeometry();
 assert.deepEqual(Object.keys(g.attributes).sort(),['color','normal','position']);
 assert.equal(g.attributes.position.count,37*3);
 for(const a of Object.values(g.attributes)){
  assert.equal(a.count,g.attributes.position.count);assert.ok(a.array.every(Number.isFinite));
 }
 g.dispose();
});
test('resolution responds to recurring stutters but not single dropped frames',()=>{
 for(const period of [5,90]){
  let ratio=1.5;
  const budget=new ResolutionBudget();
  for(let i=1;i<=650;i++)ratio=budget.sample(i%period===0?.033:.011,ratio,1.5,'high');
  if(period===5)assert.ok(ratio<1.5);else assert.equal(ratio,1.5);
 }
});
test('all 22 recorded lines line up with their live subtitles in every story branch',()=>{
 const files=new Set<string>();
 for(const level of ['forest','desert'] as const){
  const g=new Game(undefined,level);g.mode='playing';
  const inspect=(length:number)=>{
   let previous='',end=0;
   for(let i=0;i<length*100;i++){
    g.elapsed=i/100;
    const q=dialogue(g);assert.ok(q);
    const {clip,line,age}=q;
    if(previous!==clip.file){
     assert.ok(Math.abs(age)<.011&&g.elapsed>=end-.01,line);
     assert.ok(statSync('public'+voiceURL(clip)).size>5000);
     assert.ok(Math.abs(clip.envelope.length*.04-clip.seconds)<.041);
     assert.match(clip.envelope,/^[a-f0-9]+$/);
     files.add(clip.file);previous=clip.file;end=clip.start+clip.seconds;
    }
    for(const who of ['Míra','Vikoušek','Vlk','Cink'] as const){
     const value=articulation(g,who);
     assert.ok(Number.isFinite(value)&&value>=0&&value<=1);
     if(!line.startsWith(who+':')||age>=clip.seconds)assert.equal(value,0);
    }
   }
   assert.ok(length>=end);
  };
  for(const ending of [false,true]){
   g.dragon.shot={at:0,ending,yaw:0,released:false};inspect(ending?6.6:4.8);g.dragon.stop();
   g.chimes.shot={at:0,yaw:0,returning:ending,beat:-1};inspect(5.8);g.chimes.shot=null;
   g.lilies.solved=new Set(ending?[0,1,2]:[0]);
   g.lilies.shot={at:0,index:0,yaw:0};inspect(5.8);g.lilies.shot=null;
  }
  g.trail.shot={at:0,yaw:0,splash:false,reply:false};inspect(6.4);g.trail.shot=null;
  assert.equal(dialogue(g),null);
 }
 assert.equal(files.size,22);assert.equal(files.size,Object.keys(voices).length);
});
test('a late voice decode cannot speak after a skip or a pause',async t=>{
 const g=new Game();g.mode='playing';g.dragon.shot={at:0,yaw:0,ending:false,released:true};
 const track=new StoryPlayer();let starts=0;
 t.mock.method(globalThis,'fetch',async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(16)}));
 const ctx={state:'running',decodeAudioData:async()=>({duration:2}),createBufferSource(){starts++;}} as unknown as AudioContext;
 track.update(g,ctx,{} as AudioNode,true);
 g.mode='paused';track.update(g,ctx,{} as AudioNode,true);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(starts,0);assert.ok(!track.talking);
 g.mode='playing';track.update(g,ctx,{} as AudioNode,true);
 g.dragon.stop();track.update(g,ctx,{} as AudioNode,true);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(starts,0);track.dispose();
});

import {beat} from './acting.ts';
import {gardens} from './butterflies.ts';
import {groveBatch} from './groveBatch.ts';
import {investigate} from './perception.ts';
test('Conversation gestures follow the speaker and settle on skip',()=>{
 const g=new Game();g.mode='playing';g.dragon.shot={at:0,ending:false,yaw:0,released:true};
 g.elapsed=.48;
 const speaking=beat(g,'Míra'),listening=beat(g,'Vlk');
 assert.ok(speaking.gesture>.8&&speaking.lift>0);
 assert.equal(listening.gesture,0);assert.ok(Math.abs(listening.turn)>.3);
 g.elapsed=2.14;assert.ok(beat(g,'Vlk').gesture>.75);
 g.dragon.stop();assert.deepEqual(beat(g,'Vlk'),{turn:0,nod:0,lift:0,smile:0,gesture:0});
});
test('Butterflies • old saves, invalid flags, flight and proximity to danger',()=>{
 for(const level of ['forest','desert'] as const){
  const g=new Game(undefined,level);g.mode='playing';
  const save=g.save();assert.equal(save.butterflies,undefined);assert.ok(validateSave(save));
  for(const flags of [null,NaN,1.1,4,-1,'1'])assert.ok(!validateSave({...save,butterflies:flags}));
  Object.assign(g.player,gardens(g)[0].start);g.interact();
  assert.ok(g.butterflies.active);
  g.toggleFlight();assert.equal(g.butterflies.active,false);
  g.flying=false;g.landing=false;g.player.y=0;
  Object.assign(g.enemies[0],g.player);assert.equal(g.butterflies.offer(g),'');
  assert.equal(g.butterflies.interact(g),false);
  assert.equal(g.butterflies.count,0);
 }
});
test('Lost sight • different searches use the last visible point, never a hidden player',()=>{
 const g=new Game();g.canMove=()=>true;g.floor=()=>0;
 const last={x:0,z:7};
 const panda=Object.assign(g.enemies[4],{x:0,z:0});
 const blue=Object.assign(g.enemies[7],{x:0,z:0});
 assert.deepEqual(investigate(g,panda,last),{x:0,z:0});
 const target=investigate(g,blue,last);assert.notDeepEqual(target,last);
 g.player.x=90;g.player.z=-202;
 assert.deepEqual(investigate(g,blue,last),target);
 g.canMove=()=>false;
 assert.deepEqual(investigate(g,blue,last),last);
});
test('Shrub batches preserve tiny cells, depth culling, stationary buffers and level changes',()=>{
 const camera=new PerspectiveCamera(60,1.6,.1,900);camera.updateMatrixWorld();
 const grove=groveBatch([-15,-150,-300,80].map(z=>({key:String(z),surface:'leaf',blocks:[{p:[0,0,z],s:[1,1,1],c:'#aaf399'}]})));
 const near=new InstancedMesh(new BoxGeometry(),undefined,4),far=new InstancedMesh(new BoxGeometry(),undefined,4);
 grove.update(camera,220,near,far);assert.equal(near.count,1);assert.equal(far.count,1);
 const version=near.instanceMatrix.version;grove.update(camera,220,near,far);
 assert.equal(version,near.instanceMatrix.version);
 grove.update(camera,700,near,far);assert.equal(far.count,2);
 camera.rotation.y=Math.PI;camera.updateMatrixWorld();
 grove.update(camera,220,near,far);
 assert.equal(near.count,2);assert.equal(far.visible,false);
 const replacement=new InstancedMesh(new BoxGeometry(),undefined,4);
 grove.update(camera,220,replacement,far);assert.equal(replacement.count,2);
});

import {Scene as WorkScene} from 'three';
import {pausedFrame,renderSceneOnce} from './renderWork.ts';
import {cameraFraction} from './game.ts';

test('render work shares a single scene update across cameras and restores auto update after failure',()=>{
 const scene=new WorkScene(),piece=new Mesh(new BoxGeometry());
 scene.add(piece);
 let visits=0;
 const update=piece.updateMatrixWorld.bind(piece);
 piece.updateMatrixWorld=(force)=>{visits++;update(force);};
 piece.position.x=8;
 renderSceneOnce(scene,()=>{
  for(let camera=0;camera<3;camera++){
   if(scene.matrixWorldAutoUpdate)scene.updateMatrixWorld();
   assert.equal(piece.matrixWorld.elements[12],8);
  }
 });
 assert.equal(visits,1);
 assert.ok(scene.matrixWorldAutoUpdate);
 piece.position.x=9;
 assert.throws(()=>renderSceneOnce(scene,()=>{throw new Error('test');}),/test/);
 assert.equal(piece.matrixWorld.elements[12],9);
 assert.equal(visits,2);
 assert.ok(scene.matrixWorldAutoUpdate);
 scene.matrixWorldAutoUpdate=false;
 renderSceneOnce(scene,()=>assert.equal(scene.matrixWorldAutoUpdate,false));
 assert.equal(visits,2);
 assert.equal(scene.matrixWorldAutoUpdate,false);
});

test('render work pauses only after a frame, redraws when resized or reconfigured and resumes immediately',()=>{
 const reuse=pausedFrame(),view={},another={};
 assert.equal(reuse(true,view,800,450),false);
 for(let i=0;i<1000;i++)assert.equal(reuse(true,view,800,450),true);
 assert.equal(reuse(true,view,450,800),false);
 assert.equal(reuse(true,another,450,800),false);
 assert.equal(reuse(true,another,450,800),true);
 assert.equal(reuse(false,another,450,800),false);
 assert.equal(reuse(false,another,450,800),false);
 assert.equal(reuse(true,another,450,800),false);
});

test('camera grid matches the full obstacle scan in both worlds and both orientations',()=>{
 const rng=random(339);
 for(const level of ['forest','desert'] as const){
  const game=new Game(undefined,level);
  let clipped=0,clear=0;
  for(let i=0;i<1200;i++){
   const all=game.layout.obstacles,o=all[i%4===0?all.length-1:Math.floor(rng()*all.length)];
   const a=rng()*Math.PI*2,back=i%2?7.2:5.85,shoulder=i%2?-.85:1.05;
   const vx=Math.sin(a)*back+Math.cos(a)*shoulder,vz=Math.cos(a)*back-Math.sin(a)*shoulder;
   const x=o.x-vx*.5+(rng()-.5)*8,z=o.z-vz*.5+(rng()-.5)*8;
   game.player.x=x;game.player.z=z;
   const h=game.floor(game.player),up=i%2?3.95:3.1;
   let expected=1;
   for(const candidate of all){
    const t=((candidate.x-x)*vx+(candidate.z-z)*vz)/(back*back+shoulder*shoulder);
    if(t<=0||t>1)continue;
    if(Math.hypot(candidate.x-x-vx*t,candidate.z-z-vz*t)<candidate.radius+.65&&h+up*t<game.floor(candidate)+candidate.height)
     expected=Math.min(expected,Math.max(.4,t-.8/back));
   }
   assert.equal(cameraFraction(game,vx,vz,back,shoulder,h,up),expected);
   if(expected<1)clipped++;else clear++;
  }
  assert.ok(clipped>10&&clear>10);
 }
});

import {outsideCorridor} from './forestBatch.ts';

test('forest shortcut preserves the camera corridor, geometry extent, wind margin and long shots',()=>{
 const geometry=new BoxGeometry(2,8,2).translate(0,4,0);
 const camera=new PerspectiveCamera(55,1.6,.1,1050);
 camera.updateMatrixWorld();
 const near=new InstancedMesh(geometry,undefined,2),far=new InstancedMesh(geometry,undefined,2);
 const draw=forestBatch([{p:[0,0,-55],s:[1,2,1],c:'#ffffff'}],geometry);
 const clearance=draw(camera,near,far,false,false);
 assert.equal(near.count,0);
 assert.equal(far.count,1);
 assert.ok(clearance<=55-1-1);
 assert.ok(outsideCorridor(clearance,8));
 assert.equal(outsideCorridor(clearance,58),false);
 assert.equal(outsideCorridor(2.86,0),false);
 assert.equal(outsideCorridor(1.05*8+2.86,8),false);
 assert.equal(draw(camera,near,far,false,false),clearance);
 camera.position.z=-40;camera.updateMatrixWorld();draw(camera,near,far,false,false);
 assert.equal(far.count,0);
 assert.equal(near.count,1);
});

test('both valley detail levels leave the conversation circle around Mira clear',()=>{
 for(const low of [true,false]){
  assert.ok(forestLookLayout(low).plants.every(p=>Math.hypot(p.x-meetMira.x,p.z-meetMira.z)>1.12));
 }
});

test('the mother approaches in the water and meets the duckling without a jump at the shore',()=>{
 const pool=basins.at(-1)!;
 for(let t=0;t<42;t+=.25){
  const distant=familyAt(t,-1).mother;
  assert.ok(distant.z< -45.65&&distant.x>21.3);
  assert.deepEqual(familyAt(t,lastStep).mother,familyAt(t,home,0).mother);
  let prev=distant;
  for(let i=0;i<=lastStep*10;i++){
   const p=familyAt(t,i/10).mother;
   assert.ok(p.z>pool.z+.75&&p.z<pool.z+pool.length-.75);
   assert.ok(Math.abs(p.x-pool.x)<pool.width/2-.4);
   assert.ok(Math.hypot(p.x-prev.x,p.z-prev.z)<.03);
   prev=p;
  }
 }
});

import {passByMira} from './miraHover.ts';

test('Mira clears the view on approach while the interaction ring stays put',()=>{
 const origin={...meetMira};
 const start=passByMira({x:0,z:12},0,false);
 assert.equal(start.x,origin.x);assert.equal(start.z,origin.z);
 const inFront={x:2.87,z:8.32};
 const moving=passByMira(inFront,0,false),calm=passByMira(inFront,0,true);
 assert.ok(moving.x-inFront.x>1.5&&calm.bank===0&&calm.rise<moving.rise);
 const reversed=passByMira(inFront,Math.PI,false);
 assert.equal(reversed.x,origin.x);assert.equal(reversed.z,origin.z);
 let last=moving;
 for(let i=1;i<=720;i++){
  const p=passByMira(inFront,i*Math.PI/360,false);
  assert.ok(Math.hypot(p.x-origin.x,p.z-origin.z)<=1.361);
  assert.ok(Math.hypot(p.x-last.x,p.z-last.z,p.rise-last.rise)<.15);
  last=p;
 }
 assert.deepEqual(meetMira,origin);
});

test('portable game stays playable with storage disabled or full',async()=>{
 const {makeGameStorage}=await import('./gameStorage.ts');
 const blocked=makeGameStorage(()=>{throw Error('Storage disabled');});
 assert.equal(blocked.getItem('settings'),null);
 assert.equal(blocked.temporary,true);
 assert.equal(blocked.setItem('save','forest'),false);
 assert.equal(blocked.getItem('save'),'forest');
 blocked.removeItem('save');
 assert.equal(blocked.getItem('save'),null);
 const full=makeGameStorage(()=>({
  getItem:()=> 'old',
  setItem:()=>{throw Error('Quota');},
  removeItem:()=>{throw Error('Quota');}
 }));
 assert.equal(full.getItem('save'),'old');
 assert.equal(full.setItem('save','new'),false);
 assert.equal(full.getItem('save'),'new');
 full.removeItem('save');
 assert.equal(full.getItem('save'),null);
});
