import {Vector4} from 'three';
import {float,positionWorld,sin,smoothstep,uniform,vec2} from 'three/tsl';
import type {Node} from 'three/webgpu';
import type {Game} from './game';
import {familyAt} from './featherTrail';

// Both passes use the same metre-scale wave field. No additional render target.
export function pondWake(time:Node){
 const points=uniform(new Vector4()),swimming=uniform(0),landing=uniform(-4);
 const wave=(origin:Node,rate:number)=>{
  const radius=positionWorld.xz.sub(vec2(origin)).length();
  const attenuation=smoothstep(.22,.41,radius).mul(smoothstep(.46,2.1,radius).oneMinus());
  return sin(radius.mul(rate).sub(float(time).mul(4.21))).mul(attenuation);
 };
 const d=positionWorld.xz.sub(vec2(21.89,-41.94)).length();
 const splash=smoothstep(.018,.115,d.sub(landing.mul(1.38)).abs()).oneMinus()
  .mul(smoothstep(.4,1.58,landing).oneMinus()).mul(smoothstep(0,.15,landing));
 const value=wave(points.xy,12).add(wave(points.zw,15).mul(swimming)).add(splash.mul(1.6));
 return {value,update(g:Game){
  const age=g.trail.shot?g.elapsed-g.trail.shot.at:Infinity;
  const pose=familyAt(g.elapsed,g.trail.step,age);
  points.value.set(pose.mother.x,pose.mother.z,pose.child.x,pose.child.z);
  swimming.value=pose.push;
  landing.value=age>2.7?-4:age-.98;
 }};
}
