// Sample the shipped skin and the new layers together, including during
// locomotion, airborne poses, a celebration and the wolf's response.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Box3,Group,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {Game} from '../game.ts';
import {prepareParty,instance} from '../partyModels.ts';
import {makeWear} from '../partyWear.ts';
import {poseVicky,poseWolf} from '../partyMotion.ts';
import {wolfResponse} from '../lantern.ts';

globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:1024,height:1024,close(){}});
const report=[];
for(const role of ['vicky','wolf']){
 const data=await readFile('public/cast/'+role+'-v1.glb');
 const gltf=await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer,'');
 const rig=instance(prepareParty(gltf,role),role);
 const mesh=rig.surface,tool=new Group(),crown=new Group();
 const owner=new Group();owner.add(rig.scene);
 const original=mesh.children.length;
 let high=0;
 for(const low of [false,true]){
  const wear=makeWear(rig,low),layer=wear.layer,g=layer.geometry;
  assert.equal(mesh.children.length,original+1);
  assert.equal(layer.skeleton,mesh.skeleton);
  assert.equal(layer.layers.mask,mesh.layers.mask);
  assert.ok(layer.bindMatrix.equals(mesh.bindMatrix));
  const triangles=g.index.count/3;
  if(!low)high=triangles;
  assert.ok(low?triangles<high*.8:triangles>1000&&triangles<20000);
  const a=g.attributes,n=a.position.count;
  for(const attr of Object.values(a)){
   assert.equal(attr.count,n);assert.ok(attr.array.every(Number.isFinite));
  }
  for(let i=0;i<n;i++){
   let weight=0;
   for(let j=0;j<4;j++){
    assert.ok(a.skinIndex.getComponent(i,j)<mesh.skeleton.bones.length);
    weight+=a.skinWeight.getComponent(i,j);
   }
   assert.ok(Math.abs(1-weight)<1e-5);
  }
  const game=new Game();game.mode='playing';
  let motion=0;
  const b=new Box3(),v=new Vector3(),first=new Vector3();
  for(let i=0;i<180;i++){
   const t=i*.05;
   game.elapsed=t;
   game.heroGait=game.wolfGait=t*4.4;
   game.walking=i>=20&&i<80;
   game.heroSpeed=game.wolfSpeed=game.walking?(i<40?1.4:3.64):0;
   game.player.y=i>=50&&i<65?1:0;
   game.petTime=i>=80&&i<124?2.2-(i-80)*.05:0;
   game.heroReaction=i>=132&&i<160?'joy':'calm';
   game.heroReactionTime=Math.max(0,(160-i)*.05);
   if(role==='vicky'){
    poseVicky(rig,game,t,i>=166,tool,crown);
    if(i>=80&&i<124)assert.equal(tool.visible,false,'Clear view throughout the pet interaction');
    if(i===124)assert.equal(tool.visible,true,'Restore the normal walking pose');
    layer.morphTargetInfluences[0]=.69*Math.sin(t*4);
    layer.morphTargetInfluences[1]=i>=166?.95:game.walking?.65:0;
   }else poseWolf(rig,game,t,.4*Math.sin(t),false,wolfResponse(t,game.petTime,!game.walking,0));
   owner.updateMatrixWorld(true);mesh.skeleton.update();
   b.expandByObject(layer,true);
   assert.ok(b.max.y<3&&b.min.y>-.6&&b.max.x<2&&b.min.x>-2&&b.max.z<2&&b.min.z>-2);
   layer.getVertexPosition(0,v);
   if(!i)first.copy(v);
   motion=Math.max(motion,first.distanceTo(v));
  }
  assert.ok(motion>.025);
  report.push({role,low,triangles,vertices:n,samples:180,bounds:[b.min,b.max],motion});
  let disposed=0;
  g.addEventListener('dispose',()=>disposed++);
  layer.material.addEventListener('dispose',()=>disposed++);
  wear.dispose();
  assert.equal(mesh.children.length,original);assert.equal(disposed,2);
 }
 rig.dispose();
}
console.log(JSON.stringify(report,null,2));
