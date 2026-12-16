import {connect} from './chromium.mjs';
// Use a disposable Chromium profile. This script exercises real local saves and settings.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const {cdp,run,wait,errors,close}=await connect();
const button=(copy)=>`[...document.querySelectorAll('button')].find(el=>el.textContent.includes(${JSON.stringify(copy)}))`;
try{
 await cdp('Runtime.enable');

 await cdp('Page.enable');
 await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:3});
 const script=await cdp('Page.addScriptToEvaluateOnNewDocument',{source:"try{localStorage.setItem('vicky-quality-v21','low')}catch{}"});
 const origin='http://127.0.0.1:'+(Number(process.argv[2])||3013);
 const snap=async label=>{
  if(!process.env.OUT)return;
  const sample=await run(`(()=>{
   const metrics=document.querySelector('#render-metrics');
   metrics.style.display='none';
   try{return JSON.parse(metrics.textContent);}catch{return null;}
  })()`);
  await mkdir(process.env.OUT,{recursive:true});
  if(sample)await writeFile(process.env.OUT+'/'+label+'.json',JSON.stringify(sample,null,2));
  const image=await cdp('Page.captureScreenshot',{format:'png'});
  await writeFile(process.env.OUT+'/'+label+'.png',Buffer.from(image.data,'base64'));
 };
 const fallback=process.env.BACKEND==='webgl';
 await cdp('Page.navigate',{url:origin+'/?qa=1'+(fallback?'&backend=webgl':'')});

 await wait("!!document.querySelector('.primary.start:not(:disabled)') && !!document.querySelector('canvas[data-renderer]')");
 const frames="(()=>{try{return JSON.parse(document.querySelector('#render-metrics').textContent).drawCalls>0}catch{return false}})()";
 await wait(frames);
 if(fallback)assert.equal(await run("document.querySelector('canvas').dataset.renderer"),'WebGL2');
 console.log('Forest drew frames:',await run("document.querySelector('canvas').dataset.renderer"));
 await snap('menu');
 await run("document.querySelector('.primary.start').click()");
 await wait("!!document.querySelector('.mode-playing')");
 await wait("!!document.querySelector('.joystick')");
 if(process.env.CHECK_SONG){
  await wait("!!document.querySelector('.wolf-song')");
  const song=await run(`(()=>{
   const el=document.querySelector('.wolf-song'),r=el.getBoundingClientRect();
   const other=[...document.querySelectorAll('button,.joystick')].filter(o=>o!==el).filter(o=>{
    const a=o.getBoundingClientRect();
    return a.width&&a.height&&a.bottom>r.top&&a.top<r.bottom&&a.left<r.right&&a.right>r.left;
   }).map(o=>o.className);
   return {x:r.x+r.width/2,y:r.y+r.height/2,other};
  })()`);
  assert.deepEqual(song.other,[]);
  await snap('offer');
  await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:song.x,y:song.y}]});
  await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await wait("!!document.querySelector('.wolf-song.singing')&&!!document.querySelector('.gift-line')");
  await snap('song');
  console.log('Singing from the touch button, no overlapping controls');
 }
 const point=await run("(()=>{const r=document.querySelector('.joystick').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
 assert.ok(point.x>0&&point.y<844);
 const touch=(type,touchPoints)=>cdp('Input.dispatchTouchEvent',{type,touchPoints});
 await touch('touchStart',[point]);
 await touch('touchMove',[{...point,y:point.y-40}]);
 if(process.env.CHECK_SONG)await wait("!document.querySelector('.wolf-song.singing')");
 await snap('touch');
 await touch('touchEnd',[]);
 await run("document.querySelector('button[aria-label=Pauza]').click()");
 await wait("!!document.querySelector('.mode-paused')");
 await run("document.querySelector('.family-pause .gear').click()");
 await wait("!!document.querySelector('dialog[open] .difficulty-choices')");
 assert.equal(await run("document.querySelectorAll('dialog[open] .quality-choices button').length"),3);
 await run("document.querySelector('.difficulty-choices button').click()");
 await wait("localStorage.getItem('vicky-difficulty')==='story'");
 await snap('pause');
 if(process.env.CHECK_CAST){
  await run("document.querySelector('dialog[open] .fold-family').click()");
  await wait("!!document.querySelector('.family-extra')");
  const cast=button('Postavy');
  assert.equal(await run(cast+".getAttribute('aria-pressed')"),'true');
  await run(cast+'.click()');
  await wait("localStorage.getItem('vicky-cast')==='classic'");
  await run(cast+'.click()');
  await wait("localStorage.getItem('vicky-cast')==='story'");
  console.log('Storybook → classic → storybook');
 }
 await run("document.querySelector('dialog[open] .safe-done').click()");
 await run(button('Hlavní menu')+'.click()');
 await wait("!!document.querySelector('.mode-menu')");
 assert.equal(await run("!!document.querySelector('.intro .meadow-menu')"),false);
 await run("document.querySelector('.primary.start').click()");
 await wait("!!document.querySelector('.actions .craft-open')");
 await run("document.querySelector('.actions .craft-open').click()");
 await wait("!!document.querySelector('.kit-main')");
 await run("document.querySelector('.kit-main').click()");
 await run(button('Tvořivá louka')+'.click()');
 await wait("!!document.querySelector('.builder-hud')");
 console.log('Meadow reached');
 await run("document.querySelector('.builder-header button').click()");
 await wait("!!document.querySelector('.tools button')");
 await run("document.querySelector('.tools button').click()");
 await wait("!!document.querySelector('.mode-paused')");
 await run(button('Hlavní menu')+'.click()');
 await wait("!!document.querySelector('.mode-menu')");
 await run(button('Zlatá poušť')+'.click()');
 await wait("!!document.querySelector('.level-desert .primary.start:not(:disabled)')");
 await run("document.querySelector('.primary.start').click()");
 await wait("!!document.querySelector('.mode-intro,.mode-playing')");
 if(await run("!!document.querySelector('.skip-film')"))await run("document.querySelector('.skip-film').click()");
 await wait("!!document.querySelector('.level-desert.mode-playing')");
 await wait("!!document.querySelector('canvas[data-renderer]')");
 await wait(frames);
 if(fallback)assert.equal(await run("document.querySelector('canvas').dataset.renderer"),'WebGL2');
 await snap('desert-hud');
 await cdp('Page.removeScriptToEvaluateOnNewDocument',script);
 console.log('Forest gameplay, building, desert intro skip and desert gameplay completed:',await run("document.querySelector('canvas').dataset.renderer"));
 assert.deepEqual(errors,[]);
}finally{await close();}
