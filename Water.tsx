import {MeshStandardNodeMaterial} from 'three/webgpu';
import {attribute,cos,dot,mix,normalView,normalize,positionViewDirection,positionWorld,sin,smoothstep,uniform,vec3} from 'three/tsl';
import {useEffect,useMemo} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
export type WaterPatch={p:[number,number,number];w:number;h:number;fall?:boolean};
// One animated material and one merged mesh per body of water, including its cascades.
export function Water({patches,storybook=false}:{patches:WaterPatch[];storybook?:boolean}){
 const time=useMemo(()=>uniform(0),[]),geometry=useMemo(()=>{const pos:number[]=[],uv:number[]=[],flow:number[]=[];for(const a of patches){const [x,y,z]=a.p,verts=a.fall?[[x-a.w/2,y-a.h/2,z],[x+a.w/2,y-a.h/2,z],[x+a.w/2,y+a.h/2,z],[x-a.w/2,y+a.h/2,z]]:[[x-a.w/2,y,z-a.h/2],[x-a.w/2,y,z+a.h/2],[x+a.w/2,y,z+a.h/2],[x+a.w/2,y,z-a.h/2]];for(const i of [0,1,2,0,2,3]){pos.push(...verts[i]);flow.push(a.fall?1:0,a.fall?a.p[1]-a.h/2:a.p[1],a.h);uv.push(i===2||i===3?a.w:0,i===1||i===2?a.h:0);}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('waterFlow',new THREE.Float32BufferAttribute(flow,3));g.computeVertexNormals();return g;},[patches]);
 const material=useMemo(()=>{
  const m=new MeshStandardNodeMaterial({metalness:storybook?.12:.22,roughness:storybook?.19:.25,transparent:true,side:THREE.DoubleSide,depthWrite:false});
  const {x,y,z}=positionWorld;
  if(storybook){
   const flow=attribute('waterFlow','vec3'),falling=flow.x;
   const sx=sin(x.mul(2.7).add(z.mul(1.8)).add(time.mul(1.1)));
   const sz=z.mul(3.9).sub(time.mul(1.7));
   const ribbons=sin(x.mul(7).add(sin(y.mul(.5).add(time.mul(2))))).mul(.5).add(.5).pow(6);
   const streak=sin(y.mul(2.6).add(x.mul(.7)).sub(time.mul(7))).mul(.5).add(.5).pow(12).mul(ribbons);
   const impact=smoothstep(0,1.4,y.sub(flow.y)).oneMinus().mul(falling);
   const pool=mix(vec3(.045,.32,.34),vec3(.15,.58,.55),sx.mul(sin(sz)).mul(.5).add(.5));
   const curtain=mix(vec3(.28,.66,.68),vec3(.81,.95,.91),ribbons.mul(.68).add(streak.mul(.25)).add(impact.mul(.5)));
   m.colorNode=mix(pool,curtain,falling);
   m.opacityNode=mix(.93,ribbons.mul(.2).add(.78),falling);
   const normal=normalize(normalView.add(vec3(sx.mul(.1),cos(sz).mul(.08),0).mul(falling.oneMinus())));
   m.normalNode=normal;
   const sparkle=sin(x.mul(12).add(time)).mul(cos(z.mul(16).sub(time.mul(1.8)))).max(0).pow(36);
   const fresnel=dot(normal,positionViewDirection).max(0).oneMinus().pow(3);
   m.emissiveNode=vec3(.5,.44,.25).mul(sparkle).add(vec3(.12,.24,.28).mul(fresnel)).mul(falling.oneMinus());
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
