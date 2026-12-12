// Play the same inputs on the local QA build, independent of the speed of the GPU.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {connect} from './chromium.mjs';
const [dir,port,place='desert',backend='webgpu',length='116',effect]=process.argv.slice(2);
const count=Number(length);
const spellAt=effect==='spell'?16:-1;
assert.ok(dir&&/^\d+$/.test(port)&&['desert','bridge','entrance','cave'].includes(place)&&count>0&&count<=160);
await mkdir(dir,{recursive:true});
const {cdp,run,wait,frame,errors,close}=await connect();
try{
 await cdp('Runtime.enable');
 await cdp('Log.enable');
 await cdp('Emulation.setDeviceMetricsOverride',{width:960,height:540,deviceScaleFactor:1,mobile:false});
 await cdp('Page.navigate',{url:'http://127.0.0.1:'+port+'/qa/playtest.html?qa=1&profile=ultra&backend='+backend});
 await wait("!!window.qa && !!document.querySelector('canvas')?.dataset.firstFrameMs");
 await run("[...document.querySelectorAll('button')].find(x=>x.textContent==='"+place+"').click()");
 await wait("qa.mode==='playing'&&qa.desert==="+(place==='desert')+"&&qa.inCave==="+(place==='cave')+"&&!!document.querySelector('canvas')?.dataset.firstFrameMs");
 await run(`
  const sim=qa.update.bind(qa);
  qa.update=()=>{};
  const start='${place}';
  const heading=start==='desert'?-.4:0;
  if(start==='desert')Object.assign(qa.player,{x:-1.8,z:7.6});
  if(start==='bridge')qa.player.z-=14;
  if(start==='cave'){Object.assign(qa.player,{x:17,z:-48});qa.caveBoards=3;}
  Object.assign(qa.player,{y:0,vy:0,yaw:Math.PI-heading});
  qa.cameraYaw=-heading;qa.wolfHeading=qa.player.yaw;
  qa.velocity={x:0,z:0};qa.heroSpeed=qa.heroGait=qa.wolfGait=qa.wolfSpeed=0;
  Object.assign(qa.wolf,{x:qa.player.x-1.6,z:qa.player.z+2,yaw:qa.player.yaw});
  qa.elapsed=12;qa.invulnerable=0;qa.guide.until=0;
  if(qa.tracks)qa.tracks.length=0;
  qa.soundQueue.clear();
  window.film=[];window.events=[];window.log=[];
  const draw=document.createElement('canvas'),source=document.querySelector('canvas');
  draw.width=960;draw.height=540;
  const ctx=draw.getContext('2d');
  let last=-1,frame=0;
  window.replay=()=>{
   const stamp=document.timeline.currentTime;
   if(stamp===last||frame>=${count})return;
   last=stamp;
   const move=frame<80;
   const turn=frame>=80&&frame<112?-1:0;
   sim(.05,{x:0,z:move?-1:0,turn,jump:frame===46,attack:false,magic:frame===${spellAt},interact:false});
   for(const event of qa.soundQueue.drain())events.push({event,frame});
   log.push([frame,qa.player.x,qa.player.z,qa.player.y,qa.wolf.x,qa.wolf.z,qa.heroGait,qa.wolfGait]);
   queueMicrotask(()=>{ctx.drawImage(source,0,0,960,540);film.push(draw.toDataURL('image/jpeg',.965).split(',')[1])});
   frame++;
  };
 `);
 await frame(9);
 const renderer=await run("document.querySelector('canvas').dataset.renderer");
 assert.equal(renderer,backend==='webgl'?'WebGL2':'WebGPU');
 await run('qa.update=replay;true');
 for(let i=0;i<count;i+=8){
  const end=Math.min(count,i+8);
  await wait('film.length>='+end);
  const frames=await run('film.slice('+i+','+end+')');
  for(const [j,v] of frames.entries())await writeFile(dir+'/'+String(i+j).padStart(3,'0')+'.jpg',Buffer.from(v,'base64'));
 }
 const report=await run('({events,log})');
 assert.ok(Math.abs(report.log[0][2]-report.log.at(-1)[2])>1);
 if(spellAt>=0)assert.ok(report.events.some(({event})=>event.kind==='magic'),'Spell must actually fire');
 assert.deepEqual(errors,[]);
 await writeFile(dir+'/run.json',JSON.stringify({renderer,...report},null,2));
 const samples=await run(`(async()=>{
  const ac=new OfflineAudioContext(1,(film.length+10)*1200,24000);
  const buffer=ac.createBuffer(1,48000,24000);
  let seed=5;const noise=buffer.getChannelData(0);
  for(let i=0;i<noise.length;i++){seed=(seed*16807)%2147483647;noise[i]=seed/1073741824-1;}
  events.forEach(({event,frame},i)=>synthesizeEffect(ac,ac.destination,buffer,event,i,frame/20));
  return [...(await ac.startRendering()).getChannelData(0)];
 })()`);
 await writeFile(dir+'/sound.raw',Buffer.from(new Float32Array(samples).buffer));
 console.log({renderer,count,events:report.events.length,end:report.log.at(-1)});
}finally{await close();}
