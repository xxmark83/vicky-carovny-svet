import {refreshCasterBounds} from './instanceWork';
import {Color,Frustum,Matrix4,Object3D,Sphere,Vector3} from 'three';
import type {Camera,InstancedMesh} from 'three';
import type {WorldChunk} from './world';

// The low shrubs use the same material throughout the valley. Keep their
// original cell boundaries for culling but submit only two instance lists.
export function groveBatch(chunks:WorldChunk[]){
 const transform=new Object3D(),color=new Color();
 const size=chunks.reduce((n,c)=>n+c.blocks.length,0);
 const transforms=new Float32Array(size*16),colors=new Float32Array(size*3);
 let offset=0;
 const point=new Vector3();
 const cells=chunks.map(({blocks})=>{
  const first=offset,bounds=new Sphere();
  for(const block of blocks){
   transform.position.fromArray(block.p);transform.scale.fromArray(block.s);
   transform.rotation.set(0,block.r??0,0);transform.updateMatrix();
   transform.matrix.toArray(transforms,16*offset);
   color.set(block.c).toArray(colors,3*offset++);
   const r=.62*Math.max(...block.s);
   bounds.expandByPoint(point.copy(transform.position).addScalar(r));
   bounds.expandByPoint(point.copy(transform.position).subScalar(r));
  }
  return {first,end:offset,bounds,tier:-1};
 });
 const view=new Matrix4(),previous=new Matrix4(),frustum=new Frustum();
 let lastFog=-1,lastNear:InstancedMesh|undefined,lastFar:InstancedMesh|undefined;
 function submit(mesh:InstancedMesh,tier:number){
  let n=0;
  if(!mesh.instanceColor&&size)mesh.setColorAt(0,color);
  for(const c of cells){
   if(c.tier!==tier)continue;
   mesh.instanceMatrix.array.set(transforms.subarray(c.first*16,c.end*16),n*16);
   mesh.instanceColor!.array.set(colors.subarray(c.first*3,c.end*3),n*3);
   n+=c.end-c.first;
  }
  mesh.count=n;mesh.visible=n>0;
  if(n){
   refreshCasterBounds(mesh);
   mesh.instanceMatrix.needsUpdate=true;
   mesh.instanceColor!.needsUpdate=true;
  }
 }
 function update(camera:Camera,fog:number,near:InstancedMesh,far:InstancedMesh){
  view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  const fresh=lastNear!==near||lastFar!==far;
  if(!fresh&&fog===lastFog&&view.equals(previous))return;
  previous.copy(view);lastFog=fog;lastNear=near;lastFar=far;
  frustum.setFromProjectionMatrix(view,camera.coordinateSystem);
  let high=fresh,low=fresh;
  for(const c of cells){
   const b=c.bounds,d=b.center.distanceTo(camera.position);
   const depth=-point.copy(b.center).applyMatrix4(camera.matrixWorldInverse).z;
   // Allow offscreen local casters. Cull by view depth only beyond full fog.
   const tier=d-b.radius>45&&(depth-b.radius>fog+5||!frustum.intersectsSphere(b))
    ?0:d>105+(c.tier===2?3:0)?1:2;
   if(c.tier===tier)continue;
   if(tier===2||c.tier===2)high=true;
   if(tier===1||c.tier===1)low=true;
   c.tier=tier;
  }
  if(high)submit(near,2);
  if(low)submit(far,1);
 }
 return {size,update};
}
