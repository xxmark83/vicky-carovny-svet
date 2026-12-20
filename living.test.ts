import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from './game.ts';
import {bank,bridgeCell,Kingdom,kingdomKey,span} from './livingWorld.ts';
import {rabbitPaths,homePose} from './livingSites.ts';
import {BUILD_LOT,DOOR} from './building.ts';
import {WorldCraft} from './worldCraft.ts';
import {design} from './plans.ts';
import {atmosphereForWorld} from './weather.ts';
import {musical} from './paint.ts';

const idle=()=>({x:0,z:0,attack:false,jump:false,interact:false,magic:false});
function advance(g:Game,seconds:number){
 const input=idle();
 for(let i=0;i<seconds*60;i++)g.update(1/60,input);
}
function profile(){
 const data=new Map<string,string>();
 const store={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v);return true;}};
 const play=(level:'forest'|'desert'='forest')=>{
  const g=new Game(undefined,level);g.mode='playing';g.living.kingdom=new Kingdom(store);
  g.craft=new WorldCraft(store);Object.assign(g.player,bank);
  return g;
 };
 return {data,play};
}
test('flood is local, pauses gameplay and leaves five persistent playable notes',()=>{
 const {play}=profile();
 const g=play();
 advance(g,.5);assert.equal(g.living.phase,'storm');
 g.interact();
 assert.equal(g.living.phase,'build');assert.ok(atmosphereForWorld(g).rain>0);
 const start={...g.player};const health=g.health;
 g.toggleFlight();assert.ok(!g.flying);assert.equal(g.craft.begin(g),false);
 g.update(.04,{...idle(),x:1,attack:true,jumpTap:true,magicTap:true});
 assert.deepEqual(g.player,start);assert.equal(g.health,health);
 for(let i=0;i<2;i++)g.living.place(g,i);
 g.living.leave(g);assert.equal(g.living.busy,false);
 const h=play();h.interact();assert.equal(h.living.done(h),2);
 for(let i=2;i<span;i++)h.living.place(h,i%4);
 assert.ok(h.living.crossing);assert.equal(h.living.rescued,false);
 h.mode='paused';advance(h,.5);assert.equal(h.living.age,0);
 h.mode='playing';advance(h,4);assert.ok(atmosphereForWorld(h).rainbow>.9);
 advance(h,2);assert.equal(h.living.phase,'sun');assert.equal(h.living.kingdom.rank,1);
 const replay=play();assert.equal(replay.living.offer(replay),'');
 assert.equal(replay.living.done(replay),5);assert.equal(replay.living.kingdom.rank,1);
 assert.ok(replay.craft.fields.forest.cells.every(musical));
 assert.equal(replay.gems.size,0);assert.equal(replay.shrines.size,0);
});
test('bridge respects existing towers and accepts a walkable block without repainting',()=>{
 const g=profile().play(),f=g.craft.fields.forest;
 const block={...bridgeCell(0),kind:2};
 const tower={...bridgeCell(1),kind:2};
 const cells=[block,tower,{...tower,y:1}];
 f.replace(cells);g.interact();assert.equal(g.living.done(g),1);
 g.living.place(g,2);assert.deepEqual(f.cells,cells);assert.match(g.message,/uvolni/);
 g.living.leave(g);assert.ok(g.craft.begin(g));
});
test('wolf finds one cache in each world, cave is out of bounds',()=>{
 const {play}=profile();
 for(const level of ['forest','desert'] as const){
  const g=play(level),l=g.living,p=l.cache(g);
  assert.ok(g.canMove(p));Object.assign(g.player,p);
  g.inCave=true;assert.equal(l.offer(g),'');g.inCave=false;
  assert.equal(l.scent(g),p);g.health=3;g.magicCooldown=7;
  assert.equal(g.nearbyAction,'Otevřít vlčí poklad');
  g.interact();assert.equal(g.health,4);assert.equal(g.magicCooldown,0);
  assert.equal(l.act(g),false);assert.equal(g.health,4);
 }
 assert.equal(play().living.kingdom.rank,2);
});
test('a roll has a cooldown and never changes the collision or firing plane',()=>{
 for(const level of ['forest','desert'] as const){
  const g=profile().play(level);assert.equal(g.living.trick(g),false);
  g.toggleFlight();assert.equal(g.living.trick(g),false);
  g.flightY=g.flightPlane;
  assert.ok(g.living.trick(g,-1));advance(g,.55);
  assert.ok(g.living.spin<0&&g.living.lift>1.5);
  assert.equal(g.flightY,g.flightPlane);assert.equal(g.living.trick(g),false);
  advance(g,.65);assert.ok(g.living.kingdom.has(3));assert.equal(g.living.spin,0);
  g.toggleFlight();assert.equal(g.living.lift,0);
 }
});
test('rabbits reach a bed through the actual door and avoid sealed rooms',()=>{
 const cells=design('lodge',{x:8,z:8,y:0,kind:0},0);
 const p=rabbitPaths(cells)[0],door=cells.find(c=>c.kind===DOOR)!;
 const through=(q:{x:number;z:number})=>q.x===BUILD_LOT.x+door.x+.5&&q.z===BUILD_LOT.z+door.z+.5;
 assert.ok(p.some(through));assert.ok(homePose(p,(p.length+1)/1.6).rest);
 const sealed=rabbitPaths(cells.map(c=>c===door?{...c,kind:1}:c))[0];
 assert.ok(!sealed.some(through));assert.notDeepEqual(sealed.at(-1),p.at(-1));
 assert.equal(rabbitPaths([]).length,3);
});
test('kingdom ignores corrupted data and grants exactly one tower per milestone',()=>{
 const {play,data}=profile();data.set(kingdomKey,'-1');const g=play();
 assert.equal(g.living.kingdom.rank,0);
 g.build.cells=design('lodge',{x:8,z:8,y:0,kind:0},0);
 advance(g,.25);assert.equal(g.living.kingdom.flags,16);
 for(let i=0;i<7;i++)g.living.kingdom.earn(i);
 assert.equal(g.living.kingdom.earn(1),false);assert.equal(play('desert').living.kingdom.rank,7);
});
test('the dune sampler preserves every height, including flattening boundaries',async()=>{
 const {DESERT_CHEST,DESERT_SHRINES,desertDune}=await import('./desert.ts');
 const zones=[{x:0,z:12},...DESERT_SHRINES,DESERT_CHEST];
 for(let x=-90;x<=90;x+=2)for(let z=-330;z<=30;z++){
  const d=Math.min(...zones.map(c=>Math.hypot(x-c.x,z-c.z)));
  const expected=(2.6+Math.sin(x*.062+z*.028)*2+Math.cos(z*.055)*1.6+Math.sin(x*.11-z*.021)*.8)*Math.min(1,Math.max(0,d-10)/12);
  assert.equal(desertDune({x,z}),Math.max(0,expected));
 }
});
test('doors respond only to a nearby resident',()=>{
 const l=new Game().living;
 assert.equal(l.doorVisitor(-30,7),false);
 l.residents=[{x:-30,z:8}];
 assert.equal(l.doorVisitor(-30,7),true);
 assert.equal(l.doorVisitor(-30,10),false);
});
