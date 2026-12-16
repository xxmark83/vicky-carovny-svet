// Run with node --import tsx qa/dragon-touch.mjs PORT OUTPUT against a disposable localhost origin.
import {connect} from './chromium.mjs';
import {Game,validateSave} from '../game.ts';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const [port,dir]=process.argv.slice(2);
assert.ok(/^\d+$/.test(port)&&dir);
await mkdir(dir,{recursive:true});
const g=new Game();
const garden=process.env.GARDENS==='1';
Object.assign(g.player,garden?{x:0,z:-10}:{x:1.65,z:11.86});
g.mode='playing';g.elapsed=18;
assert.ok(validateSave(g.save()));
const {cdp,run,wait,frame,errors,close}=await connect();
const size=(width,height)=>cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true});
const dragStick=async right=>{
 const {x,y}=await run("(()=>{const b=document.querySelector('.joystick').getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2}})()");
 assert.equal(x>(await run('innerWidth/2')),right);
 await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
 await cdp('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-22,y:y-25}]});
 await wait("document.querySelector('.joy-knob').style.transform.includes('-')");
 await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await wait("document.querySelector('.joy-knob').style.transform==='translate(0px, 0px)'");
};
const snap=async label=>{
 await frame(2);
 const shot=await cdp('Page.captureScreenshot',{format:'png'});
 await writeFile(dir+'/'+label+'.png',Buffer.from(shot.data,'base64'));
};
const tap=async selector=>{
 const {x,y,top}=await run('(()=>{const el=document.querySelector('+JSON.stringify(selector)+');const b=el.getBoundingClientRect();const x=b.x+b.width/2,y=b.y+b.height/2;return {x,y,top:el.contains(document.elementFromPoint(x,y))}})()');
 assert.ok(top,'Button obscured '+selector);
 await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
 await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
};
try{
 await cdp('Runtime.enable');await cdp('Page.enable');
 await size(390,844);
 await cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:3});
 // Observe real decoded playback, independent of the OS voice list.
 await cdp('Page.addScriptToEvaluateOnNewDocument',{source:`
  window.testLines=[];
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){
   const result=start.apply(this,args);
   if(!this.loop&&this.buffer)window.testLines.push(this.buffer.duration);
   return result;
  };`});
 const local='vicky-forest-save-v1';
 const setup=await cdp('Page.addScriptToEvaluateOnNewDocument',{source:"localStorage.setItem('vicky-quality-v21','low');localStorage.setItem('"+local+"',"+JSON.stringify(JSON.stringify(g.save()))+");"});
 await cdp('Page.navigate',{url:'http://127.0.0.1:'+port+'/?backend='+(process.env.BACKEND==='webgl'?'webgl':'webgpu')});
 await wait("!!document.querySelector('.primary.start:not(:disabled)')");
 await cdp('Page.removeScriptToEvaluateOnNewDocument',setup);
 const backend=await run("document.querySelector('canvas').dataset.renderer");
 console.log('Renderer',backend);
 assert.equal(backend,process.env.BACKEND==='webgl'?'WebGL2':'WebGPU');
 await tap('.primary.start');
 if(garden){
  await wait("document.querySelector('.interact')?.textContent.includes('Za motýlkem')");
  await snap('ponuka');await tap('.interact');
  await wait("!!document.querySelector('.butterfly-dial')");
  await snap('smer');
  assert.match(await run("document.querySelector('.butterfly-dial').textContent"),/Motýlí zahrádky.*10 m/);
  await tap('.flight-switch');
  await wait("!!document.querySelector('.sky-dial')&&!document.querySelector('.butterfly-dial')");
  console.log('Butterfly trail, distance and takeoff passed.');
 }else{
 await wait("document.querySelector('.interact')?.textContent.includes('Pomoci Míře')");
 await snap('start');
 await tap('.interact');
 await wait("!!document.querySelector('.reunion-line')");
 await snap('mira');
 await wait("performance.getEntriesByType('resource').some(r=>r.name.endsWith('/voices/star0.mp3'))");
 const played=await run('testLines');
 console.log('Decoded audio durations',played.filter(n=>n>1.3&&n<1.6));
 assert.ok(played.some(n=>Math.abs(n-1.442)<.065));
 await tap('.interact');
 await wait("!!document.querySelector('.dragon-dial')");
 await snap('stopa');
 await tap('.interact');
 await wait("document.querySelector('.dragon-hint')?.textContent.includes('Hledej stopu')");
 await snap('rada');
 await dragStick(false);
 await tap('[aria-label="Pauza"]');
 await wait("!!document.querySelector('.family-pause .gear')");
 // Resize while the renderer is holding a paused frame, then resume.
 await frame(4);
 await size(844,390);
 await wait("document.querySelector('canvas').width>document.querySelector('canvas').height");
 await snap('pauza-krajina');
 await size(390,844);
 await wait("document.querySelector('canvas').height>document.querySelector('canvas').width");
 await snap('pauza');
 await tap('.family-pause .gear');
 await wait("!!document.querySelector('dialog[open] .fold-family')");
 await tap('dialog[open] .fold-family');
 await wait("!!document.querySelector('.swap-stick')");
 await run("document.querySelector('.swap-stick').scrollIntoView({block:'center'})");
 await frame(2);await tap('.swap-stick');
 await wait("localStorage.getItem('vicky-stick')==='right'");
 await run("document.querySelector('dialog[open] .safe-done').click()");
 await run("document.querySelector('.modal .primary').scrollIntoView({block:'center'})");
 await frame(2);await tap('.modal .primary');
 await wait("!!document.querySelector('.mode-playing.right-stick')");
 await size(844,390);await frame(3);
 await snap('krajina');await dragStick(true);
 await tap('.flight-switch');await wait("!!document.querySelector('.sky-dial')");
 await wait("!document.querySelector('.dragon-dial')");
 console.log('Touch, Míra, skipping, paw direction and flight transition passed.');
 }
 assert.deepEqual(errors,[]);console.log('No browser errors.');
}finally{await close();}
