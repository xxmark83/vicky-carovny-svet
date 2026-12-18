import {canRotatePiece,cellKey,validateBuild,type BuildCell} from './building';
export const albumKey='vikousek-sablony-v1';
export type Album=BuildCell[][];
export function loadAlbum(raw?:string|null):Album{
 try{const a=JSON.parse(raw||'[]');if(Array.isArray(a))return a.slice(0,3).filter(c=>Array.isArray(c)&&c.length>0&&c.length<=360&&validateBuild({version:1,cells:c})&&c.every(p=>p.x<=8&&p.z<=8));}catch{/* Keep the adventure playable after a damaged save. */}
 return [];
}
export function capture(cells:BuildCell[],origin:{x:number;z:number}){
 // Include decor within a tile of the structure, but never copy the entire level.
 const source=cells.filter(c=>Math.abs(c.x-origin.x)<=4&&Math.abs(c.z-origin.z)<=4);
 if(!source.length||source.length>360)return [];
 const x=Math.min(...source.map(c=>c.x)),y=Math.min(...source.map(c=>c.y)),z=Math.min(...source.map(c=>c.z));
 const result=source.map(c=>({...c,x:c.x-x,y:c.y-y,z:c.z-z}));
 return validateBuild({version:1,cells:result})?result:[];
}
export function stampCopy(cells:BuildCell[],o:BuildCell,turn:number){
 const mx=Math.floor(Math.max(...cells.map(c=>c.x))/2),mz=Math.floor(Math.max(...cells.map(c=>c.z))/2);
 const map=new Map<string,BuildCell>();
 for(const c of cells){
  let x=c.x-mx,z=c.z-mz;
  for(let i=0;i<turn;i++)[x,z]=[z,-x];
  const q={...c,x:x+o.x,z:z+o.z,y:c.y+o.y};
  if(canRotatePiece(q.kind))q.turn=((q.turn??0)+turn)%4;
  if(q.wonder)q.facing=((q.facing??0)+turn)%4;
  map.set(cellKey(q),q);
 }
 return [...map.values()];
}
