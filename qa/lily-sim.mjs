// node --import tsx qa/lily-sim.mjs. Test entry, priorities and restore
// at real walkable positions on both banks. No save files are touched.
import assert from 'node:assert/strict';
import {Game,validateSave} from '../game.ts';
import {brook,springs} from '../lilies.ts';
import {stepGame} from '../controls.ts';
import {distance} from '../map.ts';
import {CAVE} from '../adventure.ts';

const idle={x:0,z:0,magic:false,attack:false,jump:false,interact:false};
const stats={positions:0,blocked:0,cave:0,unsafe:0,started:0,hints:0,skips:0,loaded:0,allSprings:0};
for(const [site,p] of [brook,...springs].entries()){
 const desert=site>0;
 for(const difficulty of ['story','adventure'])for(const rate of [15,30,60,120])for(let n=0;n<32;n++){
  stats.positions++;
  const angle=n*Math.PI/16,g=new Game(undefined,desert?'desert':'forest');
  g.mode='playing';g.difficulty=difficulty;
  Object.assign(g.player,{x:p.x+3.46*Math.cos(angle),z:p.z+3.46*Math.sin(angle)});
  Object.assign(g.wolf,{x:g.player.x-1,z:g.player.z+1});
  if(!g.canMove(g.player)){stats.blocked++;continue;}
  if(desert){
   g.shrines=new Set([0,1,2]);
   for(const e of g.enemies)if(distance(e.home,g.layout.shrines[site-1])<15)e.hp=0;
   for(let i=0;i<3;i++)if(i!==site-1)g.lilies.solved.add(i);
  }else{
   g.fair.stars.add(n%4);
   if(distance(g.player,CAVE.entry)<3){
    assert.equal(g.nearbyAction,'Vstoupit za vodopád');stats.cave++;continue;
   }
  }
  if(g.crowd.some(e=>!e.air&&e.hp>0&&distance(e,g.player)<4)&&(!desert||distance(g.player,g.layout.shrines[site-1])>=6)){
   assert.equal(g.lilies.near(g),-1);stats.unsafe++;continue;
  }
  stepGame(g,1/rate,{...idle,interact:true});
  assert.equal(g.lilies.active,Math.max(0,site-1));stats.started++;
  for(const [i,tone] of g.lilies.pattern.entries()){
   g.lilies.choose(g,(tone+1)%3);stats.hints++;
   assert.ok(g.lilies.help);assert.equal(g.lilies.cursor,i);
   g.lilies.choose(g,tone);
  }
  assert.ok(g.lilies.shot);
  if(desert){assert.equal(g.lilies.solved.size,3);stats.allSprings++;}
  const v=JSON.parse(JSON.stringify(g.save()));
  assert.ok(validateSave(v));
  const loaded=new Game(v);
  assert.deepEqual(loaded.lilies.solved,g.lilies.solved);assert.equal(loaded.lilies.shot,null);stats.loaded++;
  stepGame(g,1/rate,{...idle,interact:true});
  assert.equal(g.lilies.shot,null);assert.equal(g.health,5);stats.skips++;
 }
}
assert.equal(stats.started+stats.cave+stats.blocked+stats.unsafe,stats.positions);
assert.equal(stats.started,stats.loaded);assert.ok(stats.started>500);
console.log(JSON.stringify(stats,null,2));
