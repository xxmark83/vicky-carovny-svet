import type {WebGPURenderer} from 'three/webgpu';
import {gpuTimer} from './gpuTimer';
import type {Timings} from './gpuTimer';

type Pass={name:string;kind:string;width:number;height:number;draws:number;triangles:number;submissionMs:number};
function fresh(){
 return {passes:[] as Pass[],draws:0,materials:0,objects:0,empty:0,triangles:0,transparent:0,
  pipelines:0,renderEncoders:0,computeEncoders:0,compute:0,uploads:0,uploadBytes:0,textureWrites:0,buffers:0,bufferBytes:0,
  textures:0,pipelineBuilds:0,pipelineSubmitMs:0,particles:0,instanceSprites:0};
}
export type FrameCapture=ReturnType<typeof fresh>;

// Local, reversible r180 adapters. Do not patch browser or Three prototypes.
// Keep opaque internals confined to this opt-in module.
type Method=(...args:any[])=>any;
export function capture(renderer:WebGPURenderer,visit:(object:any,pass:string,cam:any,material:any,ro:any)=>void,onTiming?:(times:Timings)=>void){
 const backend=renderer.backend as any;
 const device=backend.device as GPUDevice|undefined;
 const undo:Array<()=>void>=[];
 let enabled=false,reading:Timings|null=null,tick=0,epoch=0,sampledEpoch=0;
 const timer=backend.trackTimestamp?undefined:gpuTimer(device,s=>{if(sampledEpoch===epoch)reading=s;onTiming?.(s);});
 let stats=fresh(),pass:Pass|undefined,camera:any,lastMat=-1;
 const objects=new Set<number>();
 function tap(target:any,key:string,wrap:(method:Method)=>Method){
  if(typeof target?.[key]!=='function')return;
  const old=target[key],own=Object.hasOwn(target,key);
  const wrapped=wrap(old.bind(target));
  try{target[key]=wrapped;}catch{return;}
  undo.push(()=>{if(target[key]===wrapped){if(own)target[key]=old;else delete target[key];}});
 }
 tap(renderer,'_renderScene',run=>(root,cam,...args)=>{
  if(!enabled)return run(root,cam,...args);
  const old=pass,oldCamera=camera;
  const rt=renderer.getRenderTarget();
  const kind=!root.isScene?'post':cam.isOrthographicCamera?'shadow':cam.layers.mask===1?'main':'reflection';
  const name=kind==='post'?(rt?.texture.name||root.material?.name||'output'):kind;
  const record={kind,name,width:rt?.width??renderer.domElement.width,height:rt?.height??renderer.domElement.height,
   draws:0,triangles:0,submissionMs:0};
  stats.passes.push(record);pass=record;camera=cam;lastMat=-1;
  const start=performance.now();
  try{return run(root,cam,...args);}
  finally{
   const elapsed=performance.now()-start;
   record.submissionMs+=elapsed;
   if(old)old.submissionMs-=elapsed;
   pass=old;camera=oldCamera;
  }
 });
 tap(backend,'draw',run=>(ro,...args)=>{
  if(enabled&&pass){
   const params=ro.getDrawParameters();
   if(params){
    const {object,material}=ro;
    pass.draws++;stats.draws++;
    if(pass.kind!=='post')objects.add(object.id);
    if(material.id!==lastMat){stats.materials++;lastMat=material.id;}
    const tris=object.isMesh||object.isSprite?params.vertexCount*params.instanceCount/3:0;
    stats.triangles+=tris;pass.triangles+=tris;
    if(material.transparent)stats.transparent++;
    if(pass.kind==='main'&&object.isSprite)stats.instanceSprites+=params.instanceCount;
    visit(object,pass.kind,camera,material,ro);
   }else stats.empty++;
  }
  return run(ro,...args);
 });
 tap(backend,'compute',run=>(...args)=>{if(enabled)stats.compute++;return run(...args);});
 tap(backend,'createRenderPipeline',run=>(...args)=>{
  if(!enabled)return run(...args);
  stats.pipelineBuilds++;
  const start=performance.now();
  try{return run(...args);}finally{stats.pipelineSubmitMs+=performance.now()-start;}
 });
 if(device){
  tap(device.queue,'writeBuffer',run=>(buffer,offset,data,start=0,size)=>{
   if(enabled){
    const unit=data.BYTES_PER_ELEMENT??1;
    stats.uploads++;stats.uploadBytes+=size===undefined?data.byteLength-start*unit:size*unit;
   }
   return run(buffer,offset,data,start,size);
  });
  for(const key of ['writeTexture','copyExternalImageToTexture'])tap(device.queue,key,run=>(...args)=>{
   if(enabled)stats.textureWrites++;return run(...args);
  });
  tap(device,'createBuffer',run=>(desc)=>{if(enabled){stats.buffers++;stats.bufferBytes+=Number(desc.size);}return run(desc);});
  tap(device,'createTexture',run=>(desc)=>{if(enabled)stats.textures++;return run(desc);});
  tap(device,'createCommandEncoder',make=>(...args)=>{
   const encoder=make(...args);
   if(!enabled)return encoder;
   for(const key of ['beginRenderPass','beginComputePass']){
    const begin=encoder[key].bind(encoder);
    try{
     encoder[key]=(descriptor:any={})=>{
      if(key==='beginComputePass')stats.computeEncoders++;else stats.renderEncoders++;
      const label=key==='beginComputePass'?'compute':pass?.name??'auxiliary';
      const timestampWrites=timer?.writes(label,!!descriptor.timestampWrites);
      const current=begin(timestampWrites?{...descriptor,timestampWrites}:descriptor);
      let previous:unknown;
      const bind=current.setPipeline.bind(current);
      try{current.setPipeline=(pipeline:unknown)=>{
       if(pipeline!==previous)stats.pipelines++;
       previous=pipeline;return bind(pipeline);
      };}catch{/* Non-extensible encoder. */}
      return current;
     };
    }catch{/* Non-extensible encoder. */}
   }
   return encoder;
  });
 }
 return {
  resetTiming(){reading=null;epoch++;tick=0;},
  start(){
   stats=fresh();objects.clear();enabled=true;
   if(tick++%20===0&&timer?.begin())sampledEpoch=epoch;
  },
  stop(){
   enabled=false;timer?.end();stats.objects=objects.size;
   return {stats,timing:reading as Timings|null,native:!!device};
  },
  dispose(){enabled=false;for(const restore of undo.reverse())restore();timer?.dispose();}
 };
}
