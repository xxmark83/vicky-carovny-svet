// Exercise a live graphics change, including the fallback renderer's shadow textures.
import assert from 'node:assert/strict';
import {connect} from './chromium.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
const [dir,port,backend='webgl',profile='balanced',place='bridge']=process.argv.slice(2);
assert.ok(dir&&/^\d+$/.test(port)&&['webgl','webgpu'].includes(backend));
assert.ok(['bridge','cave','desert','bank'].includes(place)&&['balanced','high','ultra'].includes(profile));
const {cdp,run,wait,frame,errors,close}=await connect();
await mkdir(dir,{recursive:true});
try{
 await cdp('Runtime.enable');
 await cdp('Log.enable');
 await cdp('Page.enable');
 await cdp('Emulation.setDeviceMetricsOverride',{width:704,height:396,deviceScaleFactor:1,mobile:false});
 if(backend==='webgl')await cdp('Page.addScriptToEvaluateOnNewDocument',{source:`
  // Record size and format for any stale WebGL texture references.
  const proto=WebGL2RenderingContext.prototype;
  const bound=new WeakMap(),sizes=new WeakMap(),deleted=new WeakSet();
  window.badBinds=[];
  const bind=proto.bindTexture,remove=proto.deleteTexture,allocate=proto.texStorage2D;
  proto.bindTexture=function(target,tex){
   if(tex&&deleted.has(tex)&&badBinds.length<8)badBinds.push(sizes.get(tex)??'unknown');
   bound.set(this,tex);
   return bind.call(this,target,tex);
  };
  proto.texStorage2D=function(...args){
   const tex=bound.get(this);
   if(tex)sizes.set(tex,args.slice(2));
   return allocate.apply(this,args);
  };
  proto.deleteTexture=function(tex){
   if(tex)deleted.add(tex);
   return remove.call(this,tex);
  };
 `});
 await cdp('Page.navigate',{url:'http://127.0.0.1:'+port+'/qa/playtest.html?qa=1&profile='+profile+'&backend='+backend});
 await wait("!!window.qa && !!document.querySelector('canvas')?.dataset.firstFrameMs");
 const button=name=>run("[...document.querySelectorAll('button')].find(x=>x.textContent==='"+name+"').click()");
 await button(place==='bank'?'entrance':place);
 await wait("qa.mode==='playing'&&qa.desert==="+(place==='desert')+"&&qa.inCave==="+(place==='cave')+"&&!!document.querySelector('canvas')?.dataset.firstFrameMs");
 await run(`
  window.currentGame=qa;
  document.querySelector('#panel').style.display='none';
  document.querySelector('output').style.display='none';
  if(!qa.inCave&&!qa.desert){
   qa.player.z-=24;qa.wolf.z=qa.player.z+1;qa.wolf.x=qa.player.x-1.6;
  }
  if('${place}'==='bank'){
   Object.assign(qa.player,{x:144,z:-310,yaw:Math.PI});
   Object.assign(qa.wolf,{x:142.4,z:-309,yaw:Math.PI});
   qa.cameraYaw=0;qa.elapsed=6;qa.update=()=>{};
   qa.mode='paused';
  }
  qa.heroGait=0;qa.invulnerable=0;
 `);
 if(place==='bank'){await frame(2);await run("qa.mode='playing'");}
 const renderer=backend==='webgl'?'WebGL2':'WebGPU';
 for(const [index,name] of ['before','performance','restored'].entries()){
  if(index)await button('Kvalita');
  await wait('JSON.parse(document.querySelector("#qa-status").textContent).low==='+String(index===1));
  await frame(5);
  assert.equal(await run('qa===currentGame'),true);
  assert.equal(await run('document.querySelector("canvas")?.dataset.renderer'),renderer);
  const shot=await cdp('Page.captureScreenshot',{format:'png'});
  await writeFile(dir+'/'+name+'.png',Buffer.from(shot.data,'base64'));
  console.log(name,renderer,await run('({badBinds:window.badBinds,mode:qa.mode,position:[qa.player.x,qa.player.z]})'));
  assert.ok(!errors.length,errors[0]??'');
  assert.equal(await run('window.badBinds?.length??0'),0);
 }
}finally{await close();}
