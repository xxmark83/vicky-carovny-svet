// Run with node --import tsx qa/dragon-touch.mjs PORT OUTPUT against a disposable localhost origin.
import {connect} from './chromium.mjs';
import {Game,validateSave} from '../game.ts';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const [port,dir]=process.argv.slice(2);
assert.ok(/^\d+$/.test(port)&&dir);
await mkdir(dir,{recursive:true});
const g=new Game();
Object.assign(g.player,{x:1.65,z:11.86});
g.mode='playing';g.elapsed=18;
assert.ok(validateSave(g.save()));
const {cdp,run,wait,frame,errors,close}=await connect();
const size=(width,height)=>cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true});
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
 await wait("document.querySelector('.interact')?.textContent.includes('Pomoci Míře')");
 await snap('start');
 await tap('.interact');
 await wait("!!document.querySelector('.reunion-line')");
 await snap('mira');
 await tap('.interact');
 await wait("!!document.querySelector('.dragon-dial')");
 await snap('stopa');
 await tap('.interact');
 await wait("document.querySelector('.dragon-hint')?.textContent.includes('Hledej stopu')");
 await snap('rada');
 await size(844,390);await frame(3);
 await snap('krajina');
 await tap('.flight-switch');await wait("!!document.querySelector('.sky-dial')");
 await wait("!document.querySelector('.dragon-dial')");
 console.log('Touch, Míra, skipping, paw direction and flight transition passed.');
 assert.deepEqual(errors,[]);console.log('No browser errors.');
}finally{await close();}
