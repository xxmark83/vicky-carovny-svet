import {MeshStandardNodeMaterial} from 'three/webgpu';
import {attribute,uv,dot,mix,normalView,normalize,positionViewDirection,positionWorld,sin,smoothstep,uniform,vec3} from 'three/tsl';
import {useEffect,useMemo} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import {waterGeometry,type WaterPatch} from './waterGeometry';
export type {WaterPatch} from './waterGeometry';
// One animated material and one merged mesh per body of water, including its cascades.
export function Water({patches,storybook=false}:{patches:WaterPatch[];storybook?:boolean}){
 const time=useMemo(()=>uniform(0),[]),geometry=useMemo(()=>waterGeometry(patches),[patches]);
 const material=useMemo(()=>{
  const m=new MeshStandardNodeMaterial({metalness:storybook?.12:.22,roughness:storybook?.19:.25,transparent:true,side:THREE.DoubleSide,depthWrite:false});
  const {x,y,z}=positionWorld;
  if(storybook){
   const flow=attribute('waterFlow','vec3'),falling=flow.x,local=uv();
   const drift=sin(x.mul(.76).add(z.mul(.56)).sub(time.mul(.72)));
   const current=sin(z.mul(2.6).add(drift.mul(1.7)).add(x.mul(.82)).sub(time.mul(1.42)));
   const wave=sin(z.mul(5.2).add(x.mul(1.41)).add(current.mul(2.2)).sub(time.mul(2.15)));
   const fleck=sin(x.mul(4.7).sub(z.mul(1.7)).add(drift.mul(2)).add(time.mul(1.55)));
   const caustic=wave.mul(.55).add(current.mul(.28)).add(fleck.mul(.17));
   // Reflections of the sky on the ripples. Keep long, broken highlights.
   const normal=normalize(normalView.add(vec3(fleck.mul(.085),caustic.mul(.16),0).mul(falling.oneMinus())));
   const fresnel=dot(normal,positionViewDirection).clamp(0,1).oneMinus().pow(3);
   const glint=smoothstep(.72,.99,caustic);
   const water=mix(vec3(.008,.108,.18),vec3(.023,.52,.45),drift.mul(.27).add(current.mul(.09)).add(.44));
   const arc=local.y.add(local.x.mul(local.x).div(flow.z).mul(.42)).add(caustic.mul(.43));
   const ring=sin(arc.mul(4.2).sub(time.mul(5.6))).max(0).pow(9).mul(smoothstep(1,7,arc).oneMinus());
   const surf=smoothstep(.16,1.58,arc).oneMinus().add(ring.mul(.68)).mul(flow.y).min(1);
   const pool=mix(water,vec3(.72,.96,.93),surf);
   // Positive vertical phase moves down the curtain, gathering into
   // turbulent white water at the foot of the falls.
   const sweep=x.add(sin(y.mul(.7).add(time.mul(1.8)).add(x.mul(1.5))).mul(.092));
   const stream=sin(sweep.mul(4.5).add(sin(x.mul(1.72)).mul(2.35))).mul(.5).add(.5);
   const line=sin(sweep.mul(12.4).add(x.cos().mul(4))).max(0).pow(5);
   const streak=sin(y.mul(1.9).add(time.mul(8.7)).add(sweep.mul(3.1))).max(0).pow(4).mul(stream);
   const veil=stream.mul(.44).add(line.mul(.28)).add(streak.mul(.34));
   const foot=smoothstep(.3,2.1,local.y.add(fleck.mul(.58))).oneMinus();
   const edge=smoothstep(.015,.42,flow.z.sub(local.x.abs())).oneMinus();
   const foam=foot.max(edge).max(veil);
   const curtain=mix(vec3(.025,.31,.43),vec3(.86,1,.98),foam);
   m.colorNode=mix(pool,curtain,falling);
   m.opacityNode=mix(.96,foam.mul(.23).add(.77),falling);
   m.normalNode=normal;
   // A low-cost broken sky reflection also runs on the two lighter profiles.
   const sky=mix(vec3(.045,.16,.19),vec3(.34,.55,.72),current.mul(.17).add(drift.mul(.16)).add(.52));
   const light=vec3(.83,.94,.98).mul(glint.mul(.78).add(surf.mul(.24))).add(sky.mul(fresnel));
   m.emissiveNode=mix(light,vec3(.18,.37,.44).mul(foam.add(.12)),falling);
  }else{
   const ripple=sin(x.mul(2.1).add(z.mul(1.6)).add(time.mul(1.4))).mul(sin(z.mul(3.2).sub(time.mul(1.8))));
   const foam=sin(x.mul(5).add(y.mul(1.5)).add(z.mul(2.5)).sub(time.mul(3))).max(0).pow(18).mul(.33);
   m.colorNode=mix(vec3(.014,.31,.52),vec3(.34,.8,.79),ripple.mul(.12).add(.1).add(foam));
   m.opacity=.9;
  }
  return m;
 },[time,storybook]);
 useFrame(({clock})=>{time.value=clock.elapsedTime;});useEffect(()=>()=>{geometry.dispose();material.dispose();},[geometry,material]);return <mesh geometry={geometry} material={material} receiveShadow/>;
}
