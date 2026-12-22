import {riverTile} from '../riverLight';
import {MeshBasicNodeMaterial} from 'three/webgpu';
import {atan,length,mix,sin,smoothstep,texture,uniform,uv,vec2,vec3} from 'three/tsl';
import type {OasisWater} from '../oasisWater';

export function createOasisWaterTSL():OasisWater{
 const time=uniform(0),fill=uniform(0),light=uniform(1);
 const q=uv().mul(2).sub(1),r=length(q),angle=atan(q.y,q.x);
 const shore=sin(angle.mul(3).add(1)).mul(.07).add(sin(angle.mul(7)).mul(.04)).add(.86);
 const depth=smoothstep(0,shore,r).oneMinus();
 const tile=riverTile(),lattice=texture(tile);
 const drift=vec2(time.mul(.022),time.mul(-.017));
 const band=lattice.sample(q.mul(.84).add(drift)).r;
 const caustic=lattice.sample(q.mul(1.16).sub(drift).add(band.mul(.041))).r;
 const base=mix(vec3(.39,.84,.64),vec3(.006,.135,.226),depth)
  .add(vec3(.28,.62,.49).mul(band.mul(.32).add(caustic.mul(.53))));
 const ripple=sin(r.mul(26).sub(time.mul(2.2)).add(sin(angle.mul(4).add(time.mul(.6))))).mul(.5).add(.5);
 const glints=smoothstep(.82,1,sin(q.x.mul(17).add(time.mul(1.3))).mul(sin(q.y.mul(19).sub(time.mul(1.1))))).mul(.35);
 const foam=smoothstep(shore.sub(.1),shore.sub(.02),r)
  .mul(sin(angle.mul(24).add(time.mul(1.5))).mul(.4).add(.6)).mul(.45);
 const reflecting=smoothstep(.57,.98,depth).mul(ripple).mul(.19);
 // Sun path reflected across the oasis, broken up by the same ripples.
 const path=smoothstep(.05,.4,q.x.add(q.y.mul(.32)).add(band.mul(.12)).abs()).oneMinus();
 const mirror=mix(base,vec3(.39,.8,1),reflecting)
  .add(vec3(1.44,.88,.36).mul(path.mul(glints.add(caustic.mul(ripple).mul(.52)))));
 const wet=mix(mirror.add(ripple.mul(ripple).mul(.056)).add(vec3(1.6,1.35,.9).mul(glints)),
  vec3(1),foam.mul(caustic.add(.82)));
 const material=new MeshBasicNodeMaterial({transparent:true,depthWrite:false,fog:true});
 material.addEventListener('dispose',()=>tile.dispose());
 material.colorNode=mix(vec3(.72,.58,.38),wet.mul(light),fill);
 material.opacityNode=smoothstep(shore.sub(.05),shore,r).oneMinus().mul(fill.mul(.63).add(.3));
 return {material,update(t,f,l){
  time.value=t;
  fill.value=f;
  light.value=l;
 }};
}
