import test from 'node:test';
import {modelStream} from './modelStream.ts';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {trackMatrices,uniformWrites} from './uniformWrites.ts';
import {getEngine,canAdapt} from './engineMode.ts';

import {InstancedBufferAttribute} from 'three';
import {collisionCells} from './collisionCells.ts';
import {OBSTACLES,SEEDED_OBSTACLES,obstacleBlocked} from './game.ts';
import {DESERT_OBSTACLES,desertBlocked} from './desert.ts';
import {valleyCliffBlocked,castleBlocked} from './valleyLayout.ts';
import {cottageBlocked} from './forestPlaces.ts';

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
import {detailBatch,detailPages,trailSections} from './detailBatch.ts';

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

import {firstBlurPairs} from './bloomKernel.ts';
test('six filtered taps preserve every r180 bloom coefficient and clamped edges',()=>{
 const pairs=firstBlurPairs();
 assert.equal(pairs.length*2,6);
 for(const width of [1,2,5,16,31])for(let x=0;x<width;x++){
  for(let impulse=0;impulse<width;impulse++){
   const pixel=(i:number)=>Number(Math.max(0,Math.min(width-1,i))===impulse);
   const linear=(t:number)=>{
    const i=Math.floor(t),u=t-i;
    return pixel(i)*(1-u)+pixel(i+1)*u;
   };
   let expected=0;
   for(let i=-5;i<=5;i++)expected+=pixel(x+i)*.39894*Math.exp(-.5*i*i/4)/2;
   const actual=pairs.reduce((sum,p)=>sum+p.weight*(linear(x+p.offset)+linear(x-p.offset)),0);
   assert.ok(Math.abs(expected-actual)<1e-12);
  }
 }
});

test('trail sections remove offscreen groups without dropping a single visible stone',()=>{
 const geometry=new BoxGeometry(),camera=new PerspectiveCamera(55,1.7,.1,1050);
 const items=Array.from({length:99},(_,i)=>({x:Math.sin(i*.4),z:45-i}));
 const cell={x:0,z:-5,items};
 const sections=trailSections([cell]);
 assert.deepEqual(sections.flatMap(s=>s.items),items);
 const batch=detailBatch(sections,geometry,(p,_,o)=>o.position.set(p.x,0,p.z),false);
 const mesh=new InstancedMesh(geometry,undefined,batch.size);
 const one=new InstancedMesh(geometry,undefined,1);
 for(const system of [WebGPUCoordinateSystem,WebGLCoordinateSystem]){
  camera.coordinateSystem=system;camera.updateProjectionMatrix();
  for(const angle of [0,.5,1.2,Math.PI,0]){
   camera.rotation.y=angle;camera.updateMatrixWorld();
   batch.update(camera,10,mesh);
   const drawn=new Set(Array.from({length:mesh.count},(_,i)=>mesh.instanceMatrix.array[i*16+14]));
   const frustum=new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),system);
   for(const p of items){
    one.setMatrixAt(0,new Matrix4().makeTranslation(p.x,0,p.z));one.computeBoundingSphere();
    if(frustum.intersectsObject(one))assert.ok(drawn.has(p.z));
   }
   assert.ok(drawn.size<items.length);
   batch.update(camera,4,mesh);
   assert.equal(mesh.count,0);
  }
 }
});

import {Vector3,Vector4} from 'three';
import {valleyAir,valleyRay} from './forestAir.ts';

test('forest haze reconstructs height above the valley in wide and portrait views',()=>{
 const camera=new PerspectiveCamera(58,1,.1,1050);
 camera.position.set(1,83,-48);
 camera.lookAt(-4,78,-57);
 camera.rotateZ(.09);
 camera.updateMatrixWorld();
 for(const aspect of [16/9,390/844]){
  camera.aspect=aspect;camera.updateProjectionMatrix();
  const ray=valleyRay(camera,75,new Vector4());
  for(const [x,y,z] of [[2,81,-52],[0,77,-49],[-3,85,-110]]){
   const point=new Vector3(x,y,z),ndc=point.clone().project(camera);
   const depth=-point.clone().applyMatrix4(camera.matrixWorldInverse).z;
   const h=ray.w+depth*(ray.x*(.5+.5*ndc.x)+ray.y*(.5-.5*ndc.y)+ray.z);
   assert.ok(Math.abs(h-(y-75))<1e-8);
  }
 }
});

test('valley air follows a continuous day and night cycle with a warm twilight band',()=>{
 const moon=valleyAir(new Color(),0,0),day=valleyAir(new Color(),1,0);
 // Compare perceived brightness across all linear RGB channels. The
 // second art pass deliberately lifted the night haze behind the arch.
 const luma=(c:Color)=>.2126*c.r+.7152*c.g+.0722*c.b;
 assert.ok(moon.b>moon.r*3&&luma(moon)<luma(day)/3);
 assert.ok(Math.abs(moon.g-.156)<1e-6&&Math.abs(day.g-.592)<1e-6);
 assert.ok(valleyAir(new Color(),.41,0).r>valleyAir(new Color(),.41,1).r);
 for(const cloud of [0,.5,1]){
  const tint=new Color();
  for(let i=0;i<=1000;i++){
   const prev=tint.toArray();
   const rgb=valleyAir(tint,i/1000,cloud).toArray();
   assert.ok(rgb.every((v,n)=>v>=0&&v<=1&&(!i||Math.abs(v-prev[n])<.004)));
  }
 }
});

test('matrix upload revision is independent for shadow, main, and recreated GPU buffers',()=>{
 const source=new Float32Array(16*40);
 const matrix=new InstancedBufferAttribute(source,16);
 trackMatrices(matrix);
 const make=()=>({usage:72,size:source.byteLength,words:new Uint32Array(source.length)});
 const shadow=make(),main=make();
 let target=main,calls=0;
 const upload=uniformWrites(()=>target,()=>{calls++;target.words.set(new Uint32Array(source.buffer));},
  (out,offset,words,start,count)=>{calls++;out.words.set(words.subarray(start,start+count),offset/4);},72);
 const binding={isUniformBuffer:true,buffer:source};
 for(const dest of [main,shadow,main,shadow]){target=dest;upload(binding);}
 assert.equal(calls,2);
 matrix.setXYZ(5,2,4,8);matrix.needsUpdate=true;
 for(const dest of [main,main,shadow,make()]){
  target=dest;upload(binding);assert.deepEqual(dest.words,new Uint32Array(source.buffer));
 }
 assert.equal(calls,5);
 matrix.needsUpdate=true;upload(binding);assert.equal(calls,5);
});

test('static collision lookup preserves signed grid edges, padding and both world layouts',()=>{
 for(const [items,step,desert] of [[OBSTACLES,8,false],[DESERT_OBSTACLES,16,true]] as const){
  const nearby=collisionCells(items,step);
  for(let i=0;i<items.length;i+=7){
   const o=items[i];
   for(const padding of [0,.38,1.25]){
    const radius=(desert&&o.variant===9?15:o.radius)+padding;
    for(const x of [Math.floor(o.x/step)*step,o.x-radius,o.x+radius-1e-8]){
     const p={x,z:o.z};
     const expected=items.filter(t=>Math.abs(Math.floor(t.x/step)-Math.floor(x/step))<=1&&
      Math.abs(Math.floor(t.z/step)-Math.floor(p.z/step))<=1);
     assert.deepEqual(nearby(p),expected);
     const hit=expected.some(t=>desert&&t.variant===9?
      Math.abs(x-t.x)<15+padding&&Math.abs(p.z-t.z)<15+padding:
      Math.hypot(x-t.x,p.z-t.z)<t.radius+padding);
     assert.equal(desert?desertBlocked(p,padding):obstacleBlocked(p,padding),
      hit||(!desert&&(valleyCliffBlocked(p)||castleBlocked(p,padding)||cottageBlocked(p,padding))));
    }
   }
  }
 }
});

test('forest spacing preserves all seeded positions and variants from 10.0',()=>{
 assert.equal(SEEDED_OBSTACLES.length,3697);
 assert.equal(createHash('sha256').update(JSON.stringify(SEEDED_OBSTACLES)).digest('hex'),
  '44ea4e381794eb49746822289d14edb3387173d2d25100b99ee3e2f4a446bd10');
});

test('background models respect the concurrency limit and a failed GLB frees its slot',async()=>{
 const load=modelStream(3),order:number[]=[];
 let active=0,peak=0;
 const jobs=Array.from({length:12},(_,i)=>load(async()=>{
  order.push(i);peak=Math.max(peak,++active);
  await Promise.resolve();
  active--;
  if(i<3)throw new Error('missing asset');
  return i;
 }));
 assert.equal(order.length,3);
 const results=await Promise.allSettled(jobs);
 assert.deepEqual(order,Array.from({length:12},(_,i)=>i));
 assert.equal(peak,3);
 assert.equal(results.filter(r=>r.status==='fulfilled').length,9);
});
