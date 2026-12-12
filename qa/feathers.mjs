// node --import tsx qa/feathers.mjs
import assert from 'node:assert/strict';
import {Game,validateSave} from '../game.ts';
import {stepGame} from '../controls.ts';
import {lastStep,home} from '../featherTrail.ts';

const idle={x:0,z:0,jump:false,attack:false,magic:false,interact:false};
const report={attempts:0,arrivals:0,saves:0,skips:0,watched:0,results:[]};
const initial=Math.random;
let seed=330;
Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
try{
 for(const difficulty of ['story','adventure'])for(const fps of [15,30,60,120])
 for(const x of [20.8,21.45,22.05]){
  const g=new Game();
  g.mode='playing';g.difficulty=difficulty;g.elapsed=19;g.guide.opening=false;
  Object.assign(g.player,{x,z:-13.5,yaw:Math.PI});
  Object.assign(g.wolf,{x:x-1.6,z:-12});
  const tick=(input={})=>stepGame(g,1/fps,{...idle,...input});
  report.attempts++;
  assert.equal(g.nearbyAction,'Pomoci káčátku');
  tick({interact:true});
  for(let f=0;f<fps*11&&(g.trail.step<lastStep||g.player.z>-40);f++){
   tick({z:g.player.z>-40?-1:0});
  }
  const sample={x,fps,difficulty,endZ:g.player.z,step:g.trail.step,action:g.nearbyAction};
  report.results.push(sample);
  assert.equal(g.trail.step,lastStep,JSON.stringify(sample));
  assert.equal(g.nearbyAction,'Zavolat maminku',JSON.stringify(sample));
  report.arrivals++;
  tick({interact:true});
  assert.ok(g.trail.shot);
  if(report.attempts%2){
   tick({x:1});report.skips++;
  }else{
   for(let f=0;f<fps*7&&g.trail.shot;f++)tick();
   report.watched++;
  }
  assert.equal(g.trail.shot,null);
  const saved=JSON.parse(JSON.stringify(g.save()));
  assert.ok(validateSave(saved));
  assert.equal(saved.feather,home);
  const loaded=new Game(saved);
  assert.ok(loaded.trail.complete);assert.equal(loaded.trail.shot,null);
  report.saves++;
 }
 console.log(JSON.stringify(report,null,2));
}finally{Math.random=initial;}
