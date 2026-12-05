import {ShaderMaterial,UniformsLib,UniformsUtils} from 'three';
import type {Material} from 'three';

export type OasisWater={
 material:Material;
 update:(time:number,fill:number,light:number)=>void;
};

const WATER_VERTEX=`varying vec2 vUv;
#include <fog_pars_vertex>
void main(){vUv=uv;vec4 mvPosition=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`;
// A pond with a wavy shore, rings that travel outward, foam at the edge and glints of sky. Dry, it is a patch of damp sand.
const WATER_FRAGMENT=`uniform float time;uniform float fill;uniform float light;varying vec2 vUv;
#include <common>
#include <fog_pars_fragment>
void main(){vec2 q=vUv*2.0-1.0;float r=length(q),a=atan(q.y,q.x),shore=0.86+0.07*sin(a*3.0+1.0)+0.04*sin(a*7.0);
float depth=1.0-smoothstep(0.0,shore,r);vec3 c=mix(vec3(0.56,0.93,0.86),vec3(0.1,0.55,0.74),depth);
float ring=sin(r*26.0-time*2.2+sin(a*4.0+time*0.6))*0.5+0.5;c+=ring*ring*0.07;
c+=smoothstep(0.82,1.0,sin(q.x*17.0+time*1.3)*sin(q.y*19.0-time*1.1))*0.35;
c=mix(c,vec3(1.0),smoothstep(shore-0.1,shore-0.02,r)*(0.6+0.4*sin(a*24.0+time*1.5))*0.45);
c=mix(vec3(0.72,0.58,0.38),c*light,fill);gl_FragColor=vec4(c,(1.0-smoothstep(shore-0.05,shore,r))*mix(0.3,0.93,fill));
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`;

export function createOasisWater():OasisWater{
 const uniforms=UniformsUtils.merge([UniformsLib.fog,{time:{value:0},fill:{value:0},light:{value:1}}]);
 const material=new ShaderMaterial({transparent:true,depthWrite:false,fog:true,uniforms,vertexShader:WATER_VERTEX,fragmentShader:WATER_FRAGMENT});
 return {material,update(time,fill,light){
  uniforms.time.value=time;
  uniforms.fill.value=fill;
  uniforms.light.value=light;
 }};
}
