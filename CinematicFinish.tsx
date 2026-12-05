import {useEffect,useMemo} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {PostProcessing} from 'three/webgpu';
import type {WebGPURenderer} from 'three/webgpu';
import {bloom} from 'three/addons/tsl/display/BloomNode.js';
import {dot,mix,pass,screenUV,smoothstep,vec3,vec4} from 'three/tsl';

// The same grading and bloom run on both backends of WebGPURenderer.
export function CinematicFinish({enabled}:{enabled:boolean}){
 const {gl,scene,camera}=useThree();
 const renderer=gl as unknown as WebGPURenderer;
 const chain=useMemo(()=>{
  const scenePass=pass(scene,camera);
  const sceneColor=scenePass.getTextureNode('output');
  const halo=bloom(sceneColor,.22,.65,1.08);
  const color=sceneColor.rgb.add(halo.rgb);
  const luma=dot(color,vec3(.2126,.7152,.0722));
  const edge=screenUV.sub(.5);
  const vignette=smoothstep(.18,.75,dot(edge,edge).mul(2)).mul(.26).oneMinus();
  const graded=mix(vec3(luma),color,1.14).max(0).mul(vec3(1.035,1,.955)).mul(vignette);
  const output=new PostProcessing(renderer,vec4(graded,sceneColor.a));
  return {scenePass,halo,output};
 },[renderer,scene,camera]);
 useEffect(()=>()=>{chain.output.dispose();chain.halo.dispose();chain.scenePass.dispose();},[chain]);
 useEffect(()=>{
  const autoReset=renderer.info.autoReset;
  renderer.info.autoReset=false;
  return ()=>{renderer.info.autoReset=autoReset;};
 },[renderer]);
 useFrame(()=>{
  renderer.info.reset();
  if(enabled)chain.output.render();
  else renderer.render(scene,camera);
 },1);
 return null;
}
