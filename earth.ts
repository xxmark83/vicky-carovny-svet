import type {Vec} from './map';
import type {BuildCell} from './building';

export type Pit=Vec&{depth:number};
export type Snapshot={cells:BuildCell[];pits:Pit[]};
export type WorkshopFlash=BuildCell&{at:number;design?:number;remove:boolean;dig?:boolean;prize?:boolean;size?:number;fill?:boolean};
export const digLevels=3,layerHeight=.55,pitLimit=384;
export const pitKey=(x:number,z:number)=>x*2048+z;
export const indexPits=(pits:Pit[])=>new Map(pits.map(p=>[pitKey(p.x,p.z),p]));
export function validPits(value:unknown,inside:(p:Vec)=>boolean){
 if(!Array.isArray(value)||value.length>pitLimit)return false;
 return value.every(p=>p&&Number.isInteger(p.x)&&Number.isInteger(p.z)&&Number.isInteger(p.depth)&&
  p.depth>0&&p.depth<=digLevels&&inside(p))&&indexPits(value).size===value.length;
}
export function changeDepth(pits:Pit[],p:Vec,fill=false){
 const old=pits.find(q=>q.x===p.x&&q.z===p.z);
 const depth=(old?.depth??0)+(fill?-1:1);
 if(depth<0||depth>digLevels||(!old&&pits.length>=pitLimit))return;
 const next=pits.filter(q=>q!==old);
 if(depth)next.push({x:p.x,z:p.z,depth});
 return {next,depth};
}
// A short blend at a lip lets even the smallest hero walk back out without a jump.
export function footDrop(index:Map<number,Pit>,x:number,z:number){
 if(!index.size)return 0;
 const a=Math.round(x),b=Math.round(z),dx=x-a,dz=z-b;
 const get=(i:number,j:number)=>index.get(pitKey(i,j))?.depth??0;
 const tx=Math.max(0,Math.abs(dx)-.22)/.56,tz=Math.max(0,Math.abs(dz)-.22)/.56;
 const u=a+Math.sign(dx),v=b+Math.sign(dz);
 return layerHeight*((1-tz)*((1-tx)*get(a,b)+tx*get(u,b))+tz*((1-tx)*get(a,v)+tx*get(u,v)));
}
export const pickHelp='Ťukni na kostku, nebo kopej do země.';
export const fillHelp='Ťukni na jámu a vrať hlínu zpátky.';
export function digMessage(depth:number,fill:boolean,prize:boolean){
 if(fill)return depth?'Zasypáno! Pokračuj, dokud není zem rovná.':'Zase rovná zem! Můžeš stavět.';
 if(prize)return 'Poklad! V košíku máš duhovou kostku!';
 return depth===digLevels?'Jsi na dně! Zkus kopat vedle.':depth===1?'Ještě dvakrát na stejné místo!':'Ještě jednou!';
}
