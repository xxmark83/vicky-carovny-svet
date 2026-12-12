// Sample the shipped poses in Node without uploading a texture.
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {AnimationMixer,Box3,Vector3} from 'three';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:1024,height:1024,close(){}});
for(const [actor,event] of [['lipa','Big_Wave_Hello'],['knot','happy_jump_m']]){
 const bytes=await readFile('public/cast/'+actor+'.glb');
 assert.ok(bytes.length<1200000);
 const json=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
 assert.equal(json.images.length,1);
 assert.ok(json.images[0].bufferView!==undefined&&!json.images[0].uri&&!json.buffers[0].uri);
 const {scene,animations}=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'');
 assert.deepEqual(animations.map(a=>a.name),['Idle',event]);
 const mixer=new AnimationMixer(scene);
 let skin;
 scene.traverse(o=>{if(o.isSkinnedMesh)skin=o;});
 assert.ok(skin.skeleton.bones.length>=20);
 const count=skin.geometry.index.count/3;
 assert.ok(count<=18000);
 for(const clip of animations){
  const action=mixer.clipAction(clip).play();
  const box=new Box3(),pos=new Vector3(),first=new Vector3();
  let move=0;
  for(let i=0;i<16;i++){
   mixer.setTime(clip.duration*i/16);
   scene.updateMatrixWorld(true);
   skin.skeleton.update();
   box.expandByObject(scene,true);
   const bone=skin.skeleton.bones.find(b=>b.name.endsWith('RightHand'));
   bone.getWorldPosition(pos);
   if(i===0)first.copy(pos);
   move=Math.max(move,first.distanceTo(pos));
  }
  console.log(actor,clip.name,count,clip.duration.toFixed(2),box.min.toArray().map(n=>n.toFixed(2)),box.max.toArray().map(n=>n.toFixed(2)),move.toFixed(3));
  assert.ok(box.min.y>-.35&&box.max.y<3.6&&box.max.y>1.3);
  assert.ok(move>.001);
  action.stop();
 }
}
