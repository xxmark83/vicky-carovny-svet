// Compiled only into qa/playtest.html (VICKY_LAB=1). Draw calls are counted
// at the backend, after pass selection, material overrides and frustum checks.
import {capture} from '../profileCapture';
import {addEffect,addAfterEffect} from '@react-three/fiber';
import {Clock,Object3D} from 'three';
import {WebGPURenderer} from 'three/webgpu';
import type {Game} from '../game';

export function trackFrames(){
 const lab=window as any;
 // Fixed animation clock and seed in this disposable lab tab only. Real
 // frame intervals below still come from requestAnimationFrame.
 let seed=339;
 const random=()=>((seed=seed*16807%2147483647)/2147483647);
 // Never reset the generator used by Three.MathUtils.generateUUID.
 // Scope seeding to synchronous gameplay, outside node/material creation.
 Clock.prototype.getDelta=function(){
  // Neither shader compilation nor the CDP round trip may advance the camera.
  const dt=!current?0:current.index<current.warm?1/10:current.name==='stride'?1/20:1/60;
  this.elapsedTime=current?current.t+current.index/60:0;
  return dt;
 };
 const proto=WebGPURenderer.prototype as any;
 const init=proto.init;
 let renderer:any,frame:any,detail:any,pass:any,start=0,last=0;
 const queue:any[]=[];
 const results:any[]=[];
 let probe:ReturnType<typeof capture>|undefined;
 let pending:any=null;
 let current:any;
 function prepare(target:any){
  renderer=target;
  const backend=renderer.backend;
  // Actual queue writes in the disposable tab. TypedArray offsets/counts
  // are in elements. DataView and ArrayBuffer sizes are in bytes.
  const queue=backend.device?.queue;
  if(queue){
   const write=queue.writeBuffer;
   queue.writeBuffer=function(buffer:any,offset:number,data:any,from=0,count?:number){
    if(frame){
     const unit=data.BYTES_PER_ELEMENT??1;
     const bytes=count===undefined?data.byteLength-from*unit:count*unit;
     frame.uploads++;frame.bytes+=bytes;
     if(detail&&bytes>=2048)detail.large.push([bytes,buffer.size,buffer.label]);
    }
    return write.apply(this,arguments);
   };
   for(const method of ['writeTexture','copyExternalImageToTexture']){
    const send=queue[method];
    queue[method]=function(...args:any[]){if(frame)frame.textureWrites++;return send.apply(this,args);};
   }
  }
  // Count first-use compilations and resource churn for all measured frames.
  // Read only CPU descriptors. Never synchronize the GPU in the frame loop.
  for(const name of ['createRenderPipeline','createProgram','createBindings','createAttribute','createTexture']){
   const invoke=backend[name];if(!invoke)continue;
   backend[name]=function(...args:any[]){
    if(frame){
     frame[name]=(frame[name]??0)+1;
     if(name==='createRenderPipeline'){
      const ro=args[0];
      (frame.newMaterials??=[]).push([ro.material?.type,ro.geometry?.name||ro.geometry?.type,ro.object?.name,ro.material?.id]);
     }
    }
    return invoke.apply(this,args);
   };
  }
  const scene=renderer._renderScene;
  renderer._renderScene=function(root:any,camera:any,...rest:any[]){
   const previous=pass;
   if(current&&root.isScene&&camera.isPerspectiveCamera&&camera.layers.mask===1){
    current.camera=[...camera.matrixWorld.elements,...camera.projectionMatrix.elements];
   }
   if(detail){
    const rt=renderer.getRenderTarget();
    const kind=!root.isScene?'post':camera.isOrthographicCamera?'shadow':
     camera.layers.mask===1?'main':'reflection';
    pass={kind,camera:camera.id,layers:camera.layers.mask,width:rt?.width??renderer.domElement.width,
     height:rt?.height??renderer.domElement.height,draws:0,triangles:0,empty:0,repeated:0,
     sameTransform:0,twoSided:0,unique:new Set(),seen:new Set(),sides:new Set(),buckets:{}};
    detail.passes.push(pass);
   }
   const empty=current?.name==='empty'&&root.isScene;
   const visible=root.visible;
   if(empty)root.visible=false;
   try{return scene.call(this,root,camera,...rest);}finally{if(empty)root.visible=visible;pass=previous;}
  };
  const submit=backend.draw;
  backend.draw=function(ro:any,...args:any[]){
   if(pass){
    const params=ro.getDrawParameters();
    if(params){
     const {object:o,material:m,geometry:g}=ro;
     const key=[g.id,m.id,params.firstVertex,params.vertexCount,params.instanceCount].join('/');
     const variant=key+'/'+m.side;
     if(pass.unique.has(variant+'/'+o.id))pass.repeated++;
     pass.unique.add(variant+'/'+o.id);
     if(!o.isInstancedMesh&&!o.isSkinnedMesh&&!o.morphTargetInfluences){
      const pose=variant+'/'+o.matrixWorld.elements.join(',');
      if(pass.seen.has(pose))pass.sameTransform++;
      pass.seen.add(pose);
     }
     if(pass.sides.has(key+'/'+o.id)&&m.transparent)pass.twoSided++;
     pass.sides.add(key+'/'+o.id);
     const type=[g.name||g.type||'geom',params.vertexCount/3,m.type,m.transparent?'alpha':'opaque',o.isInstancedMesh?'group':'single'].join('/');
     const bucket=pass.buckets[type]??={calls:0,triangles:0};
     pass.draws++;bucket.calls++;
     const n=params.vertexCount/3*params.instanceCount;
     pass.triangles+=n;bucket.triangles+=n;
    }else pass.empty++;
   }
   return submit.call(this,ro,...args);
  };
  const compute=renderer.compute;
  renderer.compute=function(...args:any[]){if(frame)frame.compute++;return compute.apply(this,args);};
 }
 proto.init=async function(...args:any[]){
  const result=await init.apply(this,args);
  if(this!==renderer)prepare(this);
  return result;
 };
 const local=Object3D.prototype.updateMatrix;
 const world=Object3D.prototype.updateMatrixWorld;
 // Install the expensive CPU counters for one frame only.
 function startDetail(){
  detail={large:[],passes:[],localMatrices:0,worldVisits:0};
  const sample=detail;
  probe=capture(renderer,()=>{},times=>{sample.timestampPairs=times;});
  probe.start();
  Object3D.prototype.updateMatrix=function(){detail.localMatrices++;return local.call(this);};
  Object3D.prototype.updateMatrixWorld=function(force){detail.worldVisits++;return world.call(this,force);};
 }
 function finishDetail(){
  Object3D.prototype.updateMatrix=local;
  Object3D.prototype.updateMatrixWorld=world;
  for(const p of detail.passes){
   delete p.unique;delete p.seen;delete p.sides;
   p.buckets=Object.entries(p.buckets).sort((a:any,b:any)=>b[1].calls-a[1].calls);
  }
  detail.profile=probe?.stop().stats;
  current.audit=detail;detail=null;
 }
 function enter(g:Game,request:any){
  const {name,x,z,t,mode}=request;
  Object.assign(g.player,{x,z,yaw:Math.PI,y:0,vy:0});
  Object.assign(g.wolf,{x:x-1.6,z:z+1.05,yaw:Math.PI});
  g.cameraYaw=0;g.cameraPitch=.48;g.elapsed=t;g.mode=mode;
  g.guide.opening=false;
  g.velocity.x=g.velocity.z=0;
  seed=339;
  g.particles.length=0;
  if(name==='crowd')g.enemies.forEach((e,i)=>Object.assign(e,{x:(i%5-2)*2,z:z-4-3*Math.floor(i/5)}));
  if(name==='flight'){g.toggleFlight();g.flightY=g.flightPlane;}
  if(name==='rescue'){
   g.interact();
   for(let i=0;i<4;i++)g.living.place(g,i);
   if(!g.living.busy||g.living.done(g)!==4)throw Error('Bridge scene was not staged');
  }
  current={...request,index:0,frames:[],name};
  last=0;
 }
 lab.auditFrames={queue,results,ready:false};
 addEffect((stamp)=>{
  if(!renderer?.domElement?.dataset.firstFrameMs||!lab.qa)return;
  lab.auditFrames.ready=true;
  const g=lab.qa as Game;
  if(!pending){
   const simulate=lab.simulate??g.update.bind(g);
   pending=true;
   // Simulation and rendering have separate clocks. Pin the player for
   // static views and deliver identical inputs for the moving sample.
   g.update=()=>{};
   lab.simulate=simulate;
  }
  if(!current&&queue.length)enter(g,queue.shift());
  if(!current)return;
  if(current.index===current.warm)startDetail();
  const info=renderer.info.render;
  frame={uploads:0,bytes:0,textureWrites:0,ms:last?stamp-last:0,compute:0,stamp,token:info.calls};
  last=stamp;start=performance.now();
  const original=Math.random;
  try{
  Math.random=random;
  if(current.name==='stride'&&current.index>=current.warm){
   const i=current.index-current.warm;
   // Three physics ticks per sampled pose. Accelerate, arc to the right,
   // straighten, then brake. Keep normal camera smoothing and follower AI.
   const angle=Math.PI*.49*Math.max(0,Math.min(1,(i-9)/7,(30-i)/7));
   const speed=i<32?1:0;
   for(let j=0;j<3;j++)lab.simulate(1/60,{x:Math.sin(angle)*speed,z:-Math.cos(angle)*speed,
    jump:false,attack:false,magic:false,interact:false});
  }
  if(current.walk||current.name==='combat'||current.name==='burst'){
   const action=current.name==='combat';
   lab.simulate(1/60,{x:0,z:current.walk?-1:0,jump:false,attack:action,attackTap:action&&current.index===0,magic:action&&current.index===2,interact:false});
  }
  if(current.name==='burst'&&current.index%5===0){
   for(let j=0;j<5;j++)g.burst({x:g.player.x-2+j,z:g.player.z-2-(j%2)},j%2?'#ffc270':'#70ddff',32);
  }
  if(current.name==='flight'){
   const u=current.index/(current.warm+current.count);
   g.player.z=12-290*u;g.player.y=g.flightPlane-g.floor(g.player);
  }
  }finally{Math.random=original;}
  frame.particles=g.particles.length;
 });
 addAfterEffect(()=>{
  if(!frame||!current)return;
  frame.cpuMs=performance.now()-start;
  const info=renderer.info.render;
  const rendered=info.calls!==frame.token;
  frame.draws=rendered?info.drawCalls:0;frame.triangles=rendered?info.triangles:0;
  frame.calls=info.calls-frame.token;
  if(current.name==='stride'&&current.index>current.warm){
   const g=lab.qa;
   frame.companion=[g.wolf.x,g.wolf.z,g.wolf.yaw,g.wolfGait];
   frame.pose=[g.player.yaw,g.heroGait,g.heroSpeed];
   lab.motionFrames.push(lab.readFrame(renderer.domElement));
  }
  frame.x=lab.qa.player.x;frame.z=lab.qa.player.z;
  delete frame.token;
  if(detail)finishDetail();
  else if(current.index>current.warm)current.frames.push(frame);
  frame=null;
  if(++current.index>current.warm+current.count){
   const canvas=renderer.domElement;
   current.backend=canvas.dataset.renderer;
   const device=renderer.backend.device;
   current.adapter=device?.adapterInfo?.description||device?.adapterInfo?.architecture||null;
   probe?.dispose();probe=undefined;
   current.timestamp=device?.features.has('timestamp-query')?'yes':'no';
   current.startup={firstFrameMs:Number(canvas.dataset.firstFrameMs),warmupMs:Number(canvas.dataset.compileMs)||null};
   current.width=canvas.width;current.height=canvas.height;
   current.glowBytes=Number(canvas.dataset.glowBytes)||0;
   current.geometries=renderer.info.memory.geometries;
   current.textures=renderer.info.memory.textures;
   if(current.mode==='playing'){
    const out=document.createElement('canvas');
    out.width=canvas.width;out.height=canvas.height;
    out.getContext('2d')!.drawImage(canvas,0,0);
    current.png=out.toDataURL().split(',')[1];
   }
   results.push(current);current=null;
  }
 });
}
