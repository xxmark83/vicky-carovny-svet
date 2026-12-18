// Test the shipped GLBs and the animation data created by the runtime.
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {prepareParty,instance} from '../partyModels.ts';
import {kingdomRoles,kingdomShapes,greeting,nearestSpark} from '../kingdomMotion.ts';
import {splitChest} from '../kingdomChest.ts';
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:1024,height:1024,close(){}});
let bytes=0,triangles=0,poses=0;
assert.equal(new Set(kingdomRoles).size,16);
for(const role of kingdomRoles){
 const data=await readFile('public/cast/'+role+'-v1.glb');
 bytes+=data.length;
 const json=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)));
 assert.equal(json.meshes.length,1,role);
 assert.equal(json.meshes[0].primitives.length,1,role);
 assert.equal(json.images.length,1);
 assert.ok(json.images[0].bufferView!==undefined&&!json.images[0].uri&&!json.buffers[0].uri,role);
 const source=prepareParty(await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer,''),role);
 const a=instance(source,role),b=instance(source,role);
 const g=a.surface.geometry,attrs=g.attributes;
 assert.equal(g,b.surface.geometry);
 assert.ok(a.material.map&&a.material.map===b.material.map);
 if(['sword','chest','shrine','dragon'].includes(role))assert.notEqual(a.material,b.material);
 const count=g.index.count/3;triangles+=count;
 assert.ok(count>1000&&count<=15500,role);
 assert.ok(g.index.array.every(v=>v<attrs.position.count));
 for(const name of ['position','normal','uv'])assert.ok(attrs[name].array.every(Number.isFinite),role+' '+name);
 assert.equal(a.shape.length,kingdomShapes[role]?.length??0,role);
 if(a.shape.length){
  assert.notEqual(a.shape,b.shape);
  a.shape[0]=.75;assert.equal(b.shape[0],0);
  for(const delta of g.morphAttributes.position){
   poses++;
   assert.equal(delta.count,attrs.position.count);
   assert.ok(delta.array.every(Number.isFinite)&&delta.array.some(n=>Math.abs(n)>.01),role);
  }
  if(role==='dragon'){
   const wing=g.morphAttributes.position[0],v=attrs.position;
   let left=0,right=0;
   for(let i=0;i<v.count;i++){
    if(v.getX(i)<-.28)left=Math.max(left,wing.getY(i));
    if(v.getX(i)>.28)right=Math.max(right,wing.getY(i));
    if(Math.abs(v.getX(i))<.08)assert.equal(Math.abs(wing.getY(i)),0);
   }
   assert.ok(left>.12&&right>.12);
  }
 }
 if(role==='chest'){
  const [base,lid]=splitChest(g);
  base.computeBoundingBox();lid.computeBoundingBox();
  assert.ok(Math.abs(base.boundingBox.max.y-.081)<1e-6&&Math.abs(lid.boundingBox.min.y)<1e-6);
  assert.ok(lid.boundingBox.max.z>.52);
  // Matching boundary vertices in closed position, including UV interpolation.
  const seam=(geo,offset,dz)=>{
   const {position:p,uv}=geo.attributes,keys=new Set();
   for(let i=0;i<p.count;i++)if(Math.abs(p.getY(i)-offset)<1e-6)
    keys.add([p.getX(i),p.getZ(i)+dz,uv.getX(i),uv.getY(i)].map(n=>Math.round(n*1e4)).join());
   return keys;
  };
  const lower=seam(base,.081,0),upper=seam(lid,0,-.33);
  assert.ok(lower.size>20&&[...lower].filter(v=>upper.has(v)).length/lower.size>.99);
  for(const piece of [base,lid]){
   assert.ok(piece.index.count>300);
   for(const v of Object.values(piece.attributes))assert.ok(v.array.every(Number.isFinite));
   piece.dispose();
  }
 }
 a.dispose();b.dispose();
}
assert.ok(bytes<=6.5*1024*1024);
for(const f of ['hare','hedgehog','tortoise']){
 for(let i=0;i<200;i++){
  const t=i*.05,q=greeting(f,t,.65,false);
  assert.ok(q.lift>=0&&q.lift<=.31&&Math.abs(q.dx)<.54);
  if(f==='tortoise')assert.equal(q.lift,0);
  assert.ok(Object.values(greeting(f,t,1,true)).every(n=>n===0));
 }
}
const origin={x:0,z:0},gems=[{x:2,z:5},{x:0,z:1},{x:6,z:-1}],found=new Set([1]);
assert.equal(nearestSpark(origin,gems,found),gems[0]);assert.deepEqual([...found],[1]);
assert.equal(nearestSpark(origin,gems,new Set([0,1,2])),undefined);
console.log('Kingdom:',kingdomRoles.length,'GLBs,',bytes,'bytes,',triangles,'triangles,',poses,'animated shapes. Hinge and helpers OK.');
