// node --import tsx qa/cpu-cost.mjs /path/to/old-checkout
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const load=(dir,name)=>import(pathToFileURL(resolve(dir,name+'.ts')));
const runs=[];
for(const dir of [process.argv[2],process.cwd()]){
 const {Game}=await load(dir,'game');
 const {weatherForWorld,atmosphereForWorld}=await load(dir,'weather');
 const game=new Game();game.mode='playing';
 const spots=game.layout.obstacles.filter(t=>t.kind==='tree').slice(0,800);
 const point={x:0,z:0};
 function move(){
  let hash=0;
  for(const t of spots){
   point.x=t.x+t.radius+.39;point.z=t.z;game.move(point,-.08,.04);
   hash+=point.x+point.z;
  }
  return hash;
 }
 function sky(){
  let hash=0;
  for(let i=0;i<2000;i++){
   game.elapsed=i/60;
   for(let j=0;j<20;j++)hash+=weatherForWorld(game).sunX+atmosphereForWorld(game).rain;
  }
  return hash;
 }
 runs.push({move,sky});
}
const results={};
for(const name of ['move','sky']){
 const times=[[],[]];
 for(let round=0;round<11;round++){
  const out=[];
  for(const id of round%2?[1,0]:[0,1]){
   const start=process.cpuUsage();
   out[id]=runs[id][name]();
   const elapsed=process.cpuUsage(start);
   if(round>=2)times[id].push((elapsed.user+elapsed.system)/1000);
  }
  assert.equal(out[0],out[1]);
 }
 results[name]={same:true,medianCpuMs:times.map(t=>[...t].sort((a,b)=>a-b)[4]),seriesMs:times};
}
console.log(JSON.stringify(results,null,2));
