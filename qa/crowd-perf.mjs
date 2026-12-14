// Run with node --import tsx qa/crowd-perf.mjs /path/to/previous-checkout.
// CPU microbenchmark for one simulation subsystem. Loading, hashing and
// constructing worlds are excluded. Both revisions use the same Node process.
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const previous=process.argv[2];assert.ok(previous);
const variants=[];
for(const dir of [previous,process.cwd()]){
 const {Game}=await import(pathToFileURL(resolve(dir,'game.ts')).href);
 const {updateCrowd}=await import(pathToFileURL(resolve(dir,'population.ts')).href);
 variants.push({Game,updateCrowd});
}

const ticks=240,warmups=2,pairs=4;
function simulate({Game,updateCrowd},level,flying){
 const g=new Game(undefined,level);g.mode='playing';
 if(flying){
  g.flying=true;g.flightY=g.player.y=g.flightPlane;
  // Include windup, rush and recovery while other flocks change goals.
  const e=g.crowd.find(e=>e.air&&e.kind===0);
  Object.assign(e,{x:g.player.x,z:g.player.z+4,cooldown:0});
 }
 const digest=createHash('sha256');
 let micros=0;
 for(let block=0;block<ticks;block+=60){
  const start=process.cpuUsage();
  for(let i=block;i<block+60;i++){
   g.elapsed=25+i/60;
   updateCrowd(g,1/60);
  }
  const cpu=process.cpuUsage(start);
  micros+=cpu.user+cpu.system;
  digest.update(JSON.stringify([g.crowd,g.crowdAttacks,g.swordBalls,g.health,g.invulnerable]));
 }
 return {time:micros/ticks,hash:digest.digest('hex')};
}

function median(samples){
 const sorted=[...samples].sort((a,b)=>a-b),mid=sorted.length/2;
 return (sorted[mid-1]+sorted[mid])/2;
}
const scenarios=[];
const original=Math.random;
try{
 for(const level of ['forest','desert'])for(const flying of [false,true]){
  const samples=[[],[]];
  let hash;
  for(let round=0;round<warmups+pairs;round++){
   for(const id of round%2?[1,0]:[0,1]){
    let seed=8735;
    Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
    const run=simulate(variants[id],level,flying);
    hash??=run.hash;
    assert.equal(run.hash,hash,`simulation changed in ${level}, flying=${flying}, round=${round}`);
    if(round>=warmups)samples[id].push(run.time);
   }
  }
  scenarios.push({level,flying,sha256:hash,previous:samples[0],current:samples[1],
   previousMedian:median(samples[0]),currentMedian:median(samples[1])});
 }
}finally{Math.random=original;}
const all=key=>scenarios.flatMap(s=>s[key]);
console.log(JSON.stringify({units:'CPU microseconds per crowd update',matched:true,
 ticks,warmups,pairs,checkpointTicks:60,previousMedian:median(all('previous')),
 currentMedian:median(all('current')),scenarios},null,2));
