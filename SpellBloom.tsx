import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import type {Game} from './game';
import {halo,spellSigil} from './glowTextures';
import {sparkleEnvelope,spellMotion} from './spellMotion';

// One textured seal and one batch of orbiting glints, shared by spells,
// pickups and shrine activations. All motion pauses with the game clock.
export function SpellBloom({game,low,reduced}:{game:Game;low:boolean;reduced:boolean}){
 const circle=useRef<T.Mesh>(null),glints=useRef<T.InstancedMesh>(null);
 const {o,tint,seal,stars}=useMemo(()=>{
  const style={transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false};
  const seal=new T.MeshBasicMaterial({...style,map:spellSigil(),side:T.DoubleSide,forceSinglePass:true});
  const stars=new T.MeshBasicMaterial({...style,map:halo(true)});
  return {o:new T.Object3D(),tint:new T.Color(),seal,stars};
 },[]);
 useEffect(()=>()=>{seal.map?.dispose();seal.dispose();stars.map?.dispose();stars.dispose();},[seal,stars]);
 useFrame(({camera})=>{
  const m=circle.current!,batch=glints.current!,p=game.player;
  const adventure=game.mode==='playing'||game.mode==='paused'||game.mode==='won';
  const spell=adventure?spellMotion(game.magicCooldown,reduced):null;
  const pulse=game.lightPulse,t=game.elapsed+game.portalTime-pulse.start;
  const pulseFade=adventure&&pulse.start>=0?sparkleEnvelope(t):0;
  m.visible=!!spell;batch.visible=!reduced&&(!!spell||pulseFade>0);
  if(spell){
   m.position.set(p.x,game.floor(p)+.15,p.z);
   m.rotation.set(-Math.PI/2,0,spell.turn);
   m.scale.setScalar(spell.radius*512/221);
   seal.opacity=spell.opacity;
  }
  if(!batch.visible)return;
  let n=0;
  const spark=(x:number,y:number,z:number,size:number,color:string,angle:number)=>{
   o.position.set(x,y,z);o.scale.setScalar(size);
   o.quaternion.copy(camera.quaternion);o.rotateZ(angle);o.updateMatrix();
   batch.setMatrixAt(n,o.matrix);batch.setColorAt(n++,tint.set(color));
  };
  if(spell){
   const count=low?12:32;
   for(let i=0;i<count;i++){
    const a=2*Math.PI*i/count+spell.turn,r=spell.radius*(i%2?.78:1);
    const wave=Math.sin(3*a+spell.age*3.1);
    spark(p.x+r*Math.cos(a),m.position.y+.55+wave*.38,p.z-r*Math.sin(a),
     (.44+.22*wave)*spell.opacity,i%2?'#9affff':'#ffce5a',a*.8);
   }
  }
  if(pulseFade>0){
   const count=low?9:24;
   for(let i=0;i<count;i++){
    const a=i*2.399+t*(i%2?1.52:-1.52),r=(.2+Math.sqrt(t)*pulse.power)*(.58+(i%7)*.09);
    const h=t*(2.5+i%4*.8)-1.55*t*t;
    spark(pulse.x+r*Math.cos(a),pulse.y+.46+h,pulse.z+r*Math.sin(a),
     pulseFade*(.32+.34*Math.sin(i*76+t*3)**2),i%3?pulse.color:'#fff7db',a*.6);
   }
  }
  batch.count=n;batch.instanceMatrix.needsUpdate=true;
  if(batch.instanceColor)batch.instanceColor.needsUpdate=true;
 });
 return <>
  <mesh ref={circle} material={seal} visible={false}><planeGeometry/></mesh>
  <instancedMesh ref={glints} args={[undefined,stars,56]} visible={false} frustumCulled={false}><planeGeometry/></instancedMesh>
 </>;
}
