import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {Game} from './game';
import {glades,pulse,ease} from './wolfSong';
import {halo} from './glowTextures';

// A raised musical quaver with a swept flag. One mesh for all four notes.
function quaver(){
 const head=new T.SphereGeometry(.114,12,8);
 head.scale(1.16,.72,.68);head.rotateZ(.37);head.translate(-.063,-.135,0);
 const stem=new T.CylinderGeometry(.021,.022,.414,6);
 stem.translate(.04,.053,0);
 const flag=new T.TubeGeometry(new T.CubicBezierCurve3(
  new T.Vector3(.041,.21,0),new T.Vector3(.08,.14,.012),
  new T.Vector3(.24,.188,0),new T.Vector3(.197,.047,0)),8,.04,6);
 const parts=[head,stem,flag],g=mergeGeometries(parts)!;
 parts.forEach(p=>p.dispose());return g;
}

export function SongLights({game,calm,low}:{game:Game;calm:boolean;low:boolean}){
 const root=useRef<T.Group>(null),notes=useRef<T.InstancedMesh>(null),stars=useRef<T.InstancedMesh>(null);
 const state=useMemo(()=>({key:quaver(),map:halo(true),o:new T.Object3D(),
  tint:glades.map(p=>new T.Color(p.color)),gold:new T.Color('#ffdfa0'),color:new T.Color()}),[]);
 useEffect(()=>()=>{state.key.dispose();state.map.dispose();},[state]);
 useFrame(({camera})=>{
  const shot=game.song.shot,pet=game.petTime,friend=game.wolf;
  const reward=game.song.complete&&pet>0;
  const r=root.current!,m=notes.current!,f=stars.current!;
  r.visible=(!!shot||reward)&&(game.mode==='playing'||game.mode==='paused');
  if(!r.visible)return;
  const t=game.elapsed,age=shot?t-shot.at:2.2-pet;
  const site=shot?glades[shot.index]:friend;
  const {o,tint,color,gold}=state;
  const lowY=game.standing(friend)+1.82,highY=game.standing(site)+2.82;
  const count=low||calm?20:52;
  let k=0,j=0;
  // Sing out toward the antlers. The answering light travels along a higher arch.
  const trail=shot?pulse(age,.5,3.54,.39):0;
  if(trail>0){
   const reply=age>=2.04;
   const tip=reply?(age-2.04)/1.07:(age-.5)/1.33;
   for(let i=0;i<count;i++){
    const u=i/(count-1),s=tip-u*.89;
    if(s<0||s>1)continue;
    const a=reply?1-s:s;
    const wave=Math.sin(a*Math.PI),h=wave*(reply?.61:.24);
    const spiral=u*15+t*2.7;
    o.position.set(T.MathUtils.lerp(friend.x,site.x,a)+.13*wave*Math.sin(spiral),
     T.MathUtils.lerp(lowY,highY,a)+h+.12*wave*Math.cos(spiral),
     T.MathUtils.lerp(friend.z,site.z,a)+.14*wave*Math.sin(spiral));
    o.quaternion.copy(camera.quaternion);
    const size=(1-u)*trail;
    o.scale.setScalar(size*(i===0?1:.24+.15*Math.sin(i*3.89)));
    o.updateMatrix();f.setMatrixAt(j,o.matrix);
    f.setColorAt(j++,color.copy(gold).lerp(tint[shot!.index],reply?.87:.15).multiplyScalar(1.42));
    if(i===0){
     o.scale.setScalar(1.33*size);o.updateMatrix();m.setMatrixAt(k,o.matrix);
     m.setColorAt(k++,color.copy(tint[shot!.index]).multiplyScalar(1.04));
    }
   }
  }
  const swell=shot?pulse(age,2.77,5.75,.57):pulse(age,.05,2.16,.38);
  if(swell>0){
   const all=shot?.finale||reward;
   const n=all?4:1;
   for(let i=0;i<n;i++){
    const id=all?i:shot!.index;
    const angle=i*1.57+(calm?0:age*1.86),spread=all?.61:.03;
    const fade=swell*ease((age-(reward?0:2.77)-i*.105)/.43);
    o.position.set(friend.x+Math.sin(angle)*spread,lowY+.17+.085*Math.sin(age*3+i),friend.z+Math.cos(angle)*spread);
    o.quaternion.copy(camera.quaternion);
    o.rotateZ(.14*Math.sin(angle*2));
    o.scale.setScalar(fade*(all?.77:.97));o.updateMatrix();
    m.setMatrixAt(k,o.matrix);m.setColorAt(k++,color.copy(tint[id]).multiplyScalar(1.35));
    o.scale.setScalar(fade*(all?.65:.94));o.updateMatrix();
    f.setMatrixAt(j,o.matrix);f.setColorAt(j++,color.multiplyScalar(.57));
   }
  }
  for(const [mesh,num] of [[m,k],[f,j]] as const){
   mesh.count=num;mesh.instanceMatrix.needsUpdate=true;
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  }
 });
 return <group ref={root} visible={false}>
  <instancedMesh ref={notes} args={[state.key,undefined,5]} frustumCulled={false}>
   <meshBasicMaterial toneMapped={false}/>
  </instancedMesh>
  <instancedMesh ref={stars} args={[undefined,undefined,56]} frustumCulled={false}>
   <planeGeometry/><meshBasicMaterial map={state.map} blending={T.AdditiveBlending} depthWrite={false}
    transparent toneMapped={false}/>
  </instancedMesh>
 </group>;
}
