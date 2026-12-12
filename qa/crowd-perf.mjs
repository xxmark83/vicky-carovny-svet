// Run with node --import tsx qa/crowd-perf.mjs /path/to/previous-checkout.
// CPU microbenchmark for one simulation subsystem. No scene renderer or I/O.
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const previous=process.argv[2];assert.ok(previous);
const variants=[];
for(const dir of [previous,process.cwd()]){
 const {Game}=await import(pathToFileURL(resolve(dir,'game.ts')).href);
 const {updateCrowd}=await import(pathToFileURL(resolve(dir,'population.ts')).href);
 variants.push({Game,updateCrowd,times:[]});
}
function simulate({Game,updateCrowd,times},level,record){
 const g=new Game(undefined,level);g.mode='playing';
 const start=process.cpuUsage();
 for(let i=0;i<240;i++){
  g.elapsed=i/60;
  updateCrowd(g,1/60);
 }
 const cpu=process.cpuUsage(start);
 if(record)times.push((cpu.user+cpu.system)/240);
 return createHash('sha256').update(JSON.stringify(g.crowd)).digest('hex');
}
for(let n=0;n<12;n++){
 const sequence=n%2?[1,0]:[0,1];
 const level=n%4<2?'forest':'desert';
 const [one,two]=sequence.map(i=>simulate(variants[i],level,n>=2));
 assert.equal(one,two,'simulation changed in '+level);
}
console.log(JSON.stringify(variants.map(({times},i)=>{
 const sorted=[...times].sort((a,b)=>a-b);
 return {build:i?'current':'previous',units:'CPU microseconds per crowd update',
  samples:times,median:(sorted[4]+sorted[5])/2};
}),null,2));
