// Optional offline rebuild. See MAGIC_KINGDOM.md for pinned tool versions and the input directory.
import {NodeIO} from '@gltf-transform/core';
import {weld,dedup,prune,compactPrimitive,textureCompress,simplify} from '@gltf-transform/functions';
import {MeshoptSimplifier} from 'meshoptimizer';
import sharp from 'sharp';
import {mkdir,stat} from 'node:fs/promises';
import assert from 'node:assert/strict';
const [from,to,...names]=process.argv.slice(2);
assert.ok(from&&to&&from!==to&&names.length>0);
await mkdir(to,{recursive:true});
const io=new NodeIO();
const caps={hare:[640,7800],hedgehog:[640,3900],tortoise:[640,7300],arch:[768,8000],lantern:[512,3400],shrine:[640,6300],chest:[768,6100],pink:[512,4100],mill:[896,10500],tower:[768,7900],tree:[768,7300],dragon:[1024,15200],palace:[1024,13500],sword:[768,4500],cottage:[1024,12500],rock:[768,5600]};
await MeshoptSimplifier.ready;
for(const name of names){
 const [edge,max]=caps[name]??[768,14500];
 const doc=await io.read(from+'/'+name+'.glb'),r=doc.getRoot();
 assert.equal(r.listMeshes().length,1);assert.equal(r.listMaterials().length,1);
 const mesh=r.listMeshes()[0];assert.equal(mesh.listPrimitives().length,1);
 const p=mesh.listPrimitives()[0],pos=p.getAttribute('POSITION');
 if(name==='mill'||name==='arch'){
  const ix=p.getIndices(),old=ix.getArray(),next=[];
  for(let i=0;i<old.length;i+=3){
   const pts=[0,1,2].map(j=>pos.getElement(old[i+j],[]));
   const drop=name==='arch'?pts.some(v=>v[2]<.006||v[1]<-.409):pts.every(v=>v[1]<-.308)&&pts.some(v=>Math.hypot(v[0],v[2])>.457||v[1]<-.34);
   if(!drop)next.push(old[i],old[i+1],old[i+2]);
  }
  ix.setArray(new Uint16Array(next));
 }
 compactPrimitive(p);
 const mat=r.listMaterials()[0];assert.ok(mat.getBaseColorTexture());
 mat.setNormalTexture(null).setMetallicRoughnessTexture(null).setOcclusionTexture(null).setEmissiveTexture(null);
 mat.setRoughnessFactor(.8).setMetallicFactor(0);
 for(const p of mesh.listPrimitives())p.setAttribute('TANGENT',null);
 await doc.transform(prune(),dedup(),weld());
 const count=()=>mesh.listPrimitives()[0].getIndices().getCount()/3;
 const before=count();
 if(before>max)await doc.transform(simplify({simplifier:MeshoptSimplifier,ratio:max/before,error:.0025,lockBorder:false}));
 await doc.transform(textureCompress({encoder:sharp,targetFormat:'jpeg',resize:[edge,edge],quality:name==='sword'?90:84}),prune());
 assert.equal(r.listTextures().length,1);assert.equal(r.listTextures()[0].getMimeType(),'image/jpeg');
 const file=to+'/'+name+'-v1.glb';
 await io.write(file,doc);
 console.log(name,before,count(),(await stat(file)).size);
}
