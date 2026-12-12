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
