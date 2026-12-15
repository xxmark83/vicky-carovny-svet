// node --import tsx qa/frame-compare.mjs OLD_FOLDER NEW_FOLDER
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {performanceSummary} from '../perfStats.ts';
const [before,after]=await Promise.all(process.argv.slice(2).map(async dir=>
 JSON.parse(await readFile(join(dir,'audit.json'),'utf8'))));
for(const key of ['level','profile','backend'])assert.equal(before[key],after[key]);
assert.equal(before.shots.length,after.shots.length);
assert.equal(!!before.serialized,!!after.serialized,"Different queue pacing");
const rounded=n=>Math.round(n*100)/100;
function stats(shot){
 const {frames,audit}=shot;
 const average=key=>rounded(frames.reduce((sum,f)=>sum+f[key],0)/frames.length);
 const cpu=frames.map(f=>f.cpuMs).sort((a,b)=>a-b);
 const median=rounded((cpu[Math.floor(cpu.length/2)]+cpu[Math.floor((cpu.length-1)/2)])/2);
 const total=key=>audit.passes.reduce((n,p)=>n+p[key],0);
 return {
  ...(shot.mode==='playing'?performanceSummary(frames.map(f=>f.ms)):{frames:frames.length}),
  frameMs:shot.mode==='playing'?average('ms'):null,cpuMedianMs:median,
  writes:average('uploads'),writeBytes:average('bytes'),textureWrites:average('textureWrites'),
  geometries:shot.geometries,textures:shot.textures,startup:shot.startup,
  draws:average('draws'),triangles:average('triangles'),compute:average('compute'),
  detail:{worldVisits:audit.worldVisits,localMatrices:audit.localMatrices,empty:total('empty'),
   draws:total('draws'),repeat:total('repeated'),coincident:total('sameTransform'),doubleSided:total('twoSided')}
 };
}
const results=before.shots.map((a,i)=>{
 const b=after.shots[i];
 for(const key of ['name','mode','backend','adapter','width','height','count','warm','x','z','t'])
  assert.equal(a[key],b[key],key);
 assert.deepEqual(a.camera,b.camera,'Different camera matrices');
 const path=s=>s.frames.map(f=>[f.x,f.z]);
 assert.deepEqual(path(a),path(b),'Different movement');
 if(a.name==='stride'){
  const pose=s=>s.frames.map(f=>[...f.pose,...f.companion]);
  assert.deepEqual(pose(a),pose(b),'Different facing, speed, gait or companion trajectory');
 }
 const targets=s=>s.audit.passes.map(p=>[p.kind,p.width,p.height,p.layers]);
 if(b.mode==='playing'){
  assert.deepEqual(targets(a),targets(b),'Render passes or resolution changed');
  assert.ok(b.frames.every(f=>f.draws>0));
 }else assert.ok(b.frames.every(f=>!f.compute&&!f.calls&&!f.draws));
 return {name:a.name,before:stats(a),after:stats(b)};
});
console.log(JSON.stringify({level:before.level,profile:before.profile,backend:before.backend,
 adapter:before.shots[0].adapter,serialized:!!before.serialized,results},null,2));
