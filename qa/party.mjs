// Sample the shipped geometry after skinning and shape keys in the same Three.js
// mixer used by the game. Images stay embedded, no network or GPU required.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Box3,Group,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {wolfResponse} from '../lantern.ts';
import {Game} from '../game.ts';
import {prepareParty,instance} from '../partyModels.ts';
import {poseVicky,poseWolf,scarfPin,poseGuardian,poseAuri} from '../partyMotion.ts';

globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:1024,height:1024,close(){}});
import {birdPose} from '../skyArt.ts';
import {articulation} from '../dialogue.ts';
import {poseDragon} from '../dragonMotion.ts';
const names={marek:['walk','run'],mira:[],owl:[],sunbird:[],fenek:[],vicky:['walk','run','idle','joy'],wolf:['walk','run','idle','pet'],panda:[],sprig:['walk'],auri:[]};
let total=0;
for(const [role,clips] of Object.entries(names)){
 const data=await readFile('public/cast/'+role+'-v1.glb');
 total+=data.length;
 const json=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)));
 assert.equal(json.images.length,1);
 assert.ok(!json.images[0].uri&&!json.buffers[0].uri);
 const source=await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer,'');
 assert.deepEqual(source.animations.map(a=>a.name),clips);
 const rig=instance(prepareParty(source,role),role);
 const duplicate=instance(source,role);
 let mesh;rig.scene.traverse(o=>{if(o.isMesh)mesh=o;});
 assert.ok(mesh.material.map&&mesh.geometry.index.count<=(role==='marek'?22000:19000)*3);
 if(clips.length){
  assert.ok(mesh.skeleton.bones.length>=20);
  assert.notEqual(Object.values(rig.bones)[0],Object.values(duplicate.bones)[0]);
 }
 const g=new Game(),tool=new Group(),crown=new Group();
 g.mode='playing';if(role==='marek')g.character='marek';rig.scene.add(tool,crown);
 const owner=new Group(),pin=new Vector3(),reference=new Vector3();
 owner.add(rig.scene);
 const jawIndex={vicky:3,marek:0,wolf:1,mira:8,fenek:5}[role];
 if(jawIndex!==undefined){
  const delta=mesh.geometry.morphAttributes.position[jawIndex];
  const affected=delta.array.filter(v=>Math.abs(v)>.001).length;
  assert.ok(affected>=4&&affected<delta.array.length*.22,role+' jaw mask '+affected);
  console.log(role,'jaw mask',affected,'components');
 }
 let peak=0;
 const bounds=new Box3();
 const foot=new Vector3(),first=new Vector3();
 let motion=0;
 for(let f=0;f<120;f++){
  const t=f/20;
  if(role==='fenek')g.chimes.shot={at:0,beat:0,returning:false,yaw:0};
  else if(jawIndex!==undefined)g.dragon.shot={at:0,ending:role==='vicky'||role==='marek',yaw:0,released:true};
  g.elapsed=t;g.heroSpeed=g.wolfSpeed=f<24?0:f<42?1.5:f<67?3.6:0;
  g.walking=g.heroSpeed>0;g.heroGait=g.wolfGait=f*.5;
  g.petTime=f>=68&&f<83?1.5:0;
  g.heroReaction=f<84?'calm':f<111?'joy':'surprise';
  g.heroReactionTime=1.4-(f-84)/20;
  g.attackTime=f>=44&&f<50?.32-(f-44)/20:0;
  g.player.y=f>=50&&f<61?1:0;
  const e=g.enemies[0];e.gait=t*4;e.windup=f>40&&f<55?.5:0;e.hp=f>92?0:1;
  function pose(){
   if(role==='vicky'||role==='marek')poseVicky(rig,g,t,false,tool,crown);
   else if(role==='wolf')poseWolf(rig,g,t,.12,false,wolfResponse(t,g.petTime,!g.walking,0));
   else if(role==='auri')poseAuri(rig,t,Math.sin(t*4)*.5,f>65?1:0);
   else if(role==='mira'){
    assert.equal(rig.shape.length,9);
    poseDragon(rig,t,f<52?0:1,Math.abs(Math.sin(t)),false,articulation(g,'Míra'));
    assert.ok(duplicate.shape.every(n=>n===0));
    assert.ok(rig.face.close.value>=0&&rig.face.close.value<=1);
   }else if(role==='owl'||role==='sunbird'){
    assert.equal(rig.shape.length,6);
    birdPose(rig,t,f<30?0:1,Math.sin(t),false);
    assert.ok(duplicate.shape.every(n=>n===0));
   }else if(role==='fenek'){
    assert.equal(rig.shape.length,6);
    rig.shape[5]=articulation(g,'Cink');
    for(let i=0;i<5;i++)rig.shape[i]=Math.sin(i+t*2);
    assert.ok(duplicate.shape.every(n=>n===0));
   }else poseGuardian(rig,e,t);
   rig.scene.updateMatrixWorld(true);
   mesh.skeleton?.update();
  }
  pose();
  if(jawIndex!==undefined)peak=Math.max(peak,rig.shape[jawIndex]);
  if(role==='wolf'){
   scarfPin(rig,pin);reference.copy(pin);
   assert.ok(pin.z>.06&&pin.z<.91&&pin.y>.33&&pin.y<1.53,'invalid scarf pin '+pin.toArray());
   owner.position.set(45,28,-170);owner.rotation.y=f*.321;
   scarfPin(rig,pin);
   assert.ok(reference.distanceTo(pin)<.00001,'scarf drifts with world pose');
   owner.position.set(0,0,0);owner.rotation.y=0;owner.updateMatrixWorld(true);
  }
  if(role==='wolf'||role==='vicky'){
   assert.notEqual(rig.face,duplicate.face);
   assert.ok(rig.face.close.value>=0&&rig.face.close.value<=1);
   assert.ok(rig.face.joy.value>=0&&rig.face.joy.value<=1);
   assert.equal(duplicate.face.close.value,0);
  }
  if(f%8===0){
   const initial=mesh.getVertexPosition(124,new Vector3());
   pose();
   assert.ok(initial.distanceTo(mesh.getVertexPosition(124,new Vector3()))<1e-5,role+' drifts on repeated sample');
  }
  const b=new Box3().setFromObject(rig.scene,true);
  bounds.union(b);
  assert.ok(b.max.y<2.8&&b.min.y>-.6&&b.max.y>(role==='mira'?.35:role==='owl'||role==='sunbird'?.19:role==='fenek'?.4:role==='auri'?.25:1.04),role+' invalid pose '+f);
  if(role==='vicky'||role==='wolf'||role==='marek'){
   if(!g.walking&&f<24)assert.ok(Math.abs(b.min.y)<.06,role+' idle floor '+b.min.y);
   if(role==='vicky'||role==='marek'){
    rig.scene.worldToLocal(rig.bones.LeftHand.getWorldPosition(foot));
    assert.ok(foot.distanceTo(tool.position)<.09);
   }
  }
  mesh.getVertexPosition(124,foot);
  if(!f)first.copy(foot);
  motion=Math.max(motion,first.distanceTo(foot),...rig.shape.map(Math.abs));
 }
 if(jawIndex!==undefined)assert.ok(peak>.45&&peak<=1,role+' jaw stays shut');
 assert.ok(motion>.001);
 console.log(role,mesh.geometry.index.count/3,'triangles, 120 poses, vertical range',bounds.min.y.toFixed(3),bounds.max.y.toFixed(3));
 rig.dispose();duplicate.dispose();
}
assert.ok(total<10950000);
console.log('Ten actors,',total,'bytes, 1200 poses');
