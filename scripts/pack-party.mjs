// Standalone offline import. Pass a directory of Meshy exports, no account needed.
// Each actor gets one atlas, one mesh and only the extra animation buffer views.
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {Quaternion,Vector3} from 'three';
import assert from 'node:assert/strict';

function read(name) {
 const b=readFileSync(process.argv[2]+'/'+name+'.glb'), end=20+b.readUInt32LE(12);
 const doc=JSON.parse(b.subarray(20,end));
 assert.equal(doc.buffers.length,1);
 const chunks=doc.bufferViews.map(v=>{
  const start=end+8+(v.byteOffset??0);
  return b.subarray(start,start+v.byteLength);
 });
 return {doc,chunks};
}
function append({doc,chunks},src,names) {
 const imported=read(src);
 const cache=new Map(),views=new Map();
 function copy(index){
  if(cache.has(index))return cache.get(index);
  const a=imported.doc.accessors[index],v=a.bufferView;
  assert.ok(!a.sparse && v!==undefined);
  if(!views.has(v)){
   chunks.push(imported.chunks[v]);
   views.set(v,doc.bufferViews.push({...imported.doc.bufferViews[v]})-1);
  }
  cache.set(index,doc.accessors.push({...a,bufferView:views.get(v)})-1);
  return cache.get(index);
 }
 assert.equal(imported.doc.animations.length,names.length);
 imported.doc.animations.forEach((clip,i)=>{
  for(const s of clip.samplers){s.input=copy(s.input);s.output=copy(s.output);}
  for(const {target} of clip.channels){
   const {name}=imported.doc.nodes[target.node];
   target.node=doc.nodes.findIndex(n=>n.name===name);
   assert.ok(name && target.node>=0,name);
  }
  // Blender exports the custom actions in Z-up bone space. Move that
  // extra armature rotation into the root keys before blending with locomotion.
  const arm=imported.doc.nodes.find(n=>n.name?.toLowerCase().endsWith('armature'));
  if(arm.rotation){
   const q=new Quaternion().fromArray(arm.rotation).normalize();
   for(const {target,sampler} of clip.channels){
    if(!['mixamorig:Hips','root'].includes(doc.nodes[target.node].name)||target.path==='scale')continue;
    const a=doc.accessors[clip.samplers[sampler].output],b=chunks[a.bufferView];
    assert.equal(a.componentType,5126);
    const data=new Float32Array(b.buffer,b.byteOffset+(a.byteOffset??0),b.length/4);
    for(let k=0;k<a.count;k++){
     if(target.path==='rotation')new Quaternion().fromArray(data,4*k).premultiply(q).normalize().toArray(data,4*k);
     else new Vector3().fromArray(data,3*k).applyQuaternion(q).toArray(data,3*k);
    }
    delete a.min;delete a.max;
   }
  }
  clip.name=names[i];
  doc.animations.push(clip);
 });
}
const roles=process.argv[3]?[process.argv[3]]:['vicky','wolf','auri','sprig','panda'];
for(const actor of roles){
 assert.ok(['marek','castle','nest','mira','owl','sunbird','fenek','vicky','wolf','auri','sprig','panda'].includes(actor));
 const pack=read(['nest','castle','auri','fenek','owl','sunbird','mira'].includes(actor)?actor:actor+'-walk'),{doc,chunks}=pack;
 if(actor==='panda'){
  // The retargeted humanoid hips are above the shoulders on this squat
  // character. Export its original rest surface for the paw deformation rig.
  const prim=doc.meshes[0].primitives[0];
  delete prim.attributes.JOINTS_0;delete prim.attributes.WEIGHTS_0;
  delete doc.animations;delete doc.skins;
  doc.nodes=[{mesh:0}];doc.scenes=[{nodes:[0]}];doc.scene=0;
  const attributes=Object.keys(prim.attributes);
  const old=doc.accessors;
  doc.accessors=[old[prim.indices],...attributes.map(key=>old[prim.attributes[key]])];
  prim.indices=0;
  attributes.forEach((key,i)=>prim.attributes[key]=i+1);
  const used=new Set([...doc.accessors,...doc.images].map(a=>a.bufferView));
  for(let i=chunks.length-1;i>=0;i--){
   if(used.has(i))continue;
   doc.bufferViews.splice(i,1);chunks.splice(i,1);
   for(const a of [...doc.accessors,...doc.images])if(a.bufferView>i)a.bufferView--;
  }
 }
 if(doc.animations)doc.animations[0].name='walk';
 if(actor==='marek')append(pack,'marek-run',['run']);
 if(actor==='wolf'||actor==='vicky'){
  append(pack,actor+'-run',['run']);
  append(pack,actor+'-extra',['idle',actor==='wolf'?'pet':'joy']);
 }
 assert.equal(doc.images.length,1);
 const image=doc.images[0].bufferView,temp=mkdtempSync(tmpdir()+'/party-');
 try{
  writeFileSync(temp+'/atlas.jpg',chunks[image]);
  const size=actor==='vicky'?2048:actor==='marek'?1536:actor==='nest'?768:1024;
  if(['marek','castle','nest'].includes(actor))execFileSync('sips',['-Z',String(size),'-s','format','jpeg','-s','formatOptions','87',temp+'/atlas.jpg','--out',temp+'/small.jpg']);
  else execFileSync('convert',[temp+'/atlas.jpg','-resize',size+'x'+size+'>','-strip','-quality','90',temp+'/small.jpg'],{stdio:'inherit'});
  chunks[image]=readFileSync(temp+'/small.jpg');
 }finally{rmSync(temp,{recursive:true});}
 let length=0;
 const bin=chunks.flatMap((data,i)=>{
  const view=doc.bufferViews[i],pad=Buffer.alloc((4-data.length%4)%4);
  view.byteOffset=length;
  view.byteLength=data.length;
  length+=data.length+pad.length;
  return [data,pad];
 });
 doc.buffers[0].byteLength=length;
 doc.asset.copyright='Vikousek original storybook cast. Created with Meshy.';
 const json=Buffer.from(JSON.stringify(doc)),pad=Buffer.alloc((4-json.length%4)%4,32);
 const header=Buffer.alloc(20),binary=Buffer.alloc(8);
 header.write('glTF');header.writeUInt32LE(2,4);
 header.writeUInt32LE(28+json.length+pad.length+length,8);
 header.writeUInt32LE(json.length+pad.length,12);header.write('JSON',16);
 binary.writeUInt32LE(length);binary.write('BIN\0',4);
 const dest='public/cast/'+actor+'-v1.glb';
 writeFileSync(dest,Buffer.concat([header,json,pad,binary,...bin]));
 console.log(dest,header.readUInt32LE(8),doc.animations?.map(c=>c.name));
}
