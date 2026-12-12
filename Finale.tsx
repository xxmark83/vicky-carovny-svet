import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import type {Game} from './game';
import {StoryMesh} from './storybookMesh';
import {ease} from './wolfSong';
import {halo} from './glowTextures';

function heart(desert:boolean){
 const m=new StoryMesh();
 const gold='#ffc649',accent=desert?'#ff8b38':'#6be5bf';
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12,x=Math.sin(a),y=Math.cos(a);
  m.piece('gem',[x*1.14,y*1.14,0],[.072,i%2?.28:.49,.095],i%2?gold:accent,0,0,-a);
  m.piece('gem',[x*.93,y*.93,0],[.121,.064,.071],'#fffab7',0,0,-a);
 }
 if(desert){
  m.piece('cube',[0,-.116,0],[.68,.68,.26],gold,0,0,Math.PI/4);
  for(const s of [-1,1])m.piece('round',[s*.248,.134,0],[.355,.35,.224],gold);
  m.piece('gem',[0,-.027,.158],[.15,.269,.17],'#fffad3');
 }else{
  for(let i=0;i<5;i++){
   const a=i*Math.PI*.4;
   m.piece('gem',[Math.sin(a)*.35,Math.cos(a)*.35,0],[.225,.49,.136],gold,0,0,-a);
  }
  m.piece('round',[0,0,.115],[.314,.314,.161],'#ffe790');
 }
 return m.finish();
}

export function Finale({game,calm}:{game:Game;calm:boolean}){
 const ref=useRef<T.Group>(null),sparks=useRef<T.InstancedMesh>(null);
 const state=useMemo(()=>({o:new T.Object3D(),color:new T.Color(),heart:heart(game.desert),light:halo(true)}),[game.desert]);
 useEffect(()=>()=>{state.heart.dispose();state.light.dispose();},[state]);
 useFrame(({camera})=>{
  const c=game.layout.chest,t=game.portalTime,node=ref.current!,mesh=sparks.current!;
  const h=calm?1:ease((t-.35)/2.26);
  const a=calm?0:t;
  node.position.set(c.x,game.floor(c)+1.4+2.69*h+.13*Math.sin(a*2.7),c.z);
  node.scale.setScalar(Math.max(.001,h));
  node.quaternion.copy(camera.quaternion);node.rotateZ(.082*Math.sin(a*2));
  mesh.count=calm?10:48;
  for(let i=0;i<mesh.count;i++){
   const q=i*.618*2*Math.PI+a*(i%2?.4:-.32),r=i%3===0?2.45:1.75;
   const o=state.o;
   o.position.set(Math.sin(q)*r,Math.cos(q)*r,.24*Math.sin(i+q));
   o.scale.setScalar(.28+.16*Math.cos(q*3+i));o.updateMatrix();
   mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,state.color.set(i%2?'#ffed86':game.desert?'#63ffff':'#ffb1e6'));
  }
  mesh.instanceColor!.needsUpdate=true;mesh.instanceMatrix.needsUpdate=true;
 });
 return <group ref={ref}>
  <mesh geometry={state.heart}><meshBasicMaterial vertexColors/></mesh>
  <instancedMesh ref={sparks} args={[undefined,undefined,48]} frustumCulled={false}>
   <planeGeometry/><meshBasicMaterial blending={T.AdditiveBlending} map={state.light} transparent depthWrite={false}/>
  </instancedMesh>
 </group>;
}
