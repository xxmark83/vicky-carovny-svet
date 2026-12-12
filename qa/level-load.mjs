// A disposable lab tab. Measure warm in-app world changes separately from page startup.
// Run with node --import tsx qa/level-load.mjs PORT FOLDER [profile]
import {connect} from './chromium.mjs';
import {writeFile,mkdir} from 'node:fs/promises';
import {LANTERN_KIND} from '../building.ts';
import assert from 'node:assert/strict';
const [port,dir,profile='ultra']=process.argv.slice(2);
assert.ok(/^\d+$/.test(port)&&dir);
await mkdir(dir,{recursive:true});
const {cdp,run,wait,close,errors}=await connect();
const canvas="document.querySelector('#scene canvas')";
const report={profile,worlds:[]};
try{
 await cdp('Runtime.enable');await cdp('Page.enable');await cdp('Log.enable');
 await cdp('Emulation.setDeviceMetricsOverride',{width:640,height:360,deviceScaleFactor:1,mobile:false});
 await cdp('Page.navigate',{url:'http://127.0.0.1:'+port+'/qa/playtest.html?audit=forest&profile='+profile+'&backend=webgpu'});
 await wait('!!window.auditFrames?.ready');
 assert.equal(await run(canvas+'.dataset.renderer'),'WebGPU');
 const lamps=Array.from({length:9},(_,i)=>({x:6+2*(i%3),z:5+2*Math.floor(i/3),y:0,kind:LANTERN_KIND}));
 // Three active lantern slots select the nearest sources from nine valid cells.
 await run('qa.build.cells='+JSON.stringify(lamps)+';qa.build.revision++;qa.elapsed=225;true');
 await run("auditFrames.queue.push({name:'lights',x:-28,z:11,t:225,mode:'playing',warm:9,count:6})");
 await wait('!!auditFrames.results[0]');
 const {png,...lights}=await run('auditFrames.results[0]');
 assert.ok(lights.audit.passes.some(p=>p.kind==='main'&&p.draws>0));
 await writeFile(dir+'/lights.png',Buffer.from(png,'base64'));
 await writeFile(dir+'/audit.json',JSON.stringify({level:'forest',profile,backend:'webgpu',shots:[lights]},null,2));
 for(const name of ['desert','entrance','desert','entrance']){
  const start=await run("(()=>{window.previousCanvas="+canvas+";const t=performance.now();[...document.querySelectorAll('#panel button')].find(b=>b.textContent==='"+name+"').click();return t})()");
  await wait("qa.level==='"+(name==='desert'?'desert':'forest')+"'&&!!"+canvas+"?.dataset.firstFrameMs&&"+canvas+"!==previousCanvas");
  const data=await run("({..."+canvas+".dataset})");
  const timing={name,firstSubmissionMs:Math.round(Number(data.firstFrameMs)-start),compileMs:Number(data.compileMs)};
  assert.equal(data.renderer,'WebGPU');
  assert.ok(timing.firstSubmissionMs>0);
  report.worlds.push(timing);
  await run('delete window.previousCanvas');
  console.log(timing);
  assert.deepEqual(errors,[]);
  await writeFile(dir+'/levels.json',JSON.stringify(report,null,2));
 }
}finally{await close();}
