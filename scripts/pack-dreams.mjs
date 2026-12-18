// Run from a separate tools folder with the pinned glTF Transform and sharp versions in MAGIC_KINGDOM.md.
import {NodeIO} from '@gltf-transform/core';
import {weld,dedup,prune,textureCompress,simplify,flatten,transformPrimitive} from '@gltf-transform/functions';
import {MeshoptSimplifier} from 'meshoptimizer';
import sharp from 'sharp';
import {mkdir,stat} from 'node:fs/promises';
import assert from 'node:assert/strict';
const [from,to,...names]=process.argv.slice(2);
assert.ok(from&&to&&from!==to&&names.length);
await mkdir(to,{recursive:true});
const io=new NodeIO();
await MeshoptSimplifier.ready;
for(const name of names){
 const doc=await io.read(from+'/'+name+'.glb'),r=doc.getRoot();
 assert.equal(r.listMeshes().length,1);assert.equal(r.listMaterials().length,1);
 await doc.transform(flatten());
 const mesh=r.listMeshes()[0],node=r.listNodes().find(n=>n.getMesh()===mesh);
 assert.equal(mesh.listPrimitives().length,1);
 const p=mesh.listPrimitives()[0],mat=p.getMaterial();
 transformPrimitive(p,node.getWorldMatrix());node.setTranslation([0,0,0]).setScale([1,1,1]).setRotation([0,0,0,1]);
 const pos=p.getAttribute('POSITION'),min=pos.getMin([]),max=pos.getMax([]),height=max[1]-min[1];
 // Keep the pivot under the feet, with the exporter's front along +Z.
 const s=1/height;
 transformPrimitive(p,[s,0,0,0,0,s,0,0,0,0,s,0,-s*(min[0]+max[0])/2,-s*min[1],-s*(min[2]+max[2])/2,1]);
 node.setName(name);mesh.setName(name);mat.setName(name+'-paint');
 assert.ok(mat.getBaseColorTexture());
 mat.setNormalTexture(null).setMetallicRoughnessTexture(null).setOcclusionTexture(null).setEmissiveTexture(null);
 mat.setRoughnessFactor(.73).setMetallicFactor(.025);
 p.setAttribute('TANGENT',null);
 await doc.transform(prune(),dedup(),weld());
 const count=()=>mesh.listPrimitives()[0].getIndices().getCount()/3;
 const before=count(),hero=['spark','golem','bot','pup','pixie'].includes(name);
 const tiny=['pick','prism','leafgem','icegem','amethyst','goldgem','heartgem','berry','tonic','jade','honey','geode'].includes(name);
 const boss=name==='oakking'||name==='sunking';
 const budget=boss?9400:hero?7600:tiny?3100:5700,edge=boss?896:hero?768:tiny?448:640;
 if(before>budget)await doc.transform(simplify({simplifier:MeshoptSimplifier,ratio:budget/before,error:.009,lockBorder:false}));
 await doc.transform(textureCompress({encoder:sharp,targetFormat:'jpeg',resize:[edge,edge],quality:86}),prune());
 assert.equal(r.listTextures().length,1);assert.equal(r.listTextures()[0].getMimeType(),'image/jpeg');
 const file=to+'/'+name+'-v1.glb';
 await io.write(file,doc);
 console.log(name,before,count(),(await stat(file)).size);
}
