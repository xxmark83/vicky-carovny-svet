import * as T from 'three';
import type {Block} from './world';

type Draw={matrix:T.Matrix4;color:T.Color;bounds:T.Sphere;lod:number};

// A world-width cell used to switch as a unit based on the first tree in
// the list. Instead classify each crown once and compact the visible rows
// by species. A band prevents jitter on either side of the LOD boundary.
export function forestTier(range:number,low:boolean,previous:number,visible:boolean,flight:boolean){
 const close=(low?26:44)+(previous===2?3:0);
 if(range<close)return 2; // include nearby offscreen shadow casters and reflections
 if(!visible||range>(flight?705:253))return 0;
 return 1;
}

export function forestBatch(blocks:Block[]){
 const o=new T.Object3D();
 const rows:Draw[]=blocks.map(b=>{
  o.position.set(...b.p);o.scale.set(...b.s);o.rotation.set(0,b.r??0,0);o.updateMatrix();
  const h=b.s[1]*4.5;
  return {matrix:o.matrix.clone(),color:new T.Color(b.c),lod:-1,
   bounds:new T.Sphere(new T.Vector3(b.p[0],b.p[1]+h,b.p[2]),Math.max(9,Math.hypot(h,6*b.s[0])))};
 });
 const frustum=new T.Frustum(),vp=new T.Matrix4(),last=new T.Matrix4();
 let first=true,wasFlying=false;
 function fill(mesh:T.InstancedMesh,tier:number){
  let count=0;
  for(const row of rows)if(row.lod===tier){
   mesh.setMatrixAt(count,row.matrix);mesh.setColorAt(count,row.color);
   count++;
  }
  mesh.count=count;mesh.visible=count!==0;
  if(count){
   mesh.instanceMatrix.needsUpdate=true;
   mesh.instanceColor!.needsUpdate=true;
  }
 }
 return (camera:T.Camera,near:T.InstancedMesh,far:T.InstancedMesh,low:boolean,flight:boolean,middle?:T.InstancedMesh)=>{
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  if(!first&&last.equals(vp)&&wasFlying===flight)return;
  last.copy(vp);wasFlying=flight;
  frustum.setFromProjectionMatrix(vp,camera.coordinateSystem);
  let nearDirty=first,farDirty=first,middleDirty=first;
  first=false;
  for(const row of rows){
   const d=row.bounds.center.distanceTo(camera.position);
   const visible=frustum.intersectsSphere(row.bounds);
   // Beyond the local shadow footprint a tree behind the camera was
   // paying for the full crown in colour, reflection and shadow passes.
   let next=!flight&&!visible&&d>(low?24:33)?0:forestTier(d,low,row.lod===3?2:row.lod,visible,flight);
   // Keep the full crown and limbs for silhouettes and shadows. Only fine
   // exterior leaves are omitted once their screen coverage is small.
   if(next===2&&middle&&d>(low?12:19)+(row.lod===2?2:0))next=3;
   if(row.lod===next)continue;
   if(row.lod===2||next===2)nearDirty=true;
   if(row.lod===1||next===1)farDirty=true;
   if(row.lod===3||next===3)middleDirty=true;
   row.lod=next;
  }
  if(nearDirty)fill(near,2);
  if(farDirty)fill(far,1);
  if(middleDirty&&middle)fill(middle,3);
 };
}
