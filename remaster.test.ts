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
