// Render the shipped synthesis code at a deterministic sample rate in Chromium.
import {connect} from './chromium.mjs';
import {build} from 'esbuild';
import assert from 'node:assert/strict';
const bundle=await build({entryPoints:['chimeScore.ts'],bundle:true,write:false,globalName:'suite',format:'iife'});
const {run,close,errors}=await connect();
try{
 const report=await run(bundle.outputFiles[0].text+`
 (async()=>{
  const results=[];
  for(const name of ['wood','dunes','left','right']){
   const ac=new OfflineAudioContext(2,24000*6.4,24000);
   if(name==='wood'||name==='dunes'){
    for(let i=0;i<16;i++)suite.foxPhrase(ac,ac.destination,name==='dunes',true,i,i*suite.phraseStep);
   }else suite.ringAt(ac,ac.destination,{pan:name==='left'?-.8:.8,volume:.06,frequency:660,muted:false});
   const clip=await ac.startRendering();
   const channels=[0,1].map(i=>{
    let peak=0,power=0,tail=0;
    for(const [j,v] of clip.getChannelData(i).entries()){
     peak=Math.max(peak,Math.abs(v));power+=v*v;
     if(j>=clip.length-2400)tail=Math.max(tail,Math.abs(v));
    }
    return {peak,rms:Math.sqrt(power/clip.length),tail};
   });
   results.push({name,channels});
  }
  return results;
 })()`);
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify(report,null,2));
 for(const {channels} of report)for(const {peak,rms,tail} of channels){
  assert.ok(peak>.001&&peak<.95&&rms>0&&tail===0);
 }
 assert.notEqual(report[0].channels[0].rms,report[1].channels[0].rms);
 const [left,right]=report.slice(2).map(p=>p.channels);
 assert.ok(left[0].rms>left[1].rms*4);
 assert.ok(right[1].rms>right[0].rms*4);
}finally{await close();}
