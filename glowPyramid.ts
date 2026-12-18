import {HalfFloatType,REVISION,Vector2} from 'three';
import type {TextureNode} from 'three/webgpu';
import type {ShaderNodeObject} from 'three/tsl';
import {rtt,smoothstep,uniform,uv,vec2,vec4} from 'three/tsl';

// Four persistent colour-only targets. Sampling the centre node directly
// keeps its producer in Three's dependency graph even when offset taps clone it.
export function glowPyramid(source:ShaderNodeObject<TextureNode>){
 const texel=uniform(new Vector2(1,1)),strength=uniform(.16);
 const diamond=(image:ShaderNodeObject<TextureNode>,span:number)=>{
  const tap=(x:number,y:number)=>image.sample(uv().add(texel.mul(vec2(x*span,y*span)))).rgb;
  return image.rgb.mul(4).add(tap(-1,1)).add(tap(1,-1)).add(tap(-1,-1)).add(tap(1,1)).mul(.125);
 };
 const make=(rgb:typeof source.rgb)=>{
  const node=rtt(vec4(rgb,1),1,1,{type:HalfFloatType});
  // Several levels also feed the compositor directly. Mark them dirty
  // once per displayed frame, never once for every consumer.
  node.autoUpdate=false;
  node.renderTarget!.depthBuffer=false;
  node.renderTarget!.texture.name='Magic glow';
  return node;
 };
 const peak=source.r.max(source.g).max(source.b);
 const bright=make(source.rgb.mul(smoothstep(1.05,1.86,peak)).min(7));
 const narrow=make(diamond(bright,2.1));
 const wide=make(diamond(narrow,4.6));
 const air=make(diamond(wide,9.5));
 const targets=[bright,narrow,wide,air];
 const rgb=narrow.rgb.mul(.34).add(wide.rgb.mul(.43)).add(air.rgb.mul(.54)).mul(strength);
 let w=0,h=0,bytes=0;
 function resize(width:number,height:number){
  for(const node of targets)node.textureNeedsUpdate=true;
  if(w===width&&h===height)return bytes;
  w=width;h=height;bytes=0;
  texel.value.set(1/Math.max(1,w),1/Math.max(1,h));
  for(const node of targets){
   width=Math.max(1,Math.ceil(width*.5));height=Math.max(1,Math.ceil(height*.5));
   node.setSize(width,height);
   bytes+=width*height*8;
  }
  return bytes;
 }
 function dispose(){
  for(const node of targets){
   node.renderTarget?.dispose();
   // r180 RTTNode owns a private filtering material without a dispose hook.
   if(REVISION==='180')(node as unknown as {_quadMesh?:{material:{dispose():void}}})._quadMesh?.material.dispose();
   node.dispose();
  }
 }
 return {rgb,strength,resize,dispose,texel};
}
