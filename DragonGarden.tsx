import {passByMira} from './miraHover';
import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import {jewels,meetMira,starRoute} from './dragon';
import {beat,expression} from './acting';
import {articulation} from './dialogue';
import {poseDragon} from './dragonMotion';
import {useParty} from './partyModels';
import {ease,pulse,shortest} from './wolfSong';
import {distance} from './map';
import type {Game} from './game';
import {constellation,marker,moonPad,springGarden} from './starGarden';
import {useHeroFadeMaterial} from './OcclusionMaterial';
import {halo} from './glowTextures';

type Props={game:Game;low:boolean;calm:boolean};
const tau=Math.PI*2;
function Mira({game:g,calm}:Props){
 const actor=useParty('mira');
 const ref=useRef<T.Group>(null),aura=useRef<T.Sprite>(null);
 const glow=useMemo(()=>halo(),[]);
 const path=useMemo(()=>new T.Vector3(),[]);
 useEffect(()=>()=>glow.dispose(),[glow]);
 useFrame(({camera},dt)=>{
  const m=ref.current!,q=g.dragon,s=q.shot,t=g.elapsed,now=s?t-s.at:0;
  const r=starRoute(g),ending=!!s?.ending;
  const flight=ending?pulse(now,.6,6.3,1.8):0;
  const pos=q.solved||q.stage>1?r.spring:meetMira;
  const active=q.playingStones||q.solved;
  const wave=calm?0:Math.sin(t*2.9)*.081;
  const high=calm?0:flight;
  const aside=!q.stage&&!s?passByMira(g.player,g.cameraYaw,calm):null;
  const x=(aside?.x??pos.x)+high*Math.sin(now*1.63)*.81;
  const z=(aside?.z??pos.z)+high*Math.cos(now*1.63)*.34;
  const y=g.standing(aside??pos)+(aside?.rise??0)+(active?1.64:1.28)+wave+high*1.16;
  if(g.mode==='paused'&&m.visible)return;
  path.set(x,y,z);
  if(!m.visible||m.position.distanceToSquared(path)>70)m.position.copy(path);
  else m.position.lerp(path,1-Math.exp(-dt*12));
  m.visible=!(g.flying||g.landing||g.inCave||q.hunting&&!s)&&
   (g.mode==='playing'||g.mode==='paused')&&distance(g.player,pos)<(active?26:19);
  if(!m.visible)return;
  const a=s?Math.atan2(camera.position.x-x,camera.position.z-z):Math.atan2(g.player.x-x,g.player.z-z);
  m.rotation.y+=shortest(a-m.rotation.y)*(1-Math.exp(-dt*10));
  m.rotation.z=calm?0:(aside?.bank??0)-high*.21*Math.cos(now*1.63);
  m.scale.setScalar(1.71+high*.24);
  const orb=aura.current!;
  orb.position.set(0,.01,-.48);
  orb.scale.setScalar(1.74+.34*high);
  if(actor){
   const cue=beat(g,'Míra');
   poseDragon(actor,t,high,ending?1:s?.13+.58*cue.smile:.28,calm,articulation(g,'Míra'));
   expression(actor,cue);
   if(!calm){
    actor.shape[2]+=.49*cue.turn;actor.shape[3]+=.58*cue.nod;
    actor.shape[4]=Math.max(actor.shape[4],cue.lift);
    actor.shape[7]=Math.max(actor.shape[7],cue.gesture);
    m.rotation.z+=.073*cue.turn;
   }
  }
 });
 return <group ref={ref} visible={false}>
  <sprite ref={aura}><spriteMaterial map={glow} depthWrite={false} color="#ffcb56" transparent opacity={.49} blending={T.AdditiveBlending}/></sprite>
  {actor?<primitive object={actor.scene} dispose={null}/>:<>
   <mesh position-y={-.13} scale={[.21,.29,.17]}><dodecahedronGeometry/><meshStandardMaterial color="#36c8cc"/></mesh>
   <mesh position-y={.215} scale={[.26,.224,.24]}><dodecahedronGeometry/><meshStandardMaterial color="#71e2dd"/></mesh>
   {[-1,1].map(s=><group key={s}>
    <mesh position={[s*.105,.25,.215]}><sphereGeometry args={[.044,10,7]}/><meshBasicMaterial color="#251336"/></mesh>
    <mesh position={[s*.154,.424,0]}><coneGeometry args={[.061,.145,7]}/><meshStandardMaterial color="#ffc75b"/></mesh>
    <mesh position={[s*.232,-.056,-.103]} rotation-z={-s*.71} scale={[.119,.32,.045]}><octahedronGeometry/><meshStandardMaterial color="#ffb02d"/></mesh>
   </group>)}
  </>}
 </group>;
}

function Stones({game:g,calm}:Props){
 const refs=useRef<(T.Group|null)[]>([]);
 const pads=useMemo(()=>Array.from({length:4},(_,i)=>({tile:moonPad(i),mark:marker(i)})),[]);
 useEffect(()=>()=>pads.forEach(p=>{p.tile.dispose();p.mark.dispose();}),[pads]);
 useFrame(({camera})=>{
  const q=g.dragon,r=starRoute(g),t=calm?0:g.elapsed;
  refs.current.forEach((root,i)=>{
   if(!root)return;
   const tmp=i===3;
   const p=tmp?q.target(g):r.stones[i];
   const current=tmp?q.hunting:r.order[q.count]===i;
   const chosen=tmp?false:r.order.indexOf(i)<q.count;
   root.visible=tmp?q.hunting&&!q.shot:(q.playingStones||q.solved);
   if(!root.visible)return;
   root.position.set(p.x,g.standing(p)+.113,p.z);
   root.scale.setScalar(tmp?.74:1);
   const [base,glyph,outer]=root.children as [T.Mesh,T.Mesh,T.Mesh];
   base.visible=!tmp;
   const flash=calm||tmp||q.lastStone!==i?0:pulse(g.elapsed-q.lastChime,0,.98,.31);
   const light=glyph.material as T.MeshBasicMaterial;
   // Keep the requested sign legible over the tall flower beds.
   light.depthTest=!current||distance(g.player,p)>9||tmp;
   light.color.setScalar(current?1.63:chosen?1.06:.45);
   glyph.position.y=(current?1.52:chosen?.66:.87)+(current?Math.sin(4.3*t)*.144:0)+flash*1.21;
   glyph.quaternion.copy(camera.quaternion);
   glyph.scale.setScalar((current?1.32:chosen?.68:.88)+flash*.66);
   outer.visible=current||chosen;
   outer.scale.setScalar(1+.077*Math.sin(t*5.31)+flash*.26);
   const mat=outer.material as T.MeshBasicMaterial;
   mat.opacity=current?.92:.57;
  });
 });
 return <>{pads.map(({tile,mark},i)=><group visible={false} key={i} ref={r=>{refs.current[i]=r;}}>
  <mesh geometry={tile} receiveShadow><meshStandardMaterial vertexColors metalness={.24} roughness={.37}/></mesh>
  <mesh geometry={mark} renderOrder={4}><meshBasicMaterial vertexColors transparent depthWrite={false}/></mesh>
  <mesh rotation-x={-Math.PI/2} position-y={.135}>
   <torusGeometry args={[1.02,.054,6,40]}/><meshBasicMaterial color={jewels[i]??'#a7ffff'} transparent depthWrite={false}/>
  </mesh>
 </group>)}</>;
}

function StarSpring({game:g,low,calm}:Props){
 const material=useHeroFadeMaterial(g);
 material.vertexColors=true;material.side=T.DoubleSide;material.roughness=.64;
 const stage=useRef<T.Group>(null),stars=useRef<T.Mesh>(null),dust=useRef<T.InstancedMesh>(null);
 const kit=useMemo(()=>({stone:springGarden(g.desert,low),sky:constellation(),o:new T.Object3D(),c:new T.Color()}),[g.desert,low]);
 useEffect(()=>()=>{kit.stone.dispose();kit.sky.dispose();},[kit]);
 const r=starRoute(g),p=r.spring;
 useFrame(({camera,size})=>{
  const root=stage.current!,q=g.dragon,s=q.shot;
  const near=distance(g.player,p);
  root.visible=near<(low?33:61)&&!g.flying&&!g.landing;
  if(!root.visible)return;
  const age=s?.ending?g.elapsed-s.at:20,t=calm?0:g.elapsed;
  const sky=stars.current!;
  sky.visible=q.solved&&age>1.17;
  const burst=calm?0:pulse(age,1.36,5.86,1.42);
  if(sky.visible){
   sky.quaternion.copy(camera.quaternion);
   sky.scale.setScalar(Math.max(.01,ease((age-1.17)/1.34))*(s?(size.width/size.height<.94?.56:.91):1.15));
   sky.position.set(0,s?4.13+.14*Math.sin(t*1.5):5.7,-.56);
   (sky.material as T.MeshBasicMaterial).color.setScalar(1.27+burst*1.45);
  }
  const inst=dust.current!,{o,c}=kit;
  inst.visible=!calm&&near<24;
  if(!inst.visible)return;
  const count=low?30:82;
  for(let i=0;i<count;i++){
   const k=(i*.618+t*.248)%1;
   const a=tau*(i%3)/3+k*3.1+t*.69;
   const spread=.37+k*.89+burst*(k*2.29+.44);
   const scale=(.027+burst*.06)*Math.sin(Math.PI*k);
   o.position.set(Math.sin(a)*spread,.55+k*(2.76+burst*2.46),Math.cos(a)*spread);
   o.rotation.set(t+i,-a,k);
   o.scale.set(scale,scale*2.28,scale);o.updateMatrix();
   inst.setMatrixAt(i,o.matrix);inst.setColorAt(i,c.set(jewels[i%3]).multiplyScalar(1.52+burst));
  }
  inst.count=count;inst.instanceMatrix.needsUpdate=inst.instanceColor!.needsUpdate=true;
 });
 return <group ref={stage} position={[p.x,g.standing(p),p.z]} visible={false}>
  <mesh geometry={kit.stone} material={material} receiveShadow castShadow={!low}/>
  <mesh ref={stars} geometry={kit.sky} visible={false}><meshBasicMaterial vertexColors/></mesh>
  <instancedMesh ref={dust} args={[undefined,undefined,82]} frustumCulled={false}>
   <octahedronGeometry/><meshBasicMaterial toneMapped={false}/>
  </instancedMesh>
 </group>;
}

export function DragonGarden(props:Props){
 const {game:g}=props;
 const p=meetMira;
 const origin=useRef<T.Group>(null);
 useFrame(()=>{
  origin.current!.visible=!g.dragon.stage||!!g.dragon.shot&&!g.dragon.solved;
 });
 return <>
  <group ref={origin} position={[p.x,g.standing(p)+.11,p.z]}>
   <mesh rotation-x={-Math.PI/2}><torusGeometry args={[.89,.044,6,34]}/><meshBasicMaterial color="#ffd367"/></mesh>
   {[-1,1].map(s=><mesh key={s} position={[s*.86,.31,0]} rotation-z={s*-.27} scale={[.111,.293,.101]}>
    <octahedronGeometry/><meshBasicMaterial color="#80fff1"/>
   </mesh>)}
  </group>
  <StarSpring {...props}/>
  {(g.dragon.active||g.dragon.solved)&&!g.flying&&!g.landing&&<Stones {...props}/>}
  {(!g.dragon.hunting||!!g.dragon.shot)&&<Mira {...props}/>}
 </>;
}
