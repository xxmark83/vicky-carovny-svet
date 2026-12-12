import {Vector3} from 'three';
import type {DirectionalLight} from 'three';
import type {Vec} from './map';

const yAxis=new Vector3(0,1,0);
// Lock a moving directional shadow to the light's texel grid. Translate
// light and target together so snapping cannot perturb the sun direction.
export function shadowRig(){
 const right=new Vector3(),up=new Vector3(),direction=new Vector3();
 return (light:DirectionalLight,center:Vec,height:number,sun:{sunX:number;sunY:number;sunZ:number},
  span:number,size:number)=>{
  const {shadow,target}=light,cam=shadow.camera;
  const texel=2*span/size;
  if(cam.right!==span||cam.far!==190){
   cam.left=cam.bottom=-span;cam.right=cam.top=span;
   cam.near=.35;cam.far=190;
   cam.updateProjectionMatrix();
  }
  direction.set(sun.sunX,sun.sunY,sun.sunZ+10);
  right.crossVectors(yAxis,direction).normalize();
  up.crossVectors(direction,right).normalize();
  target.position.set(center.x,height,center.z-10);
  for(const axis of [right,up]){
   const v=target.position.dot(axis);
   target.position.addScaledVector(axis,Math.round(v/texel)*texel-v);
  }
  light.position.copy(target.position).add(direction);
  target.updateMatrixWorld();
  // PCF kernel width in world units. Reduce acne without detaching feet.
  shadow.radius=Math.min(3.1,Math.max(1.05,.049/texel));
  shadow.normalBias=Math.min(.056,.013+texel*.45);
  shadow.bias=-.000085;
 };
}

// Coarse indirect occlusion painted into shared terrain vertex colours.
// No additional pass, textures, or per-frame neighbourhood search.
export function groundShade(trees:readonly (Vec&{kind:string;height:number})[],step:number){
 const shades=new Map<number,number>();
 const key=(x:number,z:number)=>z*2048+x;
 for(const t of trees){
  if(t.kind!=='tree')continue;
  const radius=Math.max(2.9,Math.min(5.2,t.height*.36));
  for(let z=Math.ceil((t.z-radius)/step)*step;z<=t.z+radius;z+=step)
   for(let x=Math.ceil((t.x-radius)/step)*step;x<=t.x+radius;x+=step){
    const u=((x-t.x)**2+(z-t.z)**2)/(radius*radius);
    if(u>=1)continue;
    const k=key(x,z),factor=1-.42*(1-u)**3;
    shades.set(k,Math.max(.49,(shades.get(k)??1)*factor));
   }
 }
 return (x:number,z:number)=>shades.get(key(x,z))??1;
}
