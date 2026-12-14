// CPU geometry audit, independent of browser timing. Use the actual path,
// paver geometry, placement and slope on both sides of the comparison.
import assert from 'node:assert/strict';
import {InstancedMesh,PerspectiveCamera,Vector3,WebGPUCoordinateSystem} from 'three';
import {PATH} from '../map.ts';
import {groundHeight} from '../terrain.ts';
import {renderedGroundHeight} from '../Ground.tsx';
import {forestLookLayout} from '../forestLookLayout.ts';
import {pavingStone,stoneWear} from '../ForestLook.tsx';
import {detailBatch,detailPages,trailSections} from '../detailBatch.ts';

const geometry=pavingStone(),up=new Vector3(0,1,0),normal=new Vector3();
const cells=new Map();
for(const p of forestLookLayout(true).stones){
 const key=Math.floor(p.x/40)+':'+Math.floor(p.z/40);
 if(!cells.has(key))cells.set(key,{x:p.x,z:p.z,items:[]});
 cells.get(key).items.push(p);
}
function pose(p,i,o){
 const wear=stoneWear(p);
 o.position.set(p.x,renderedGroundHeight(p)+.025,p.z);
 normal.set(groundHeight({x:p.x-.3,z:p.z})-groundHeight({x:p.x+.3,z:p.z}),.6,
  groundHeight({x:p.x,z:p.z-.3})-groundHeight({x:p.x,z:p.z+.3})).normalize();
 o.quaternion.setFromUnitVectors(up,normal);
 o.rotateY(p.yaw+(p.kind%2?Math.PI:0));o.rotateX(p.pitch??0);
 o.scale.set(p.size*(1-.12*wear),p.size,p.size*(1-.1*wear));
}
const make=split=>detailPages([...cells.values()]).map(page=>{
 const batch=detailBatch(split(page),geometry,pose,false);
 return {batch,mesh:new InstancedMesh(geometry,undefined,batch.size)};
});
const reports=[];
for(const aspect of [16/9,390/844]){
 const camera=new PerspectiveCamera(aspect>1?52:59,aspect,.1,1050);
 camera.coordinateSystem=WebGPUCoordinateSystem;camera.updateProjectionMatrix();
 const groups=[make(p=>p),make(trailSections)];
 const totals=groups.map(()=>({stones:0,draws:0,updates:0}));
 let views=0;
 for(const [i,p] of PATH.slice(1).entries())for(let j=0;j<20;j++){
  const a=PATH[i],dx=p.x-a.x,dz=p.z-a.z,d=Math.hypot(dx,dz);
  const x=a.x+dx*j/20,z=a.z+dz*j/20,y=groundHeight({x,z});
  camera.position.set(x-6*dx/d,y+3.1,z-6*dz/d);
  camera.lookAt(x,y+1.12,z);camera.updateMatrixWorld();views++;
  groups.forEach((batches,k)=>{
   for(const {batch,mesh} of batches){
    const version=mesh.instanceMatrix.version;
    batch.update(camera,65,mesh);
    if(mesh.visible)totals[k].draws++;
    totals[k].stones+=mesh.count;
    if(mesh.instanceMatrix.version!==version)totals[k].updates++;
   }
  });
 }
 assert.ok(totals[1].stones<=totals[0].stones);
 reports.push({aspect,views,trianglesPerStone:geometry.index.count/3,before:totals[0],after:totals[1]});
}
console.log(JSON.stringify(reports,null,2));
