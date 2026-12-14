// node --import tsx qa/vicky-boots.mjs
// Measure the lowest skinned boot against the rendered ground triangle.
// Both roots use the same GLB pose. The former root used the classic rig.
// A positive gap during the aerial part of a run is intentional.
import {settleBoots} from '../vickyBoots.ts';
import {surfacePlane} from '../walkSurface.ts';
import {groundPose} from '../groundPose.ts';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Group,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {Game} from '../game.ts';
import {prepareParty,instance} from '../partyModels.ts';
import {poseVicky} from '../partyMotion.ts';
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:1024,height:1024,close(){}});
const data=await readFile('public/cast/vicky-v1.glb');
const source=await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer,'');
const rig=instance(prepareParty(source,'vicky'),'vicky');
const tool=new Group(),crown=new Group();
const mesh=rig.surface;
const root=new Group(),container=new Group();
root.scale.setScalar(.8);container.scale.setScalar(1.25);
root.add(container);container.add(rig.scene,tool,crown);
const vertex=new Vector3(),soles=[];
for(let i=0;i<mesh.geometry.attributes.position.count;i++){
 if(mesh.geometry.attributes.position.getY(i)<.19)soles.push(i);
}
const stats=values=>{
 const sorted=values.toSorted((a,b)=>a-b);
 return {n:values.length,median:sorted[Math.floor(sorted.length*.5)],p95:sorted[Math.floor(sorted.length*.95)],max:sorted.at(-1)};
};
const summary=[];
for(const level of ['forest','desert']){
 const g=new Game(undefined,level);g.mode='playing';g.walking=true;
 for(const speed of [1.5,3.64]){
  const before=[],after=[];
  for(const low of [true,false])for(let i=0;i<120;i++){
   const dx=level==='forest'?0:.09,dz=-.17,yaw=Math.atan2(dx,dz);
   const travel=i*Math.hypot(dx,dz),phase=travel*3.5;
   Object.assign(g.player,{x:level==='forest'?0:-11+i*dx,z:10+i*dz,yaw});
   g.heroSpeed=speed;g.heroGait=phase;g.elapsed=travel/speed;
   const prior=groundPose(g,low,'vicky',g.player,yaw,phase,1).y;
   root.rotation.y=yaw;root.position.set(g.player.x,prior,g.player.z);
   poseVicky(rig,g,g.elapsed,false,tool,crown);
   settleBoots(root,rig,g,low);
   root.updateMatrixWorld(true);
   let min=Infinity;
   for(const idx of soles){
    mesh.getVertexPosition(idx,vertex).applyMatrix4(mesh.matrixWorld);
    min=Math.min(min,vertex.y-surfacePlane(g,vertex,low).y);
   }
   const old=min+prior-root.position.y;
   before.push(Math.abs(old)*100);after.push(Math.abs(min)*100);
  }
  summary.push({level,speed,before:stats(before),after:stats(after)});
 }
}
assert.ok(soles.length>500);
for(const {before,after} of summary){
 assert.ok(after.median<before.median);
 assert.ok(after.p95<before.p95);
}
rig.dispose();
console.log(JSON.stringify({units:'absolute vertical gap (cm)',vertices:soles.length,summary},null,2));
