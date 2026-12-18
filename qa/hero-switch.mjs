// Default checks the fallback meshes. Add "detailed" to exercise the
// sword during character and graphics changes with all models loaded.
// Run against a local build in an isolated CDP tab. No request interception in the game.
import assert from 'node:assert/strict';
import {connect} from './chromium.mjs';
const port=process.argv[2]??'4320',detailed=process.argv[3]==='detailed';
assert.ok(/^\d+$/.test(port));
const {cdp,run,wait,frame,errors,close}=await connect();
try{
 await cdp('Runtime.enable');
 await cdp('Page.enable');
 await cdp('Network.enable');
 if(!detailed)await cdp('Network.setBlockedURLs',{urls:['*/cast/marek-v1.glb','*/cast/vicky-v1.glb']});
 await cdp('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:1,mobile:false});
 await cdp('Page.navigate',{url:'http://127.0.0.1:'+port+'/'});
 await wait("!!document.querySelector('.primary.start:enabled')");
 if(detailed){
  await wait("performance.getEntriesByType('resource').some(r=>r.name.endsWith('/cast/sword-v1.glb')&&r.responseEnd>0)");
  await frame(40);
 }
 for(const hero of ['slepici','Marka','Vikouška','Marka','slepici','Vikouška']){
  const button=JSON.stringify('[aria-label="Hrát za '+hero+'"]');
  await run('document.querySelector('+button+').click()');
  await wait("document.querySelector("+button+").getAttribute('aria-pressed')==='true'");
  await frame(12);
 }
 if(detailed){
  await run("document.querySelector('.gear').click()");
  for(const name of ['Plynule','Nádherně','Samo']){
   await run("[...document.querySelectorAll('.quality-choices button')].find(b=>b.textContent.includes('"+name+"')).click()");
   await frame(22);
  }
  await run("document.querySelector('dialog[open]').close()");
 }
 await run("document.querySelector('.primary.start').click()");
 await wait("!!document.querySelector('main.mode-playing,main.mode-intro')");
 await frame(20);
 assert.deepEqual(errors,[]);
 console.log('Six hero switches and game start passed.',detailed?'Full cast and all profiles.':'Fallback cast.');
}finally{await close();}
