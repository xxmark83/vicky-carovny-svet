// node --import tsx qa/wolf-gait.mjs [baseline checkout]
// Sample off the calibration knots, in model space over a flat floor.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import {Box3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {wolfResponse} from '../lantern.ts';
import {Game} from '../game.ts';
import {prepareParty,instance} from '../partyModels.ts';
import {poseWolf} from '../partyMotion.ts';
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:1024,height:1024,close(){}});
const data=await readFile('public/cast/wolf-v1.glb');
const source=await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer,'');
const asset=prepareParty(source,'wolf');
const g=new Game();g.mode='playing';
function check(pose){
 const rig=instance(asset,'wolf');
 const summary=[];
 for(const speed of [1.5,2.1,2.625,3.15,4.5]){
  g.wolfSpeed=speed;
  const heights=[];
  for(let f=0;f<48;f++){
   const t=(f+.5)/48;
   g.wolfGait=t*2*Math.PI;
   pose(rig,g,t,.25,false,wolfResponse(t,0,false,0),undefined,.45);
   rig.scene.updateMatrixWorld(true);rig.surface.skeleton.update();
   heights.push(1000*new Box3().setFromObject(rig.scene,true).min.y);
  }
  const clipped=heights.map(y=>Math.max(0,-y));
  const mean=values=>Math.round(values.reduce((a,b)=>a+b)/values.length*100)/100;
  summary.push({speed,meanClipMm:mean(clipped),maxClipMm:Math.round(Math.max(...clipped)),
   meanAbsHeightMm:mean(heights.map(Math.abs)),peakMm:Math.round(Math.max(...heights))});
 }
 rig.dispose();
 return summary;
}
const current=check(poseWolf);
const baseline=process.argv[2]&&check((await import(pathToFileURL(resolve(process.argv[2],'partyMotion.ts')).href)).poseWolf);
console.log(JSON.stringify({samplesPerSpeed:48,baseline,current},null,2));
assert.ok(current[0].meanAbsHeightMm<8&&current[2].meanAbsHeightMm<8);
assert.ok(current[4].peakMm>90&&current[4].maxClipMm<23);
if(baseline)assert.ok(current[0].meanAbsHeightMm<baseline[0].meanAbsHeightMm);
