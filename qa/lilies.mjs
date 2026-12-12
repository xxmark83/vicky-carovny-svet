// Run with node --import tsx qa/lilies.mjs PORT OUTPUT against a disposable localhost origin.
import {connect} from './chromium.mjs';
import {Game,validateSave} from '../game.ts';
import {brook} from '../lilies.ts';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const [port,dir]=process.argv.slice(2);
assert.ok(/^\d+$/.test(port)&&dir);
await mkdir(dir,{recursive:true});
const g=new Game(),chimes=process.env.CHIMES==='1';
Object.assign(g.player,{x:brook.x-.6,z:brook.z+3.36});g.elapsed=18;g.fair.stars.add(0);
if(chimes){
 Object.assign(g.player,{x:0,z:9.3});g.chimes.step=4;g.fair.stars.clear();
}
assert.ok(validateSave(g.save()));
const {cdp,run,wait,frame,errors,close}=await connect();
const size=(width,height)=>cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true});
const key=async code=>{
 await cdp('Input.dispatchKeyEvent',{type:'keyDown',code,key:code});
 await cdp('Input.dispatchKeyEvent',{type:'keyUp',code,key:code});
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
 const local='vicky-forest-save-v1';
 const setup=await cdp('Page.addScriptToEvaluateOnNewDocument',{source:"localStorage.setItem('vicky-quality-v21','low');localStorage.setItem('"+local+"',"+JSON.stringify(JSON.stringify(g.save()))+");"});
 await cdp('Page.navigate',{url:'http://127.0.0.1:'+port+'/?backend='+(process.env.BACKEND==='webgl'?'webgl':'webgpu')});
 await wait("!!document.querySelector('.primary.start:not(:disabled)')");
 await cdp('Page.removeScriptToEvaluateOnNewDocument',setup);
 const backend=await run("document.querySelector('canvas').dataset.renderer");
 console.log('Renderer',backend);
 assert.equal(backend,process.env.BACKEND==='webgl'?'WebGL2':'WebGPU');
 await tap('.primary.start');
 if(chimes){
  await wait("document.querySelector('.interact')?.textContent.includes('Vrátit')");
  await snap('navrat');
  await tap('.interact');
  await wait("!!document.querySelector('.reunion-line')&&document.querySelector('.interact')?.textContent.includes('Přeskočit')");
  await frame(9);await snap('cink');
  await tap('.interact');
  await wait("document.querySelector('.interact')?.textContent.includes('Pozdravit')");
  await wait("JSON.parse(localStorage.getItem('"+local+"')).chimes===5");
  await key('KeyM');await wait("!!document.querySelector('.map-modal')");
  assert.match(await run("document.querySelector('.map-legend').textContent"),/Cinkovy zvonky\s*Vráceny/);
  await snap('zvonky');
  await key('Escape');await size(844,390);
  await wait("!!document.querySelector('.mode-playing')");
  await key('KeyE');await wait("!!document.querySelector('.reunion-line')");
  await frame(8);await snap('siroky');
  await key('KeyE');await wait("!document.querySelector('.reunion-line')");
  console.log('Cink returned, saved, skipped, map and replay checked');
 }else{
 await wait("document.querySelector('.interact')?.textContent.includes('Zahrát')");
 await snap('breh');
 await tap('.interact');await wait("!!document.querySelector('.lilies[open]')");
 await snap('melodia');
 await tap('.listen-again');
 await tap('.fair-choices button:nth-child(2)');
 await wait("document.querySelector('.lilies footer')?.textContent.includes('Srdce')");
 console.log('Wrong note and wolf hint');
 await size(812,375);await snap('napoveda');
 assert.ok(await run("document.querySelector('.lilies').scrollHeight<=document.querySelector('.lilies').clientHeight"));
 await tap('.fair-close');await wait("!!document.querySelector('.mode-playing')");
 await key('KeyE');await wait("!!document.querySelector('.lilies[open]')");
 await key('Digit1');
 await wait("document.querySelectorAll('.played').length===1");
 await tap('.fair-choices button:nth-child(3)');
 await wait("document.querySelectorAll('.played').length===2");
 await tap('.fair-choices button:nth-child(2)');
 await wait("document.querySelector('.interact')?.textContent.includes('Přeskočit')");
 await snap('odmena');
 await tap('.interact');
 await wait("document.querySelector('.interact')?.textContent.includes('Přehrát')");
 await wait("JSON.parse(localStorage.getItem('"+local+"')).lilies?.length===1");
 console.log('Touch and keyboard solved, skipped and saved');
 await key('KeyM');await wait("!!document.querySelector('.map-modal')");
 await size(390,844);await snap('mapa');
 assert.match(await run("document.querySelector('.map-legend').textContent"),/Zpívající lekníny\s*1\/1/);
 console.log('Map shows solved melody');
 await key('Escape');await wait("!!document.querySelector('.mode-playing')");
 }
 // Drive the standard Gamepad API in the isolated test tab. No hooks in production.
 await run(`
   window.pad={connected:true,mapping:'standard',axes:[0,0,0,0],
    buttons:Array.from({length:16},()=>({pressed:false}))};
   Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[window.pad]});
   true
 `);
 const press=async button=>{
  await run('pad.buttons['+button+'].pressed=true');await frame(2);
  await run('pad.buttons['+button+'].pressed=false');await frame(2);
 };
 if(chimes){
  await press(1);await wait("!!document.querySelector('.reunion-line')");
  await press(1);await wait("!document.querySelector('.reunion-line')");
 }else{
 await press(1);await wait("!!document.querySelector('.lilies[open]')");
 await press(0);
 await wait("document.querySelectorAll('.played').length===1");
 await press(1);await wait("!!document.querySelector('.mode-playing')");
 }
 console.log('Virtual controller opened and closed the encounter');
 assert.deepEqual(errors,[]);console.log('No browser errors.');
}finally{await close();}
