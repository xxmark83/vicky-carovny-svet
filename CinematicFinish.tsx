import {glowPyramid} from './glowPyramid';
import {installUniformWrites} from './uniformWrites';
import type {Engine} from './engineMode';
import {lightStage} from './loading';
import {renderSceneOnce,pausedFrame} from './renderWork';
import type {Profile} from './graphics';
import {volumeLight} from './VolumeLight';
import {sampleCount} from './mist';
import {useEffect,useMemo,useRef} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {valleyAir,valleyRay} from './forestAir';
import {weatherForWorld} from './weather';
import {Color,MathUtils,REVISION,Vector4} from 'three';
import {PostProcessing} from 'three/webgpu';
import type {WebGPURenderer} from 'three/webgpu';
import {bloom} from 'three/addons/tsl/display/BloomNode.js';
import {dot,mix,pass,perspectiveDepthToViewZ,screenUV,smoothstep,uniform,vec2,vec3,vec4} from 'three/tsl';
import type {Game} from './game';

// r180 BloomNode.dispose releases the eleven targets but leaves its own
// filter materials registered. They are private to this chain, never shared.
function disposeBloom(halo:ReturnType<typeof bloom>){
 halo.dispose();
 if(REVISION!=='180')return;
 type Owned={dispose():void};
 const node=halo as unknown as {_highPassFilterMaterial?:Owned;_compositeMaterial?:Owned;_separableBlurMaterials?:Owned[]};
 node._highPassFilterMaterial?.dispose();
 node._compositeMaterial?.dispose();
 node._separableBlurMaterials?.forEach(material=>material.dispose());
}

// r180 calls its render pipeline PostProcessing. Reuse the scene depth texture for aerial perspective.
export function CinematicFinish({game,engine,profile,strength,detailedCast,onReady}:{engine:Engine;detailedCast:boolean;game:Game;profile:Profile;strength:number;onReady:(backend:string)=>void}){
 const {gl,scene,camera}=useThree();
 const renderer=gl as unknown as WebGPURenderer;
 const optimized=engine!=='original';
 useEffect(()=>optimized?installUniformWrites(renderer):undefined,[renderer,optimized]);
 const enabled=strength>0;
 const native=renderer.domElement.dataset.renderer==='WebGPU';
 const steps=game.desert&&native?(profile==='ultra'?5:profile==='cinematic'?8:0):sampleCount(profile,native,!game.desert&&!game.inCave);
 const ready=useRef<Game|null>(null);
 const reuseFrame=useMemo(pausedFrame,[]);
 const view=useMemo(()=>({game,profile,strength,detailedCast,engine}),[game,profile,strength,detailedCast,engine]);
 const warming=useRef<'cold'|'busy'|'ready'>('cold');
 const chain=useMemo(()=>{
  if(!enabled)return null;
  const scenePass=pass(scene,camera);
  const sceneColor=scenePass.getTextureNode('output');
  const depth=scenePass.getViewZNode().negate();
  const pyramid=optimized?glowPyramid(sceneColor):null;
  const legacy=pyramid?null:bloom(sceneColor,.16,.48,1.18);
  const halo=pyramid??legacy!;
  const air=uniform(new Color()),density=uniform(0);
  const haze=depth.mul(density).negate().exp().oneMinus().mul(.37)
   .mul(smoothstep(3,18,depth)).mul(smoothstep(420,670,depth).oneMinus());
  const mist=steps?volumeLight(steps):null;
  // Pair opposing taps to remove the slope of a flat receiver. Nearby
  // discontinuities darken creases, distant silhouettes get no outline.
  let surface=sceneColor.rgb;
  if(pyramid&&profile!=='balanced'){
   // Resolve high contrast foliage and silhouette steps in this same pass.
   // Preserve the texture in flat areas and leave the DOM HUD pixel sharp.
   const tap=(x:number,y:number)=>sceneColor.sample(screenUV.add(pyramid.texel.mul(vec2(x,y)))).rgb;
   const h=tap(-1,0).add(tap(1,0)).mul(.5),v=tap(0,-1).add(tap(0,1)).mul(.5);
   const contrast=(a:typeof surface)=>dot(surface.sub(a).abs(),vec3(.21,.72,.07));
   const u=contrast(h),w=contrast(v);
   const fringe=mix(h,v,smoothstep(-.072,.072,u.sub(w)));
   surface=mix(surface,fringe,smoothstep(.045,.26,u.max(w)).mul(.42));
  }
  if(native&&(profile==='ultra'||profile==='cinematic')){
   const z=scenePass.getTextureNode('depth');
   const near=uniform(.1),far=uniform(1050);
   near.onRenderUpdate(()=>('near' in camera?Number(camera.near):.1));
   far.onRenderUpdate(()=>('far' in camera?Number(camera.far):1050));
   const aspect=uniform(1);
   aspect.onRenderUpdate(()=>camera.projectionMatrix.elements[0]/camera.projectionMatrix.elements[5]);
   const radius=depth.max(2).reciprocal().mul(.058).clamp(.0016,.016);
   const delta=(x:number,y:number)=>{
    const at=screenUV.add(vec2(aspect.mul(x),y).mul(radius));
    const gap=depth.add(perspectiveDepthToViewZ(z.sample(at).r,near,far));
    return gap.mul(smoothstep(.15,.55,gap.abs()).oneMinus());
   };
   const occlusion=(x:number,y:number)=>smoothstep(.012,.153,delta(x,y).add(delta(-x,-y)));
   const crease=occlusion(1,0).add(occlusion(0,1))
    .add(occlusion(.37,.37)).add(occlusion(.37,-.37))
    .mul(smoothstep(8,27,depth).oneMinus());
   surface=surface.mul(vec3(1).sub(vec3(.096,.081,.064).mul(crease)));
  }
  // Let nearby foliage hold its colour. Stage the second row of trunks
  // against cooler air without washing out the hero or the sky.
  const separation=smoothstep(9,43,depth).mul(smoothstep(65,150,depth).oneMinus());
  // A low layer between the trunks for profiles without ray marching.
  // Read the same depth once. Leave the nearby cast and skyline clear.
  const layer=!mist&&!game.desert?uniform(new Vector4()):null;
  const weight=haze.add(separation.mul(density.min(.009)).mul(8));
  let fog=weight;
  if(layer){
   const height=dot(layer.xyz,vec3(screenUV,1)).mul(depth).add(layer.w);
   const skirt=smoothstep(.4,6,height).oneMinus().mul(smoothstep(-9,-2,height));
   fog=weight.add(skirt.mul(separation).mul(density).mul(14));
  }
  const base=mix(surface,air,fog);
  const color=(mist?mist.composite(base,depth):base).add(halo.rgb);
  const luma=dot(color,vec3(.2126,.7152,.0722));
  const edge=screenUV.sub(.5);
  const vignette=smoothstep(.12,.95,dot(edge,edge).mul(2)).mul(.225).oneMinus();
  const shadows=smoothstep(.035,.46,luma).oneMinus();
  const shaded=color.mul(vec3(1).sub(vec3(.066,.042,.006).mul(shadows)));
  // Retain the cool canopy shadows while giving sunlit stone and foliage
  // a gentle warm shoulder. This uses the existing final colour pass.
  const light=smoothstep(.22,.96,luma);
  const graded=mix(vec3(luma),shaded,1.095).mul(vec3(1.012,1.003,.994))
   .mul(vec3(1).add(vec3(.045,.018,-.015).mul(light))).max(0).mul(vignette)
   .add(vec3(.005,.007,.015).mul(shadows));
  const output=new PostProcessing(renderer,vec4(graded,sceneColor.a));
  return {scenePass,halo,pyramid,legacy,output,air,density,mist,layer};
 },[renderer,scene,camera,enabled,steps,native,profile,optimized,game.desert]);
 useEffect(()=>()=>{chain?.mist?.dispose();chain?.output.dispose();chain?.pyramid?.dispose();if(chain?.legacy)disposeBloom(chain.legacy);chain?.scenePass.dispose();},[chain]);
 useEffect(()=>{
  const autoReset=renderer.info.autoReset;
  renderer.info.autoReset=false;
  return ()=>{renderer.info.autoReset=autoReset;};
 },[renderer]);
 useFrame((_,dt)=>{
  if(document.hidden)return;
  const data=renderer.domElement.dataset;
  if(warming.current==='cold'){
   lightStage();
   warming.current=data.renderer==='WebGPU'?'busy':'ready';
   if(warming.current==='busy'){
    const start=performance.now();
    camera.updateMatrixWorld();
    scene.updateMatrixWorld();
    const target=renderer.getRenderTarget();
    const prewarm=chain?chain.scenePass.compileAsync(renderer):renderer.compileAsync(scene,camera);
    void prewarm.catch(error=>{
     renderer.setRenderTarget(target);
     console.warn('Scene warmup failed',error);
    }).finally(()=>{
     data.compileMs=String(Math.round(performance.now()-start));
     warming.current='ready';
    });
   }
  }
  if(warming.current==='busy')return;
  // Continue polling inputs, including the gamepad resume button.
  const canvas=renderer.domElement;
  // The dialog covers the menu. Draw once after a quality change or resize.
  const covered=game.mode==='menu'&&document.querySelector('dialog[open]')!==null;
  if(reuseFrame(covered||game.mode==='paused'||game.inDialog,view,canvas.width,canvas.height))return;
  renderer.info.reset();
  if(chain){
   chain.mist?.update(game,camera,dt);
   if(game.inCave||game.desert)chain.air.value.set(game.inCave?'#6c8ccc':'#ffe1bc');
   else{
    const weather=weatherForWorld(game);
    valleyAir(chain.air.value,weather.daylight,weather.overcast);
   }
   if(chain.layer){
    // Keep the pipeline on cave transitions and put the ray above the fog.
    if(game.inCave||game.flying)chain.layer.value.set(0,0,0,10);
    else valleyRay(camera,game.standing(game.player),chain.layer.value);
   }
   chain.density.value=MathUtils.damp(chain.density.value,game.inCave?.035:game.flying?.001:game.desert?.005:chain.mist?.004:.009,4,dt);
   chain.halo.strength.value=strength;
   const bytes=chain.pyramid?.resize(canvas.width,canvas.height)??0;
   if(bytes!==Number(data.glowBytes))data.glowBytes=String(bytes);
  }
  if(!chain&&data.glowBytes)data.glowBytes='0';
  renderSceneOnce(scene,()=>{
   if(chain)chain.output.render();
   else renderer.render(scene,camera);
  });
  // A new game on the same canvas needs its own first visible frame too.
  if(ready.current!==game){
   if(!ready.current)data.firstFrameMs=String(Math.round(performance.now()));
   ready.current=game;
   onReady(data.renderer??'');
  }
 },1);
 return null;
}
