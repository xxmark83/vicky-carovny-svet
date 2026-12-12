// Offline replay of actual cave inputs at 20 simulation steps per second.
// Render the recorded game events separately so slow software rendering cannot skew the mix.
import assert from 'node:assert/strict';
import {connect} from './chromium.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
const [dir,port]=process.argv.slice(2);
assert.ok(dir&&/^\d+$/.test(port),'node qa/movie.mjs OUTDIR PORT');
const {cdp,run,wait,frame,errors,close}=await connect();
await mkdir(dir,{recursive:true});
try{
 await cdp('Runtime.enable');
 await cdp('Emulation.setDeviceMetricsOverride',{width:896,height:504,deviceScaleFactor:1,mobile:false});
 await cdp('Page.navigate',{url:'http://127.0.0.1:'+port+'/qa/playtest.html?backend=webgl&qa=1&profile=cinematic'});
 await wait("!!window.qa && !!document.querySelector('canvas[data-renderer]')");
 await run("[...document.querySelectorAll('button')].find(x=>x.textContent==='cave').click()");
 await wait("qa.inCave && document.querySelector('canvas')?.dataset.firstFrameMs");
 await frame(6);
 await run(`window.film=[];window.events=[];window.log=[];qa.invulnerable=0;qa.elapsed=4;qa.soundQueue.clear();
 Object.assign(qa.player,{x:17,z:-48,y:0,yaw:Math.PI}); Object.assign(qa.wolf,{x:15,z:-48.2});
 const draw=document.createElement('canvas'),source=document.querySelector('canvas');
 draw.width=source.width;draw.height=source.height;
 const ctx=draw.getContext('2d');
 let last=-1,frame=0;
 const sim=qa.update.bind(qa);
 qa.update=()=>{
  const stamp=document.timeline.currentTime;
  if(stamp===last||frame>=112)return;
  last=stamp;
  const z=frame>=9&&frame<85?-1:0;
  sim(.05,{x:0,z,jump:false,attack:false,magic:false,interact:[27,46,65,90].includes(frame)});
  for(const event of qa.soundQueue.drain())events.push({event,frame});
  log.push([frame,qa.player.z,qa.caveBoards,qa.secretFound]);
  queueMicrotask(()=>{ctx.drawImage(source,0,0,draw.width,draw.height);film.push(draw.toDataURL('image/jpeg',.94).split(',')[1])});
  frame++;
 };`);
 await wait("film.length>=112");
 console.log(await run('({events,frames:log.filter((x,i)=>i%10===0||[27,46,65,90].includes(i)),size:film[50].length})'));
 const samples=await run(`(async()=>{
  const ac=new OfflineAudioContext(1,6*24000,24000);
  const buffer=ac.createBuffer(1,48000,24000);
  const gain=ac.createGain();gain.gain.value=.62;gain.connect(ac.destination);
  let seed=5;const noise=buffer.getChannelData(0);
  for(let i=0;i<noise.length;i++){seed=(seed*16807)%2147483647;noise[i]=seed/1073741824-1;}
  events.forEach(({event,frame},i)=>synthesizeEffect(ac,gain,buffer,event,i,frame/20));
  return [...(await ac.startRendering()).getChannelData(0)];
 })()`);
 await writeFile(dir+'/sound.raw',Buffer.from(new Float32Array(samples).buffer));
 for(let k=0;k<112;k+=8){
  const frames=await run('film.slice('+k+','+(k+8)+')');
  for(const [i,v] of frames.entries())await writeFile(dir+'/'+String(k+i).padStart(3,'0')+'.jpg',Buffer.from(v,'base64'));
 }
 assert.deepEqual(errors,[]);
 assert.equal(await run('qa.secretFound&&qa.caveBoards===3'),true);
}finally{await close();}
