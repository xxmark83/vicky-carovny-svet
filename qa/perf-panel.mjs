// Disposable same-origin production build. Exercises the actual GPU path and the quiet fallback.
import {connect} from './chromium.mjs';
import assert from 'node:assert/strict';
import {writeFile,mkdir} from 'node:fs/promises';
const [port,dir,backend='webgpu']=process.argv.slice(2);
assert.ok(/^\d+$/.test(port)&&dir);
await mkdir(dir,{recursive:true});
const {cdp,run,wait,frame,errors,close}=await connect();
try{
 await cdp('Runtime.enable');await cdp('Page.enable');await cdp('Log.enable');
 await cdp('Emulation.setDeviceMetricsOverride',{width:640,height:400,deviceScaleFactor:1,mobile:false});
 const go=query=>cdp('Page.navigate',{url:'http://127.0.0.1:'+port+'/?backend='+backend+'&'+query});
 const shot=async label=>{
  const {data}=await cdp('Page.captureScreenshot',{format:'png'});
  await writeFile(dir+'/'+label+'.png',Buffer.from(data,'base64'));
 };
 if(!process.env.PANEL_ONLY){
 await go('engine=benchmark&frames=30&profile=performance');
 await wait("!!document.querySelector('#benchmark button')");
 console.log(await run("document.querySelector('#benchmark').innerText"));
 assert.match(await run("document.querySelector('#benchmark').innerText"),/Hotovo/);
 await shot('benchmark');
 }
 if(process.env.FAST)await cdp('Page.addScriptToEvaluateOnNewDocument',{source:"localStorage.setItem('vicky-quality-v21','low')"});
 await go('perf=1');
 await wait("document.querySelector('#perf-panel pre')?.textContent.includes('Draws')");
 const views=await run("[...document.querySelectorAll('#perf-panel option')].map(o=>o.value)");
 assert.equal(views.length,8);
 for(const view of [...views,views[0]]){
  await run("(()=>{const s=document.querySelector('#perf-panel select');s.value="+JSON.stringify(view)+";s.dispatchEvent(new Event('change'))})()");
  await frame(process.env.FAST?3:4);
  console.log(view,await run("document.querySelector('#perf-panel pre').textContent.split('\\n').slice(0,8).join(' ')"));
  await shot(view.replaceAll(' ','-'));
  assert.deepEqual(errors,[]);
 }
 const toggle=()=>run("window.dispatchEvent(new KeyboardEvent('keydown',{code:'F8'}))");
 await run("window.dispatchEvent(new KeyboardEvent('keyup',{code:'F8'}))");
 await toggle();
 await wait("!document.querySelector('#perf-panel')");
 await frame(4);
 await toggle();
 await wait("!!document.querySelector('#perf-panel pre')?.textContent");
 await run("document.querySelector('#perf-panel button[aria-label]').click()");
 await wait("!document.querySelector('#perf-panel')");
 assert.deepEqual(errors,[]);
 console.log('OK');
}finally{await close();}
