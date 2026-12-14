// Fixed 20 Hz simulation, one rendered frame per step. Offline footage, never a FPS sample.
// node qa/forest-reel.mjs PORT DIR && ffmpeg -framerate 20 -i DIR/%03d.jpg -pix_fmt yuv420p reel.mp4
import {connect} from './chromium.mjs';
import {writeFile,mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const [port,dir]=process.argv.slice(2);
assert.ok(/^\d+$/.test(port)&&dir);
await mkdir(dir,{recursive:true});
const {cdp,run,wait,frame,errors,close}=await connect();
try{
 await cdp('Runtime.enable');
 await cdp('Emulation.setDeviceMetricsOverride',{width:640,height:360,deviceScaleFactor:1,mobile:false});
 await cdp('Page.navigate',{url:'http://127.0.0.1:'+port+'/qa/playtest.html?qa=1&backend=webgpu&profile=balanced'});
 await wait("!!window.qa && !!document.querySelector('canvas')?.dataset.firstFrameMs");
 await run("document.querySelector('button').click()");
 await frame(5);
 const backend=await run(`(()=>{
  const canvas=document.querySelector('canvas'),out=document.createElement('canvas');
  out.width=canvas.width;out.height=canvas.height;
  const ctx=out.getContext('2d'),advance=qa.update.bind(qa);
  window.reel=[];qa.elapsed=6;qa.guide.opening=false;
  let last=-1;
  qa.update=()=>{
   const t=document.timeline.currentTime,i=reel.length;
   if(last===t||i>=48)return;
   last=t;
   advance(.05,{x:0,z:i<38?-1:0,jump:i===11,attack:false,magic:i===32,interact:false});
   queueMicrotask(()=>{
    ctx.drawImage(canvas,0,0);
    reel.push({z:qa.player.z,y:qa.player.y,image:out.toDataURL('image/jpeg',.94).split(',')[1]});
   });
  };
  return canvas.dataset.renderer;
 })()`);
 assert.equal(backend,'WebGPU');
 await wait('reel.length===48');
 for(let i=0;i<48;i++){
  const {image,z,y}=await run('reel['+i+']');
  assert.ok(image.length>10000);
  console.log(i,z,y);
  await writeFile(dir+'/'+String(i).padStart(3,'0')+'.jpg',Buffer.from(image,'base64'));
 }
 assert.deepEqual(errors,[]);
}finally{await close();}
