import test from 'node:test';
import assert from 'node:assert/strict';
import {uniformWrites} from './uniformWrites.ts';
import {getEngine,canAdapt} from './engineMode.ts';

test('adaptive resolution requires explicit selection',()=>{
 for(const mode of [null,'','auto','benchmark','optimized','original','invalid'])
  assert.equal(canAdapt(getEngine(mode)),false);
 assert.equal(canAdapt(getEngine('adaptive')),true);
});

test('uniform transfers are bit exact and bounded across remounts, offsets, signed zero, NaN and replacement buffers',()=>{
 const source=new Float32Array(new ArrayBuffer(4096+32),16,1024);
 const original=new Uint32Array(source.buffer,16,1024);
 const binding={isUniformBuffer:true,buffer:source};
 let calls=0,bytes=0;
 const make=()=>({usage:72,size:4096,words:new Uint32Array(1024)});
 let target=make();
 const upload=uniformWrites(()=>target,b=>{
  target.words.set(new Uint32Array(b.buffer.buffer,b.buffer.byteOffset,b.buffer.length));calls++;bytes+=b.buffer.byteLength;
 },(gpu,offset,words,start,count)=>{
  assert.equal(offset%4,0);assert.equal(offset,start*4);
  gpu.words.set(words.subarray(start,start+count),offset/4);calls++;bytes+=count*4;
 },72);
 upload(binding);upload(binding);assert.equal(calls,1);
 original[1]=0x80000000;upload(binding);assert.equal(bytes,4100);
 original[1]=0x7fc04321;upload(binding);upload(binding);assert.equal(bytes,4104);
 for(let i=0;i<1800;i++){
  if(i%111===0)target=make();
  if(i%3)original[i*17%1024]=i;
  if(i%5===0)original[(i*71)%1024]=~i;
  upload(binding);assert.deepEqual(target.words,original);
 }
 binding.buffer=new Float32Array(1024);upload(binding);assert.ok(target.words.every(v=>v===0));
 const was=calls;target.usage=136;upload(binding);upload(binding);assert.equal(calls,was+2);
});

import {InstancedMesh,Matrix4,BoxGeometry} from 'three';
import {refreshCasterBounds,publishBatch} from './instanceWork.ts';

test('empty effects reactivate and moving instance bounds retain the vertex wind margin',()=>{
 const mesh=new InstancedMesh(new BoxGeometry(),undefined,3);
 const old=mesh.instanceMatrix.version;
 publishBatch(mesh,0);
 assert.equal(mesh.visible,false);assert.equal(mesh.instanceMatrix.version,old);
 mesh.setMatrixAt(0,new Matrix4().makeTranslation(3,10,-10));
 publishBatch(mesh,1);refreshCasterBounds(mesh);
 assert.equal(mesh.visible,true);assert.equal(mesh.count,1);
 assert.ok(mesh.boundingSphere!.radius>1.8);
 assert.equal(mesh.boundingSphere!.center.x,3);
 mesh.setMatrixAt(0,new Matrix4().makeTranslation(-115,0,0));
 refreshCasterBounds(mesh);assert.equal(mesh.boundingSphere!.center.x,-115);
});

import {Game,slideTrees} from './game.ts';
import {weatherForWorld,atmosphereForWorld} from './weather.ts';
test('slide candidates retain original ordering at cell boundaries and padded trunk edges',()=>{
 for(const level of ['forest','desert'] as const){
  const g=new Game(undefined,level);
  for(const tree of g.layout.obstacles.filter(o=>o.kind==='tree').slice(0,300))for(const d of [-1,1]){
   const p={x:tree.x+d*(tree.radius+.38),z:tree.z};
   const near=(o:typeof tree)=>o.kind==='tree'&&Math.hypot(o.x-p.x,o.z-p.z)<o.radius+.381;
   assert.deepEqual(slideTrees(g.desert,p).filter(near),g.layout.obstacles.filter(near));
  }
 }
});
test('weather snapshots are world-local and cannot outlive transitions',()=>{
 const g=new Game();g.mode='playing';g.elapsed=90;
 for(const snapshot of [weatherForWorld,atmosphereForWorld]){
  const s=snapshot(g);assert.equal(s,snapshot(g));g.inCave=!g.inCave;
  assert.notEqual(s,snapshot(g));assert.notEqual(s,snapshot(new Game()));
  const t=snapshot(g);g.portalTime++;assert.notEqual(t,snapshot(g));
 }
});

import {performanceSummary,evidence} from './perfStats.ts';
import {gpuTimer} from './gpuTimer.ts';

test('frame pacing uses wall intervals and refuses unobserved percentiles and GPU times',()=>{
 assert.equal(performanceSummary([NaN,0,-1]),null);
 const s=performanceSummary([10,10,10,100],120)!;
 assert.equal(s.budget,1000/120);
 assert.equal(s.spikes,1);
 assert.equal(s.p95,100);assert.equal(s.onePercent,null);
 const ms=Array(999).fill(10);ms[0]=100;
 assert.equal(performanceSummary(ms)?.pointOnePercent,null);
 ms.push(10);
 const summary=performanceSummary(ms)!;
 assert.equal(summary.pointOnePercent,10);
 assert.equal(summary.onePercent,1000/19);
 assert.match(evidence(60,null,16),/GPU unknown/);
 assert.equal(gpuTimer(undefined,()=>assert.fail()),undefined);
 assert.equal(gpuTimer({features:new Set()} as any,()=>assert.fail()),undefined);
});

import {Color,Frustum,Object3D,PerspectiveCamera,WebGPUCoordinateSystem,WebGLCoordinateSystem} from 'three';
import {detailBatch,detailPages} from './detailBatch.ts';

test('forest details match independent cell draws in flight, through camera turns and on remount',()=>{
 const geometry=new BoxGeometry(1,2,1).translate(.5,.4,0);
 const cells=[-14,-17,-65,-105,10,19,65,125].map((z,i)=>({
  x:0,z,items:[{x:0,z,c:'#ffaadd'},{x:i+1,z:z-3,c:'#88bbee'}]
 }));
 const pose=(p:typeof cells[number]['items'][number],i:number,o:Object3D,c:Color)=>{
  o.position.set(p.x,1,p.z);o.scale.set(1+i,2,1);o.rotation.y=i*1.7;c.set(p.c);
 };
 const batch=detailBatch(cells,geometry,pose),camera=new PerspectiveCamera(55,1.7,.1,1050);
 const make=()=>new InstancedMesh(geometry,undefined,batch.size);
 let mesh=make();
 const old=cells.map(({items})=>{
  const m=new InstancedMesh(geometry,undefined,items.length),o=new Object3D(),c=new Color();
  items.forEach((p,i)=>{pose(p,i,o,c);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,c);});
  m.computeBoundingSphere();return m;
 });
 for(const system of [WebGPUCoordinateSystem,WebGLCoordinateSystem]){
  camera.coordinateSystem=system;camera.updateProjectionMatrix();
  for(const angle of [0,Math.PI,Math.PI/2,0])for(const reach of [65,86,170,260,5]){
   camera.rotation.y=angle;camera.updateMatrixWorld();
   const frustum=new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),system);
   const visible=old.filter((m,i)=>Math.abs(cells[i].z)<reach&&frustum.intersectsObject(m));
   const transforms=visible.flatMap(m=>Array.from(m.instanceMatrix.array));
   const colors=visible.flatMap(m=>Array.from(m.instanceColor!.array));
   for(let i=0;i<2;i++){
    if(i)mesh=make();
    batch.update(camera,reach,mesh);
    assert.equal(mesh.count,transforms.length/16);
    assert.equal(mesh.visible,visible.length>0);
    for(const m of visible)assert.ok(mesh.boundingSphere!.containsPoint(m.boundingSphere!.center));
    assert.deepEqual(Array.from(mesh.instanceMatrix.array.slice(0,mesh.count*16)),transforms);
    assert.deepEqual(Array.from(mesh.instanceColor!.array.slice(0,mesh.count*3)),colors);
    const version=mesh.instanceMatrix.version;
    batch.update(camera,reach,mesh);
    assert.equal(mesh.instanceMatrix.version,version);
   }
  }
 }
 const plain=detailBatch(cells,geometry,pose,false),rocks=make();
 plain.update(camera,65,rocks);
 assert.ok(rocks.visible);assert.equal(rocks.instanceColor,null);
});

test('detail pages bound uploads, trim unchanged prefixes and fully restore hidden cells',()=>{
 const cells=[-15,-30,-45,-60,-75].map(z=>({x:0,z,items:Array.from({length:250},(_,i)=>({x:i/250,z}))}));
 const pages=detailPages(cells);
 assert.deepEqual(pages.map(page=>page.reduce((n,c)=>n+c.items.length,0)),[1000,250]);
 const geometry=new BoxGeometry(),camera=new PerspectiveCamera(55,1.7,.1,1050);
 camera.updateMatrixWorld();geometry.computeBoundingSphere();
 const sharedBounds=geometry.boundingSphere!.clone();
 const batch=detailBatch(pages[0],geometry,(p,i,o,c)=>{o.position.set(p.x,0,p.z);c.setRGB(i/250,.5,.75);});
 const mesh=new InstancedMesh(geometry,undefined,batch.size);
 const gpuMatrix=new Float32Array(batch.size*16),gpuColor=new Float32Array(batch.size*3);
 for(const [reach,start,count] of [[22,0,250],[50,250,500],[65,750,250],[45,0,0],[1,0,0],[65,0,1000]]){
  batch.update(camera,reach,mesh);
  assert.equal(mesh.count,cells.filter(c=>-c.z<reach).length*250);
  assert.equal(mesh.visible,mesh.count>0);
  assert.deepEqual(geometry.boundingSphere,sharedBounds);
  for(const [a,dst] of [[mesh.instanceMatrix,gpuMatrix],[mesh.instanceColor!,gpuColor]] as const){
   assert.deepEqual(a.updateRanges,count?[{start:start*a.itemSize,count:count*a.itemSize}]:[]);
   for(const r of a.updateRanges)dst.set(a.array.subarray(r.start,r.start+r.count),r.start);
   a.clearUpdateRanges();
   assert.deepEqual(dst.slice(0,mesh.count*a.itemSize),a.array.slice(0,mesh.count*a.itemSize));
  }
  if(!mesh.visible){gpuMatrix.fill(NaN);gpuColor.fill(NaN);}
 }
});
