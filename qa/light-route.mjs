// Follow the chapter from the normal spawn, without teleporting or suppressing encounters.
// node --import tsx qa/light-route.mjs
import assert from 'node:assert/strict';
import {Game,validateSave} from '../game.ts';
import {lanternRoute} from '../lantern.ts';
const runs=[];
for(const difficulty of ['story','adventure'])for(const rate of [20,30,60]){
 let g=new Game(),ticks=0;
 g.mode='playing';g.difficulty=difficulty;
 const step=(x=0,z=0,interact=false)=>{
  g.update(1/rate,{x,z,attack:false,jump:false,interact,magic:false});
  assert.equal(g.mode,'playing');ticks++;
 };
 function walk(p,tolerance){
  const remaining=()=>Math.hypot(p.x-g.player.x,p.z-g.player.z);
  for(let i=0;i<rate*20&&remaining()>tolerance;i++)
   step((p.x-g.player.x)/remaining(),(p.z-g.player.z)/remaining());
  assert.ok(remaining()<=tolerance,'unreachable stop '+JSON.stringify(p));
 }
 function settle(){for(let i=0;i<.33*rate;i++)step();}
 function talk(label,stage){
  settle();assert.equal(g.nearbyAction,label);
  step(0,0,true);assert.equal(g.lantern.stage,stage);
  for(let i=0;i<rate*3;i++)step();
  assert.match(g.message,/^Vlk:/);
  for(let i=0;i<rate*3;i++)step();
  assert.equal(g.lantern.shot,null);
 }
 walk(lanternRoute[0],3.7);talk('Oslovit Lípu',1);
 walk(lanternRoute[1],.5);walk(lanternRoute[2],.5);settle();
 const save=g.save();assert.ok(validateSave(save));
 g=new Game(save);g.mode='playing';g.difficulty=difficulty;
 walk(lanternRoute[3],.65);
 walk(lanternRoute[4],3.6);talk('Vrátit světlušku',2);
 assert.equal(new Game(g.save()).lantern.stage,2);
 runs.push({difficulty,rate,ticks,finalStage:g.lantern.stage,wolfDistance:Math.hypot(g.player.x-g.wolf.x,g.player.z-g.wolf.z)});
}
console.log(JSON.stringify(runs,null,2));
