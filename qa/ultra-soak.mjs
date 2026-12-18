// Run against a VICKY_LAB build in an isolated CDP browser. The production
// game never patches GPU prototypes or includes this script.
import {connect} from './chromium.mjs';
import assert from 'node:assert/strict';
const [port='4318',seconds='1200',rounds='6',backend='webgpu']=process.argv.slice(2);
assert.ok(/^\d+$/.test(port)&&Number(port)>0&&Number(port)<=65535);
assert.ok(Number.isFinite(Number(seconds))&&Number(seconds)>=0);
assert.ok(Number.isInteger(Number(rounds))&&Number(rounds)>0);
assert.ok(['webgpu','webgl'].includes(backend));
const {cdp,run,wait,errors,close}=await connect();
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function ledger(){
 const devices=new WeakMap(),store=[],allocs=new WeakMap();
 window.gpuReport=()=>store.map(v=>({...v}));
 const adapter=globalThis.GPUAdapter?.prototype;
 if(!adapter)return;
 const request=adapter.requestDevice;
 adapter.requestDevice=async function(...args){
  const device=await request.apply(this,args);
  const rec={buffers:0,textures:0,textureBytes:0,bufferBytes:0,unknown:0,closed:false};
  store.push(rec);devices.set(device,rec);
  device.lost.then(info=>{rec.closed=info.reason||'lost';});
  return device;
 };
 const proto=GPUDevice.prototype;
 for(const [method,kind,ctor] of [['createBuffer','buffer',GPUBuffer],['createTexture','texture',GPUTexture]]){
  const create=proto[method],destroy=ctor.prototype.destroy;
  proto[method]=function(...args){
   const resource=create.apply(this,args),rec=devices.get(this);
   if(!rec)return resource;
   let bytes=0;
   if(kind==='buffer')bytes=resource.size;
   else{
    const bpp=({r8unorm:1,rg8unorm:2,rgba8unorm:4,'rgba8unorm-srgb':4,bgra8unorm:4,rgba16float:8,rgba32float:16,depth32float:4,depth24plus:4,'depth24plus-stencil8':4,rg16float:4,r32float:4})[resource.format];
    if(!bpp)rec.unknown++;
    for(let i=0;i<resource.mipLevelCount;i++)bytes+=(bpp||0)*resource.sampleCount*Math.max(1,resource.width>>i)*Math.max(1,resource.height>>i)*resource.depthOrArrayLayers;
   }
   rec[kind+'s']++;rec[kind+'Bytes']+=bytes;allocs.set(resource,{rec,bytes});
   return resource;
  };
  ctor.prototype.destroy=function(...args){
   const v=allocs.get(this);
   if(v){v.rec[kind+'s']--;v.rec[kind+'Bytes']-=v.bytes;allocs.delete(this);}
   return destroy.apply(this,args);
  };
 }
}
try{
 await cdp('Page.bringToFront');await cdp('Runtime.enable');await cdp('Page.enable');await cdp('Log.enable');
 await cdp('Emulation.setDeviceMetricsOverride',{width:896,height:504,deviceScaleFactor:1,mobile:false});
 await cdp('Page.addScriptToEvaluateOnNewDocument',{source:'('+ledger.toString()+')()'});
 await cdp('Page.navigate',{url:'http://127.0.0.1:'+port+'/qa/playtest.html?profile=high&backend='+backend});
 const ready="window.qa&&!!document.querySelector('canvas')?.dataset.firstFrameMs";
 await wait(ready);
 const actions=['entrance','desert','bridge','desert','flight','desert','waterfall','desert'];
 // Optional retention test. Keep forced collection out of all timed runs.
 const retention=process.env.CHECK_RETENTION==='1';
 if(retention)assert.ok(Number(seconds)===0&&Number(rounds)>=8,'Use 0 seconds and at least eight loads for retention tests');
 const repeats=[];
 const start=Date.now();
 for(let i=0;i<Number(rounds);i++){
  const name=actions[i%actions.length];
  await run("window.oldGame=qa;[...document.querySelectorAll('#panel button')].find(b=>b.textContent==='"+name+"').click()");
  await wait(ready+'&&qa!==oldGame&&qa.mode==="playing"');
  await run('window.oldGame=null');
  await sleep(1450);
  const stats=await run(`(()=>{
   const c=document.querySelector('canvas'),d=gpuReport();
   return {level:qa.level,renderer:c.dataset.renderer,glowBytes:c.dataset.glowBytes,active:d.filter(x=>!x.closed),closed:d.filter(x=>x.closed==='destroyed').length,lost:d.filter(x=>x.closed&&x.closed!=='destroyed').length};
  })()`);
  console.log('load',i,name,JSON.stringify(stats));
  assert.equal(stats.level,name==='desert'?'desert':'forest');assert.equal(stats.lost,0);
  assert.equal(stats.renderer,backend==='webgpu'?'WebGPU':'WebGL2');
  if(backend==='webgpu'){assert.equal(stats.active.length,1);assert.ok(stats.active[0].buffers>0);}
  if(retention){
   await cdp('HeapProfiler.collectGarbage');
   const {usedSize,backingStorageSize}=await cdp('Runtime.getHeapUsage');
   assert.ok(Number.isFinite(backingStorageSize));
   console.log('retained',i,name,JSON.stringify({usedSize,backingStorageSize}));
   // Every second stop is the same desert entry, after the forest unmount.
   if(name==='desert')repeats.push({usedSize,backingStorageSize});
  }
  const duration=Math.max(0,Number(seconds)*1000*(i+1)/Number(rounds)-(Date.now()-start));
  if(duration>100){
   const result=await run(`new Promise(resolve=>{
    const f=[];let first=performance.now(),last=0;
    function tick(now){
     const sec=(now-first)/1000;
     if(last)f.push(now-last);last=now;
     qaInput.x=Math.sin(sec*.7)*.32;qaInput.z=Math.cos(sec*.55)*.82;
     qaInput.attack=sec%5<.27;qaInput.jump=sec%7<.1;
     if(now-first<${duration})requestAnimationFrame(tick);
     else{
      qaInput.x=qaInput.z=0;qaInput.attack=qaInput.jump=false;
      f.sort((a,b)=>a-b);
      resolve({seconds:sec,frames:f.length,ms:[.5,.95,.99].map(p=>f[Math.ceil(f.length*p)-1]),particles:qa.particles.length,mode:qa.mode,backend:document.querySelector('canvas').dataset.renderer,heap:performance.memory?.usedJSHeapSize});
     }
    }
    requestAnimationFrame(tick);
   })`);
   console.log('play',name,JSON.stringify(result));assert.ok(result.frames>0);assert.equal(result.mode,'playing');assert.equal(result.backend,stats.renderer);
  }
  assert.equal(errors.length,0,errors.join(' ').slice(0,500));
 }
 if(retention){
  const first=repeats[1],last=repeats.at(-1);
  const allowance=32*1024*1024;
  assert.ok(last.backingStorageSize-first.backingStorageSize<allowance,'Retained typed arrays grew across world changes');
  assert.ok(last.usedSize-first.usedSize<allowance,'Retained JS heap grew across world changes');
 }
 console.log('PASS',JSON.stringify({seconds:(Date.now()-start)/1000,errors:errors.length}));
}finally{await close();}
