// Test the fallback meshes while detailed characters are unavailable.
// Run against a local build in an isolated CDP tab. No request interception in the game.
import assert from 'node:assert/strict';
import {connect} from './chromium.mjs';
const port=process.argv[2]??'4320';
assert.ok(/^\d+$/.test(port));
const {cdp,run,wait,frame,errors,close}=await connect();
try{
 await cdp('Runtime.enable');
 await cdp('Page.enable');
 await cdp('Network.enable');
 await cdp('Network.setBlockedURLs',{urls:['*/cast/marek-v1.glb','*/cast/vicky-v1.glb']});
 await cdp('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:1,mobile:false});
 await cdp('Page.navigate',{url:'http://127.0.0.1:'+port+'/'});
 await wait("!!document.querySelector('.primary.start:enabled')");
 for(const hero of ['slepici','Marka','Vikouška','Marka','slepici','Vikouška']){
  const button=JSON.stringify('[aria-label="Hrát za '+hero+'"]');
  await run('document.querySelector('+button+').click()');
  await wait("document.querySelector("+button+").getAttribute('aria-pressed')==='true'");
  await frame(12);
 }
 await run("document.querySelector('.primary.start').click()");
 await wait("!!document.querySelector('main.mode-playing,main.mode-intro')");
 await frame(20);
 assert.deepEqual(errors,[]);
 console.log('Six fallback hero switches and game start passed.');
}finally{await close();}
