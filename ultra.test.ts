import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Color,Vector3} from 'three';
import {cellKey,LANTERN_KIND,type BuildCell} from './building.ts';
import {buildSurface} from './buildSurface.ts';
import {blockLight} from './blockLight.ts';
import {ownDevice} from './deviceLifetime.ts';
import {glowPyramid} from './glowPyramid.ts';
import {texture} from 'three/tsl';
import {Texture} from 'three';

const cells=(x:number,y:number,z:number)=>Array.from({length:x*y*z},(_,i)=>({
 x:i%x-1,y:Math.floor(i/x)%y,z:Math.floor(i/(x*y))-1,kind:1
}));
function mesh(batch:BuildCell[],light=(_:BuildCell)=>new Color(),ext=(_:BuildCell)=>0){
 const occupied=new Set(batch.map(cellKey));
 return buildSurface(batch,p=>occupied.has(cellKey(p)),light,ext);
}
test('greedy exterior preserves the complete 1800-block envelope with outward winding and repeating UVs',()=>{
 const g=mesh(cells(15,8,15));
 assert.equal(g.index!.count,36);g.computeBoundingBox();
 assert.deepEqual(g.boundingBox!.min.toArray(),[-1.5,0,-1.5]);
 assert.deepEqual(g.boundingBox!.max.toArray(),[13.5,8,13.5]);
 assert.equal(Math.max(...g.attributes.uv.array),15);
 for(let i=0;i<36;i+=3){
  const [a,b,c]=[0,1,2].map(j=>new Vector3().fromBufferAttribute(g.attributes.position,g.index!.getX(i+j)));
  const normal=new Vector3().fromBufferAttribute(g.attributes.normal,g.index!.getX(i));
  assert.ok(b.sub(a).cross(c.sub(a)).dot(normal)>0);
 }
 g.dispose();
});
test('surface keeps window reveals, lamp gradients and foundations',()=>{
 const box=cells(3,3,1),wall=mesh(box.filter((_,i)=>i!==4));
 assert.ok(wall.index!.count>36);
 const lit=mesh(box,c=>new Color(c.y===1?'red':'white'));
 assert.ok(lit.index!.count>36);
 const sloped=mesh(box,undefined,c=>c.y?0:.37);
 sloped.computeBoundingBox();assert.ok(Math.abs(sloped.boundingBox!.min.y+.37)<.00001);
 for(const g of [wall,lit,sloped])g.dispose();
});
test('lantern light decays and transparent tiles do not shade masonry',()=>{
 const a={x:0,y:0,z:0,kind:2};
 const lamp={...a,y:1,kind:LANTERN_KIND};
 const lit=blockLight([lamp]);
 assert.ok(lit(a).r>lit({...a,x:1}).r);
 assert.ok(lit({...a,x:1}).r>lit({...a,x:2}).r);
 assert.equal(lit({...a,x:4}).r,1);
 assert.equal(blockLight([{...a,y:1,kind:27}])(a).r,1);
 assert.ok(blockLight([{...a,y:1}])(a).r<1);
});
test('device teardown runs exactly once, even after a renderer error',()=>{
 let actual=0,released=0;
 const r={dispose(){actual++;throw new Error('test');}};
 const closed=ownDevice(r,{destroy(){released++;}});
 assert.equal(closed(),false);assert.throws(()=>r.dispose(),/test/);
 r.dispose();assert.equal(actual,1);assert.equal(released,1);assert.equal(closed(),true);
});
test('glow allocation is bounded across repeated canvas and orientation changes',()=>{
 const input=new Texture(),fx=glowPyramid(texture(input));
 for(let i=0;i<20;i++){
  assert.equal(fx.resize(896,504),1199744);assert.equal(fx.resize(504,896),1199744);
  assert.equal(fx.resize(1,1),32);
  assert.ok(fx.resize(1179,2556)<1179*2556*3);
 }
 fx.dispose();input.dispose();
});

import {BoxGeometry,InstancedMesh,PerspectiveCamera,Float32BufferAttribute} from 'three';
import {forestBatch} from './forestBatch.ts';
import {skylineCrown} from './skylineCrown.ts';
test('skyline rows cross only one LOD boundary at a time and survive landing and takeoff',()=>{
 const shape=new BoxGeometry(2,8,2).translate(0,4,0);
 const color=new Float32Array(shape.attributes.position.count*3).fill(.6);
 shape.setAttribute('color',new Float32BufferAttribute(color,3));
 const farTree=skylineCrown(shape)!;
 assert.equal(farTree.index!.count,40*3);
 assert.ok(Array.from(farTree.attributes.position.array).every(Number.isFinite));
 const batch=forestBatch([{p:[0,0,-290],s:[1,1,1],c:'#ffffff'}],shape);
 const near=new InstancedMesh(shape,undefined,1),far=new InstancedMesh(shape,undefined,1),sky=new InstancedMesh(farTree,undefined,1);
 const camera=new PerspectiveCamera(65,1.77,.1,1000);
 const at=(z:number,flight:boolean)=>{
  camera.position.set(0,4,z);camera.updateMatrixWorld();
  batch(camera,near,far,false,flight,undefined,sky);
  return [near.count,far.count,sky.count];
 };
 assert.deepEqual(at(0,true),[0,0,1]);
 assert.deepEqual(at(-32,true),[0,0,1]);
 assert.deepEqual(at(-50,true),[0,1,0]);
 assert.deepEqual(at(-32,true),[0,1,0]);
 assert.deepEqual(at(0,false),[0,0,0]);
 assert.deepEqual(at(-260,false),[1,0,0]);
 assert.deepEqual(at(0,true),[0,0,1]);
 for(const m of [near,far,sky])m.dispose();
 shape.dispose();farTree.dispose();
});
