import {instancePages,pageMounts,type InstanceTarget} from './instancePages';
import * as T from 'three';
import type {Block} from './world';

type Draw={bounds:T.Sphere;farBounds?:T.Sphere;lod:number};

// A world-width cell used to switch as a unit based on the first tree in
// the list. Instead classify each crown once and compact the visible rows
// by species. A band prevents jitter on either side of the LOD boundary.
export function forestTier(range:number,low:boolean,previous:number,visible:boolean,flight:boolean){
 const close=(low?26:44)+(previous===2?3:0);
 if(range<close)return 2; // include nearby offscreen shadow casters and reflections
 if(!visible||range>(flight?705:253))return 0;
 return 1;
}

// heroCoverage can discard a fragment only inside the lens or the
// hero-to-camera corridor. A distant batch is opaque beyond this bound.
export function outsideCorridor(clearance:number,heroDistance:number){
 return clearance>1.05*heroDistance+2.86;
}
export function forestBatch(blocks:Block[],farGeometry?:T.BufferGeometry){
 if(farGeometry&&!farGeometry.boundingSphere)farGeometry.computeBoundingSphere();
 const o=new T.Object3D(),color=new T.Color(),pages=instancePages(blocks.length);
 const rows:Draw[]=blocks.map((b,i)=>{
  o.position.set(...b.p);o.scale.set(...b.s);o.rotation.set(0,b.r??0,0);o.updateMatrix();
  const h=b.s[1]*4.5;
  const farBounds=farGeometry?.boundingSphere?.clone().applyMatrix4(o.matrix);
  // Vertex wind displacement is below 0.51 m, even in a storm.
  if(farBounds)farBounds.radius+=1;
  o.matrix.toArray(pages.transforms,i*16);color.set(b.c).toArray(pages.colors,i*3);
  return {lod:-1,farBounds,
   bounds:new T.Sphere(new T.Vector3(b.p[0],b.p[1]+h,b.p[2]),Math.max(9,Math.hypot(h,6*b.s[0])))};
 });
 const frustum=new T.Frustum(),vp=new T.Matrix4(),last=new T.Matrix4();
 const mountNear=pageMounts(),mountFar=pageMounts(),mountMiddle=pageMounts(),mountSky=pageMounts();
 let wasFlying=false,clearance=0,lastFog=Infinity;
 function fill(mesh:InstanceTarget,tier:number){
  let count=0;
  for(let i=0;i<rows.length;i++)if(rows[i].lod===tier)pages.selected[count++]=i;
  pages.submit(mesh,count,tier!==1&&tier!==4);
 }
 return (camera:T.Camera,near:InstanceTarget,far:InstanceTarget,low:boolean,flight:boolean,middle?:InstanceTarget,sky?:InstanceTarget,fogFar=Infinity)=>{
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  let nearDirty=mountNear(near),farDirty=mountFar(far),middleDirty=mountMiddle(middle),skyDirty=mountSky(sky);
  if(!nearDirty&&!farDirty&&!middleDirty&&!skyDirty&&last.equals(vp)&&wasFlying===flight&&lastFog===fogFar)return clearance;
  lastFog=fogFar;
  const view=camera.matrixWorldInverse.elements;
  clearance=Infinity;
  last.copy(vp);wasFlying=flight;
  frustum.setFromProjectionMatrix(vp,camera.coordinateSystem);
  const maxRange=flight?705:253,close=low?24:33;
  for(const row of rows){
   const d2=row.bounds.center.distanceToSquared(camera.position);
   // Out-of-range rows cannot enter any tier. Still retire previously
   // visible rows, and preserve the original sqrt at the exact boundary.
   if(!row.lod&&d2>(maxRange+1)**2)continue;
   const d=Math.sqrt(d2);
   const visible=(!flight&&d<=close)||d<=maxRange&&frustum.intersectsSphere(row.bounds);
   // Beyond the local shadow footprint a tree behind the camera was
   // paying for the full crown in colour, reflection and shadow passes.
   let next=!flight&&!visible&&d>(low?24:33)?0:forestTier(d,low,row.lod===3?2:row.lod,visible,flight);
   // Keep the full crown and limbs for silhouettes and shadows. Only fine
   // exterior leaves are omitted once their screen coverage is small.
   if(next===2&&middle&&d>(low?12:19)+(row.lod===2?2:0))next=3;
   // Far instances belong only to the main camera. Keep the broader
   // original bounds for all trees used by the pond or shadow camera.
   if(next===1){
    const sphere=row.farBounds;
    if(!sphere)clearance=0;
    else if(!frustum.intersectsSphere(sphere))next=0;
    else clearance=Math.min(clearance,sphere.center.distanceTo(camera.position)-sphere.radius);
   }
   // Use hysteresis when banking around the horizon. This tier uses
   // the original broader bounds and is never part of a near shadow pass.
   if(next===1){
    // Fog is a function of eye-space depth. A radial cutoff would
    // erase trees still visible near the edges of a wide phone view.
    const {center:p,radius}=row.farBounds??row.bounds;
    const depth=-(view[2]*p.x+view[6]*p.y+view[10]*p.z+view[14]);
    if(depth-radius>fogFar+1)next=0;
    else if(sky&&((flight&&d>(low?180:265)-(row.lod===4?15:0))||
     depth>Math.max(92,fogFar*.79)-(row.lod===4?10:0)))next=4;
   }
   if(row.lod===next)continue;
   if(row.lod===4||next===4)skyDirty=true;
   if(row.lod===2||next===2)nearDirty=true;
   if(row.lod===1||next===1)farDirty=true;
   if(row.lod===3||next===3)middleDirty=true;
   row.lod=next;
  }
  if(nearDirty)fill(near,2);
  if(farDirty)fill(far,1);
  if(middleDirty&&middle)fill(middle,3);
  if(sky&&skyDirty)fill(sky,4);
  return clearance;
 };
}
