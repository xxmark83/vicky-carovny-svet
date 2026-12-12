// Play the same inputs on the local QA build, independent of the speed of the GPU.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {connect} from './chromium.mjs';
const [dir,port,place='desert',backend='webgpu',length='116',effect]=process.argv.slice(2);
const count=Number(length);
const spellAt=effect==='spell'?16:-1;
// 'keepers' records two short excerpts of the playable handoffs with a cut between them.
const sky=effect==='sky';
const dragon=effect==='dragon';
const garden=effect==='garden';
if(garden)assert.ok(place==='desert'&&count===72);
if(dragon)assert.ok(place==='desert'&&count===80);
const chapter=effect==='keepers';
const party=effect==='party';
const valley=effect==='valley';
const duet=effect==='duet';
const fair=effect==='fair';
const chimes=effect==='chimes';
if(chimes)assert.ok(['desert','entrance'].includes(place)&&count===80);
const lilies=effect==='lilies';
if(lilies)assert.ok(place==='entrance'&&count===80);
const rescue=effect==='rescue';
if(fair)assert.ok(place==='entrance'&&[60,72].includes(count));
if(rescue)assert.ok(place==='entrance'&&count===60);
if(duet)assert.ok(place==='entrance'&&count===72);
if(valley)assert.ok(place==='entrance'&&count===84);
const fps=garden||dragon||sky||chimes||lilies||rescue||duet||fair?10:valley?12:chapter?10:party?16:20;
if(party)assert.ok(place==='entrance'&&count>=76);
if(chapter)assert.ok(place==='entrance'&&count>=60&&count%2===0);
assert.ok(dir&&/^\d+$/.test(port)&&['desert','bridge','entrance','cave'].includes(place)&&count>0&&count<=160);
await mkdir(dir,{recursive:true});
const {cdp,run,wait,frame,errors,close}=await connect();
try{
 await cdp('Runtime.enable');
 await cdp('Log.enable');
 await cdp('Emulation.setDeviceMetricsOverride',{width:960,height:540,deviceScaleFactor:1,mobile:false});
 await cdp('Page.navigate',{url:'http://127.0.0.1:'+port+'/qa/playtest.html?qa=1&profile='+(chimes||lilies?'balanced':garden||dragon||sky||chapter||party||valley||duet||fair||rescue?'high':'ultra')+'&backend='+backend});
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
  if(${chapter}){
   Object.assign(qa.player,{x:-.4,z:4.7});
   Object.assign(qa.wolf,{x:-1.84,z:5.7});
  }
  if(${party}){
   Object.assign(qa.player,{x:31.25,z:-8,yaw:0});
   Object.assign(qa.wolf,{x:30.29,z:-7.77,yaw:0});
  }
  qa.elapsed=12;qa.invulnerable=0;qa.guide.until=0;
  if(qa.tracks)qa.tracks.length=0;
  if(${duet}){
   qa.song.notes=new Set([1,2,3]);
   qa.guide.opening=false;qa.guide.idle=qa.friendIdle=0;
   Object.assign(qa.wolf,{x:-1.6,z:12.58,yaw:Math.PI});
  }
  if(${fair}){
   qa.elapsed=208;
   qa.fair.stars=new Set([1,2,3]);qa.guide.opening=false;
   Object.assign(qa.player,{x:24.61,z:-7.68});
   Object.assign(qa.wolf,{x:23.1,z:-6.6,yaw:Math.PI});
  }
  if(${rescue}){
   qa.elapsed=17.6;qa.trail.step=22.5;qa.guide.opening=false;
   Object.assign(qa.player,{x:21.45,z:-37.76});
   Object.assign(qa.wolf,{x:19.9,z:-38.2,yaw:Math.PI});
  }
  if(${lilies}){
   qa.elapsed=19;qa.fair.stars=new Set([0]);qa.guide.opening=false;
   Object.assign(qa.player,{x:22.2,z:-36.1});
   Object.assign(qa.wolf,{x:20,z:-34.75,yaw:Math.PI});
  }
  if(${dragon}){
   qa.elapsed=211;qa.guide.opening=false;
   Object.assign(qa.player,{x:-11,z:-.6,yaw:Math.PI});
   Object.assign(qa.wolf,{x:-12.25,z:.4,yaw:Math.PI});
   qa.chimes.step=0;qa.dragon.stage=6;qa.cameraYaw=0;qa.wolfHeading=Math.PI;
  }
  if(${sky}){
   const r=qa.layout.rings[2],p=qa.layout.rings[1];
   const a=Math.atan2(p.x-r.x,p.z-r.z);
   Object.assign(qa.player,{x:r.x+32*Math.sin(a),z:r.z+32*Math.cos(a),yaw:Math.PI+a});
   qa.elapsed=14;qa.flightRings=new Set([0,1]);qa.guide.opening=false;
   qa.flightY=qa.flightPlane;qa.flying=true;qa.cameraYaw=a;qa.sky.reset();
   qa.player.y=qa.flightPlane-qa.floor(qa.player);
  }
  if(${chimes}){
   qa.elapsed=17;qa.guide.opening=false;
   Object.assign(qa.player,{x:0,z:12,yaw:Math.PI});
   Object.assign(qa.wolf,{x:-1.6,z:13,yaw:Math.PI});
   qa.chimes.step=4;qa.cameraYaw=0;qa.wolfHeading=Math.PI;
  }
  if(${garden}){
   const a=Math.atan2(-10,6);
   qa.elapsed=32;qa.cameraYaw=a;qa.wolfHeading=Math.PI+a;
   qa.guide.opening=false;
   Object.assign(qa.player,{x:-2,z:4,yaw:Math.PI+a});
   Object.assign(qa.wolf,{x:-2.8,z:3,yaw:qa.player.yaw});
  }
  qa.soundQueue.clear();
  window.film=[];window.events=[];window.log=[];window.samples=[];window.dub=[];
  const draw=document.createElement('canvas'),source=document.querySelector('canvas');
  draw.width=960;draw.height=540;
  const ctx=draw.getContext('2d');
  let last=-1,frame=0,cut=false,shot=0;
  window.replay=()=>{
   const stamp=document.timeline.currentTime;
   if(stamp===last||frame>=${count})return;
   last=stamp;
   // Wall-clock intervals include software rendering, JPEG and capture overhead.
   // Keep them separate from the deterministic simulation step used for playback.
   if(${dragon||garden})samples.push({stamp,...JSON.parse(document.querySelector('output').textContent||'{}')});
   const move=frame<80;
   const turn=frame>=80&&frame<112?-1:0;
   if(${garden}){
    for(let i=0;i<2;i++)sim(.05,{x:0,z:frame>=8&&frame<35?-1:0,turn:frame>=44&&frame<65?-.19:0,
     jump:false,attack:false,magic:false,interact:i===0&&(frame===3||frame===39)});
   }else if(${dragon}){
    for(let i=0;i<2;i++)sim(.05,{x:0,z:frame<10?-1:0,jump:false,attack:false,magic:false,interact:false});
   }else if(${sky}){
    for(let i=0;i<2;i++)sim(.05,{x:0,z:0,jump:false,attack:false,magic:false,interact:i===0&&frame===7});
   }else if(${chimes}){
    for(let i=0;i<2;i++)sim(.05,{x:0,z:frame<5?-1:0,jump:false,attack:false,magic:false,interact:i===0&&frame===12});
    if(frame===12&&!qa.chimes.shot)throw Error('Missing Cink: '+qa.nearbyAction);
   }else if(${lilies}){
    if(frame===14){
     // The lab has no DOM HUD. Answer through the same game methods.
     qa.interact();
     for(const n of [0,2,1])qa.lilies.choose(qa,n);
     if(!qa.lilies.shot)throw Error('Missing garden reveal');
    }
    for(let i=0;i<2;i++)sim(.05,{x:0,z:frame<8?-1:0,jump:false,attack:false,magic:false,interact:false});
   }else if(${chapter}){
    if(!cut&&frame===${count/2}){
     qa.elapsed=210;
     Object.assign(qa.player,{x:31.25,z:-10});
     Object.assign(qa.wolf,{x:29.65,z:-9});
     qa.mode='paused';cut=true;
     return void queueMicrotask(()=>{qa.mode='playing';});
    }
    for(let i=0;i<2;i++)sim(.05,{x:0,z:0,jump:false,attack:false,magic:false,interact:i===0&&(frame===0||frame===${count/2})});
   }else if(${rescue}){
    for(let i=0;i<2;i++)sim(.05,{x:0,z:frame<6?-1:0,jump:false,attack:false,magic:false,interact:frame===11&&i===0});
   }else if(${fair}){
    for(let i=0;i<2;i++)sim(.05,{x:0,z:frame<5?-1:0,jump:false,attack:false,magic:false,interact:frame===12&&i===0});
    if(frame===13)qa.fair.choose(qa,1);
   }else if(${duet}){
    if(frame===3)qa.song.toggle(qa);
    for(let i=0;i<2;i++)sim(.05,{x:0,z:frame>=62?-1:0,jump:false,attack:false,magic:false,interact:false});
   }else if(${valley}){
    // The transitions move only the QA camera party. Each shot uses normal play inputs.
    if(shot!==Math.floor(frame/28)){
     shot++;
     const [x,z,time]=shot===1?[144,-310,6]:[31.25,-6.5,210];
     qa.elapsed=time;
     Object.assign(qa.player,{x,z,yaw:Math.PI,y:0,vy:0});
     Object.assign(qa.wolf,{x:x-1.6,z:z+1.05,yaw:Math.PI});
     qa.velocity={x:0,z:0};qa.heroSpeed=qa.heroGait=qa.wolfGait=qa.wolfSpeed=0;
     qa.tracks.length=0;qa.particles=[];qa.lightPulse.start=-1;
     qa.cameraYaw=0;qa.mode='paused';
     return void queueMicrotask(()=>{qa.mode='playing';});
    }
    const step=frame%28,walking=step<[19,5,8][shot];
    for(let i=0;i<2;i++)sim(1/24,{x:0,z:walking?-1:0,jump:false,attack:false,
     magic:frame===12&&i===0,interact:false});
   }else if(${party}){
    if(!cut&&frame===36){
     Object.assign(qa.player,{x:0,z:12,yaw:Math.PI});
     Object.assign(qa.wolf,{x:-1.6,z:13,yaw:Math.PI});
     qa.cameraYaw=0;qa.mode='paused';cut=true;
     return void queueMicrotask(()=>{qa.mode='playing';});
    }
    for(let i=0;i<2;i++)sim(1/32,{x:0,z:cut?-1:0,jump:frame===58&&i===0,
     attack:false,magic:frame===46&&i===0,interact:frame===0&&i===0});
   }else sim(.05,{x:0,z:move?-1:0,turn,jump:frame===46,attack:false,magic:frame===${spellAt},interact:false});
   if(${dragon}){
    const cue=dialogue(qa);
    if(cue&&dub.at(-1)?.file!==cue.clip.file)
     dub.push({file:cue.clip.file,url:voiceURL(cue.clip),frame,age:cue.age,line:cue.line});
   }
   for(const event of qa.soundQueue.drain())events.push({event,frame});
   log.push([frame,qa.player.x,qa.player.z,qa.player.y,qa.wolf.x,qa.wolf.z,qa.heroGait,qa.wolfGait,...(${garden}?[qa.butterflies.guiding,qa.butterflies.found]:${dragon}?[qa.dragon.stage,!!qa.dragon.shot]:${sky}?[qa.flightRings.size,qa.sky.course]:${chimes}?[qa.chimes.step,!!qa.chimes.shot]:${lilies}?[qa.lilies.solved.size,!!qa.lilies.shot]:${rescue}?[qa.trail.step,!!qa.trail.shot]:${fair}?[qa.fair.stars.size,qa.fair.active]:${party}?[qa.petTime]:${duet}?[qa.song.notes.size,!!qa.song.shot]:[])]);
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
 const report=await run('({events,log,dub,stage:qa.lantern?.stage})');
 if(garden){
  assert.deepEqual(report.log[8].slice(8),[0,0]);
  assert.deepEqual(report.log.at(-1).slice(8),[-1,1]);
  for(const kind of ['chime','chorus'])assert.ok(report.events.some(({event})=>event.kind===kind));
 }
 if(dragon){
  assert.deepEqual(report.dub.map(v=>v.file),['star3','star4','star6']);
  assert.deepEqual(report.log[0].slice(8),[6,false]);
  assert.ok(report.log.some(x=>x[8]===7&&x[9]));
  assert.deepEqual(report.log.at(-1).slice(8),[7,false]);
  for(const key of ['peep','chime','secret','chorus'])assert.ok(report.events.some(({event})=>event.kind===key));
 }
 if(sky){
  assert.deepEqual(report.log[10].slice(8),[2,2]);
  assert.deepEqual(report.log.at(-1).slice(8),[3,-1]);
  assert.deepEqual(report.events.filter(({event:e})=>e.kind==='ring').map(({event})=>event.animal),[3]);
 }
 if(chimes){
  assert.deepEqual(report.log[12].slice(8),[5,true]);
  assert.deepEqual(report.log.at(-1).slice(8),[5,false]);
  assert.equal(report.events.filter(({event:e})=>e.kind==='chime').length,3);
 }
 if(lilies){
  assert.deepEqual(report.log[14].slice(8),[1,true]);
  assert.deepEqual(report.log.at(-1).slice(8),[1,false]);
  for(const kind of ['secret','chime'])assert.ok(report.events.some(item=>item.event.kind===kind));
 }
 if(rescue){
  assert.deepEqual(report.log[10].slice(8),[25,false]);
  assert.deepEqual(report.log.at(-1).slice(8),[26,true]);
  for(const key of ['peep','splash','chime'])assert.ok(report.events.some(({event})=>event.kind===key));
 }
 if(fair){
  assert.deepEqual(report.log[12].slice(8),[3,0]);
  assert.deepEqual(report.log.at(-1).slice(8),[4,-1]);
  assert.ok(report.events.some(({event})=>event.kind==='secret'));
  assert.ok(report.events.some(({event})=>event.kind==='peep'));
  assert.ok(report.events.some(({event})=>event.kind==='chime'));
 }
 if(duet){
  assert.equal(report.log[0][8],3);
  assert.equal(report.log.at(-1)[8],4);
  assert.equal(report.log.at(-1)[9],false);
  assert.deepEqual(report.events.filter(({event:e})=>e.kind!=='step').map(({event})=>event.kind),['howl','chorus']);
 }
 if(chapter)assert.equal(report.stage,2);
 if(party){
  assert.ok(report.log[0][8]>2&&report.log[36][8]===0);
  assert.ok(report.log.at(-1)[2]<7&&report.log.some(x=>x[3]>.3));
  assert.ok(report.events.some(({event})=>event.kind==='magic'));
 }
 assert.ok(Math.abs(report.log[0][2]-report.log.at(-1)[2])>1);
 if(spellAt>=0||valley)assert.ok(report.events.some(({event})=>event.kind==='magic'),'Spell must actually fire');
 assert.deepEqual(errors,[]);
 await writeFile(dir+'/run.json',JSON.stringify({renderer,fps,...report},null,2));
 if(dragon||garden){
  const frames=await run('window.samples');
  assert.equal(frames.length,count);
  await writeFile(dir+'/capture.json',JSON.stringify(frames,null,2));
 }
 const samples=await run(`(async()=>{
  const ac=new OfflineAudioContext(1,(film.length+10)*${24000/fps},24000);
  const buffer=ac.createBuffer(1,48000,24000);
  let seed=5;const noise=buffer.getChannelData(0);
  for(let i=0;i<noise.length;i++){seed=(seed*16807)%2147483647;noise[i]=seed/1073741824-1;}
  events.forEach(({event,frame},i)=>synthesizeEffect(ac,ac.destination,buffer,event,i,frame/${fps}));
  if(${chimes})for(let i=0;i<16;i++)foxPhrase(ac,ac.destination,qa.desert,true,i,1.2+i*phraseStep);
  for(const cue of dub){
   const buffer=await ac.decodeAudioData(await (await fetch(cue.url)).arrayBuffer());
   const source=ac.createBufferSource(),gain=ac.createGain();
   gain.gain.value=.83;source.buffer=buffer;source.connect(gain);gain.connect(ac.destination);
   source.start(cue.frame/${fps}-cue.age);
  }
  return [...(await ac.startRendering()).getChannelData(0)];
 })()`);
 await writeFile(dir+'/sound.raw',Buffer.from(new Float32Array(samples).buffer));
 console.log({renderer,count,events:report.events.length,end:report.log.at(-1)});
}finally{await close();}
