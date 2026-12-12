// Walk both routes using the same analogue input as a gamepad. No teleportation.
import assert from 'node:assert/strict';
import {Game,validateSave} from '../game.ts';
import {stepGame} from '../controls.ts';
import {distance} from '../map.ts';
import {meetMira,dragonCamera,starRoute} from '../dragon.ts';

const totals={trips:0,stones:0,tracks:0,turns:0,restores:0,waits:0,inputs:0};
for(const level of ['forest','desert'])for(const difficulty of ['story','adventure'])
 for(const rate of [15,30,60,120])for(let n=0;n<Number(process.argv[2]??8);n++){
  let g=new Game(undefined,level);g.mode='playing';g.difficulty=difficulty;
  const step=(x=0,z=0,interact=false)=>{
   stepGame(g,1/rate,{x,z,attack:false,jump:false,magic:false,interact});
   totals.inputs++;
  };
  const walk=(p,r)=>{
   for(let j=0;!g.dragon.shot&&distance(g.player,p)>r;j++){
    const d=distance(g.player,p),a=Math.atan2(p.x-g.player.x,p.z-g.player.z)+.17*Math.sin(j*6/rate+n);
    assert.ok(j<rate*8,JSON.stringify({level,p,player:g.player,d}));
    step(Math.sin(a),Math.cos(a));
    assert.ok(g.canMove(g.player));assert.equal(g.mode,'playing');
   }
  };

  assert.equal(g.dragon.offer(g),'');
  walk(meetMira,1.42);step(0,0,true);
  assert.equal(g.dragon.stage,1,g.nearbyAction);assert.ok(g.dragon.shot);
  const old=g.enemies.map(e=>[e.x,e.z,e.hp]);
  for(let i=0;i<rate*1.1;i++)step();
  assert.deepEqual(old,g.enemies.map(e=>[e.x,e.z,e.hp]));
  for(const portrait of [true,false]){
   const camera=dragonCamera(g,portrait);assert.ok(camera&&camera.mix>.95&&camera.y>g.floor(camera));
   totals.turns++;
  }
  if(n%2)step(.45);else step(0,0,true);
  assert.ok(!g.dragon.shot);
  for(let k=1;k<=6;k++){
   const p=g.dragon.target(g);
   if(k===2&&n%2===0){
    for(let i=0;i<rate;i++)step();
    if(g.dragon.waiting)totals.waits++;
    assert.ok(distance(g.wolf,g.player)<7);
   }
   walk(p,k<4?1.32:.91);
   assert.equal(g.dragon.stage,k+1,JSON.stringify({p,level,n,k,rate,actual:g.dragon.stage}));
   if(k>3)totals.stones++;else totals.tracks++;
   const save=g.save();assert.ok(validateSave(save));
   if(k===3+n%3){
    g=new Game(save);g.mode='playing';g.difficulty=difficulty;
    assert.equal(g.dragon.stage,k+1);assert.equal(g.dragon.shot,null);totals.restores++;
   }
  }
  assert.ok(g.dragon.shot?.ending);assert.ok(g.dragon.solved);
  step(0,0,true);assert.ok(!g.dragon.shot);
  const copy=new Game(g.save());assert.ok(copy.dragon.solved);assert.equal(copy.dragon.shot,null);
  assert.equal(copy.gems.size,0);assert.equal(copy.shrines.size,0);
  assert.ok(starRoute(g).stones.every(p=>g.canMove(p)));
  totals.trips++;
 }
assert.ok(totals.waits>0);
console.log(JSON.stringify(totals,null,2));
