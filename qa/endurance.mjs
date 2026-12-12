// Accelerated game logic, not GPU or real-time thermal evidence.
// node --expose-gc --import tsx qa/endurance.mjs
import assert from 'node:assert/strict';
import {Game,validateSave} from '../game.ts';
import {stepGame} from '../controls.ts';
import {random} from '../map.ts';
const snapshots=[];
Math.random=random(340);
const input={x:0,z:0,jump:false,attack:false,magic:false,interact:false};
let peak=0,steps=0,loaded=0;
const start=performance.now();
for(let minute=0;minute<30;minute++){
 const level=minute%2?'desert':'forest';
 let game=new Game(undefined,level);game.mode='playing';game.invulnerable=1000;
 for(let f=0;f<3600;f++){
  if(f===1800){
   const saved=game.save();
   assert.ok(validateSave(saved));
   game=new Game(saved,level);game.mode='playing';game.invulnerable=1000;loaded++;
  }
  input.z=f%720<360?-1:1;
  input.x=.32*Math.sin(f/42);
  input.jump=f%173===0;input.attack=f%43<6;input.magic=f%127===0;
  if(f%120===0)for(let i=0;i<5;i++)game.burst(game.player,'#ffb457',32);
  stepGame(game,1/60,input);
  game.soundQueue.drain();
  peak=Math.max(peak,game.particles.length);
  assert.ok(Number.isFinite(game.player.x+game.player.z+game.wolf.x+game.wolf.z));
  assert.equal(game.mode,'playing');steps++;
 }
 global.gc?.();
 snapshots.push({minute:minute+1,level,heapBytes:process.memoryUsage().heapUsed,particles:game.particles.length});
}
console.log(JSON.stringify({kind:'accelerated simulation only',steps,loaded,peak,wallSeconds:(performance.now()-start)/1000,snapshots},null,2));
