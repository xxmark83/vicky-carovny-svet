// Run with node --import tsx qa/replay.mjs [directory of a previous checkout].
// Compare identical input streams independently of renderer timing.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const baseline=process.argv[2];
async function run(directory){
 const original=Math.random;
 let seed=8735;
 Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
 try{
  const path=resolve(directory,'game.ts');
  const {Game}=await import(pathToFileURL(path).href);
  const runs=[];
  for(const level of ['forest','desert'])for(const difficulty of ['story','adventure']){
   const g=new Game(undefined,level);
   g.mode='playing';g.difficulty=difficulty;
   const digest=createHash('sha256');
   let swings=0,casts=0,steps=0,air=0;
   // Walk past the entrance, then exercise the same attacks close to an enemy.
   for(let frame=0;frame<360;frame++){
    if(frame===180){
     const enemy=g.enemies.find(e=>e.hp>0);
     assert.ok(enemy);
     Object.assign(g.player,{x:enemy.x,z:enemy.z+1.35,y:0,vy:0,yaw:Math.PI});
    }
    const combat=frame>=180;
    const prev=g.attackTime,cd=g.magicCooldown;
    g.update(1/30,{x:combat?0:Math.sin(frame*.1)*.25,z:combat?0:-1,
     jump:frame===47||frame===129,attack:combat&&frame%26<7,magic:frame===236,interact:false});
    if(g.attackTime>prev)swings++;
    if(g.magicCooldown>cd)casts++;
    if(g.walking)steps++;
    if(g.player.y>.01)air++;
    digest.update(JSON.stringify([g.player,g.velocity,g.heroGait,g.wolf,g.wolfGait,
     g.attackTime,g.invulnerable,g.magicCooldown,g.health,[...g.gems],
     g.enemies.map(e=>[e.x,e.z,e.hp]),g.projectiles]));
   }
   assert.ok(steps&&air&&swings&&casts);
   runs.push({level,difficulty,frames:360,movingFrames:steps,airFrames:air,swings,casts,
    enemyHP:g.enemies.map(e=>e.hp),sha256:digest.digest('hex')});
  }
  return runs;
 }finally{Math.random=original;}
}

const current=await run(process.cwd());
if(baseline)assert.deepEqual(current,await run(resolve(baseline)));
console.log(JSON.stringify({matched:baseline?true:undefined,scenarios:current},null,2));
