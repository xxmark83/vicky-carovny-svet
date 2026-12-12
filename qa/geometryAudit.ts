// Optional, local-only diagnostic. Count the submitted mesh triangles by
// geometry (including instances), separately from renderer pass totals.
import {Mesh} from 'three';
import type {InstancedMesh} from 'three';

export function trackGeometry(){
 const previous=Mesh.prototype.onBeforeRender;
 const tally=new Map<string,{draws:number;triangles:number}>();
 let stamp:number|null=null;
 Mesh.prototype.onBeforeRender=function(...args){
  previous.apply(this,args);
  const now=document.timeline.currentTime as number|null;
  if(stamp!==now){tally.clear();stamp=now;}
  const geometry=this.geometry,position=geometry.getAttribute('position');
  if(!position)return;
  const count=geometry.index?.count??position.count;
  const instances=(this as InstancedMesh).isInstancedMesh?(this as InstancedMesh).count:1;
  const id=[geometry.name||geometry.type,count/3,args[4].type].join('/');
  const row=tally.get(id)??{draws:0,triangles:0};
  row.draws++;row.triangles+=instances*count/3;tally.set(id,row);
 };
 Object.assign(window,{geometryAudit:()=>Object.fromEntries(
  [...tally.entries()].sort((a,b)=>b[1].triangles-a[1].triangles).slice(0,20))});
}
