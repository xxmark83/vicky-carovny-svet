import {REVISION} from 'three';
import type {NodeMaterial,TextureNode,UniformNode} from 'three/webgpu';
import type {Vector2} from 'three';
import type {ShaderNodeObject} from 'three/tsl';
import {Fn,uv,vec4} from 'three/tsl';
import type {bloom} from 'three/addons/tsl/display/BloomNode.js';

// Three r180's first blur has sigma 2 and eleven taps. Split the centre
// equally between the left and right halves. A linear sample between two
// neighbours reproduces their weighted sum when the texel grids match.
export function firstBlurPairs(){
 const gaussian=(i:number)=>.39894*Math.exp(-.125*i*i)/2;
 return [0,2,4].map(i=>{
  const a=gaussian(i)*(i===0?.5:1),b=gaussian(i+1);
  return {offset:i+b/(a+b),weight:a+b};
 });
}

type Filter=NodeMaterial&{
 colorTexture:ShaderNodeObject<TextureNode>;
 direction:ShaderNodeObject<UniformNode<Vector2>>;
 invSize:ShaderNodeObject<UniformNode<Vector2>>;
};
type Builder={getSharedContext:()=>Record<string,unknown>};
type Bloom180={_getSeparableBlurMaterial:(builder:Builder,radius:number)=>Filter};

// Scope the override to this disposable node. All render targets, resizing,
// uniforms, pass ownership and disposal stay with Three. Lower mips downsample
// horizontally, so the adjacent taps there aren't neighbouring source texels.
export function pairFirstBlur(halo:ReturnType<typeof bloom>){
 const node=halo as unknown as Bloom180;
 const create=node._getSeparableBlurMaterial;
 if(REVISION!=='180'||typeof create!=='function')return;
 node._getSeparableBlurMaterial=function(builder,radius){
  const material=create.call(this,builder,radius);
  if(radius!==6)return material;
  const {colorTexture,direction,invSize}=material;
  material.fragmentNode=Fn(()=>{
   const center=uv(),step=direction.mul(invSize);
   const taps=firstBlurPairs().map(({offset,weight})=>{
    const d=step.mul(offset);
    return colorTexture.sample(center.add(d)).rgb.add(colorTexture.sample(center.sub(d)).rgb).mul(weight);
   });
   return vec4(taps[0].add(taps[1]).add(taps[2]),1);
  })().context(builder.getSharedContext());
  material.name='Bloom_paired_first';
  return material;
 };
}
