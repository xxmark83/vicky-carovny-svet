import type {Game} from './game';
import {streamModel} from './modelStream';
import {rigGuard} from './guardRig';
import {dreamPoses} from './dreams';
import {isGuard,isDreamProp,type DreamRole} from './dreamCatalog';
import {kingdomShapes,kingdomRoles,type KingdomRole} from './kingdomMotion';
import {starDragonRig} from './dragonMotion';
import {flightRig} from './skyArt';
import {partyFace} from './partyFace';
import {createContext,useContext,useEffect,useState} from 'react';
import {AnimationMixer,BufferAttribute,MathUtils,Mesh,SkinnedMesh} from 'three';
import type {AnimationAction,Bone,MeshStandardMaterial} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import type {GLTF} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {reflectionLayer} from './MirrorSource';

export const PartyEnabled=createContext(true);
export const Opening=createContext(false);
export type Role=`toy${number}`|DreamRole|KingdomRole|'vicky'|'marek'|'castle'|'nest'|'wolf'|'auri'|'panda'|'sprig'|'fenek'|'owl'|'sunbird'|'mira';
const ramp=MathUtils.smoothstep;
type Shape=(x:number,y:number,z:number)=>[number,number,number];
// Masks are authored in the rest coordinates of the versioned assets. Store
// relative deltas once, then animate only the few weights on each instance.
// Lift the mouth corners without scaling the head, nose or teeth.
function smile(cx:number,cy:number,front:number,width:number,amount:number):Shape{
 return (x,y,z)=>{
  const u=(x-cx)/width;
  const cheek=ramp(z,front-.05,front)*ramp(Math.abs(u),.16,.88)*(1-ramp(Math.abs(u),1,1.68))
   *(1-ramp(Math.abs(y-cy),.015,.084));
  return [u*cheek*.006,cheek*amount,.005*cheek];
 };
}
// Soft lower jaw mask in bind space. Nose, eyebrows and ears stay put.
function jaw(cx:number,cy:number,front:number,w:number,amount:number):Shape{
 return (x,y,z)=>{
  const area=(1-ramp(Math.abs(x-cx),w*.54,w))*ramp(z,front-.082,front)
   *ramp(y,cy-w,cy-.024)*(1-ramp(y,cy-.014,cy+.018));
  return [0,-amount*area,-amount*.37*area];
 };
}
const shapes:Partial<Record<Role,Shape[]>>={
 ...kingdomShapes,...dreamPoses,
 marek:[jaw(0,1.076,.318,.09,.024)],
 mira:starDragonRig(),owl:flightRig(true),sunbird:flightRig(false),
 fenek:[
  // Left and right pinnae hinge independently above the skull.
  ...[-1,1].map(side=>(x:number,y:number,z:number):[number,number,number]=>{
   const bend=ramp(y,.245,.455)*ramp(side*x,.044,.12);
   return [side*bend*.055,-bend*.035,bend*(.028-z*.34)];
  }),
  (x,y)=>{
   const neck=ramp(y,-.025,.105);
   return [neck*(y-.055)*.20,-neck*x*.20,0];
  },
  (x,y,z)=>{
   const tip=ramp(-z,.13,.33)*ramp(y,-.35,-.18);
   return [tip*.116,tip*x*.17,0];
  },
  (_,y,z)=>{
   const throat=ramp(y,-.08,.06);
   return [0,-throat*(z-.12)*.17,throat*(y-.065)*.17];
  },
  jaw(-.011,.089,.294,.077,.025)
 ],
 wolf:[smile(-.109,.659,.515,.122,.028),jaw(-.109,.666,.53,.157,.052)],
 vicky:[
  (x,y,z)=>{
   const hair=ramp(-z,.19,.33)*ramp(y,1.12,1.33)*(1-ramp(y,1.43,1.94));
   return [.091*hair,0,-.024*hair*Math.abs(x)];
  },
  (x,y,z)=>{
   const hem=ramp(y,.50,.61)*(1-ramp(y,.65,.84))*(1-ramp(Math.abs(x),.29,.34));
   return [x*hem*.12,hem*z*.09,-hem*.044];
  },
  smile(-.002,1.295,.31,.06,.021),jaw(-.002,1.295,.308,.085,.023),
  // Follow-through at the loose end only. The turquoise tie and the
  // crown are rigid, with the bend increasing towards the trailing tip.
  (x,y,z)=>{
   const end=ramp(-z,.165,.265)*ramp(-x,.08,.28)*ramp(1.7-y,.07,.53)*ramp(y,1.01,1.10);
   return [-.045*end,.16*end,-.24*end];
  }
 ],
 auri:[
  (x,y,z)=>{
   const wing=ramp(Math.abs(x),.075,.23)*ramp(y,-.16,-.11)*(1-ramp(z,.08,.19));
   return [0,wing*(Math.abs(x)-.073),-.04*wing];
  },
  (x,y,z)=>{
   const wing=ramp(Math.abs(x),.075,.23)*ramp(y,-.16,-.11)*(1-ramp(z,.08,.19));
   const span=Math.max(0,Math.abs(x)-.09)*wing;
   return [-Math.sign(x)*span*.55,span*.05,-span*.78];
  },
  (_,y,z)=>{
   const tail=ramp(-z,.07,.45)*(1-ramp(y,-.26,-.19));
   return [tail*.10,tail*.06,0];
  },
  (_,y,z)=>{
   const nod=ramp(y,-.02,.12)*ramp(z,.075,.19);
   return [0,-nod*(z-.17)*.2,nod*y*.2];
  }
 ],
 panda:[
  (x,y,z)=>{
   const paw=ramp(Math.abs(x),.4,.61)*ramp(y,.46,.67)*(1-ramp(y,.98,1.15));
   return [0,paw*(.16+.1*z),-paw*.08];
  },
  (x,y,z)=>{
   const step=(1-ramp(y,.15,.46))*Math.tanh(x*12);
   return [0,step*z*.11,step*.125];
  },
  (x,y,z)=>{
   const head=ramp(y,.95,1.24);
   return [head*z*.19,head*x*.09,-head*x*.19];
  }
 ]
};

export function prepareParty(asset:GLTF,role:Role){
 asset.scene.traverse(o=>{
  if(!(o instanceof Mesh))return;
  const mat=o.material as MeshStandardMaterial;
  mat.roughness=.83;mat.emissiveMap=mat.map;mat.emissive.setRGB(.19,.17,.16);
  o.castShadow=o.receiveShadow=true;
  if(role==='vicky'||role==='marek'||role==='wolf')o.layers.enable(reflectionLayer);
  // Visibility is controlled by the parent actor, not a stale bind-pose bound.
  o.frustumCulled=role==='castle'||role==='nest';
  const poses=shapes[role];
  if(!poses)return;
  const g=o.geometry,p=g.attributes.position;
  g.morphTargetsRelative=true;
  g.morphAttributes.position=poses.map(fn=>{
   const delta=new Float32Array(p.count*3);
   for(let i=0;i<p.count;i++)delta.set(fn(p.getX(i),p.getY(i),p.getZ(i)),3*i);
   return new BufferAttribute(delta,3);
  });
  o.updateMorphTargets();
 });
 if(isGuard(role))rigGuard(asset.scene);
 return asset;
}

export function instance(asset:GLTF,role:Role){
 const scene=clone(asset.scene),mixer=new AnimationMixer(scene);
 const bones:Record<string,Bone>={},actions:Record<string,AnimationAction>={};
 let surface!:Mesh;
 scene.traverse(o=>{
  if(o instanceof Mesh)surface=o;
  if(o instanceof SkinnedMesh)for(const b of o.skeleton.bones)bones[b.name.replace('mixamorig','')]=b;
 });
 for(const clip of asset.animations){
  const action=mixer.clipAction(clip).play();
  action.weight=0;actions[clip.name]=action;
 }
 const separate=isGuard(role)||role==='sprig'||role==='panda'||role==='sword'||role==='shrine'||role==='chest'||role==='dragon';
 if(separate)surface.material=(surface.material as MeshStandardMaterial).clone();
 const face=role==='wolf'||role==='vicky'||role==='fenek'||role==='mira'||role==='auri'||role==='marek'
  ?partyFace(surface.material as MeshStandardMaterial,role==='wolf',role==='fenek',role==='mira',role==='auri',role==='marek'):null;
 if(face)surface.material=face.material;
 const material=surface.material as MeshStandardMaterial;
 return {role,scene,mixer,bones,actions,material,face,surface,shape:surface.morphTargetInfluences??[],dispose(){
  mixer.stopAllAction();mixer.uncacheRoot(scene);
  if(surface instanceof SkinnedMesh)surface.skeleton.dispose();
  if(separate||face)material.dispose();
 }};
}
export type PartyModel=ReturnType<typeof instance>;
type Entry={count:number;ready:Promise<GLTF>;expiry?:ReturnType<typeof setTimeout>};
const pool=new Map<Role,Entry>();
function release(asset:GLTF){
 asset.scene.traverse(o=>{
  if(!(o instanceof Mesh))return;
  if(o instanceof SkinnedMesh)o.skeleton.dispose();
  o.geometry.dispose();
  const mat=o.material as MeshStandardMaterial;
  mat.map?.image?.close?.();mat.map?.dispose();mat.dispose();
 });
}
// Acquire the same promise for prefetch and rendering. The small grace period
// covers both remounts on a level switch and the first async Canvas commit.
function acquire(role:Role){
 let entry=pool.get(role);
 if(!entry){
  const load=()=>new GLTFLoader().loadAsync('/cast/'+role+'-v1.glb').then(asset=>prepareParty(asset,role));
  const ready=frontRow.has(role)?load():streamModel(load);
  entry={count:0,ready};pool.set(role,entry);
 }
 if(entry.expiry!==undefined){clearTimeout(entry.expiry);entry.expiry=undefined;}
 entry.count++;
 const held=entry;
 return {ready:held.ready,drop(){
  if(--held.count!==0)return;
  held.expiry=setTimeout(()=>{
   if(held.count!==0||pool.get(role)!==held)return;
   pool.delete(role);
   held.ready.then(release).catch(()=>{});
  },2200);
 }};
}

const frontRow=new Set<Role>(['marek','vicky','wolf','sword','auri']);
export function prepareArrival(hero:Game['character']){
 const roles:Role[]=hero==='chicken'?['wolf','sword']: [hero,'wolf','sword'];
 const held=roles.map(acquire);
 for(const model of held)void model.ready.catch(()=>{});
 return ()=>{for(const model of held)model.drop();};
}

export function useParty(role:Role|null){
 const enabled=useContext(PartyEnabled),opening=useContext(Opening);
 const visible=!!role&&(!opening||frontRow.has(role))&&(enabled||role.startsWith('toy')||role==='castle'||role==='nest'||isDreamProp(role)||
  kingdomRoles.includes(role as KingdomRole)&&!['hare','hedgehog','tortoise','dragon'].includes(role));
 const [actor,set]=useState<PartyModel|null>(null);
 useEffect(()=>{
  set(null);
  if(!visible||!role)return;
  const entry=acquire(role);
  let live=true,own:PartyModel|undefined;
  entry.ready.then(asset=>{
   if(live){own=instance(asset,role);set(own);}
  }).catch(()=>{ /* The local sculpt remains playable if a download fails. */ });
  return ()=>{live=false;own?.dispose();entry.drop();};
 },[role,visible]);
 return visible&&role===actor?.role?actor:null;
}
