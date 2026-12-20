import {trackMatrices} from './uniformWrites';
import {InstancedBufferAttribute} from 'three';
import type {InstancedMesh} from 'three';
import {refreshCasterBounds} from './instanceWork';

export type InstanceTarget=InstancedMesh|InstancedMesh[];

// React can replace a mesh inside an otherwise stable ref array.
export function pageMounts(){
 const previous:InstancedMesh[]=[];
 return (target?:InstanceTarget)=>{
  const length=Array.isArray(target)?target.length:target?1:0;
  let changed=previous.length!==length;
  previous.length=length;
  for(let i=0;i<length;i++){
   const mesh=Array.isArray(target)?target[i]:target!;
   if(previous[i]!==mesh){previous[i]=mesh;changed=true;}
  }
  return changed;
 };
}

// r180 InstanceNode drops update ranges on matrices above 1,000 instances.
// Compact *after* visibility and LOD selection so a sparse view still draws
// once per tier. Only long views need additional pages.
export function pageSizes(size:number,native=true){
 // WebGL2 only guarantees a 16 KiB uniform block. Preserve its original
 // attribute-backed path for large batches instead of forcing 64 KiB UBOs.
 if(!native)return size?[size]:[];
 return Array.from({length:Math.ceil(size/1000)},(_,i)=>Math.min(size-i*1000,1000));
}

export function instancePages(size:number){
 const transforms=new Float32Array(size*16),colors=new Float32Array(size*3);
 const selected=new Int32Array(size);
 const contents=new WeakMap<InstancedMesh,Int32Array>();
 function submit(target:InstanceTarget,count:number,casters=true){
  let offset=0;
  for(const mesh of Array.isArray(target)?target:[target]){
   const capacity=mesh.instanceMatrix.count,n=Math.min(capacity,count-offset);
   const resized=mesh.count!==n;
   mesh.count=n;mesh.visible=n>0;
   if(!n)continue;
   let ids=contents.get(mesh);
   if(!ids){
    trackMatrices(mesh.instanceMatrix);
    ids=new Int32Array(capacity).fill(-1);
    contents.set(mesh,ids);
    mesh.instanceColor??=new InstancedBufferAttribute(new Float32Array(capacity*3),3);
   }
   // Source rows never change. Removing a suffix only changes the draw
   // count, and restoring that suffix can reuse the retained GPU data.
   let start=0,end=n;
   while(start<n&&ids[start]===selected[offset+start])start++;
   if(start<n){
    while(ids[end-1]===selected[offset+end-1])end--;
    const matrix=mesh.instanceMatrix,color=mesh.instanceColor!;
    // Copy directly into the destination arrays. Tree rows are often
    // disjoint and creating temporary views per tree causes allocation churn.
    for(let i=start;i<end;i++){
     const source=selected[offset+i];
     for(let k=0;k<16;k++)matrix.array[16*i+k]=transforms[16*source+k];
     for(let k=0;k<3;k++)color.array[3*i+k]=colors[3*source+k];
    }
    ids.set(selected.subarray(offset+start,offset+end),start);
    matrix.needsUpdate=color.needsUpdate=true;
   }
   if(casters&&(resized||start<n))refreshCasterBounds(mesh);
   offset+=n;
  }
 }
 return {transforms,colors,selected,submit};
}
