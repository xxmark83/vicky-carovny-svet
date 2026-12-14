import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,InstancedMesh,PerspectiveCamera,WebGPUCoordinateSystem} from 'three';
import {forestBatch} from './forestBatch.ts';
import {groveBatch} from './groveBatch.ts';
import {instancePages,pageSizes} from './instancePages.ts';

test('paged forest batches preserve all matrix and RGB rows through flight, turns and individual page remounts',()=>{
 const geometry=new BoxGeometry();
 const make=(n:number)=>new InstancedMesh(geometry,undefined,n);
 const camera=new PerspectiveCamera(65,1.7,.1,1050);
 camera.coordinateSystem=WebGPUCoordinateSystem;camera.updateProjectionMatrix();
 for(const size of [1796,3150,3482]){
  const blocks=Array.from({length:size},(_,i)=>({
   p:[i%20*.2,0,-13-i%380] as [number,number,number],
   s:[1,1,1] as [number,number,number],c:i%3?'#ffeeee':'#aabbcc',r:i*2.39
  }));
  function makeBatch(){
   if(size===3150)return forestBatch(blocks,geometry);
   const chunks=Array.from({length:Math.ceil(size/50)},(_,i)=>({
    key:String(i),surface:'leaf' as const,blocks:blocks.slice(i*50,i*50+50)
   }));
   const grove=groveBatch(chunks);
   return (camera:PerspectiveCamera,near:InstancedMesh|InstancedMesh[],far:InstancedMesh|InstancedMesh[],_low:boolean,air:boolean)=>grove.update(camera,air?700:200,near,far);
  }
  const compact=makeBatch(),whole=makeBatch(),near=make(size),far=make(size);
  const a=pageSizes(size).map(make),b=pageSizes(size).map(make);
  for(const angle of [0,Math.PI,0])for(const air of [true,false,true]){
   camera.rotation.y=angle;camera.updateMatrixWorld();
   whole(camera,near,far,true,air);
   for(const remount of [false,true]){
    if(remount){a[0]=make(1000);b[1]=make(b[1].instanceMatrix.count);}
    compact(camera,a,b,true,air);
    for(const [pages,reference] of [[a,near],[b,far]] as const){
     let start=0;
     for(const m of pages){
      assert.ok(m.instanceMatrix.count<=1000);
      assert.equal(m.visible,m.count>0);
      if(!m.visible)continue;
      assert.deepEqual(m.instanceMatrix.array.slice(0,m.count*16),reference.instanceMatrix.array.slice(start*16,(start+m.count)*16));
      assert.deepEqual(m.instanceColor!.array.slice(0,m.count*3),reference.instanceColor!.array.slice(start*3,(start+m.count)*3));
      start+=m.count;
     }
     assert.equal(start,reference.count);
    }
   }
  }
 }
});

test('hidden suffixes can return without a transfer and changes stay in their own page',()=>{
 const batch=instancePages(3150),meshes=pageSizes(3150).map(n=>new InstancedMesh(undefined,undefined,n));
 for(let i=0;i<3150;i++){
  batch.selected[i]=i;
  batch.transforms[16*i+12]=i;
  batch.colors[3*i]=i/3150;
 }
 const versions=()=>meshes.map(m=>[m.instanceMatrix.version,m.instanceColor?.version]);
 batch.submit(meshes,3150,false);
 const initial=versions();
 batch.submit(meshes,750,false);
 assert.deepEqual(meshes.map(m=>m.visible),[true,false,false,false]);
 batch.submit(meshes,0,false);
 batch.submit(meshes,3150,false);
 assert.deepEqual(versions(),initial);
 batch.selected[1015]=2000;
 batch.submit(meshes,3150,false);
 const changes=versions().map(([m,c],i)=>[m!-initial[i][0]!,c!-initial[i][1]!]);
 assert.deepEqual(changes,[[0,0],[1,1],[0,0],[0,0]]);
 assert.equal(meshes[1].instanceMatrix.array[15*16+12],2000);
 assert.equal(meshes[1].instanceColor!.array[15*3],Math.fround(2000/3150));
});

test('only WebGPU splits oversized instance attributes into 64 KB uniform pages',()=>{
 assert.deepEqual(pageSizes(3150,false),[3150]);
 assert.deepEqual(pageSizes(3150,true),[1000,1000,1000,150]);
 assert.deepEqual(pageSizes(0,false),[]);
});
