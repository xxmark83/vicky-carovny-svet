import {instancePages,pageMounts,type InstanceTarget} from './instancePages';
import {Color,Frustum,Matrix4,Object3D,Sphere,Vector3} from 'three';
import type {Camera} from 'three';
import type {WorldChunk} from './world';

// The low shrubs use the same material throughout the valley. Keep their
// original cell boundaries for culling but submit only two instance lists.
export function groveBatch(chunks:WorldChunk[]){
 const transform=new Object3D(),color=new Color();
 const size=chunks.reduce((n,c)=>n+c.blocks.length,0);
 const pages=instancePages(size),{transforms,colors}=pages;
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
 const mountNear=pageMounts(),mountFar=pageMounts();
 let lastFog=-1;
 function submit(mesh:InstanceTarget,tier:number){
  let n=0;
  for(const c of cells)if(c.tier===tier){
   for(let i=c.first;i<c.end;i++)pages.selected[n++]=i;
  }
  pages.submit(mesh,n);
 }
 function update(camera:Camera,fog:number,near:InstanceTarget,far:InstanceTarget){
  view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  let high=mountNear(near),low=mountFar(far);
  if(!high&&!low&&fog===lastFog&&view.equals(previous))return;
  previous.copy(view);lastFog=fog;
  frustum.setFromProjectionMatrix(view,camera.coordinateSystem);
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
