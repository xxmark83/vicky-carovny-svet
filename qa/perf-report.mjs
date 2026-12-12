// node --import tsx qa/perf-report.mjs <artifact-directory> [reference-revision] [render-revision]
// The input directories must come from the same paired lab capture protocol.
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {performanceSummary} from '../perfStats.ts';
const [dir,reference,renderRevision]=process.argv.slice(2);
assert.ok(dir&&reference&&renderRevision);
const read=name=>JSON.parse(readFileSync(join(dir,name+'.json'),'utf8'));
const round=v=>Math.round(v*1000)/1000;
const sorted=a=>[...a].sort((a,b)=>a-b);
function median(values){
 const a=sorted(values);
 return round((a[(a.length-1)>>1]+a[a.length>>1])/2);
}
const mean=a=>round(a.reduce((sum,v)=>sum+v,0)/a.length);

function measurements(frames,playing=true){
 const series=k=>frames.map(f=>f[k]);
 const pace=playing?performanceSummary(series('ms')):null;
 if(pace)for(const k in pace)if(pace[k]!=null)pace[k]=round(pace[k]);
 return {pace,measuredFrames:frames.length,medianCpuSubmitMs:median(series('cpuMs')),
  avgCpuSubmitMs:mean(series('cpuMs')),gpuHardwareMs:null,
  avgDraws:mean(series('draws')),avgTriangles:mean(series('triangles')),avgUploads:mean(series('uploads')),
  avgWriteBytes:mean(series('bytes')),avgTextureWrites:mean(series('textureWrites')),
  avgCompute:mean(series('compute')),peakEventParticles:Math.max(...series('particles'))};
}
function sample(s){
 const a=s.audit,p=a.profile;
 const count=kind=>a.passes.filter(row=>row.kind===kind).length;
 return {...measurements(s.frames,s.mode==='playing'),
  geometryCount:s.geometries,textureCount:s.textures,
  detail:{renderPasses:p.renderEncoders,computePasses:p.computeEncoders,main:count('main'),shadow:count('shadow'),
   post:count('post'),reflection:count('reflection'),repeats:a.passes.reduce((n,x)=>n+x.repeated,0),
   rejectedEmpty:p.empty,transparentDraws:p.transparent,materials:p.materials,pipelines:p.pipelines,
   objects:p.objects,newPipelines:p.pipelineBuilds,newBuffers:p.buffers,newBufferBytes:p.bufferBytes,newTextures:p.textures,
   cpuPipelineSubmissionMs:round(p.pipelineSubmitMs),softwareTimestampSumMs:a.timestampPairs?round(a.timestampPairs.total):null,
   softwarePassMs:a.timestampPairs?.passes.map(t=>[t.label,round(t.ms)])??null}};
}
function run(before,after,visual){
 const a=read(before+'/audit'),b=read(after+'/audit');
 for(const k of ['level','profile','backend'])assert.equal(a[k],b[k]);
 assert.equal(a.shots.length,b.shots.length);
 const first=a.shots[0],last=b.shots[0];
 const pairs=a.shots.map((s,i)=>{
  const t=b.shots[i];
  for(const key of ['name','mode','backend','adapter','width','height','count','warm','x','z','t','camera'])
   assert.deepEqual(s[key],t[key],key+' for '+s.name);
  const path=shot=>shot.frames.map(f=>[f.x,f.z,f.particles]);
  assert.deepEqual(path(s),path(t),'Different simulation at '+s.name);
  const targets=shot=>shot.audit.passes.map(p=>[p.kind,p.layers,p.width,p.height]);
  assert.deepEqual(targets(s),targets(t),'Different passes at '+s.name);
  const old=sample(s),current=sample(t);
  assert.equal(current.detail.repeats,0);
  if(s.mode==='paused')for(const f of t.frames)assert.ok(!f.compute&&!f.calls&&!f.draws&&!f.uploads);
  return {scene:s.name,mode:s.mode,before:old,after:current};
 });
 const metric=x=>measurements(x.shots.filter(s=>s.mode==='playing'&&s.name!=='empty').flatMap(s=>s.frames));
 return {world:a.level,profile:a.profile,backend:a.backend,adapter:first.adapter,
  canvas:[first.width,first.height],timestampFeature:[first.timestamp,last.timestamp],
  startup:{before:first.startup,after:last.startup},active:{before:metric(a),after:metric(b)},pairs,
  images:read(visual)};
}
const forest=run('base','final','forest-images');
const desert=run('sandBase','sandFinal','desert-images');
const repeat=run('baseRepeat','finalRepeat','repeat-images');
const lights=run('lightBase','lightFinal','light-images');
const steady=run('steadyBase','steadyFinal','steady-images');
const series=[forest,desert,repeat,lights,steady];
function combined(side){
 const names=side==='before'?['base','sandBase']:['final','sandFinal'];
 return measurements(names.flatMap(name=>read(name+'/audit').shots.filter(s=>s.mode==='playing'&&s.name!=='empty').flatMap(s=>s.frames)));
}
const summary={before:combined('before'),after:combined('after')};
const repeatedMedians={};
for(const scene of ['gate','walk']){
 const row={};
 for(const side of ['before','after']){
  const pair=[forest,repeat].map(r=>r.pairs.find(p=>p.scene===scene)[side]);
  row[side]={fps:median(pair.map(x=>x.pace.fps)),cpuSubmitMs:median(pair.map(x=>x.medianCpuSubmitMs)),
   writeBytes:median(pair.map(x=>x.avgWriteBytes)),draws:median(pair.map(x=>x.avgDraws))};
 }
 repeatedMedians[scene]=row;
}
const load={};
for(const [side,file] of [['before','lightBase'],['after','lightFinal']]){
 const record=read(file+'/levels');
 load[side]={...record,medianMs:median(record.worlds.map(w=>w.firstSubmissionMs))};
}
const optional=name=>existsSync(join(dir,name+'.json'))?read(name):null;
console.log(JSON.stringify({reference,renderRevision,
 scope:'HTML canvas, WebGPU on SwiftShader, no hardware GPU evidence. Timestamp pairs include render and compute passes in the separate detail frame.',
 method:'Deterministic game step 1/60. Real rAF intervals. Active summary excludes pause, empty, repeat, steady and lantern probes. Mean FPS is reciprocal mean interval. Low values need 100/1000 samples. Spikes exceed max(50ms, twice p50).',
 summary,repeatedMedians,load,series,cpuMicrobenchmarks:optional('cpu'),simulation:optional('simulation'),replay:optional('replay'),
 hardware:{gpuTimeMs:null,vramBytes:null,thermal:null,macM4Pro:null,iPhone17ProMax:null,android:null,desktopGPU:null}},null,2));
