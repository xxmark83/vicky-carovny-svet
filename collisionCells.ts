import type {Vec} from './map';

// Precompute the 3×3 broad phase once for a fixed landscape. Keep the
// existing nine-cell footprint even for non-standard collision padding.
export function collisionCells<T extends Vec>(objects:readonly T[],step:number){
 const rows=new Map<number,Map<number,T[]>>();
 for(const obj of objects){
  const x=Math.floor(obj.x/step),z=Math.floor(obj.z/step);
  for(let ix=x-1;ix<=x+1;ix++){
   let row=rows.get(ix);
   if(!row){row=new Map();rows.set(ix,row);}
   for(let iz=z-1;iz<=z+1;iz++){
    let list=row.get(iz);
    if(!list){list=[];row.set(iz,list);}
    list.push(obj);
   }
  }
 }
 const empty:readonly T[]=[];
 return (p:Vec):readonly T[]=>rows.get(Math.floor(p.x/step))?.get(Math.floor(p.z/step))??empty;
}
