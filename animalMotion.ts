import {Vector4} from 'three';
import {MeshStandardNodeMaterial} from 'three/webgpu';
import {abs,attribute,cos,mix,positionLocal,select,sign,sin,uniform,vec3} from 'three/tsl';

// Nearby animals keep their articulated gait in the shared instanced draw.
const heads=[[1.05,.3,1.2,.42],[1.24,-1,1.25,0],[1.2,-1,1.22,0],[.86,.18,.95,.3],[.85,.28,.95,.36],[.86,.05,.95,.18],[.94,.26,1.02,.38]];
export function animalMaterial(kind:number,instanced:boolean){
 const pose=uniform(new Vector4(0,1,0,0));
 const material=new MeshStandardNodeMaterial({vertexColors:true,roughness:.78});
 const center=attribute('cubeCenter','vec3'),ap=instanced?attribute('animalPose','vec4'):pose;
 const [height,front,headY,headZ]=heads[kind];
 const isHead=center.y.greaterThan(height).and(center.z.greaterThan(front));
 const isLeg=center.y.lessThan(kind===1||kind===2?.4:.56).and(abs(center.x).greaterThan(.12));
 const stride=sin(ap.x.add(sign(center.x).mul(1.57)).add(sign(center.z).mul(1.57)));
 const pivot=vec3(0,headY,headZ);
 const pitch=ap.z.mul(kind===0?.58:kind===3?.24:.1).add(ap.w.mul(.16));
 const yaw=sin(ap.x.mul(.24)).mul(.1).mul(ap.z.oneMinus());
 const offset=positionLocal.sub(pivot);
 const pitchedY=offset.y.mul(cos(pitch)).sub(offset.z.mul(sin(pitch)));
 const pitchedZ=offset.y.mul(sin(pitch)).add(offset.z.mul(cos(pitch)));
 const rotated=vec3(offset.x.mul(cos(yaw)).add(pitchedZ.mul(sin(yaw))),pitchedY,pitchedZ.mul(cos(yaw)).sub(offset.x.mul(sin(yaw))));
 let animated=select(isHead,mix(positionLocal,pivot.add(rotated),ap.y),positionLocal)
  .add(select(isLeg,vec3(0,stride.max(0).mul(.065),stride.mul(.09)),vec3(0)));
 if(kind===1){
  const arm=abs(center.x).greaterThan(.46).and(center.y.greaterThan(.5)).and(center.y.lessThan(1.16));
  animated=animated.add(select(arm,vec3(0,.28,.32).mul(ap.y.mul(ap.z)),vec3(0)));
 }
 if(kind===5){
  const ears=select(center.y.greaterThan(1.48),sin(ap.x.mul(.65).add(sign(center.x))).mul(.07),0);
  const feet=select(center.y.lessThan(.4),sin(ap.x).mul(.09),0);
  animated=animated.add(vec3(0,0,ears.add(feet).mul(ap.y)));
 }
 if(kind===0||kind===6){
  const tail=select(center.z.lessThan(-.66),sin(ap.x.mul(.7)).mul(ap.y).mul(.12),0);
  animated=animated.add(vec3(tail,0,0));
 }
 material.positionNode=animated.add(vec3(ap.y.mul(ap.w).mul(sin(center.y.mul(3))).mul(.045),0,0));
 return {material,pose};
}
export function animalBodyMotion(kind:number,gait:number,windup:number,hit:number,happy:number,air:boolean){return {hop:happy>0?Math.abs(Math.sin((5-happy)*7))*.34:air?Math.sin(gait*.3)*.1:kind===5?Math.max(0,Math.sin(gait))*.28:Math.abs(Math.sin(gait))*(kind===1?.035:.055),lean:kind===0?windup*.1:kind===5?-windup*.14:0,roll:kind===1?Math.sin(gait)*.045:kind===3?Math.sin(gait*.7)*.035:hit*Math.sin(hit*45)*.25};}
