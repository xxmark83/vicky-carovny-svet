// Run with node --import tsx qa/footing.mjs [before/run.json after/run.json].
// Geometry diagnostic at full stride, without easing, attack poses or turning.
// The legacy equations mirror fd30a17 in Hero.tsx and Wolf.tsx.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Game} from '../game.ts';
import {footArc,legAngles} from '../characterMotion.ts';
import {rigs,footBase,footSide} from '../footsteps.ts';
import {groundPose} from '../groundPose.ts';
import {offset,surfacePlane} from '../walkSurface.ts';

const game=new Game(undefined,'desert'),report={};
const stats=values=>{
 const sorted=values.toSorted((a,b)=>a-b);
 return {samples:values.length,median:sorted[Math.floor(sorted.length*.5)],p95:sorted[Math.floor(sorted.length*.95)],max:sorted.at(-1)};
};
for(const walker of ['vicky','wolf']){
 const r=rigs[walker],wolf=walker==='wolf',prior=[],current=[];
 const base=footBase(walker,0),side=footSide(walker,0);
 for(const low of [false,true])for(const direction of [0,Math.PI,Math.PI/2,-Math.PI/2]){
  for(let i=0;i<200;i++){
   const center={x:-11+i*.09,z:1-i*.17};
   if(!game.canMove(center))continue;
   const phase=(i%25)/25*(2*r.scale*r.reach*r.rate);
   const arc=footArc(phase,1,wolf?.17:.22,wolf?.11:.14,wolf?.57:.62);
   const old=legAngles(arc.z,wolf?.49:.66,r.upper,r.lower,wolf?-1:1);
   const bounce=Math.abs(Math.sin(phase))*(wolf?.035:.024);
   const pose=groundPose(game,low,walker,center,direction,phase,1);
   for(const [list,root,pitch,foot] of [[prior,game.standing(center)+bounce,0,old],[current,pose.y,pose.pitch,pose.legs[0]]]){
    const y=r.hip-r.upper*Math.cos(foot.hip)-r.lower*Math.cos(foot.hip+foot.bend);
    const z=base-r.upper*Math.sin(foot.hip)-r.lower*Math.sin(foot.hip+foot.bend);
    const height=root+r.scale*(y*Math.cos(pitch)-z*Math.sin(pitch));
    const ankle=offset(center,direction,side*r.scale,r.scale*(y*Math.sin(pitch)+z*Math.cos(pitch)));
    const ground=surfacePlane(game,ankle,low);
    const error=(height-ground.y)/Math.hypot(1,ground.dx,ground.dz)-r.sole*r.scale;
    list.push(Math.abs(error)*100);
   }
  }
 }
 report[walker]={beforeCm:stats(prior),afterCm:stats(current)};
 assert.ok(report[walker].afterCm.p95<report[walker].beforeCm.p95);
}
const [before,after]=process.argv.slice(2);
if(before&&after){
 const a=JSON.parse(readFileSync(before)),b=JSON.parse(readFileSync(after));
 const n=Math.min(a.log.length,b.log.length);
 assert.ok(n>20);
 for(let i=0;i<n;i++)assert.deepEqual(a.log[i].slice(0,4),b.log[i].slice(0,4));
 const separation=run=>stats(run.log.slice(10,n).map(([,x,z,,wx,wz])=>Math.hypot(x-wx,z-wz)));
 report.replay={samePlayerPositions:n,beforeMeters:separation(a),afterMeters:separation(b)};
}
console.log(JSON.stringify(report,null,2));
