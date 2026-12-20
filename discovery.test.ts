import test from 'node:test';
import assert from 'node:assert/strict';
import {Discovery,charmFor,discoveryKey,makePuzzle,skillFor,type Skill} from './discovery.ts';
import {makeGameStorage} from './gameStorage.ts';
import {storySaveKey} from './levelConfig.ts';
import {Game} from './game.ts';
import {FRIEND_CAST,Friends} from './friends.ts';
import {FOREST_GARDENS} from './forestPlaces.ts';
import {CAVE} from './adventure.ts';
import {gardens} from './butterflies.ts';
import {natureTrail,siteId,topics,type Site} from './nature.ts';
import {natureCard} from './natureCards.ts';

function fixture(){
 const data=new Map<string,string>();
 const store=makeGameStorage(()=>({
  getItem:key=>data.get(key)??null,
  setItem:(key,value)=>{data.set(key,value);},
  removeItem:key=>{data.delete(key);}
 }));
 return {data,store,d:new Discovery(store)};
}
function solve(d:Discovery,s:Skill='count',assist=false){
 const q=d.puzzle(s);
 if(assist)d.hint(q);
 const result=d.answer(q,q.options.indexOf(q.answer));
 assert.ok(result);
 assert.equal(assist,result.assisted);
 return result;
}
test('Both worlds have three tiers of deterministic puzzles, each with a single valid choice',()=>{
 assert.equal(skillFor('forest'),'count');assert.equal(skillFor('desert'),'pattern');
 for(const skill of ['count','pattern'] as const)for(const tier of [0,1,2] as const){
  const indices=new Set<number>(),answers=new Set<number>();
  for(let i=0;i<250;i++){
   const q=makePuzzle(skill,tier,i);
   assert.deepEqual(makePuzzle(skill,tier,i),q);
   assert.equal(q.options.length,3);assert.equal(new Set(q.options).size,3);
   assert.ok(q.options.includes(q.answer));
   indices.add(q.options.indexOf(q.answer));answers.add(q.answer);
   if(skill==='count'){
    assert.equal(q.answer,q.groups.reduce((a,b)=>a+b,0));
    assert.ok(q.options.every(n=>n>0));
    assert.ok(q.groups.every(n=>n>=2&&n<=8));
    if(tier===2){assert.ok([3,4].includes(q.groups.length));assert.equal(new Set(q.groups).size,1);}
    else assert.equal(q.groups.length,tier+1);
   }else{
    assert.equal(q.motif.length,2*(2+tier));
    const half=q.motif.length/2;
    assert.deepEqual(q.motif.slice(0,half),q.motif.slice(half));
    assert.equal(q.motif[(q.gap+half)%q.motif.length],q.answer);
    assert.deepEqual([...q.options].sort(),[0,1,2]);
   }
  }
  assert.equal(indices.size,3);assert.ok(answers.size>=3);
 }
});
test('A fixed-position tap never answers three consecutive puzzles correctly',()=>{
 for(const skill of ['count','pattern'] as const)for(const tier of [0,1,2] as const){
  const slots:number[]=[];
  for(let i=0;i<180;i++){
   const q=makePuzzle(skill,tier,i);slots.push(q.options.indexOf(q.answer));
   if(slots.length>=3)assert.ok(new Set(slots.slice(-3)).size>1);
  }
  for(const slot of [0,1,2])assert.equal(slots.filter(n=>n===slot).length,60);
 }
});
test('Three independent solves promote only that skill, two assisted solves ease it, within bounds',()=>{
 const {d,store}=fixture();
 for(let i=1;i<=9;i++){
  const result=solve(d,'pattern');
  assert.equal(result.next,Math.min(2,Math.floor(i/3)));
  assert.equal(d.track('count').tier,0);
 }
 const restored=new Discovery(store);
 for(let i=1;i<=6;i++){
  const result=solve(restored,'pattern',true);
  assert.equal(result.next,Math.max(0,2-Math.floor(i/2)));
  assert.equal(result.stars,i+9);
 }
 assert.equal(restored.track('pattern').independent,9);
 assert.equal(restored.stars,15);
});
test('A miss persists on reload, offers help and awards exactly one star on success',()=>{
 const {d,store}=fixture(),q=d.puzzle('count');
 const i=q.options.indexOf(q.answer),bad=(i+1)%3;
 assert.equal(d.answer(q,bad),null);assert.equal(d.answer(q,bad),null);
 assert.deepEqual(d.track('count').missed,[bad]);assert.equal(d.stars,0);
 const restored=new Discovery(store);
 assert.deepEqual(restored.puzzle('count'),q);assert.ok(restored.track('count').hint);
 assert.equal(restored.answer(q,i)?.assisted,true);
 assert.equal(restored.answer(q,i),null);
 restored.hint(q);restored.skip(q);
 assert.equal(restored.track('count').sequence,1);assert.equal(restored.stars,1);
 assert.equal(restored.track('count').independent,0);
 assert.equal(restored.track('count').hint,false);assert.deepEqual(restored.track('count').missed,[]);
});
test('A hint survives closing and skipping never changes the streak or awards a star',()=>{
 const {d,store}=fixture();
 solve(d);solve(d);
 const q=d.puzzle('count');d.hint(q);
 const restored=new Discovery(store);assert.ok(restored.track('count').hint);
 restored.skip(q);
 assert.notEqual(q.id,restored.puzzle('count').id);
 assert.equal(restored.track('count').streak,2);assert.equal(restored.stars,2);
 assert.equal(solve(restored).next,1);
 assert.equal(solve(restored,'count',true).next,1);
 assert.equal(solve(restored).next,1);
 assert.equal(solve(restored,'count',true).next,1);
});
test('Choosing difficulty resets just the affected puzzle and manual mode stays fixed',()=>{
 const {d,store}=fixture(),q=d.puzzle('count'),other=d.puzzle('pattern');
 d.hint(other);d.configure('count',2,false);
 assert.equal(d.answer(q,q.options.indexOf(q.answer)),null);
 for(let i=0;i<4;i++){solve(d,'count',true);assert.equal(d.track('count').tier,2);}
 const r=new Discovery(store);
 assert.equal(r.auto,false);assert.deepEqual(r.puzzle('pattern'),other);assert.ok(r.track('pattern').hint);
 assert.equal(r.track('count').tier,2);
 r.configure('pattern',0,true);assert.equal(r.track('count').streak,0);
 assert.equal(r.track('pattern').tier,0);
});
test('Shared stars unlock cosmetics across both worlds. Wearing one is optional',()=>{
 const {d,store}=fixture();
 for(let i=1;i<=14;i++){
  const outcome=solve(d,i%2?'count':'pattern',i%3===0);
  assert.equal(outcome.unlocked,[3,6,12].indexOf(i)+1);
  assert.equal(d.charm,charmFor(i));
 }
 d.setWear(false);const r=new Discovery(store);assert.equal(r.stars,14);
 assert.equal(r.charm,0);r.setWear(true);assert.equal(r.charm,3);
});
test('Invalid and stale button presses cannot award stars or replace the answer',()=>{
 const {d}=fixture(),q=d.puzzle('pattern');
 for(const i of [-1,3,NaN,1.2])assert.equal(d.answer(q,i),null);
 assert.equal(d.answer({...q,answer:q.options[0],options:[-1,-1,-1]},(q.options.indexOf(q.answer)+1)%3),null);
 assert.equal(d.stars,0);assert.equal(d.track('pattern').sequence,0);
});
test('Corrupt or unwinnable saves recover from last good slot. Unknown future versions are preserved',()=>{
 const {d,data,store}=fixture();solve(d);solve(d);const raw=data.get(discoveryKey)!;
 const broken=JSON.parse(raw);broken.count.tier=42;
 const unplayable=JSON.parse(raw),q=d.puzzle('count');
 unplayable.count.missed=[q.options.indexOf(q.answer)];unplayable.count.hint=true;
 for(const invalid of ['{',JSON.stringify(broken),JSON.stringify(unplayable)]){
  data.set(discoveryKey,invalid);assert.equal(new Discovery(store).stars,1);
 }
 const future=JSON.stringify({version:2,secret:'preserve'});data.set(discoveryKey,future);
 const r=new Discovery(store);assert.ok(r.temporary);solve(r);assert.equal(data.get(discoveryKey),future);
});
test('Storage denial leaves the activity playable and shows a temporary-save warning',()=>{
 const blocked=makeGameStorage(()=>{throw Error('Storage disabled');});
 const d=new Discovery(blocked);assert.equal(d.temporary,true);
 solve(d);assert.equal(d.stars,1);assert.equal(d.temporary,true);
 const session=new Discovery(blocked);assert.equal(session.stars,1);assert.equal(session.temporary,true);
});
test('A complete reward run writes only the discovery slots, preserving builds and both stories',()=>{
 const {d,data}=fixture();
 const keys=[storySaveKey('forest'),storySaveKey('desert'),'vikousek-workshop-v1-forest','vikousek-workshop-v1-desert'];
 for(const key of keys)data.set(key,'keep-'+key);
 for(let i=0;i<12;i++)solve(d,i%2?'count':'pattern');
 assert.deepEqual([...data.keys()].sort(),[...keys,discoveryKey,discoveryKey+'-backup'].sort());
 for(const key of keys)assert.equal(data.get(key),'keep-'+key);
});

function outside(world:'forest'|'desert'='forest'){
 const g=new Game(undefined,world);g.mode='playing';g.friends=new Friends();
 g.enemies.forEach(e=>e.hp=0);g.crowd=[];
 return g;
}
test('Both trails and the ten friends cover all 51 Czech questions without duplicate topics',()=>{
 const ids=new Set(FRIEND_CAST.map((_,i)=>i));
 for(const w of ['forest','desert'] as const)for(const tag of natureTrail(w))ids.add(siteId(tag));
 assert.equal(ids.size,17);assert.equal(ids.size,topics.length);
 const questions=new Set<string>();
 for(const id of ids){
  const right=new Set<number>();
  for(const tier of [0,1,2] as const){
   const q=natureCard(id,tier);right.add(q.right);questions.add(q.question);
   assert.match(q.question,/\?$/);assert.ok(q.fact.length>20);
   assert.equal(new Set(q.options.map(o=>o.label)).size,3);
   assert.ok(q.options[q.right]);assert.ok(q.options.every(o=>o.label&&o.icon));
  }
  assert.equal(right.size,3);
 }
 assert.equal(questions.size,51);
 assert.throws(()=>natureCard(17,0));
});
test('Old discovery progress upgrades in place and leaves an unfinished math puzzle intact',()=>{
 const {d,store,data}=fixture();solve(d);solve(d);const q=d.puzzle('count');d.hint(q);
 const legacy=JSON.parse(data.get(discoveryKey)!);delete legacy.nature;
 data.set(discoveryKey,JSON.stringify(legacy));
 const migrated=new Discovery(store);
 assert.equal(migrated.stars,2);assert.equal(migrated.nature.offers,true);
 assert.equal(migrated.finishNature(10,0)?.unlocked,1);
 migrated.setOffers(false);
 const restored=new Discovery(store);assert.equal(restored.stars,3);assert.equal(restored.nature.offers,false);
 assert.deepEqual(restored.puzzle('count'),q);assert.equal(restored.track('count').hint,true);
 assert.ok(restored.studied(10));assert.equal(restored.finishNature(10,0),null);
 assert.equal(restored.stars,3);assert.equal(restored.nature.streak,1);
});
test('Nature adapts independently, keeps hints, handles replays, and awards one star per card',()=>{
 const {d,store}=fixture();
 d.finishNature(1,0);d.finishNature(2,0);
 assert.equal(d.finishNature(3,0)?.next,1);
 d.natureHint(1,1);d.natureHint(1,1);
 const r=new Discovery(store);assert.deepEqual(r.nature.hints,[4]);
 assert.equal(r.finishNature(1,1)?.assisted,true);
 r.natureHint(2,1);assert.equal(r.finishNature(2,1)?.next,0);
 assert.deepEqual(r.nature.helped,[4,7]);assert.deepEqual(r.nature.hints,[]);
 assert.equal(r.track('pattern').streak,0);assert.equal(r.track('count').tier,0);
 assert.equal(r.finishNature(7,1),null);assert.equal(r.finishNature(-1,0),null);
 assert.equal(r.finishNature(1.9,0),null);assert.equal(r.finishNature(18,0),null);
 assert.equal(r.stars,5);
 for(const tier of [0,1,2] as const){
  r.configure('nature',tier,false);
  for(let id=0;id<topics.length;id++){
   r.finishNature(id,tier);assert.equal(r.finishNature(id,tier),null);
   assert.equal(r.nature.tier,tier);
  }
 }
 assert.equal(new Discovery(store).stars,51);
});
test('An impossible saved discovery id or duplicate reward restores the backup',()=>{
 const {d,data,store}=fixture();d.finishNature(0,0);d.finishNature(1,0);
 const state=JSON.parse(data.get(discoveryKey)!);
 for(const ids of [[0,0],[51],[-1],[8.2],['0']]){
  state.nature.done=ids;data.set(discoveryKey,JSON.stringify(state));
  assert.equal(new Discovery(store).stars,1);
 }
});
test('Interactive offers respect subtitles, fights, building, flight, dismissal and actual game time',()=>{
 const g=outside();g.interact();const topic=siteId('Vlčí stopa');
 assert.equal(g.nature.visible(g),-1);
 g.elapsed=g.messageUntil;assert.equal(g.nature.visible(g),-1);
 g.elapsed+=.4;assert.equal(g.nature.visible(g),topic);
 for(const mode of ['paused','craft','building','intro','won','lost'] as const){
  g.mode=mode;assert.equal(g.nature.visible(g),-1);
 }
 g.mode='playing';
 for(const flag of ['flying','landing','swordHeld'] as const){
  g[flag]=true;assert.equal(g.nature.visible(g),-1);g[flag]=false;
 }
 const e=g.enemies[0];Object.assign(e,g.player,{hp:1});assert.equal(g.nature.visible(g),-1);
 e.hp=0;g.nature.present(g,topic);g.elapsed+=7;assert.equal(g.nature.visible(g),topic);
 g.elapsed+=2;assert.equal(g.nature.visible(g),-1);
 g.elapsed+=30;g.nature.notice(g,topic);g.elapsed+=7;assert.equal(g.nature.visible(g),-1);
 g.nature.notice(g,'Žíznivé kořeny');g.elapsed++;assert.equal(g.nature.visible(g),siteId('Žíznivé kořeny'));
 g.nature.dismiss();assert.equal(g.nature.visible(g),-1);
});
test('Real interactions in each world yield the expected offer without gating adventure or touching saves',()=>{
 for(const level of ['forest','desert'] as const){
  const actions:[Site,(g:Game)=>void][]=[
   ['Vlčí stopa',g=>g.interact()],
   ['Motýlí návštěva',g=>{Object.assign(g.player,gardens(g)[0].bud);g.interact();assert.equal(g.butterflies.count,1);}],
   [level==='forest'?'Výlet do hor':'Život v oáze',g=>{Object.assign(g.player,g.layout.shrines[0]);g.interact();assert.equal(g.shrines.size,1);}],
   [level==='forest'?'Výlet do hor':'Písečné kopce',g=>{Object.assign(g.player,g.layout.gems[0]);g.update(.02,{x:0,z:0,magic:false,interact:false,jump:false,attack:false});assert.equal(g.gems.size,1);}]
  ];
  if(level==='forest')actions.push(
   ['Žíznivé kořeny',g=>{Object.assign(g.player,FOREST_GARDENS[0]);g.interact();assert.ok(g.gardenBloom);}],
   ['Cesta kapky',g=>{Object.assign(g.player,CAVE.entry);g.interact();assert.equal(g.inCave,true);}]
  );
  for(const [tag,act] of actions){
   const g=outside(level);act(g);g.elapsed=10;
   assert.equal(g.nature.visible(g),siteId(tag),tag);assert.equal(g.mode,'playing');
   const save=g.save();g.nature.dismiss();assert.deepEqual(g.save(),save);
   assert.ok(!('nature' in save));
  }
 }
});
test('Friends trigger their own album id after the gift, and disabled or studied topics stay quiet',()=>{
 for(const level of ['forest','desert'] as const){
  const g=outside(level);
  assert.ok(g.befriend(1));assert.equal(g.nature.visible(g),-1);
  g.elapsed=9;assert.equal(g.nature.visible(g),level==='forest'?1:8);
  assert.equal(g.friends.size,1);g.nature.dismiss();assert.equal(g.befriend(1),false);
  g.nature.available=false;g.interact();g.elapsed+=8;assert.equal(g.nature.visible(g),-1);
  g.nature.available=true;g.nature.learned=()=>true;g.interact();g.elapsed+=8;
  assert.equal(g.nature.visible(g),-1);
 }
});

import {goals,completedDesign} from './buildPuzzles.ts';
test('All six designs work at different heights, rotations and offsets, only for local edits',()=>{
 assert.equal(goals.length,6);
 for(const [id,g] of goals.entries()){
  for(const [u,v] of [[1,0],[0,1],[-1,0],[0,-1]]){
   const points=g.shape.map(([x,y,z])=>({x:7+x*u-z*v,y:y-3,z:-33+x*v+z*u,kind:1}));
   for(let i=0;i<points.length;i++){
    const partial=points.filter((_,index)=>index!==i);
    assert.ok(completedDesign(id,partial,points),g.title);
    assert.ok(!completedDesign(id,[],partial),g.title);
   }
   assert.ok(!completedDesign(id,points,[...points,{x:9,y:2,z:5,kind:2}]));
   assert.ok(!completedDesign(id,points,points.map(p=>({...p,kind:9}))));
   for(const [x,y,z] of g.empty??[]){
    const blocked=[...points,{x:7+x*u-z*v,y:y-3,z:-33+x*v+z*u,kind:1}];
    assert.ok(!completedDesign(id,[],blocked));
    assert.ok(completedDesign(id,blocked,points));
   }
  }
 }
});
test('Building is voluntary, saved and replayable, each design awards one star ever',()=>{
 const {store,d}=fixture();
 d.selectDesign(0);d.selectDesign(null);assert.equal(d.finishDesign(0),false);
 d.selectDesign(4);
 const resume=new Discovery(store);
 assert.equal(resume.design.active,4);assert.equal(resume.finishDesign(2),false);
 assert.equal(resume.stars,0);assert.ok(resume.finishDesign(4));
 resume.selectDesign(4);assert.ok(!resume.finishDesign(4));assert.equal(resume.design.active,null);
 for(let i=0;i<goals.length;i++){resume.selectDesign(i);resume.finishDesign(i);}
 assert.equal(resume.charm,2);assert.equal(new Discovery(store).stars,6);
 assert.deepEqual(resume.design.done,[4,0,1,2,3,5]);
 assert.equal(resume.nature.done.length,0);assert.equal(resume.track('count').solved,0);
});
test('Phase two migration retains assisted nature and numbers, rejects malformed design saves',()=>{
 const {store,d,data}=fixture();
 solve(d,'count',true);d.natureHint(2,0);d.finishNature(2,0);
 const old=JSON.parse(data.get(discoveryKey)!);delete old.design;
 data.set(discoveryKey,JSON.stringify(old));
 const resume=new Discovery(store);
 assert.equal(resume.stars,2);assert.deepEqual(resume.nature.helped,[6]);
 assert.equal(resume.track('count').independent,0);assert.equal(resume.design.active,null);
 resume.selectDesign(2);resume.finishDesign(2);assert.equal(resume.charm,1);
 for(const design of [{active:7,done:[]},{active:null,done:[5,5]},{active:null,done:[-1]},{}]){
  data.set(discoveryKey,JSON.stringify({...old,design}));
  const r=new Discovery(store);assert.equal(r.stars,2);assert.equal(r.design.active,2);
 }
});

import {journeys,journeyChoices,collection,bonuses,journeyIds} from './expeditions.ts';
test('Two trails of ten missions, each with a separate narrated fact, unlock 30 distinct cards',()=>{
 const {d,store}=fixture();
 const ids=[...journeyIds('forest'),...journeyIds('desert')];
 assert.equal(ids.length,20);
 const facts=new Set<number>();
 for(const id of ids){
  const [topic,,fact,,good]=journeys[id],q=journeyChoices(id);
  assert.equal(Math.floor(fact/3),topic);facts.add(fact);
  assert.equal(q.options.length,3);assert.equal(new Set(q.options.map(o=>o.label)).size,3);
  assert.equal(good,q.options[q.right].icon+' '+q.options[q.right].label);
  assert.ok(d.finishTrip(id));assert.equal(d.finishTrip(id),false);
  assert.equal(d.cards.length,id+1+Math.floor((id+1)/2));
 }
 bonuses.forEach(([,fact])=>facts.add(fact));
 assert.equal(facts.size,30);
 for(const id of facts)assert.ok(natureCard(Math.floor(id/3),id%3 as 0|1|2).fact);
 const after=new Discovery(store);
 assert.equal(after.stars,20);assert.equal(new Set(after.cards).size,30);
 assert.deepEqual(collection([0,2]),[0,2]);assert.deepEqual(collection([1,0]),[1,0,20]);
});
test('Only unassisted transfers from a previous play session are reported',()=>{
 const {d,store}=fixture();
 d.finishNature(0,0);d.finishNature(1,0);d.finishNature(3,0);
 d.finishTrip(0);assert.deepEqual(d.trips.applied,[]);
 d.tripHint(1);
 const resumed=new Discovery(store);
 resumed.finishTrip(1);resumed.finishTrip(2);resumed.finishTrip(3);
 resumed.tripHint(2);resumed.finishTrip(-1);resumed.finishTrip(20);
 assert.deepEqual(resumed.trips.helped,[1]);assert.deepEqual(resumed.trips.applied,[2]);
 assert.deepEqual(resumed.trips.done,[0,1,2,3]);assert.deepEqual(resumed.trips.hints,[]);
 assert.deepEqual(new Discovery(store).trips.applied,[2]);
});

import {bunny,camel,clover,stone} from './outdoors.ts';
import {guideCue} from './creatorVoice.ts';
import {spontaneousDesign} from './buildPuzzles.ts';
import {bank,bridgeCell} from './livingWorld.ts';
import {fieldLines} from './fieldLines.ts';

test('Clover is collected on foot and given to the hare without opening a lesson',()=>{
 const g=outside(),{d}=fixture();g.outdoors.onDiscovery=n=>d.observe(n);
 const visit=(p:{x:number;z:number})=>{Object.assign(g.player,p);g.elapsed+=.3;g.outdoors.tick(g);};
 visit(stone);assert.equal(g.message,fieldLines[3]);assert.equal(g.outdoors.carrying,false);
 visit(clover);assert.equal(g.outdoors.carrying,true);assert.equal(g.message,fieldLines[1]);
 assert.equal(g.outdoors.feed(g),false);
 visit(bunny);assert.equal(g.nearbyAction,'Dát zajíčkovi jetel');
 const saved=g.save();g.interact();
 assert.equal(guideCue(g)?.entry[0],'uceni-w2');assert.equal(g.outdoors.carrying,false);
 assert.deepEqual(d.observed,[2]);assert.equal(d.stars,0);assert.deepEqual(saved,g.save());
 assert.equal(g.mode,'playing');visit(clover);assert.equal(g.outdoors.carrying,false);
 g.mode='paused';assert.equal(guideCue(g),null);
});
test('Desert encounter waits for the opening line, plays once and is interrupted by story',()=>{
 const g=outside('desert');Object.assign(g.player,camel);
 g.say('Auri: Ještě chvilku.');g.outdoors.tick(g);assert.notEqual(g.message,fieldLines[4]);
 g.elapsed=5;g.outdoors.tick(g);assert.equal(guideCue(g)?.entry[0],'uceni-w4');
 g.say('Za pokladem!');assert.equal(g.outdoors.narrator(g),undefined);
 g.elapsed+=20;g.outdoors.tick(g);assert.equal(g.message,'Za pokladem!');
});
test('Automatic finds respect flight, threats and the family opt-out in both worlds',()=>{
 for(const level of ['forest','desert'] as const){
  const g=outside(level);Object.assign(g.player,level==='forest'?clover:camel);
  g.flying=true;g.outdoors.tick(g);g.flying=false;
  g.elapsed++;Object.assign(g.enemies[0],g.player,{hp:2});g.outdoors.tick(g);g.enemies[0].hp=0;
  g.elapsed++;g.nature.available=false;g.outdoors.tick(g);
  assert.equal(g.outdoors.carrying,false);assert.equal(g.outdoors.camelAt,-Infinity);
  assert.equal(g.outdoors.narrator(g),undefined);assert.equal(g.outdoors.built(g,10),false);
  assert.equal(g.outdoors.explain(g,5),false);
 }
});
test('Counting follows actual bridge placements, does not take extra input or change colours',()=>{
 const g=outside();Object.assign(g.player,bank);g.interact();
 assert.equal(guideCue(g)?.entry[0],'uceni-w7');
 g.living.place(g,3);g.living.place(g,1);assert.equal(guideCue(g)?.entry[0],'uceni-w8');
 for(const i of [2,0,3])g.living.place(g,i);
 assert.ok(g.living.crossing);assert.equal(guideCue(g)?.entry[0],'uceni-w9');
 g.living.leave(g);assert.equal(g.outdoors.narrator(g),undefined);
});
test('Flower and watering encounters narrate once and leave the original actions replayable',()=>{
 const g=outside();Object.assign(g.player,FOREST_GARDENS[0]);g.interact();
 assert.equal(guideCue(g)?.entry[0],'uceni-w5');assert.ok(g.gardenBloom);
 g.elapsed+=21;g.interact();assert.notEqual(guideCue(g)?.entry[0],'uceni-w5');
 for(const world of ['forest','desert'] as const){
  const h=outside(world);Object.assign(h.player,gardens(h)[0].bud);h.interact();
  assert.equal(guideCue(h)?.entry[0],'uceni-w6');assert.equal(h.butterflies.count,1);
  h.elapsed+=9;h.interact();assert.equal(h.butterflies.count,1);assert.equal(h.outdoors.narrator(h),undefined);
 }
});
test('Free builds detect colours, mirrored rows, material patterns and rotated shapes on the edited cells only',()=>{
 for(const u of [0,1]){
  const row=(colors:number[])=>colors.map((finish,i)=>({x:-10+i*u,y:3,z:-7+i*(1-u),finish,kind:1}));
  const a=row([0,2,8,18]);
  assert.equal(spontaneousDesign(a.slice(0,3),a),10);
  assert.equal(spontaneousDesign(row([0,2,8,1]),a),10);
  assert.equal(spontaneousDesign(a,a.map(p=>({...p,finish:p.finish+8}))),undefined);
  assert.equal(spontaneousDesign(a,row([0,2,8,18,0])),11);
  assert.equal(spontaneousDesign([],row([1,1,1,1,1])),undefined);
  assert.equal(spontaneousDesign(a,[...a,{x:92,y:30,z:8,kind:1,finish:1}]),undefined);
  const raw=a.map((p,i)=>({...p,finish:undefined,kind:i%2}));
  assert.equal(spontaneousDesign(raw.slice(0,3),raw),17);
  for(const [id,clip] of [[5,13],[4,16],[3,14],[2,12],[0,15]]){
   const blocks=goals[id].shape.map(([x,y,z])=>({x:3+x*u-z*(1-u),y:y-2,z:5+z*u+x*(1-u),kind:2}));
   assert.equal(spontaneousDesign(blocks.slice(0,-1),blocks),clip);
   assert.equal(spontaneousDesign([],blocks.map(p=>({...p,kind:29}))),undefined);
  }
 }
});
test('Legacy profiles retain their progress and passive finds are distinct from solved challenges',()=>{
 const {data,store,d}=fixture();solve(d);
 const legacy=JSON.parse(data.get(discoveryKey)!);delete legacy.observed;data.set(discoveryKey,JSON.stringify(legacy));
 const journal=new Discovery(store);assert.equal(journal.nature.offers,true);
 for(const id of [2,2,4,0,8,13,150])journal.observe(id);
 const copy=new Discovery(store);assert.equal(copy.stars,1);assert.deepEqual(copy.observed,[2,4,13]);
 assert.deepEqual(copy.design.done,[]);assert.equal(copy.design.active,null);
 copy.setOffers(false);copy.observe(9);assert.deepEqual(copy.observed,[2,4,13]);
});
test('A bridge with a gap counts pre-built pieces and does not keep announcing stale totals',()=>{
 const g=outside();Object.assign(g.player,bank);
 g.craft.fields.forest.replace([{...bridgeCell(4),kind:1,finish:25}]);
 g.interact();assert.equal(g.living.installed(g),1);assert.equal(g.living.done(g),0);
 assert.equal(g.outdoors.narrator(g),undefined);
 g.living.place(g,0);assert.equal(guideCue(g)?.entry[0],'uceni-w8');
 g.living.place(g,1);assert.equal(g.outdoors.narrator(g),undefined);
 g.living.place(g,2);g.living.place(g,3);assert.ok(g.living.crossing);
 assert.equal(g.craft.fields.forest.at(bridgeCell(4))?.finish,25);
});
test('Leaving the first clearing returns unused clover and never requires a side quest',()=>{
 const g=outside();Object.assign(g.player,clover);g.outdoors.tick(g);
 assert.ok(g.outdoors.carrying);g.elapsed++;g.player.z=-50;g.outdoors.tick(g);
 assert.equal(g.outdoors.carrying,false);assert.equal(g.outdoors.offer(g),'');
 g.elapsed++;Object.assign(g.player,clover);g.outdoors.tick(g);assert.ok(g.outdoors.carrying);
});
