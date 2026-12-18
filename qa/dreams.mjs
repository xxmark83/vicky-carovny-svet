import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {prepareParty,instance} from '../partyModels.ts';
import {dreamRoles,isGuard,skyFriends,dreamFriends,guardAt} from '../dreamCatalog.ts';
import {dreamPoses,poseDreamGuard} from '../dreams.ts';
import {Game} from '../game.ts';
import {dreamIcons} from '../dreamIcons.ts';
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}});
let bytes=0,triangles=0,shapes=0;
const unique=new Set();
assert.equal(new Set(dreamRoles).size,50);
assert.ok(dreamIcons.every(name=>dreamRoles.includes(name)));
const game=new Game();
for(const desert of [true,false]){
 const cast=Array.from({length:13},(_,i)=>guardAt(desert,i)).filter(Boolean);
 assert.equal(new Set(cast).size,7);
}
for(const role of dreamRoles){
 const data=await readFile('public/cast/'+role+'-v1.glb');
 bytes+=data.length;
 unique.add(createHash('sha256').update(data).digest('hex'));
 assert.ok(data.length<480000,role);
 const json=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)));
 assert.equal(json.meshes.length,1,role);assert.equal(json.images.length,1);
 assert.ok(json.images[0].bufferView!==undefined&&!json.images[0].uri&&!json.buffers[0].uri,role);
 const model=prepareParty(await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer,''),role);
 const a=instance(model,role),b=instance(model,role);
 const geo=a.surface.geometry,attrs=geo.attributes;
 assert.equal(geo,b.surface.geometry);assert.equal(a.material.map,b.material.map);
 const n=geo.index.count/3;triangles+=n;
 assert.ok(n>500&&n<=10000,role);
 assert.ok(geo.index.array.every(v=>v<attrs.position.count));
 for(const name of ['position','normal','uv'])assert.ok(attrs[name].array.every(Number.isFinite),role+' '+name);
 const pos=attrs.position;
 let min=Infinity,max=-Infinity;
 for(let j=0;j<pos.count;j++){min=Math.min(min,pos.getY(j));max=Math.max(max,pos.getY(j));}
 assert.ok(Math.abs(min)<.05&&Math.abs(max-1)<.05,role+' pivot');
 assert.equal(a.shape.length,dreamPoses[role]?.length??0,role);
 if(isGuard(role)){
  assert.notEqual(a.material,b.material);assert.equal(a.shape.length,3);
  assert.notEqual(a.bones.Look,b.bones.Look);assert.equal(a.surface.skeleton.bones.length,6);
  for(let i=0;i<attrs.position.count;i++){
   const w=attrs.skinWeight.array.subarray(i*4,i*4+4);
   assert.ok(w.every(v=>Number.isFinite(v)&&v>=0)&&Math.abs(w.reduce((a,b)=>a+b,0)-1)<1e-5,role);
  }
  const e=game.enemies[0];e.hit=.2;poseDreamGuard(a,e,1.25,false,2);
  assert.notEqual(a.material.emissiveIntensity,b.material.emissiveIntensity);
  poseDreamGuard(a,e,1.25,true,2);assert.ok(a.shape.every(x=>x===0));
 }
 if(dreamFriends.includes(role)||skyFriends.flat().includes(role))assert.ok(a.shape.length>0,role);
 for(const d of geo.morphAttributes.position??[]){
  shapes++;assert.ok(d.array.every(v=>Number.isFinite(v)&&Math.abs(v)<.5),role);assert.ok(d.array.some(x=>Math.abs(x)>.002),role);
 }
 a.dispose();b.dispose();geo.dispose();a.material.map.dispose();a.material.dispose();
}
assert.equal(unique.size,50);
assert.ok(bytes<12500000);
console.log('50 unique GLBs checked,',bytes,'bytes,',triangles,'triangles,',shapes,'animation shapes.');
