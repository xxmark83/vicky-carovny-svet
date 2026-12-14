import {MathUtils} from 'three';
import type {Camera,Color,Vector4} from 'three';

// Pack the world-space height of a view ray one unit down the camera axis.
// Height at depth d = eye height + d * dot(ray.xyz, vec3(uv, 1)).
export function valleyRay(camera:Camera,floor:number,ray:Vector4){
 const basis=camera.matrixWorld.elements,projection=camera.projectionMatrixInverse.elements;
 const x=basis[1]*projection[0],y=basis[5]*projection[5];
 return ray.set(2*x,-2*y,y-x-basis[9],basis[13]-floor);
}

// Linear light. Moonlit air should not carry a white midday veil. Warm the
// horizon around twilight, and desaturate it in the rain.
export function valleyAir(tint:Color,day:number,cloud:number){
 const light=MathUtils.smoothstep(day,0,.84);
 const gold=(1-MathUtils.smoothstep(Math.abs(day-.41),0,.23))*(1-cloud);
 return tint.setRGB(.096+.248*light+.21*gold+.022*cloud,
  .156+.436*light+.06*gold-.092*cloud*light,.31+.46*light-.14*gold-.15*cloud*light);
}
