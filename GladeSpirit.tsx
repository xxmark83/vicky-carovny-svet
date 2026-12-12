import {pulse} from './wolfSong';
import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import {gladeRadius,glades,hartMeshes,spiritPose} from './gladeSpirit';
import {halo} from './glowTextures';
import {groundHeight} from './terrain';
import {weatherForWorld} from './weather';
import type {Game} from './game';

// One rig serves the four clearings. The animal is made of light and never
// acquires a collider, pathfinding target or combat state.
export function GladeSpirit({game,calm,low}:{game:Game;calm:boolean;low:boolean}){
 const contact=useRef<T.MeshBasicMaterial>(null);
 const root=useRef<T.Group>(null),head=useRef<T.Group>(null);
 const ears=useRef<T.Mesh>(null),tail=useRef<T.Mesh>(null),flies=useRef<T.InstancedMesh>(null);
 const rig=useMemo(()=>{
  const parts=hartMeshes(),map=halo(true),shade=halo();
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.79,
   emissive:'#ed762a',emissiveIntensity:.065,alphaHash:true});
  const gleam=new T.MeshBasicMaterial({vertexColors:true,alphaHash:true});
  return {parts,map,mat,gleam,shade,o:new T.Object3D()};
 },[]);
 useEffect(()=>()=>{rig.parts.forEach(g=>g.dispose());rig.mat.dispose();rig.gleam.dispose();rig.map.dispose();rig.shade.dispose();},[rig]);
 useFrame(({camera})=>{
  const player=game.player,m=root.current!,p=glades.find(v=>Math.hypot(player.x-v.x,player.z-v.z)<gladeRadius);
  m.visible=!!p&&!game.flying&&!game.landing&&(game.mode==='playing'||game.mode==='paused')&&
   !game.enemies.some(e=>e.hp>0&&Math.hypot(player.x-e.x,player.z-e.z)<7);
  if(!m.visible||!p)return;
  const t=game.elapsed,pose=spiritPose(player.x-p.x,player.z-p.z,p.yaw,t,calm);
  const a=pose.visibility*T.MathUtils.smoothstep(Math.hypot(camera.position.x-p.x,camera.position.z-p.z),1,3);
  m.position.set(p.x,groundHeight(p)+.01,p.z);m.rotation.y=p.yaw;
  rig.mat.opacity=rig.gleam.opacity=a;
  rig.gleam.color.setRGB(1.95,1.56,1.05).multiplyScalar(1.6-.42*weatherForWorld(game).daylight);
  const age=game.song.shot?t-game.song.shot.at:0;
  const nod=pulse(age,1.68,3.54,.8);
  rig.gleam.color.multiplyScalar(1+nod*(calm?.22:.78));
  head.current!.rotation.set(pose.tilt+.32*nod,pose.turn,Math.sin(t*1.32)*.055,'YXZ');
  ears.current!.rotation.x=(calm?.08:.29)*Math.max(0,Math.sin(t*2.4))**14;
  tail.current!.rotation.y=Math.sin(t*5.2)*.24;
  const mesh=flies.current!,n=low||calm?12:37,o=rig.o;
  for(let i=0;i<n;i++){
   const u=(i*.618+t*(calm?.12:.29))%1,b=i*2.39+t*.51;
   const spread=1.06+(1-a)*u*2.1;
   o.position.set(Math.sin(b)*spread,.38+u*2.86,Math.cos(b)*spread);
   if(i<4){
    o.position.set((i%2?1:-1)*(i<2?.634:.196),i<2?1.16:.96,i<2?-.194:.092);
    o.position.applyQuaternion(head.current!.quaternion).add(head.current!.position);
   }
   o.quaternion.copy(m.quaternion).invert().multiply(camera.quaternion);
   const f=i<4?a*.39:Math.sin(u*Math.PI)*(.055+.087*pose.approach+.15*(1-a))*T.MathUtils.smoothstep(a,0,.33);
   o.scale.setScalar(f);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);
  }
  mesh.count=n;mesh.instanceMatrix.needsUpdate=true;
  contact.current!.opacity=.4*a;
 });
 const [body,face,ear,crown,brush]=rig.parts;
 return <group ref={root} visible={false}>
  <mesh geometry={body} material={rig.mat} castShadow receiveShadow/>
  <group ref={head} position={[0,1.98,.792]}>
   <mesh geometry={face} material={rig.mat} castShadow/>
   <mesh ref={ears} geometry={ear} material={rig.mat}/>
   <mesh geometry={crown} material={rig.gleam}/>
  </group>
  <mesh ref={tail} geometry={brush} material={rig.mat} position={[0,1.26,-.856]}/>
  <mesh rotation-x={-Math.PI/2} position-y={.016}>
   <planeGeometry args={[1.96,3]}/><meshBasicMaterial ref={contact} color="#201530" transparent depthWrite={false} map={rig.shade}/>
  </mesh>
  <instancedMesh ref={flies} args={[undefined,undefined,37]} frustumCulled={false}>
   <planeGeometry/><meshBasicMaterial color="#fff4af" map={rig.map} blending={T.AdditiveBlending} transparent depthWrite={false} toneMapped={false}/>
  </instancedMesh>
 </group>;
}
