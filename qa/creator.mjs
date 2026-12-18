import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {firstPart,parts} from '../creatorCatalog.ts';
import {normalizeToy,creatorGeometry} from '../creatorGeometry.ts';
import {prepareParty,instance} from '../partyModels.ts';
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:384,height:384,close(){}});
const files=(await readdir('public/cast')).filter(x=>/^toy\d\d-v1\.glb$/.test(x));
assert.equal(files.length,84);
const hashes=new Set();let bytes=0,triangles=0;
for(const item of parts){
 const id=item.kind-firstPart,role='toy'+String(id).padStart(2,'0');
 const block=creatorGeometry(item);assert.ok(block.attributes.position.array.every(Number.isFinite));
 block.dispose();
 if(id===67){assert.equal(item.shape,'rock');continue;}
 const data=await readFile('public/cast/'+role+'-v1.glb');
 bytes+=data.length;hashes.add(createHash('sha256').update(data).digest('hex'));
 assert.ok(data.length<=260000,role);
 const json=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)));
 assert.equal(json.meshes.length,1);assert.equal(json.images.length,1);
 assert.ok(json.images[0].bufferView!==undefined&&!json.images[0].uri&&!json.buffers[0].uri);
 const template=prepareParty(await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer,''),role);
 const a=instance(template,role),b=instance(template,role);
 assert.equal(a.surface.geometry,b.surface.geometry);assert.equal(a.material.map,b.material.map);
 const g=normalizeToy(a.surface.geometry,item),n=g.index.count/3;
 assert.ok(n>160&&n<=4200,role+' triangle budget');triangles+=n;
 assert.ok(g.index.array.every(v=>v<g.attributes.position.count));
 for(const name of ['position','normal','uv'])assert.ok(g.attributes[name].array.every(Number.isFinite),role+' '+name);
 assert.ok(g.boundingBox.min.y>=-.501&&g.boundingBox.max.y<1.8,role);
 a.dispose();b.dispose();g.dispose();a.surface.geometry.dispose();a.material.map.dispose();a.material.dispose();
}
assert.equal(hashes.size,84);assert.ok(bytes<12000000);
console.log('Verified 84 unique textured GLBs and one procedural horse.',bytes,'bytes,',triangles,'triangles.');
