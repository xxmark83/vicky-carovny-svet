// Run against a local production build in an isolated CDP browser.
// Usage: node qa/startup.mjs 4173 10    (port, optional Mbit/s)
import {connect} from './chromium.mjs';
import assert from 'node:assert/strict';
const [port,rate='0']=process.argv.slice(2);
assert.ok(/^\d+$/.test(port)&&Number.isFinite(+rate)&&+rate>=0);
const {cdp,run,wait,close,errors}=await connect();
try{
 await cdp('Runtime.enable');
 await cdp('Page.enable');
 await cdp('Network.enable');
 await cdp('Network.setCacheDisabled',{cacheDisabled:true});
 await cdp('Network.setBypassServiceWorker',{bypass:true});
 await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false});
 if(+rate)await cdp('Network.emulateNetworkConditions',{offline:false,latency:60,downloadThroughput:+rate*125000,uploadThroughput:500000});
 await cdp('Page.addScriptToEvaluateOnNewDocument',{source:`
  const marks=window.loadMarks={steps:[]};
  const mark=key=>{marks[key]??=Math.round(performance.now());};
  new MutationObserver(()=>{
   const el=document.querySelector('#boot');
   if(el){
    const step=Number(el.dataset.step);
    if(!marks.menu&&!marks.steps.includes(step))marks.steps.push(step);
    if(el.querySelector('#activity'))mark('indicatorDOM');
   }else if(!document.getElementById('root')?.inert){
    if(document.querySelector('.primary.start:enabled'))mark('menu');
    if(document.querySelector('main.mode-playing')&&!marks.playing){
     mark('playing');
     requestAnimationFrame(()=>requestAnimationFrame(()=>mark('draw')));
    }
   }
  }).observe(document,{childList:true,attributes:true,subtree:true});
  document.addEventListener('click',()=>mark('tap'),true);
 `});
 await cdp('Page.navigate',{url:'http://127.0.0.1:'+port+'/'});
 await wait('window.loadMarks?.menu');
 assert.deepEqual(await run('loadMarks.steps'),[1,2,3,4]);
 assert.ok(await run("!!document.querySelector('.level-forest')"),'Use a fresh browser profile');
 await run("document.querySelector('.primary.start').click()");
 await wait('window.loadMarks?.draw');
 const result=await run(`({...loadMarks,firstPaint:performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
  afterTap:loadMarks.draw-loadMarks.tap,backend:document.querySelector('canvas').dataset.renderer})`);
 assert.ok(result.indicatorDOM<result.menu&&result.menu<=result.tap&&result.tap<=result.playing);
 assert.deepEqual(errors,[]);
 console.log(result);
}finally{await close();}
