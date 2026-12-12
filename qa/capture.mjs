import {connect} from './chromium.mjs';
import assert from 'node:assert/strict';
// Requires Node 22+ and a local Chromium CDP port. See REMASTER.md.
import {mkdir,readFile,writeFile} from 'node:fs/promises';
const [dir,port,backend='webgpu',...places]=process.argv.slice(2);
const profile=process.env.PROFILE??'high';
assert.ok(dir&&/^\d+$/.test(port)&&['webgpu','webgl'].includes(backend),
 'node qa/capture.mjs OUTDIR PORT [webgpu|webgl] [entrance bridge cave desert]');
if(!places.length)places.push('entrance','bridge','cave','desert');
for(const p of places)assert.ok(['entrance','bridge','cave','desert','castle','waterfall','flight'].includes(p));
await mkdir(dir,{recursive:true});
const {cdp,run,wait,frame,errors,close}=await connect();
async function difference(image, reference) {
 // Compare coarse colours to tolerate minor variations in the animated landscape.
 const grid = data=>run(`(async()=>{
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  canvas.width=32;canvas.height=18;
  const image=new Image();image.src="data:image/png;base64,${data}";await image.decode();
  ctx.drawImage(image,0,0,32,18);
  return [...ctx.getImageData(0,0,32,18).data].filter((_,i)=>i%4!==3)
 })()`);
 const a=await grid(image),b=await grid(reference);
 return a.reduce((sum,c,i)=>sum+Math.abs(c-b[i]),0)/(255*a.length);
}

try{
 await cdp('Runtime.enable');
 await cdp('Page.enable');
 await cdp('Log.enable');
 await cdp('Emulation.setDeviceMetricsOverride',{width:896,height:504,deviceScaleFactor:1,mobile:false});
 const params=new URLSearchParams({profile,backend,qa:'1'});
 await cdp('Page.navigate',{url:'http://127.0.0.1:'+port+'/qa/playtest.html?'+params});
 await wait("!!window.qa && !!document.querySelector('canvas[data-renderer]')");
 await run("document.querySelector('#panel').style.display='none'; document.querySelector('output').style.display='none'; document.body.style.overflow='hidden'");
 for(const place of places){
  await run("window.prevGame=qa;[...document.querySelectorAll('button')].find(x=>x.textContent==='"+place+"').click()");
  await wait("qa!==prevGame && qa.mode==='playing' && document.querySelector('canvas')?.dataset.firstFrameMs");
  await run(`window.prevGame=null;qa.elapsed=4;qa.heroSpeed=0;qa.cameraYaw=0;qa.player.yaw=Math.PI;
   if('${place}'==='bridge'){Object.assign(qa.player,{x:60.8,z:-218.4,y:0}); Object.assign(qa.wolf,{x:59.3,z:-218})}
   if('${place}'==='desert')Object.assign(qa.player,{x:0,z:12,y:0})`);
  await frame(2);
  await run("qa.mode='paused';qa.elapsed=4");
  await frame(5);
  await run("document.querySelector('output').textContent=''");
  const samples=Number(process.env.SAMPLES??(place==='entrance'?16:6));
  assert.ok(Number.isInteger(samples)&&samples>=2&&samples<=20000);
  const stamps=await run(`new Promise(ok=>{const values=[];function collect(t){values.push(t);if(values.length===${samples})ok(values);else requestAnimationFrame(collect)}requestAnimationFrame(collect)})`);
  await wait("!!document.querySelector('output').textContent");
  const info=await run("({metrics:document.querySelector('output').textContent,features:{...document.querySelector('canvas').dataset},w:document.querySelector('canvas').width,player:qa.player})");
  const stats=JSON.parse(info.metrics);
  assert.equal(stats.backend,backend==='webgpu'?'WebGPU':'WebGL2');
  assert.ok(stats.drawCalls>0&&stats.triangles>0);
  const shot=await cdp('Page.captureScreenshot',{format:'png'});
  if(process.env.REFERENCE) {
   const reference=await readFile(process.env.REFERENCE+'/'+place+'.png','base64');
   info.error=await difference(shot.data,reference);
   if(info.error>Number(process.env.TOLERANCE??.045))errors.push(place+' image difference '+info.error);
  }
  info.stamps=stamps;
  console.log(place,JSON.stringify(info));
  await writeFile(dir+'/'+place+'.json',JSON.stringify(info));
  await writeFile(dir+'/'+place+'.png',Buffer.from(shot.data,'base64'));
 }
 assert.deepEqual(errors,[]);
}finally{await close();}
