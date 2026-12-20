import {streamModel} from './modelStream';
import {showsPin} from './lilies';
import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import type {GLTF} from 'three/addons/loaders/GLTFLoader.js';
import type {Game} from './game';
import {hosts,lanternRoute,smooth,masksSpeaker} from './lantern';
import type {Neighbor} from './lantern';
import {halo} from './glowTextures';
import {distance} from './map';

function release(asset:GLTF){
 asset.scene.removeFromParent();
 asset.scene.traverse(o=>{
  if(o instanceof T.SkinnedMesh){
   o.geometry.dispose();o.skeleton.dispose();
   for(const mat of [o.material].flat()){
    mat.map?.image?.close?.();mat.map?.dispose();mat.dispose();
   }
  }
 });
}
function prepare(asset:GLTF){
 const mixer=new T.AnimationMixer(asset.scene);
 asset.scene.traverse(o=>{
  if(o instanceof T.SkinnedMesh){
   o.castShadow=o.receiveShadow=true;
   // The entire actor is culled below instead of the bind pose.
   o.frustumCulled=false;
   o.material.roughness=.85;
   o.material.emissiveMap=o.material.map;
   o.material.emissive.setRGB(.22,.2,.17);
  }
 });
 const [idle,greet]=asset.animations.map(clip=>mixer.clipAction(clip).play());
 greet.weight=0;
 mixer.update(0);
 return {mixer,idle,greet,asset};
}

function NeighborView({game,name,calm}:{game:Game;name:Neighbor;calm:boolean}){
 const at=hosts[name],root=useRef<T.Group>(null),shadow=useRef<T.Mesh>(null);
 const actor=useRef<ReturnType<typeof prepare>|null>(null);
 const ground=game.standing(at);
 useEffect(()=>{
  let present=true;
  const container=root.current!;
  // Keep the main scene interactive while the two GLBs stream in.
  void streamModel(async()=>present?new GLTFLoader().loadAsync('/cast/'+name+'.glb'):null).then(asset=>{
   if(!asset)return;
   if(!present){release(asset);return;}
   actor.current=prepare(asset);
   container.add(asset.scene);
  }).catch(()=>console.warn('Could not load forest visitor',name));
  return ()=>{
   present=false;
   const a=actor.current;
   if(a){
    a.mixer.stopAllAction();a.mixer.uncacheRoot(a.asset.scene);
    release(a.asset);actor.current=null;
   }
  };
 },[name]);
 useFrame(({camera},dt)=>{
  const body=root.current!,a=actor.current;
  body.visible=!!a&&distance(camera.position,at)<49&&game.mode!=='building'&&game.mode!=='menu';
  if(!a||!body.visible||game.mode==='paused')return;
  const t=game.mode==='intro'?game.introTime:game.elapsed+game.portalTime;
  const dx=game.player.x-at.x,dz=game.player.z-at.z;
  const d=Math.hypot(dx,dz);
  const framing=game.lantern.shot?.host===name;
  const target=framing?Math.atan2(camera.position.x-at.x,camera.position.z-at.z):
   d<8?Math.atan2(dx,dz):name==='lipa'?.46:-.47;
  const turn=target-body.rotation.y;
  body.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-7*Math.min(.12,dt)));
  const shot=game.lantern.shot;
  const time=shot?.host===name?t-shot.at:-1;
  const greeting=calm?0:time>=0?smooth(time/.33)*smooth((5.2-time)/.65):
   name==='lipa'&&game.lantern.stage===0?smooth((13-d)/3)*smooth((d-4)/2):0;
  a.idle.weight=1-greeting;a.greet.weight=greeting;
  // The supplied Idle clip turns over 90 degrees to look behind the actor.
  // Use only its forward-facing breathing section during conversations.
  a.idle.time=.405+.4*Math.sin(t*1.53);
  a.greet.time=(time>=0?time*(name==='lipa'?1:1.9):t)%a.greet.getClip().duration;
  a.mixer.update(0);
  const hop=name==='knot'&&time>=0?greeting*Math.max(0,Math.sin((time-.5)*Math.PI*1.52)):0;
  a.asset.scene.position.y=.016+hop*.24;
  shadow.current!.scale.setScalar(1-.24*hop);
 });
 return <group ref={root} position={[at.x,ground,at.z]}>
  <mesh ref={shadow} rotation-x={-Math.PI/2} position-y={.024}>
   <circleGeometry args={[.45,16]}/><meshBasicMaterial color="#291729" transparent opacity={.24} depthWrite={false}/>
  </mesh>
 </group>;
}

function Firefly({game,calm,low}:{game:Game;calm:boolean;low:boolean}){
 const star=useRef<T.Group>(null);
 const map=useMemo(()=>halo(true),[]);
 useEffect(()=>()=>map.dispose(),[map]);
 const wings=useRef<T.Group>(null),trail=useRef<T.InstancedMesh>(null);
 const dummy=useMemo(()=>new T.Object3D(),[]);
 const path=useMemo(()=>lanternRoute.slice(1).flatMap((b,i)=>{
  const a=lanternRoute[i];
  const count=Math.ceil(distance(a,b)/1.2);
  return Array.from({length:count},(_,j)=>{
   const p={x:a.x+(b.x-a.x)*j/count,z:a.z+(b.z-a.z)*j/count};
   return {...p,y:game.standing(p)};
  });
 }),[game]);
 useFrame(()=>{
  const {stage,shot}=game.lantern;
  const t=game.elapsed,at=stage===0?hosts.lipa:hosts.knot;
  const open=(game.mode==='playing'||game.mode==='paused')&&!game.flying&&!game.landing;
  const orb=star.current!,dots=trail.current!;
  const carried=stage===1;
  dots.visible=open&&carried;
  orb.visible=open&&(carried||distance(game.player,at)<34);

  if(!orb.visible)return;
  const k=shot?smooth((t-shot.at-.55)/2.45):1;
  const origin=shot?.host==='lipa'?hosts.lipa:game.wolf;
  const end=carried?game.wolf:at;
  const startHeight=game.standing(origin)+(shot?.host==='lipa'?2.04:1.88);
  const y=game.standing(end)+(carried?1.86:stage===0?2.4:2.55);
  const lift=calm?0:Math.sin(k*Math.PI);
  const side=shot?.host==='lipa'?.77*(1-k):0;
  orb.position.set(T.MathUtils.lerp(origin.x,end.x,k)+Math.sin(t*1.6)*.28+side,
   T.MathUtils.lerp(startHeight,y,k)+.92*lift+Math.cos(t*2.7)*.09,
   T.MathUtils.lerp(origin.z,end.z,k)+Math.sin(t)*.18);
  wings.current!.rotation.y=t*1.8;
  wings.current!.scale.x=.81+(calm?0:Math.sin(t*18)*.28);
  if(!dots.visible)return;
  let n=0;
  for(let i=0;i<path.length;i++){
   const p=path[i];
   if(distance(p,game.player)>(low?14:21))continue;
   const cycle=i/path.length;
   const beat=calm?.4:Math.pow(Math.max(0,Math.cos(cycle*20-t*3.2)),6);
   dummy.position.set(p.x,p.y+.13+.26*beat,p.z);
   dummy.scale.setScalar(.039+.041*beat);dummy.rotation.y=i+t;
   dummy.updateMatrix();dots.setMatrixAt(n++,dummy.matrix);
  }
  dots.count=n;dots.instanceMatrix.needsUpdate=true;
 });
 return <>
  <group ref={star}>
   <mesh><icosahedronGeometry args={[.083,1]}/><meshBasicMaterial color="#ffff9b" toneMapped={false}/></mesh>
   <group ref={wings}>{[-1,1].map(s=><mesh key={s} position={[s*.105,.072,0]} rotation-z={-s*.8} scale={[.055,.128,.03]}>
    <icosahedronGeometry args={[1,0]}/><meshBasicMaterial color="#b4fff3" toneMapped={false}/>
   </mesh>)}</group>
   <sprite scale={[1.06,1.06,1]}><spriteMaterial map={map} color="#ffca41" blending={T.AdditiveBlending} depthWrite={false}/></sprite>

  </group>
  <instancedMesh ref={trail} args={[undefined,undefined,path.length]} frustumCulled={false} visible={false}>
   <octahedronGeometry/><meshBasicMaterial color={[3.6,1.85,.22]}/>
  </instancedMesh>
 </>;
}
export function LanternKeepers(props:{game:Game;calm:boolean;low:boolean}){
 return <>
  {props.game.mode!=='menu'&&<>
  <NeighborView name="lipa" game={props.game} calm={props.calm}/>
  <NeighborView name="knot" game={props.game} calm={props.calm}/>
  </>}
  <Firefly {...props}/>
 </>;
}

export function StoryFraming({game,calm,wolf,children}:{game:Game;calm:boolean;wolf?:boolean;children:React.ReactNode}){
 const ref=useRef<T.Group>(null);
 useFrame(({camera})=>{
  if(!calm&&game.chimes.shot){
   const t=game.elapsed-game.chimes.shot.at;
   if(t>=.59&&t<=5.2){ref.current!.visible=false;return;}
  }
  if(!calm&&game.lilies.shot){
   const t=game.elapsed-game.lilies.shot.at;
   if(t>=.89&&t<=4.88&&!(wolf&&showsPin(game))){ref.current!.visible=false;return;}
  }
  if(!calm&&game.trail.shot){
   const t=game.elapsed-game.trail.shot.at;
   if(t>=1.38&&t<5.96){ref.current!.visible=false;return;}
  }
  const shot=game.lantern.shot;
  const close=shot&&!calm&&(game.mode==='playing'||game.mode==='paused')&&game.lantern.cameraWeight(game.elapsed)>.22;
  ref.current!.visible=!close||!masksSpeaker(camera.position,hosts[shot.host],wolf?game.wolf:game.player,wolf?1.06:.84);
 });
 return <group ref={ref}>{children}</group>;
}
