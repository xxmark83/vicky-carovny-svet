import {trackMatrices} from './uniformWrites';
import {Color,Frustum,Matrix4,Object3D,Sphere} from 'three';
import type {BufferGeometry,Camera,InstancedBufferAttribute,InstancedMesh} from 'three';

export type DetailCell<P>={x:number;z:number;items:P[]};

// r180 InstanceNode wraps larger matrices in a new interleaved buffer and
// drops their source update ranges. Keep each page on the uniform path so
// uniformWrites trims unchanged matrix words. Wrapped RGB uploads are then
// bounded to 12 KB. Keep each original culling cell intact.
export function detailPages<P>(cells:DetailCell<P>[]){
 const pages:DetailCell<P>[][]=[];
 let size=0;
 for(const cell of [...cells].sort((a,b)=>b.z-a.z)){
  if(!pages.length||size+cell.items.length>1000){pages.push([]);size=0;}
  pages[pages.length-1].push(cell);size+=cell.items.length;
 }
 return pages;
}

function changedRange(attribute:InstancedBufferAttribute,start:number,end:number){
 attribute.clearUpdateRanges();
 attribute.addUpdateRange(start*attribute.itemSize,(end-start)*attribute.itemSize);
 attribute.needsUpdate=true;
}

// Opaque, static, receive-only details in world space. Keep the original
// distance anchors and per-cell frustum tests, then submit one draw per shape.
// Shadow casters and mirror sources require independent per-camera lists.
export function detailBatch<P>(cells:DetailCell<P>[],geometry:BufferGeometry,
 pose:(p:P,index:number,o:Object3D,color:Color)=>void,tinted=true){
 const size=cells.reduce((n,c)=>n+c.items.length,0);
 const transforms=new Float32Array(size*16),colors=tinted?new Float32Array(size*3):null;
 const o=new Object3D(),color=new Color(),sphere=new Sphere(),matrix=new Matrix4();
 if(!geometry.boundingSphere)geometry.computeBoundingSphere();
 let offset=0;
 const groups=cells.map(({x,z,items})=>{
  const start=offset,bounds=new Sphere();
  items.forEach((p,i)=>{
   pose(p,i,o,color);o.updateMatrix();
   o.matrix.toArray(transforms,16*offset);
   if(colors)color.toArray(colors,3*offset);
   // Match InstancedMesh.computeBoundingSphere, including Float32 rounding.
   matrix.fromArray(transforms,16*offset++);
   bounds.union(sphere.copy(geometry.boundingSphere!).applyMatrix4(matrix));
  });
  return {x,z,start,end:offset,bounds,active:false};
 });
 const frustum=new Frustum(),clip=new Matrix4(),last=new Matrix4();
 let previous:InstancedMesh|undefined,reach=-1,system=-1;
 function update(camera:Camera,distance:number,mesh:InstancedMesh){
  clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  if(mesh!==previous)trackMatrices(mesh.instanceMatrix);
  let dirty=mesh!==previous,prefix=0;
  if(!dirty&&reach===distance&&system===camera.coordinateSystem&&clip.equals(last))return;
  last.copy(clip);reach=distance;previous=mesh;system=camera.coordinateSystem;
  frustum.setFromProjectionMatrix(clip,camera.coordinateSystem);
  for(const g of groups){
   const dx=camera.position.x-g.x,dz=camera.position.z-g.z;
   const active=dx*dx+dz*dz<distance*distance&&frustum.intersectsSphere(g.bounds);
   if(active!==g.active){g.active=active;dirty=true;}
   if(active&&!dirty)prefix+=g.end-g.start;
  }
  if(!dirty)return;
  if(colors&&size&&!mesh.instanceColor)mesh.setColorAt(0,color);
  let n=0;
  // Keep the diagnostic culling map in sync with the compacted list.
  const visibleBounds=mesh.boundingSphere??=new Sphere();
  visibleBounds.makeEmpty();
  for(const g of groups)if(g.active){
   visibleBounds.union(g.bounds);
   if(n>=prefix){
    mesh.instanceMatrix.array.set(transforms.subarray(g.start*16,g.end*16),n*16);
    if(colors)mesh.instanceColor!.array.set(colors.subarray(g.start*3,g.end*3),n*3);
   }
   n+=g.end-g.start;
  }
  mesh.count=n;mesh.visible=n>0;
  // Removing only the tail changes the draw count without touching any data.
  if(n>prefix){
   changedRange(mesh.instanceMatrix,prefix,n);
   if(colors)changedRange(mesh.instanceColor!,prefix,n);
  }
 }
 return {size,update};
}

// A path cell can span 40 metres and extend behind the camera. Keep the
// existing page, reach anchor and instance order, but test short consecutive
// sections independently. Only for static meshes with no vertex displacement.
export function trailSections<P>(page:DetailCell<P>[]){
 const sections:DetailCell<P>[]=[];
 for(const cell of page){
  for(let i=0;i<cell.items.length;i+=16){
   sections.push({x:cell.x,z:cell.z,items:cell.items.slice(i,i+16)});
  }
 }
 return sections;
}
