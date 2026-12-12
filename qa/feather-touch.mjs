// Run with node --import tsx qa/fair.mjs PORT OUTPUT against a disposable localhost origin.
import {connect} from './chromium.mjs';
import {Game,validateSave} from '../game.ts';
import {lastStep,home} from '../featherTrail.ts';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const [port,dir]=process.argv.slice(2);
assert.ok(/^\d+$/.test(port)&&dir);
await mkdir(dir,{recursive:true});
const g=new Game();
Object.assign(g.player,{x:21.3,z:-39.5});g.elapsed=15;g.trail.step=lastStep;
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
 await wait("document.querySelector('.interact')?.textContent.includes('Zavolat maminku')");
 await snap('breh');
 console.log('Resumed the escort at the shore');
 await tap('.interact');
 await wait("!!document.querySelector('.gift-line')");
 await wait("JSON.parse(localStorage.getItem('"+local+"')).feather==="+home);
 await snap('stretnutie');
 console.log('Saved the reward during the reunion');
 await tap('.interact');
 await wait("document.querySelector('.interact')?.textContent.includes('Přehrát setkání')");
 console.log('Skipped without restarting the film');
 await key('KeyM');await wait("!!document.querySelector('.map-modal')");
 assert.ok(await run("document.querySelector('.map-modal').textContent.includes('Vlk nosí zlaté pírko')"));
 await snap('mapa');
 await key('Escape');await wait("!!document.querySelector('.mode-playing')");
 await size(812,375);await tap('.interact');
 await wait("document.querySelector('.interact')?.textContent.includes('Přeskočit')");
 await snap('opakovanie');
 const clear=await run(`(()=>{
  const line=document.querySelector('.reunion-line'),text=line.querySelector('span');
  const box=line.getBoundingClientRect();
  const saved=text.textContent;
  text.textContent='Jsou zase spolu! Vlku, to zlaté pírko je pro tebe.';
  const expanded=line.getBoundingClientRect();
  const fits=expanded.bottom<innerHeight-110&&expanded.right<innerWidth*.37&&text.scrollHeight<=text.clientHeight+1;
  text.textContent=saved;
  return box.right<innerWidth*.37&&fits;
 })()`);
 assert.ok(clear,'Caption must leave the middle of the pond clear, even with the long final line');
 console.log('Both landscape caption lengths fit beside the camera subject');
 await tap('.interact');
 await wait("document.querySelector('.interact')?.textContent.includes('Přehrát')");
 console.log('Touch replay and skip in landscape, map shows the reward');
 assert.deepEqual(errors,[]);console.log('No browser errors.');
}finally{await close();}
