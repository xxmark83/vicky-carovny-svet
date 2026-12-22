import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import type {Game} from './game';
import {distance,random} from './map';
import {breezeAt,lightWeather} from './mist';
import {surfacePlane} from './walkSurface';
import {FOREST_COTTAGES} from './forestPlaces';
import {chimneyTops} from './villageWorkshop';
import {cottageBase} from './valleyCraft';
import {halo} from './glowTextures';

// Three shared draws: tumbling leaves, rain rings on the path and warm chimney smoke.
export function ForestBreeze({game,low,calm}:{game:Game;low:boolean;calm:boolean}){
 const leaves=useRef<T.InstancedMesh>(null),rain=useRef<T.InstancedMesh>(null),smoke=useRef<T.InstancedMesh>(null);
 const o=useMemo(()=>new T.Object3D(),[]);
 const fields=useMemo(()=>{
  const r=random(5131);
  return Array.from({length:94},()=>({x:r()*24,z:r()*24,offset:r(),roll:r()*6,speed:r()+.6}));
 },[]);
 const puffs=useMemo(()=>FOREST_COTTAGES.map((p,i)=>({x:p.x+1.7,y:cottageBase(p)+chimneyTops[i],z:p.z-1.3})),[]);
 const map=useMemo(()=>halo(),[]);
 useEffect(()=>()=>map.dispose(),[map]);
 useEffect(()=>{
  const mesh=leaves.current!;
  const color=new T.Color();
  fields.forEach((_,i)=>mesh.setColorAt(i,color.set(['#ffcc6d','#cce974','#f4ac56','#95bd66','#ffd099'][i%5])));
  mesh.instanceColor!.needsUpdate=true;
 },[fields]);
 useFrame(({camera})=>{
  const t=game.mode==='intro'?game.introTime:game.elapsed+game.portalTime;
  const wind=breezeAt(t),{rain:wet}=lightWeather(game);
  const a=leaves.current!,b=rain.current!,c=smoke.current!;
  const visible=(game.mode==='playing'||game.mode==='paused'||game.mode==='won')&&!game.flying;
  a.visible=visible&&!calm;b.visible=visible&&wet>.07;c.visible=visible&&!low&&!calm;
  if(!visible)return;
  const wrap=(v:number,center:number)=>v-Math.round((v-center)/24)*24;
  let n=0;
  if(a.visible){
   for(let i=0;i<(low?20:52);i++){
    const f=fields[i],p=(t*.092*f.speed+f.offset)%1;
    const x=wrap(f.x+p*8+Math.sin(t+f.roll)*wind,game.player.x);
    const z=wrap(f.z+Math.cos(t*.8+f.roll)*1.3,game.player.z);
    const h=game.standing({x,z})+(1-p)*9;
    if(Math.hypot(camera.position.x-x,camera.position.z-z)<2.5)continue;
    const dx=x-game.player.x,dz=z-game.player.z;
    const wake=Math.max(0,1-(dx*dx+dz*dz)*.32)*Math.max(0,1-(1-p)*4)*Math.min(1,game.heroSpeed*.35);
    o.position.set(x+dx*wake,h+wake*.58,z+dz*wake);
    o.rotation.set(f.roll+t*f.speed,Math.sin(t*1.6+i),i+t*1.24);
    const s=Math.min(1,8*p,14*(1-p));
    o.scale.set(.108*s,.013*s,.048*s);
    o.updateMatrix();a.setMatrixAt(n++,o.matrix);
   }
   a.count=n;a.instanceMatrix.needsUpdate=true;
  }
  if(b.visible){
   n=0;
   for(let i=0;i<(low?24:fields.length);i++){
    const f=fields[i],age=(t*f.speed*2+f.offset)%1;
    const x=wrap(f.x,game.player.x),z=wrap(f.z,game.player.z);
    const floor=surfacePlane(game,{x,z},low);
    o.position.set(x,floor.y+.035,z);
    o.rotation.set(-Math.PI/2+Math.atan(floor.dz),0,Math.atan(floor.dx),'ZXY');
    o.scale.setScalar(Math.sin(Math.PI*age)*.12*wet);
    o.updateMatrix();b.setMatrixAt(n++,o.matrix);
   }
   b.count=n;b.instanceMatrix.needsUpdate=true;
  }
  if(c.visible){
   n=0;
   o.quaternion.copy(camera.quaternion);
   for(const p of puffs){
    if(distance(camera.position,p)>54)continue;
    for(let i=0;i<7;i++){
     const life=(t*.19+i/7)%1;
     o.scale.setScalar(Math.sin(life*Math.PI)*2.65+.08);
     o.position.set(p.x+life*life*(2+wind)+Math.sin(t*1.3+i)*.15,p.y+life*4.8,p.z+life*.56);
     o.updateMatrix();c.setMatrixAt(n++,o.matrix);
    }
   }
   c.visible=n>0;c.count=n;c.instanceMatrix.needsUpdate=true;
  }
 });
 return <>
  <instancedMesh ref={leaves} args={[undefined,undefined,fields.length]} frustumCulled={false}>
   <octahedronGeometry/><meshStandardMaterial roughness={.95}/>
  </instancedMesh>
  <instancedMesh ref={rain} args={[undefined,undefined,fields.length]} frustumCulled={false}>
   <ringGeometry args={[.84,1,9]}/><meshBasicMaterial color="#d3fffe" transparent opacity={.48} depthWrite={false}/>
  </instancedMesh>
  <instancedMesh ref={smoke} args={[undefined,undefined,28]} frustumCulled={false}>
   <planeGeometry/><meshBasicMaterial color="#fff4e5" map={map} transparent opacity={.34} depthWrite={false}/>
  </instancedMesh>
 </>;
}
