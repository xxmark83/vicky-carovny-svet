// Fixed views from the in-game camera. No production query hooks or save files.
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {connect} from './chromium.mjs';
const [dir,port,backend='webgpu',profile='high',...wanted]=process.argv.slice(2);
assert.ok(dir&&/^\d+$/.test(port)&&['webgl','webgpu'].includes(backend));
const desert=process.env.DESERT==='1';
const shots={
 guideWing:desert?[-2,4,43,-1,-1]:[0,-10,43,1.27,1.27],
 flower:desert?[8,-.52,45]:[-10,-11.52,45],
 pollen:desert?[0,-72.6,180]:[-36,-72.6,180],
 speaks:[1.65,11.86,22],mira:[1.65,11.86,14],dragon:[1.65,11.86,22],spark:[4.38,8.52,13],runic:desert?[-11,-2.62,207]:[14.8,-6.65,210],
 dragons:desert?[-11,-4.95,210]:[17.25,-11.9,211],prize:[2.64,11.72,12,0,0,-1.12],
 scout:[0,12,12],ascent:[0,12,12],cloud:[0,0,38],skyI:[0,0,12],skyII:[0,0,55],skyIII:[0,0,209],corona:[0,0,28],guide:[0,0,28],
 fox:[0,9.3,17],trio:[0,9.3,17],bell:[0,9.3,17],keeperDusk:[0,9.3,210],
 crown:[0,-443,32],sunheart:[0,-301,22],necklace:[22.2,-38.9,18],
 camp:[-17,-6,32],dune:[-2,12,16],dry:[-27,-52,32],spring:[-25,-56,30],blue:[32,-164,29],sunset:[-24,-234,211],temple:[-1,-282,24],
 lotus:[22.2,-38.9,18],lilies:[22.2,-38.9,18],gold:[-25,-56,30],jewel:[23,-38.3,210,0,0,-1.23],fishway:[24,-24,18],reveal:[22.2,-38.9,18],bloom:[-25,-56,30],
 courier:[24.61,-9.54,208],kiss:[24.61,-9.54,208],soar:[24.61,-9.54,208],
 ripple:[20.55,-39.5,8.64],school:[144,-310,6.94],
 hollow:[19.8,-13.1,14], trail:[22,-26.2,32], stream:[21.4,-38.9,10], moon:[21.4,-38.9,213], drops:[21.55,-41.3,112], family:[21.55,-41.3,18], willow:[137,-320,206,3.14,-1.25],
 bread:[24.61,-9.54,24], otter:[27.42,-201.39,211], daisy:[90.26,-203.04,21], bow:[110.72,-273.54,209],
 baker:[26.9,-8.4,18], pier:[29.3,-200.8,218], garden:[92,-201.5,43], rose:[112.2,-272.4,210],
 hart:[1.2,11.3,12,Math.PI,-.39],rainy:[31.25,-8.7,111],creek:[21.88,-36.3,32],
 festival:[31.25,-8.7,212],
 pet:[31.25,-8,8,0,0,-.96],joy:[31.25,-8,8,0,0,-1.28],
 bestiar:[0,9,10],auri:[0,9,10],step:[0,12,10],
 lipa:[-.4,4.7,10],knot:[31.25,-10,220],delivered:[31.25,-9.6,210],
 keeper:[-.4,5.1,10],keeperNear:[.8,3.8,10,3.14,.21],lamps:[31.25,-8.7,210],morning:[31.25,-8.7,12],
 shower:[0,7,111],fern:[0,-22,14,3.14,1.26],square:[24.7,-199,204],
 pair:[31.25,-8,6,0,0,-.96],friends:[31.25,-8,6,0],oaks:[-7,-15,6,3.14,.28],glade:[0,-22,6,3.14,1.26],shore:[137,-320,6,3.14,-1.25],
 gate:[0,12],grove:[0,-4],house:[31.25,-8],bridge:[60.8,-222],
 castle:[0,-443],night:[31.25,-8,221],magic:[0,8],bank:[144,-310],pool:[21.88,-36.3]
};
const {cdp,run,wait,frame,errors,close}=await connect();
await mkdir(dir,{recursive:true});
try{
 await cdp('Runtime.enable');await cdp('Log.enable');await cdp('Page.enable');
 await cdp('Emulation.setDeviceMetricsOverride',{width:960,height:540,deviceScaleFactor:1,mobile:false});
 await cdp('Page.navigate',{url:'http://127.0.0.1:'+port+'/qa/playtest.html?qa=1&profile='+profile+'&backend='+backend+(process.env.GEOMETRY?'&geometry=1':'')});
 await wait("!!window.qa && !!document.querySelector('canvas')?.dataset.firstFrameMs");
 await run("[...document.querySelectorAll('button')].find(x=>x.textContent==='"+(desert?'desert':'entrance')+"').click()");
 await wait("qa.mode==='playing' && qa.desert==="+desert+" && !!document.querySelector('canvas')?.dataset.firstFrameMs");
 await run(`
 document.querySelector('#panel').style.display='none';
 document.querySelector('output').style.display='none';
 window.sim=qa.update.bind(qa);qa.update=()=>{};
 window.place=([x,z,t=6,yaw=Math.PI,look=0,side=-1.6])=>{
  qa.mode="paused";
  qa.flying=qa.landing=false;qa.flightRings.clear();qa.sky?.reset();
  if(qa.butterflies){qa.butterflies.guiding=qa.butterflies.opened=-1;qa.butterflies.found=0;}
  if(qa.dragon){qa.dragon.stage=0;qa.dragon.stop();}
  if(qa.chimes){qa.chimes.shot=null;qa.chimes.step=0;}
  Object.assign(qa.player,{x,z,yaw,y:0,vy:0});
  Object.assign(qa.wolf,{x:x+side,z:z+(side===-1.6?1.05:.23),yaw});
  qa.elapsed=t;qa.cameraYaw=look;qa.magicCooldown=0;qa.invulnerable=0;qa.lightPulse.start=-1;
  qa.velocity.x=qa.velocity.z=qa.heroGait=qa.heroSpeed=qa.wolfGait=qa.wolfSpeed=0;
  qa.tracks.length=0;qa.particles=[];qa.guide.until=0;
  qa.wolfMood='follow';qa.wolfMoodTime=0;qa.heroGesture='none';qa.heroGestureTime=0;
  qa.heroReaction='calm';qa.heroReactionTime=0;qa.petTime=0;
  if(qa.lantern){qa.lantern.stage=0;qa.lantern.shot=null;}
  return {x,z,yaw,look,canWalk:qa.canMove(qa.player)};
 };
 `);
 const log={};
 const captured=new Set();
 // Step through postcard views in the simulation's own frame callback. Read back the
 // canvas before the browser discards it. No browser extension or production flag.
 if(process.env.POSTCARDS){
  const route=wanted.map(name=>({name,coords:shots[name]}));
  assert.ok(route.length&&route.every(r=>!!r.coords));
  assert.ok(!wanted.slice(0,-1).some(n=>n==='crown'||n==='sunheart'),'Run the victory scene last');
  await run(`
   window.postcards={};
   const scenes=${JSON.stringify(route)};
   const songs=${process.env.CHORUS?'true':'false'};
   const firstGuardian=qa.enemies[0].hp;
   const src=document.querySelector('canvas'),out=document.createElement('canvas');
   out.width=960;out.height=540;
   const ctx=out.getContext('2d',{willReadFrequently:true});
   let last=-1,step=0,position;
   qa.update=()=>{
    if(last===document.timeline.currentTime||!scenes.length||window.holdFrame)return;
    last=document.timeline.currentTime;
    const {name,coords}=scenes[0];
    if(step===0){
     position=place(coords);
     if(name==='scout'){
      const p=qa.layout.gems[0];
      position=place([p.x-.72,p.z+5.25,28]);
      qa.flightRings=new Set([0,1,2]);
     }
     if(['ascent','cloud','skyI','skyII','skyIII','corona','guide'].includes(name)){
      const i={skyII:1,skyIII:2,corona:2}[name]??0;
      const r=qa.layout.rings[i],a=[qa.desert?.35:-.65,qa.desert?-.49:.245,qa.desert?.64:-.453][i];
      const range=name==='corona'?-3:name==='cloud'?42:name==='guide'?17:11;
      const x=name==='ascent'?0:r.x+Math.sin(a)*range,z=name==='ascent'?12:r.z+Math.cos(a)*range;
      const look=name==='ascent'?0:a;
      qa.cameraYaw=look;qa.flying=true;qa.flightY=qa.flightTargetY=qa.flightPlane;
      Object.assign(qa.player,{x,z,yaw:Math.PI+look,y:qa.flightPlane-qa.floor({x,z})});
      qa.flightRings=new Set([0,1,2].slice(0,name==='corona'?3:i));
      if(qa.sky&&name==='corona'){qa.sky.cross(qa,i);qa.sky.at-=.78;}
      if(qa.sky&&name==='guide'){qa.sky.toggle(qa);qa.walking=true;}
      else qa.walking=false;
      position={x,z,look,yaw:qa.player.yaw,canWalk:true,y:qa.flightPlane};
     }
     qa.auriLanding=null;
     if(qa.song){
      qa.song.stop();qa.song.notes.clear();qa.friendIdle=0;
     }
     if(['guideWing','flower','pollen'].includes(name)){
      qa.mode='playing';
      if(name==='pollen')qa.butterflies.found=1;
      if(!qa.butterflies.interact(qa))throw Error('Missing garden at '+name);
      qa.butterflies.at-=name==='pollen'?2.27:1.55;
      qa.butterflies.started-=1.82;
      qa.mode='paused';
     }
     if(name==='runic')qa.dragon.stage=4;
     if(name==='spark')qa.dragon.stage=1;
     if(name==='prize')qa.dragon.stage=7;
     if(name==='festival')qa.lantern.stage=2;
     if(name==='pet'){qa.petTime=1.3;qa.wolfMood='pet';}
     if(name==='joy'){qa.react('joy',1.2);qa.heroGesture='gem';qa.heroGestureTime=1.2;qa.wolfMood='happy';}
     if(name==='step'){qa.heroSpeed=5;qa.heroGait=2;qa.wolfGait=1;qa.wolfSpeed=5;}
     if(name==='auri')qa.auriLanding={x:1.55,z:4.7,age:3.2};
     if(name==='bestiar'){
      Object.assign(qa.enemies[0],{x:-1.55,z:4.85,yaw:0});
      Object.assign(qa.enemies[4],{x:1.45,z:4.6,yaw:0});
     }
    }
    if(step===1){
     qa.mode='playing';
     if(qa.trail){
      qa.trail.stop();qa.trail.step=-1;qa.trail.running=false;
      if(name==='trail'){qa.trail.step=13;qa.trail.running=true;}
      if(name==='family'||name==='drops'){
       qa.trail.step=25;qa.interact();
       if(!qa.trail.shot)throw Error('Missing family shot');
       qa.trail.shot.at-=name==='family'?4.14:1.75;
      }
     }
     if(qa.fair){
      qa.fair.stars.clear();qa.fair.release=null;qa.fair.visit=null;
      if(name==='ripple'||name==='school')qa.fair.stars=new Set([0,1,2,3]);
      if(['courier','kiss','soar'].includes(name)){
       qa.interact();qa.fair.choose(qa,1);
       const age={courier:1.14,kiss:2.72,soar:3.98}[name];
       qa.elapsed+=age;
       if(qa.fair.visit)qa.fair.visit.at=qa.elapsed-age;
      }
      if(name==='lamps'||name==='bow'||name==='rose'){
       const index=name==='lamps'?0:3;
       qa.fair.stars=new Set(index?[0,1,2,3]:[0]);
       qa.fair.release={index,at:qa.elapsed-2.85};
      }
     }
     if(qa.desert)qa.shrines=new Set(name==='dry'?[]:[0,1,2]);
     if(['lotus','lilies','jewel','reveal','fishway','necklace'].includes(name))qa.fair.stars=new Set([0]);
     if(qa.lilies){
      qa.lilies.shot=null;qa.lilies.solved=new Set();
      if(['lilies','jewel','gold','reveal','bloom','necklace'].includes(name))qa.lilies.solved.add(0);
      if(name==='reveal'||name==='bloom'||name==='necklace')qa.lilies.shot={index:0,at:qa.elapsed-(name==='necklace'?4.21:3.23),yaw:qa.cameraYaw};
     }
      if(name==='dragon'||name==='dragons'||name==='speaks'){
       if(name==='dragons'){qa.dragon.stage=6;qa.dragon.advance(qa);}else qa.interact();
       if(!qa.dragon.shot)throw Error('Missing dragon scene '+qa.nearbyAction);
       qa.dragon.shot.at-=name==='speaks'?.92:name==='dragon'?1.82:3.42;
      }
     if(qa.chimes&&['fox','trio','bell','keeperDusk'].includes(name)){
      qa.chimes.step=name==='trio'||name==='keeperDusk'?4:0;
      qa.interact();
      if(!qa.chimes.shot)throw Error('Missing chime conversation: '+qa.nearbyAction);
      if(name==='bell')qa.interact();
      else qa.chimes.shot.at-=name==='fox'?1.61:3.71;
     }
     if(songs&&['gate','hart','bridge','bank','fern'].includes(name)){
      qa.enemies[0].hp=name==='fern'?0:firstGuardian;
      if(name==='bridge')qa.song.notes=new Set([0,1,3]);
      qa.song.toggle(qa);
      if(!qa.song.shot)throw Error('Missing song at '+name);
      const age={gate:1.19,hart:3.98,bank:2.55,bridge:4.28,fern:1.14}[name];
      qa.elapsed+=age;qa.song.tick(qa,{x:0,z:0});
     }
     if(['lipa','knot','delivered'].includes(name)){
      qa.lantern.stage=name==='lipa'?0:1;qa.interact();qa.elapsed+=name==='delivered'?7:2.1;
     }
    }
    const ending=name==='sunheart'||name==='crown';
     if(step===2&&ending){
      const c=qa.layout.chest;
      qa.gems=new Set(qa.layout.gems.map((_,i)=>i));qa.shrines=new Set([0,1,2]);
      qa.enemies.forEach(e=>e.hp=0);Object.assign(qa.player,c);qa.interact();
      qa.portalTime=3.82;qa.finaleBloom=1;
      Object.assign(qa.wolf,{x:c.x+1.6,z:c.z+2.55,yaw:.15});
      if(qa.mode!=='won')throw Error('No finale');
     }
    step++;
    if(step===(ending?11:name==='shower'||name==='gate'?8:6)){
     window.holdFrame=true;
     queueMicrotask(async()=>{
      ctx.clearRect(0,0,960,540);
      ctx.drawImage(src,0,0,960,540);
      if(!ctx.getImageData(480,270,1,1).data[3]&&src.dataset.renderer==='WebGPU'){
       // Some headless compositors return transparent pixels for drawImage.
       // Read back the renderer's actual COPY_SRC surface before presentation.
       const context=src.getContext('webgpu'),{device,format}=context.getConfiguration();
       const texture=context.getCurrentTexture(),{width,height}=texture;
       const stride=Math.ceil(width*4/256)*256;
       const buffer=device.createBuffer({size:stride*height,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});
       try{
        const encoder=device.createCommandEncoder();
        encoder.copyTextureToBuffer({texture},{buffer,bytesPerRow:stride},[width,height]);
        device.queue.submit([encoder.finish()]);
        await buffer.mapAsync(GPUMapMode.READ);
        const pixels=new Uint8Array(buffer.getMappedRange());
        const image=new ImageData(width,height);
        for(let y=0;y<height;y++)image.data.set(pixels.subarray(y*stride,y*stride+width*4),y*width*4);
        if(format.startsWith('bgra'))for(let i=0;i<image.data.length;i+=4){
         const red=image.data[i+2];image.data[i+2]=image.data[i];image.data[i]=red;
        }
        const raw=new OffscreenCanvas(width,height);
        raw.getContext('2d').putImageData(image,0,0);
        ctx.drawImage(raw,0,0,960,540);
       }finally{buffer.destroy();}
      }
      const data=JSON.parse(document.querySelector('output').textContent);
      postcards[name]={...data,position,audit:window.geometryAudit?.(),stage:qa.lantern.stage,png:out.toDataURL().split(',')[1]};
      window.holdFrame=false;
      scenes.shift();step=0;
     });
    }
   };true;
  `);
  for(const name of wanted){
   await wait('!!postcards.'+name);
   const {position,stage,drawCalls,triangles,width,height,backend:actual,png,audit}=await run('postcards.'+name);
   assert.ok(position.canWalk);
   if(name==='lipa'||name==='knot'||name==='delivered')assert.equal(stage,name==='lipa'?1:2);
   assert.equal(actual,backend==='webgl'?'WebGL2':'WebGPU');
   assert.ok(png.length>40000,'Blank screenshot: '+name);
   assert.ok(!captured.has(png),'Repeated screenshot: '+name);
   captured.add(png);
   await writeFile(dir+'/'+name+'.png',Buffer.from(png,'base64'));
   log[name]={position,drawCalls,triangles,width,height,backend:actual};
   if(audit)await writeFile(dir+'/'+name+'-geometry.json',JSON.stringify(audit,null,2));
   console.log(name,drawCalls,triangles);assert.deepEqual(errors,[]);
   await writeFile(dir+'/views.json',JSON.stringify(log,null,2));
  }
 }else{
 for(const name of wanted.length?wanted:Object.keys(shots)){
  assert.ok(name in shots);
  const position=await run('place('+JSON.stringify(shots[name])+')');
  assert.ok(position.canWalk,"Review location must be walkable");
  await frame(2);await run("qa.mode='playing'");
  if(['lipa','knot','delivered'].includes(name)){
   await run("qa.lantern.stage="+(name==='lipa'?0:1)+";qa.interact();qa.elapsed+="+(name==='delivered'?7:2.1));
   assert.equal(await run("qa.lantern.stage"),name==='lipa'?1:2);
   await frame(7);
  }
  if(name==='magic')await run("for(let i=0;i<8;i++)sim(.05,{x:0,z:0,jump:false,attack:false,magic:i===0,interact:false})");
  await frame(name==='gate'?6:4);
  const shot=await cdp('Page.captureScreenshot',{format:'png'});
  await writeFile(dir+'/'+name+'.png',Buffer.from(shot.data,'base64'));
  const info=await run("JSON.parse(document.querySelector('output').textContent)");
  assert.equal(info.backend,backend==='webgl'?'WebGL2':'WebGPU');
  log[name]={position,drawCalls:info.drawCalls,triangles:info.triangles,width:info.width,height:info.height,backend:info.backend};
  console.log(name,log[name]);assert.deepEqual(errors,[]);
  await writeFile(dir+'/views.json',JSON.stringify(log,null,2));
 }
 }
}finally{await close();}
