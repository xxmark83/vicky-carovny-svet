// Run with node --import tsx qa/gardens.mjs. Start at the two trailheads
// in each level, then reach each bloom exclusively via movement input.
import assert from 'node:assert/strict';
import {Game,validateSave} from '../game.ts';
import {gardens} from '../butterflies.ts';
import {stepGame} from '../controls.ts';
import {distance} from '../map.ts';

const totals={paths:0,steps:0,reloads:0,repeats:0};
for(const level of ['forest','desert'])for(const difficulty of ['story','adventure'])
 for(const rate of [15,30,60,120])for(let n=0;n<4;n++){
  let g=new Game(undefined,level);g.mode='playing';g.difficulty=difficulty;
  const step=(x=0,z=0,interact=false)=>{
   stepGame(g,1/rate,{x,z,attack:false,jump:false,magic:false,interact});
   totals.steps++;
  };
  for(const i of n%2?[1,0]:[0,1]){
   const {start,bud}=gardens(g)[i];
   Object.assign(g.player,start,{y:0,vy:0});Object.assign(g.wolf,start);
   g.velocity={x:0,z:0};
   assert.equal(g.nearbyAction,'Za motýlkem',JSON.stringify({level,i,player:g.player}));
   step(0,0,true);
   assert.equal(g.butterflies.guiding,i);
   for(let j=0;j<rate*.6;j++)step();
   assert.ok(distance(g.wolf,start)<3.6,'wolf waits for player');
   for(let j=0;distance(g.player,bud)>1.3;j++){
    const a=Math.atan2(bud.x-g.player.x,bud.z-g.player.z)+Math.sin(n+j*5/rate)*.12;
    assert.ok(j<rate*7,JSON.stringify({level,i,player:g.player}));
    step(Math.sin(a),Math.cos(a));assert.ok(g.canMove(g.player));assert.equal(g.mode,'playing');
   }
   assert.equal(g.nearbyAction,'Probudit květ');
   step(0,0,true);assert.ok(g.butterflies.found&(1<<i));totals.paths++;
   const save=JSON.parse(JSON.stringify(g.save()));
   assert.ok(validateSave(save));
   g=new Game(save);g.mode='playing';g.difficulty=difficulty;
   assert.equal(g.butterflies.found,save.butterflies);totals.reloads++;
   assert.equal(g.nearbyAction,'Přivolat motýly');step(0,0,true);
   assert.equal(g.butterflies.found,save.butterflies);totals.repeats++;
  }
  assert.ok(g.butterflies.complete);
 }
console.log(JSON.stringify(totals));
