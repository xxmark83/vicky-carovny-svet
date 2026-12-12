// Offline packaging of the two commissioned Meshy animations. Requires ImageMagick.
// The GLB is self contained. No game client or build needs access to a service.
import {tmpdir} from 'node:os';
import {mkdtempSync,rmSync,readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const [src,dest]=process.argv.slice(2);
const b=readFileSync(src),jsonEnd=20+b.readUInt32LE(12);
const doc=JSON.parse(b.subarray(20,jsonEnd));
assert.ok(doc.animations.length===2 && doc.skins.length===1 && doc.images.length===1);
assert.equal(doc.images[0].mimeType,'image/jpeg');
assert.ok(!doc.buffers.some(x=>x.uri)&&doc.buffers.length===1);
const binary=b.subarray(jsonEnd+8);
const buffers=[];
let offset=0;
doc.bufferViews.forEach((v,i)=>{
 const start=v.byteOffset??0;
 let view=binary.subarray(start,start+v.byteLength);
 if(i===doc.images[0].bufferView){
  const temp=mkdtempSync(tmpdir()+'/cast-');
  try{
   writeFileSync(temp+'/atlas.jpg',view);
   execFileSync('convert',[temp+'/atlas.jpg','-resize','1024x1024>','-strip','-quality','89',temp+'/small.jpg'],{stdio:'inherit'});
   view=readFileSync(temp+'/small.jpg');
  }finally{rmSync(temp,{recursive:true});}
 }
 v.byteOffset=offset;
 v.byteLength=view.length;
 const pad=(4-view.length%4)%4;
 buffers.push(view,Buffer.alloc(pad));
 offset+=view.length+pad;
});
doc.buffers[0].byteLength=offset;
doc.asset.copyright='Original forest characters for Vikousek, generated and rigged with Meshy';
const json=Buffer.from(JSON.stringify(doc));
const header=Buffer.from(b.subarray(0,20));
const binHeader=Buffer.from(b.subarray(jsonEnd,jsonEnd+8));
const pad=Buffer.alloc((4-json.length%4)%4,32);
header.writeUInt32LE(28+json.length+pad.length+offset,8);
header.writeUInt32LE(json.length+pad.length,12);
binHeader.writeUInt32LE(offset,0);
writeFileSync(dest,Buffer.concat([header,json,pad,binHeader,...buffers]));
console.log(dest,b.length,header.readUInt32LE(8),doc.animations.map(a=>a.name));
