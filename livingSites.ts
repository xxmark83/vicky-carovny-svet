import {BUILD_LOT,BED,DOOR,PLANTER,SAPLING,BASIN,type BuildCell} from './building';
import {part,isDoor} from './creatorCatalog';
import type {Vec} from './map';
// Walkable tiles of the child's real meadow. Breadth-first search lets the
// rabbits use doorways, avoid solid walls and retreat if the path is edited.
export function rabbitPaths(cells:BuildCell[]){
 const n=BUILD_LOT.size,gates:number[]=[],beds:number[]=[],garden:number[]=[],occupied=new Set<number>();
 const tile=(x:number,z:number)=>z*n+x;
 for(const c of cells){
  if(c.y>0)continue;
  const k=tile(c.x,c.z),s=part(c.kind)?.shape;
  if(c.kind===DOOR||isDoor(s)){gates.push(k);continue;}
  occupied.add(k);
  if(c.kind===BED||s==='bed')beds.push(k);
  if([PLANTER,SAPLING,BASIN,4].includes(c.kind)||s==='flower'||s==='tree')garden.push(k);
 }
 const pos=(k:number)=>({x:BUILD_LOT.x+k%n+.5,z:BUILD_LOT.z+Math.floor(k/n)+.5});
 const adjacent=(k:number)=>[k-n,k+n,k%n?k-1:-1,k%n<n-1?k+1:-1].filter(j=>j>=0&&j<n*n);
 return [4,9,13].map((z,i)=>{
  const fallback=[{x:-18.5,z:z-1.5},{x:-18.5,z:z+.7}];
  const entry=tile(n-1,z);
  if(occupied.has(entry))return fallback;
  const q=[entry],prev=new Map<number,number>([[entry,-1]]);
  for(const k of q)for(const j of adjacent(k))if(!prev.has(j)&&!occupied.has(j)){q.push(j);prev.set(j,k);}
  const targets=[beds.flatMap(adjacent),gates,garden.flatMap(adjacent)];
  const target=[...targets.slice(i),...targets.slice(0,i)].flat().find(j=>prev.has(j));
  if(target===undefined)return fallback;
  const path:Vec[]=[];
  for(let k=target;k!==-1;k=prev.get(k)!)path.push(pos(k));
  return [fallback[0],...path.reverse()];
 });
}
export function homePose(path:Vec[],t:number){
 const steps=path.length-1,phase=(t*1.6)%(steps*2+10);
 const forward=phase<steps+6;
 const pos=forward?Math.min(steps,phase):Math.max(0,steps*2+6-phase);
 const from=Math.min(steps-1,Math.floor(pos)),a=path[from],b=path[from+1],f=pos-from;
 return {x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,yaw:Math.atan2(b.x-a.x,b.z-a.z)+(forward?0:Math.PI),hop:Math.sin(Math.PI*f),rest:phase>steps&&forward};
}
