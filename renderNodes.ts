import {cameraPosition,distance,dot,floor,fract,max,positionWorld,screenCoordinate,smoothstep,step,vec2,vec3} from 'three/tsl';
import type {Node} from 'three/webgpu';

// An opaque dither lets obscuring leaves keep their lighting and depth ordering.
export function heroCoverage(hero:Node,active:Node){
 const center=vec3(hero);
 const axis=cameraPosition.sub(center);
 const t=dot(positionWorld.sub(center),axis).div(max(dot(axis,axis),.01));
 const gap=distance(positionWorld,center.add(axis.mul(t)));
 const corridor=smoothstep(1.05,2.02,gap).oneMinus().mul(smoothstep(.02,.14,t))
  .mul(smoothstep(.9,1.06,t).oneMinus()).mul(step(center.y.sub(1.5),positionWorld.y));
 const near=smoothstep(.85,2.32,distance(positionWorld,cameraPosition)).oneMinus();
 const coverage=max(corridor,near).mul(active).mul(.995).oneMinus();
 const threshold=fract(fract(dot(floor(screenCoordinate.xy),vec2(.06711056,.00583715))).mul(52.982));
 return step(threshold,coverage);
}
