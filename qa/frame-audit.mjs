// CDP_PORT=9361 node qa/frame-audit.mjs PORT FOLDER [forest|desert] [ultra|...] [webgpu|webgl]
import {installReadback,serializeFrames} from './gpu-readback.mjs';
import {connect} from './chromium.mjs';
import {writeFile,mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const [port,dir,level='forest',profile='ultra',backend='webgpu']=process.argv.slice(2);
assert.ok(/^\d+$/.test(port)&&dir);
await mkdir(dir,{recursive:true});
const {cdp,run,wait,close,errors}=await connect();
const count=Number(process.env.SAMPLES??18);
const wanted=process.env.SHOTS?.split(',');
const extra=['storm','burst','crowd','combat','flight','empty'].map(name=>({
 name,x:0,z:12,t:name==='storm'?90:6,mode:'playing',warm:5,count
}));
const tasks=[
 {name:'gate',x:0,z:12,t:6,mode:'playing',warm:9,count},
 {name:'pause',x:0,z:12,t:6,mode:'paused',warm:3,count:7},
 {name:'walk',x:0,z:12,t:6,mode:'playing',warm:6,walk:true,count},
 ...(level==='forest'?[{name:'pool',x:21.88,z:-36.3,t:10,mode:'playing',warm:8,count}]:[]),
 ...(wanted&&level==='forest'?[
  {name:'cove',x:23.6,z:-41.8,t:10,mode:'playing',warm:9,count},
  {name:'falls',x:103.5,z:-98,t:10,mode:'playing',warm:9,count},
  {name:'dusk',x:0,z:12,t:225,mode:'playing',warm:9,count}
 ]:[]),
 ...(wanted?extra:[])
].filter(task=>!wanted||wanted.includes(task.name));
if(process.env.WARM){
 const warm=Number(process.env.WARM);
 assert.ok(Number.isInteger(warm)&&warm>0);
 for(const task of tasks)task.warm=warm;
}
if(wanted)tasks.sort((a,b)=>wanted.indexOf(a.name)-wanted.indexOf(b.name));
if(wanted?.includes('stride')){
 assert.ok(process.env.READBACK,'Stride capture requires READBACK=1');
 tasks.push({name:'stride',x:0,z:12,t:6,mode:'playing',warm:9,count:38});
}
assert.ok(tasks.length);
const series={level,profile,backend,serialized:!!process.env.SERIAL_GPU,shots:[]};
assert.ok(Number.isInteger(count)&&count>0);
try{
 await cdp('Runtime.enable');await cdp('Page.enable');await cdp('Log.enable');
 await cdp('Emulation.setDeviceMetricsOverride',{width:Number(process.env.WIDTH??800),height:Number(process.env.HEIGHT??450),deviceScaleFactor:1,mobile:false});
 if(process.env.READBACK)await installReadback(cdp);
 if(series.serialized){assert.ok(process.env.READBACK);await serializeFrames(cdp);}
 await cdp('Page.navigate',{url:'http://127.0.0.1:'+port+'/qa/playtest.html?audit='+level+'&profile='+profile+'&backend='+backend});
 await wait('!!window.auditFrames?.ready');
 if(process.env.READBACK){
  assert.equal(backend,'webgpu');
  await run(`(()=>{
   window.motionFrames=[];
   const results=auditFrames.results;
   auditFrames.results=[];
   results.push=shot=>{
    if(shot.mode==='playing')shot.readback=readFrame(document.querySelector('#scene canvas'));
    return Array.prototype.push.call(auditFrames.results,shot);
   };
  })()`);
 }
 await run('auditFrames.queue.push(...'+JSON.stringify(tasks)+')');
 for(const [i,task] of tasks.entries()){
  await wait('!!auditFrames.results['+i+']');
  if(process.env.READBACK&&task.mode==='playing'){
   await run('(async()=>{const shot=auditFrames.results['+i+'];shot.png=await shot.readback;delete shot.readback})()');
  }
  const {png,...shot}=await run('auditFrames.results['+i+']');
  assert.equal(shot.backend,backend==='webgpu'?'WebGPU':'WebGL2');
  assert.equal(shot.frames.length,task.count);
  if(task.mode==='playing'){
   const passes=shot.audit.passes;
   assert.equal(passes.filter(p=>p.kind==='main').length,1);
   assert.ok(passes.filter(p=>p.kind==='shadow').length<=1,'Repeated sun shadow pass');
   assert.ok(passes.every(p=>p.repeated===0),'Repeated object in the same pass');
   assert.ok(shot.frames.every(f=>f.draws>0),'Missing rendered frame');
  }else if(!process.env.REFERENCE){
   assert.ok(shot.frames.every(f=>!f.compute&&!f.calls&&!f.draws),'Pause still submits GPU work');
  }
  if(task.name==='stride'){
   assert.equal(await run('motionFrames.length'),task.count);
   for(let k=0;k<task.count;k++){
    const image=await run('motionFrames['+k+']');
    assert.ok(image.length>10000);
    await writeFile(dir+'/stride-'+String(k).padStart(2,'0')+'.png',Buffer.from(image,'base64'));
   }
  }
  if(png){
   assert.ok(png.length>(shot.name==='empty'?500:10000),'Blank '+shot.name);
   await writeFile(dir+'/'+task.name+'.png',Buffer.from(png,'base64'));
  }
  series.shots.push(shot);
  console.log(shot.name,shot.frames.length,shot.frames.at(-1),shot.audit.passes.map(p=>[p.kind,p.draws,p.empty,p.twoSided,p.repeated]));
  await writeFile(dir+'/audit.json',JSON.stringify(series,null,2));
  assert.deepEqual(errors,[]);
 }
}finally{await close();}
