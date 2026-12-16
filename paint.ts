import type {BuildCell} from './building';

// One optional byte per painted piece. Its original kind, orientation, support
// and collision stay intact, even when colouring a whole connected wall.
export const pigments=[
 {name:'Malina',hex:'#ff4265',hz:392}, {name:'Mandarinka',hex:'#ff852e',hz:440},
 {name:'Sluníčko',hex:'#ffdc33',hz:494}, {name:'Limetka',hex:'#81e639',hz:523.25},
 {name:'Tyrkys',hex:'#17e2ce',hz:587.33}, {name:'Nebe',hex:'#4196ff',hz:659.25},
 {name:'Šeřík',hex:'#ae69ff',hz:739.99}, {name:'Žvýkačka',hex:'#ff72c6',hz:784}
];
export const patterns=['Dlaždice','Srdíčka','Hvězdy','Noty'] as const;
export type PaintMode='place'|'brush'|'bucket';
export const hue=(n:number)=>n%pigments.length;
export const pattern=(n:number)=>Math.floor(n/pigments.length);
export const finishId=(pattern:number,color:number)=>pattern*pigments.length+color;
export const validFinish=(n:unknown):n is number=>typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<patterns.length*pigments.length;
export const musical=(p:BuildCell)=>p.finish!==undefined&&pattern(p.finish)===3;
export const finishColor=(n:number)=>pigments[hue(n)].hex;
export const noteCode=(n:number)=>100+hue(n);
export const finishLabel=(n:number)=>patterns[pattern(n)]+' · '+pigments[hue(n)].name;
export function paintCells(cells:BuildCell[],hit:BuildCell,finish:number,bucket:boolean,allowed:(c:BuildCell)=>boolean=()=>true){
 if(!validFinish(finish))return;
 const key=(x:number,y:number,z:number)=>x+':'+y+':'+z;
 const map=new Map(cells.map(c=>[key(c.x,c.y,c.z),c]));
 const first=map.get(key(hit.x,hit.y,hit.z));
 if(!first||!allowed(first)||first.finish===finish)return;
 const queue=[first],seen=new Set(queue);
 // Six neighbours only. Material boundaries, gaps and different colours stop the paint.
 if(bucket)for(const c of queue){
  for(const [dx,dy,dz] of neighbours){
   const other=map.get(key(c.x+dx,c.y+dy,c.z+dz));
   if(!other||seen.has(other)||other.kind!==first.kind||other.finish!==first.finish||!allowed(other))continue;
   seen.add(other);queue.push(other);
  }
 }
 return {cells:cells.map(c=>seen.has(c)?{...c,finish}:c),size:queue.length};
}
const neighbours=[[0,1,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]];

// Replay follows the order in which the child built the keys, including edits.
// No timers survive pause, mode changes, undo or a switch to another world.
export class MusicTrail {
 private keys:BuildCell[]=[];
 private index=0;
 private next=0;
 private source:BuildCell[]|null=null;
 get playing(){return this.index<this.keys.length;}
 start(cells:BuildCell[]){
  this.keys=cells.filter(musical).slice(-16);
  this.index=0;this.next=0;this.source=cells;
 }
 stop(){this.keys=[];this.index=0;this.source=null;}
 step(cells:BuildCell[],now:number){
  if(this.source!==cells){if(this.source)this.stop();return;}
  if(!this.playing||now<this.next)return;
  this.next=now+310;
  const key=this.keys[this.index++];
  if(!this.playing)this.stop();
  return key;
 }
}
