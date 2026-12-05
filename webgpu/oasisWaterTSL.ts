import {MeshBasicNodeMaterial} from 'three/webgpu';
import {atan,length,mix,sin,smoothstep,uniform,uv,vec3} from 'three/tsl';
import type {OasisWater} from '../oasisWater';

export function createOasisWaterTSL():OasisWater{
 const time=uniform(0),fill=uniform(0),light=uniform(1);
 const q=uv().mul(2).sub(1),r=length(q),angle=atan(q.y,q.x);
 const shore=sin(angle.mul(3).add(1)).mul(.07).add(sin(angle.mul(7)).mul(.04)).add(.86);
 const depth=smoothstep(0,shore,r).oneMinus();
 const base=mix(vec3(.56,.93,.86),vec3(.1,.55,.74),depth);
 const ripple=sin(r.mul(26).sub(time.mul(2.2)).add(sin(angle.mul(4).add(time.mul(.6))))).mul(.5).add(.5);
 const glints=smoothstep(.82,1,sin(q.x.mul(17).add(time.mul(1.3))).mul(sin(q.y.mul(19).sub(time.mul(1.1))))).mul(.35);
 const foam=smoothstep(shore.sub(.1),shore.sub(.02),r)
  .mul(sin(angle.mul(24).add(time.mul(1.5))).mul(.4).add(.6)).mul(.45);
 const wet=mix(base.add(ripple.mul(ripple).mul(.07)).add(glints),vec3(1),foam);
 const material=new MeshBasicNodeMaterial({transparent:true,depthWrite:false,fog:true});
 material.colorNode=mix(vec3(.72,.58,.38),wet.mul(light),fill);
 material.opacityNode=smoothstep(shore.sub(.05),shore,r).oneMinus().mul(fill.mul(.63).add(.3));
 return {material,update(t,f,l){
  time.value=t;
  fill.value=f;
  light.value=l;
 }};
}
