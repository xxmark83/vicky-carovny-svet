import {useEffect,useLayoutEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import type {Game} from './game';
import {halo} from './glowTextures';
import {useParty} from './partyModels';
import type {Roost} from './nests';

// Keep repeated nests to a single draw. The supports are ordinary, editable
// building blocks. The editor still hits the beam through the decoration.
export function DragonNests({sites}:{sites:Roost[]}){
 const actor=useParty('nest'),ref=useRef<T.InstancedMesh>(null);
 useLayoutEffect(()=>{
  const m=ref.current!,dummy=new T.Object3D();
  sites.forEach((s,i)=>{
   dummy.position.set(s.x,s.y+(actor?.285:.16),s.z);
   dummy.scale.set(1.75,actor?1.18:.56,1.75);
   dummy.rotation.set(actor?0:Math.PI/2,0,0);
   dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);
  });
  m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();
 },[sites,actor]);
 return <instancedMesh key={actor?'woven':'simple'} ref={ref} args={[actor?.surface.geometry,actor?.material,sites.length]} receiveShadow castShadow>
  {!actor&&<><torusGeometry args={[.36,.1,6,16]}/><meshStandardMaterial color="#c08539"/></>}
 </instancedMesh>;
}

export function Beacons({game,points}:{game:Game;points:[number,number,number][]}){
 const stars=useRef<(T.Group|null)[]>([]);
 const map=useMemo(()=>halo(true),[]);
 useEffect(()=>()=>map.dispose(),[map]);
 useFrame(({clock})=>{
  stars.current.forEach((s,i)=>{
   if(!s)return;
   s.visible=game.flightRings.has(i);
   if(!s.visible||game.mode==='paused')return;
   const pulse=game.calm?1:1+.105*Math.sin(clock.elapsedTime*2.7+i);
   s.scale.setScalar(pulse);
  });
 });
 return <>{points.map((p,i)=><group position={p} key={i} visible={false} ref={o=>{stars.current[i]=o;}}>
  <mesh><octahedronGeometry args={[game.desert?.61:1.04]}/><meshBasicMaterial color={[3,1.8,.46]}/></mesh>
  <sprite scale={game.desert?[5,6,1]:[11,14,1]}><spriteMaterial map={map} color="#ffdf73" toneMapped={false} blending={T.AdditiveBlending} depthWrite={false} transparent/></sprite>
 </group>)}</>;
}

function dreamMap(){
 const c=document.createElement('canvas');c.width=128;c.height=112;
 const ctx=c.getContext('2d')!;
 ctx.font='900 52px sans-serif';ctx.lineWidth=7;ctx.lineJoin='round';
 ctx.strokeStyle='#5e397f';ctx.fillStyle='#fff4c4';
 for(const [x,y,a] of [[6,101,.54],[37,76,.73],[73,48,1]]){
  ctx.save();ctx.translate(x,y);ctx.rotate(-.16);ctx.scale(a,a);
  ctx.strokeText('Z',0,0);ctx.fillText('Z',0,0);ctx.restore();
 }
 return new T.CanvasTexture(c);
}
export function Dream({sprite}:{sprite:React.RefObject<T.Sprite|null>}){
 const map=useMemo(dreamMap,[]);
 useEffect(()=>()=>map.dispose(),[map]);
 return <sprite ref={sprite} visible={false} scale={[1.8,1.6,1]}>
  <spriteMaterial map={map} transparent depthWrite={false} toneMapped={false}/>
 </sprite>;
}
