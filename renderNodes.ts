import {cameraPosition,dot,float,max,positionWorld,smoothstep,step,vec3} from 'three/tsl';
import type {Node} from 'three/webgpu';

// Clear the space between the camera and the subject. Keep depth testing
// and real shadows. No screen-space noise remains in the revealed region.
export function heroCoverage(hero:Node,active:Node){
 const center=vec3(hero),axis=cameraPosition.sub(center),delta=positionWorld.sub(center);
 const t=dot(delta,axis).div(max(dot(axis,axis),.01));
 const offset=delta.sub(axis.mul(t));
 // Widen the corridor at the lens, leaving the feet and the far side intact.
 const radius=smoothstep(.04,.83,t).mul(1.48).add(1.38).add(max(float(active).sub(1),0).mul(3.9));
 const inside=step(dot(offset,offset),radius.mul(radius))
  .mul(step(.034,t)).mul(step(t,1.05)).mul(step(center.y.sub(1.45),positionWorld.y));
 const lens=positionWorld.sub(cameraPosition);
 return max(inside,step(dot(lens,lens),4.84)).mul(float(active).min(1)).oneMinus();
}
