// Walk both routes using the same analogue input as a gamepad. No teleportation.
import assert from 'node:assert/strict';
import {Game,validateSave} from '../game.ts';
import {stepGame} from '../controls.ts';
import {distance} from '../map.ts';
import {den,foxCamera} from '../chimes.ts';

const totals={trips:0,bells:0,turns:0,restores:0,waits:0,inputs:0};
for(const level of ['forest','desert'])for(const difficulty of ['story','adventure'])
 for(const rate of [15,30,60,120])for(let n=0;n<16;n++){
  let g=new Game(undefined,level);g.mode='playing';g.difficulty=difficulty;
  const step=(x=0,z=0,interact=false)=>{
   stepGame(g,1/rate,{x,z,attack:false,jump:false,magic:false,interact});
   totals.inputs++;
  };
  const walk=(p,r)=>{
   for(let j=0;distance(g.player,p)>r;j++){
    const d=distance(g.player,p),a=Math.atan2(p.x-g.player.x,p.z-g.player.z)+.31*Math.sin(j*6/rate+n);
    assert.ok(j<rate*8,JSON.stringify({level,p,player:g.player,d}));
    step(Math.sin(a),Math.cos(a));
    assert.ok(g.canMove(g.player));assert.equal(g.mode,'playing');
   }
  };
  assert.ok(!g.chimes.offer(g));
  walk(den,2.38);step(0,0,true);
  assert.equal(g.chimes.step,1);assert.ok(g.chimes.shot);
  const old=g.enemies.map(e=>[e.x,e.z,e.hp]);
  for(let i=0;i<rate*1.22;i++)step();
  assert.deepEqual(old,g.enemies.map(e=>[e.x,e.z,e.hp]));
  for(const portrait of [true,false]){
   const camera=foxCamera(g,portrait);assert.ok(camera&&camera.mix>.95&&camera.y>g.floor(camera));
   totals.turns++;
  }
  if(n%2)step(.45);else step(0,0,true);
  assert.ok(!g.chimes.shot);
  for(let k=1;k<=3;k++){
   const p=g.chimes.target(g);
   if(n%4===0){
    for(let i=0;i<rate*2;i++)step();
    if(g.chimes.waiting)totals.waits++;
    assert.ok(distance(g.wolf,g.player)<7);
   }
   walk(p,1.34);assert.equal(g.chimes.step,k+1);totals.bells++;
   const save=g.save();assert.ok(validateSave(save));
   if(k===1+n%3){
    g=new Game(save);g.mode='playing';g.difficulty=difficulty;
    assert.equal(g.chimes.step,k+1);assert.equal(g.chimes.shot,null);totals.restores++;
   }
  }
  walk(den,2.36);assert.equal(g.nearbyAction,'Vrátit zvonky');
  step(0,0,true);assert.ok(g.chimes.shot?.returning);assert.equal(g.chimes.step,5);
  for(let i=0;i<6*rate;i++)step();
  assert.equal(g.chimes.shot,null);assert.equal(g.chimes.step,5);
  assert.ok(validateSave(g.save()));assert.equal(new Game(g.save()).chimes.step,5);
  assert.equal(g.health,5);totals.trips++;
 }
assert.ok(totals.waits>0);
console.log(JSON.stringify(totals));
