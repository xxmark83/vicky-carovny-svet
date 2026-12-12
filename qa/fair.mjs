// Run with node --import tsx qa/fair.mjs PORT OUTPUT against a disposable localhost origin.
import {connect} from './chromium.mjs';
import {Game,validateSave} from '../game.ts';
import {stalls} from '../lanternFair.ts';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const [port,dir]=process.argv.slice(2);
assert.ok(/^\d+$/.test(port)&&dir);
await mkdir(dir,{recursive:true});
const g=new Game();
Object.assign(g.player,{x:stalls[0].x-1.6,z:stalls[0].z+2.6});g.elapsed=203;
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
 await cdp('Page.navigate',{url:'http://127.0.0.1:'+port+'/'});
 await wait("!!document.querySelector('.primary.start:not(:disabled)')");
 await cdp('Page.removeScriptToEvaluateOnNewDocument',setup);
 await tap('.primary.start');
 await wait("document.querySelector('.interact')?.textContent.includes('Pekárna')");
 console.log('Resumed at bakery');await snap('stank');
 await tap('.interact');await wait("!!document.querySelector('.fair-dialog[open]')");
 await snap('hadanka');await tap('.fair-choices button');
 await wait("document.querySelector('.fair-dialog footer')?.textContent.includes('zahnutý')");
 console.log('Hint on wrong choice');
 await size(812,375);await snap('napoveda');
 assert.ok(await run("document.querySelector('.fair-dialog').scrollHeight<=document.querySelector('.fair-dialog').clientHeight"));
 await key('Escape');await wait("!!document.querySelector('.mode-playing')");
 await key('KeyE');await wait("!!document.querySelector('.fair-dialog[open]')");
 console.log('Closed and reopened by keyboard');
 await tap('.fair-choices button:nth-child(2)');
 await wait("document.querySelector('.interact')?.textContent.includes('Přeskočit příběh')");
 await snap('rybka');await tap('.interact');
 await wait("document.querySelector('.interact')?.textContent.includes('Vypustit')");
 console.log('Skipped the koi visit on touch');
 await wait("JSON.parse(localStorage.getItem('"+local+"')).stalls?.length===1");
 assert.deepEqual(await run("JSON.parse(localStorage.getItem('"+local+"')).stalls"),[0]);
 console.log('Saved one lantern');await snap('odmena');
 await tap('.interact');await wait("!!document.querySelector('.fair-dialog[open]')");
 assert.equal(await run("document.querySelectorAll('.fair-choices button').length"),1);
 await tap('.fair-close');await wait("!!document.querySelector('.mode-playing')");
 await key('KeyM');await wait("!!document.querySelector('.map-modal')");
 await size(390,844);await snap('mapa');
 const map=await run("document.querySelector('.map-legend').textContent");
 assert.match(map,/Lampiony\s*1\/4/);
 console.log('Map shows 1/4');
 await key('Escape');await wait("!!document.querySelector('.mode-playing')");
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
 await press(1);await wait("!!document.querySelector('.fair-dialog[open]')");
 await press(0);await wait("!!document.querySelector('.mode-playing')");
 console.log('Virtual controller opened with B and replayed the celebration with A');
 assert.deepEqual(errors,[]);console.log('No browser errors.');
}finally{await close();}
