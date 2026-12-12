import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import type {Game} from './game';
import {waters,springs,petals} from './lilies';
import {lilyPad,songGarden} from './gardenArt';
import {ease} from './wolfSong';
import {halo} from './glowTextures';
import {oasisChannelProgress} from './desert';

// All four performances share a single kit in memory. Only the nearest
// pool can be in view at walking distance.
export function SingingPools({game,low,calm}:{game:Game;low:boolean;calm:boolean}){
 const root=useRef<T.Group>(null),garden=useRef<T.Mesh>(null),stars=useRef<T.InstancedMesh>(null);
 const pads=useRef<(T.Mesh|null)[]>([]);
 const kit=useMemo(()=>({
  petals:petals.map((_,i)=>lilyPad(i)),garden:songGarden(game.desert,low),
  paint:new T.MeshStandardMaterial({vertexColors:true,roughness:.43,side:T.DoubleSide,emissive:'#223134',emissiveIntensity:.42}),
  o:new T.Object3D(),color:new T.Color(),sprite:halo(true)
 }),[game.desert,low]);
 useEffect(()=>()=>{kit.garden.dispose();kit.sprite.dispose();kit.paint.dispose();kit.petals.forEach(g=>g.dispose());},[kit]);
 useFrame(({camera})=>{
  const group=root.current!,m=stars.current!,sites=game.desert?springs:waters;
  const i=sites.findIndex((p,j)=>Math.hypot(camera.position.x-p.x,camera.position.z-p.z)<(low?30:42)&&
   (game.desert?game.shrines.has(j):game.fair.stars.size>0));
  group.visible=i>=0&&!game.inCave&&!game.trail.shot;
  if(!group.visible)return;
  const p=sites[i],s=game.lilies.shot,win=game.lilies.solved.has(i);
  const age=s?.index===i?game.elapsed-s.at:9;
  const fill=game.desert&&!win?oasisChannelProgress(true,game.shrinePulse[i]):1;
  if(!fill){group.visible=false;return;}
  group.position.set(p.x,.117,p.z);
  const t=calm?0:game.elapsed;
  const h=win?calm?1:ease((age-.25)/2.05):0;
  garden.current!.visible=h>0;
  garden.current!.scale.set(1,Math.max(.001,h),1);
  const {o,color}=kit;
  let n=0;
  o.quaternion.copy(camera.quaternion);
  function glint(x:number,y:number,z:number,size:number,tint:string,power:number){
   o.position.set(x,y,z);o.scale.setScalar(size);o.updateMatrix();m.setMatrixAt(n,o.matrix);
   m.setColorAt(n++,color.set(tint).multiplyScalar(power));
  }
  pads.current.forEach((pad,j)=>{
   const y=.025+.018*Math.sin(t*2+j);
   pad!.position.set((j-1)*1.32,y,j===1?-.3:.28);
   pad!.rotation.y=Math.atan2(camera.position.x-p.x-pad!.position.x,camera.position.z-p.z-pad!.position.z);
   const size=fill*(1+.045*Math.sin(t*2.7+j*2));
   pad!.scale.setScalar(size);
   glint(pad!.position.x,y+.82*size,pad!.position.z,1.25*size,petals[j],.36);
  });
  if(h>0){
   glint(0,2.18*h,-1.96,2.71*h,'#fff2a1',.49);
   const count=calm?6:low?16:44;
   for(let j=0;j<count;j++){
    const u=(t*.21+j*.618)%1,a=j*2.4+t*.81,range=1.85+Math.cos(j*2.1)*.54;
    glint(Math.sin(a)*range,(.19+u*3)*h,Math.cos(a)*range-1.42,(.085+.24*Math.sin(u*Math.PI))*h,
     j%2?'#ffde82':petals[j%3],1.28);
   }
  }
  m.visible=n>0;m.count=n;
  if(n){m.instanceMatrix.needsUpdate=true;m.instanceColor!.needsUpdate=true;}
 });
 return <group ref={root} visible={false}>
  {kit.petals.map((g,i)=><mesh ref={o=>{pads.current[i]=o;}} key={g.uuid} args={[g,kit.paint]} dispose={null}/>)}
  <mesh ref={garden} args={[kit.garden,kit.paint]} dispose={null}/>
  <instancedMesh ref={stars} args={[undefined,undefined,48]} frustumCulled={false}>
   <planeGeometry/><meshBasicMaterial transparent depthWrite={false} blending={T.AdditiveBlending} map={kit.sprite}/>
  </instancedMesh>
 </group>;
}
