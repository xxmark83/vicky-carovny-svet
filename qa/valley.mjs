// Fixed views from the in-game camera. No production query hooks or save files.
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {connect} from './chromium.mjs';
const [dir,port,backend='webgpu',profile='high',...wanted]=process.argv.slice(2);
assert.ok(dir&&/^\d+$/.test(port)&&['webgl','webgpu'].includes(backend));
const shots={
 gate:[0,12],grove:[0,-4],house:[31.25,-8],bridge:[60.8,-222],
 castle:[0,-443],night:[31.25,-8,221],magic:[0,8],bank:[144,-310],pool:[21.88,-36.3]
};
const {cdp,run,wait,frame,errors,close}=await connect();
await mkdir(dir,{recursive:true});
try{
 await cdp('Runtime.enable');await cdp('Log.enable');await cdp('Page.enable');
 await cdp('Emulation.setDeviceMetricsOverride',{width:960,height:540,deviceScaleFactor:1,mobile:false});
 await cdp('Page.navigate',{url:'http://127.0.0.1:'+port+'/qa/playtest.html?qa=1&profile='+profile+'&backend='+backend});
 await wait("!!window.qa && !!document.querySelector('canvas')?.dataset.firstFrameMs");
 await run("[...document.querySelectorAll('button')].find(x=>x.textContent==='entrance').click()");
 await wait("qa.mode==='playing'");
 await run(`
 document.querySelector('#panel').style.display='none';
 document.querySelector('output').style.display='none';
 window.sim=qa.update.bind(qa);qa.update=()=>{};
 window.place=([x,z,t=6])=>{
  qa.mode="paused";
  Object.assign(qa.player,{x,z,yaw:Math.PI,y:0,vy:0});
  Object.assign(qa.wolf,{x:x-1.6,z:z+1.05,yaw:Math.PI});
  qa.elapsed=t;qa.cameraYaw=0;qa.magicCooldown=0;qa.invulnerable=0;qa.lightPulse.start=-1;
  qa.velocity.x=qa.velocity.z=qa.heroGait=qa.heroSpeed=qa.wolfGait=qa.wolfSpeed=0;
  qa.tracks.length=0;qa.particles=[];qa.guide.until=0;
  return {x,z,canWalk:qa.canMove(qa.player)};
 };
 `);
 const log={};
 for(const name of wanted.length?wanted:Object.keys(shots)){
  assert.ok(name in shots);
  const position=await run('place('+JSON.stringify(shots[name])+')');
  assert.ok(position.canWalk,"Review location must be walkable");
  await frame(2);await run("qa.mode='playing'");
  if(name==='magic')await run("for(let i=0;i<8;i++)sim(.05,{x:0,z:0,jump:false,attack:false,magic:i===0,interact:false})");
  await frame(name==='gate'?6:4);
  const shot=await cdp('Page.captureScreenshot',{format:'png'});
  await writeFile(dir+'/'+name+'.png',Buffer.from(shot.data,'base64'));
  const info=await run("JSON.parse(document.querySelector('output').textContent)");
  assert.equal(info.backend,backend==='webgl'?'WebGL2':'WebGPU');
  log[name]={position,drawCalls:info.drawCalls,triangles:info.triangles,width:info.width,height:info.height,backend:info.backend};
  console.log(name,log[name]);assert.deepEqual(errors,[]);
  await writeFile(dir+'/views.json',JSON.stringify(log,null,2));
 }
}finally{await close();}
