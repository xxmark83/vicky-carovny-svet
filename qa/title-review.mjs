// Take real landing screens after the game is ready, including a narrow landscape phone.
import {connect} from './chromium.mjs';
import {writeFile,mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const [port,dir,backend='webgpu']=process.argv.slice(2);
assert.ok(/^\d+$/.test(port)&&dir);
await mkdir(dir,{recursive:true});
const {cdp,run,wait,frame,errors,close}=await connect();
try{
 await cdp('Runtime.enable');
 await cdp('Page.addScriptToEvaluateOnNewDocument',{source:"localStorage.setItem('vicky-quality-v21','low')"});
 for(const [width,height] of [[1280,720],[390,844],[844,390],[320,568]]){
  await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<1000});
  if(width===1280)await cdp('Page.navigate',{url:'http://127.0.0.1:'+port+'/?qa=1&backend='+backend});
  await wait("!!document.querySelector('.primary.start:not(:disabled)') && !!document.querySelector('canvas[data-first-frame-ms]')");
  await frame(4);
  const info=await run(`[...document.querySelectorAll('.intro button')].map(b=>{
   const r=b.getBoundingClientRect();
   return [b.textContent.trim(),Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom)]
  })`);
  console.log(width,await run('document.querySelector("canvas").dataset.renderer'),info);
  await run("document.querySelector('#render-metrics').style.display='none'");
  const shot=await cdp('Page.captureScreenshot',{format:'png'});
  await writeFile(dir+'/'+width+'.png',Buffer.from(shot.data,'base64'));
 }
 assert.deepEqual(errors,[]);
}finally{await close();}
