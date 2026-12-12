import {useEffect,useRef} from 'react';
import {useThree,useFrame} from '@react-three/fiber';
import type {WebGPURenderer} from 'three/webgpu';
import type {Game} from './game';
import type {Engine} from './engineMode';
import type {Profile} from './graphics';
import {views,hints,viewsFor} from './profileViews';
import type {View} from './profileViews';
import {capture} from './profileCapture';
import {evidence,performanceSummary} from './perfStats';

function panel(){
 const node=document.createElement('aside');
 node.id='perf-panel';node.setAttribute('aria-label','Performance HUD');
 node.style.cssText='position:fixed;z-index:5000;left:max(8px,env(safe-area-inset-left));top:max(8px,env(safe-area-inset-top));width:min(322px,94vw);max-height:90dvh;overflow:auto;box-sizing:border-box;background:#071e28f2;color:#defff2;padding:13px;border:1px solid #76dccc80;border-radius:14px;box-shadow:0 10px 24px #0005;font:12px/1.5 ui-monospace,monospace;text-align:left';
 node.innerHTML='<header style="display:flex;align-items:center;gap:8px"><b style="color:#8ff0cb;flex:1">VIKOUŠEK / GPU</b><button type="button" title="Uložit měření">JSON</button><button type="button" aria-label="Zavřít měření">×</button></header><select aria-label="Diagnostika"></select><div style="font-size:21px;color:#ffdd91;margin:7px 0"></div><canvas width="288" height="162" style="display:block;width:100%;height:auto"></canvas><small style="display:block;margin:5px 0;color:#9bc6ce"></small><pre style="font:inherit;margin:0;white-space:pre-wrap"></pre><footer style="color:#89cfbe;margin-top:8px"></footer>';
 const select=node.querySelector('select')!;
 for(const view of views)select.add(new Option(view,view));
 select.style.cssText='display:block;width:100%;font-size:13px;margin:9px 0;background:#163942;color:#f1fff7;border:1px solid #466767;border-radius:6px;padding:5px';
 const [save,close]=node.querySelectorAll('button');
 for(const b of [save,close])b.style.cssText='color:#cff6eb;background:#254650;border:none;border-radius:6px;padding:5px 9px;font:inherit;cursor:pointer';
 const canvas=node.querySelector('canvas')!;
 const ctx=canvas.getContext('2d')!;
 document.body.appendChild(node);
 return {node,save,close,select,ctx,canvas,head:node.querySelector('div')!,rows:node.querySelector('pre')!,note:node.querySelector('small')!,foot:node.querySelector('footer')!};
}
const fixed=(n?:number|null,digits=1)=>n==null?'—':n.toFixed(digits);
function mount(renderer:WebGPURenderer,scene:Parameters<typeof viewsFor>[0],close:()=>void){
 const ui=panel(),diag=viewsFor(scene),cap=capture(renderer,diag.visit);
 const history:number[]=[];
 let tasks=0,maxTask=0,lastPaint=-Infinity,previous=0,mode:View='Frame time',sample:unknown;
 const observer=typeof PerformanceObserver!=='undefined'&&PerformanceObserver.supportedEntryTypes.includes('longtask')?
  new PerformanceObserver(entries=>{for(const t of entries.getEntries()){tasks++;maxTask=Math.max(maxTask,t.duration);}}):null;
 observer?.observe({entryTypes:['longtask']});
 ui.close.onclick=close;
 ui.select.onchange=()=>{
  mode=ui.select.value as View;cap.resetTiming();previous=0;lastPaint=-Infinity;history.length=0;
 };
 ui.save.onclick=()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify({sample,frameMs:history},null,2)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='vikousek-profile.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
 };
 let started=0,profiling=false;
 function start(){
  started=performance.now();profiling=true;
  cap.start();
 }
 function draw(){if(profiling)diag.start(mode);}
 function finish(game:Game,profile:Profile,engine:Engine,camera:Parameters<typeof diag.paint>[1]){
  if(!profiling)return;
  profiling=false;diag.restore();
  const cpu=performance.now()-started;
  const {stats,timing,native}=cap.stop();
  if(document.hidden||game.mode==='paused'||game.inDialog){
   previous=0;ui.head.textContent='Pauza';return;
  }
  if(previous&&stats.passes.length){
   history.push(started-previous);
   if(history.length>4096)history.shift();
  }
  previous=started;
  if(started-lastPaint<400)return;
  lastPaint=started;
  const summary=performanceSummary(history);
  if(!summary)return;
  const {ctx}=ui;
  const memory=renderer.info.memory;
  const heap=(performance as Performance&{memory?:{usedJSHeapSize:number}}).memory?.usedJSHeapSize;
  const data=renderer.domElement.dataset;
  const architecture=(renderer.backend as any).device?.adapterInfo?.architecture as string|undefined;
  const software=/swiftshader|llvmpipe|software/i.test(architecture??'');
  const gpu=software?null:timing?.total??null;
  const counts=(kind:string)=>stats.passes.filter(p=>p.kind===kind).length;
  const particles=game.particles.length;
  const device=native?(renderer.backend as any).device as GPUDevice:undefined;
  sample={mode,engine,profile,backend:data.renderer,adapter:device?.adapterInfo?.architecture||null,
   timestampQuery:device?.features.has('timestamp-query')??false,summary,cpuMs:cpu,timing,stats,particles,
   longTasks:observer?{count:tasks,maxMs:maxTask}:null,heapBytes:heap??null,geometryCount:memory.geometries,textureCount:memory.textures,
   resolution:[renderer.domElement.width,renderer.domElement.height],compileMs:Number(data.compileMs)||null,firstFrameMs:Number(data.firstFrameMs)||null};
  ui.head.textContent=fixed(1000/history.at(-1)!)+' FPS · Ø '+fixed(summary.fps);
  ui.note.textContent=hints[mode];
  ui.foot.textContent=(software?'SW '+architecture+' · ':'')+engine+' / '+profile+' · '+data.renderer+' · '+history.length+' sn.';
  const plot=['Shadow casters','Culling','Material complexity','Work heatmap'].includes(mode);
  ui.canvas.hidden=false;ui.canvas.height=plot?162:55;
  if(plot)diag.paint(ctx,camera);
  else{
   ctx.fillStyle='#06171f';ctx.fillRect(0,0,288,55);
   const max=Math.max(36,summary.p99*1.1);
   const y=55-55*summary.budget/max;
   ctx.fillStyle='#a5d19b77';ctx.fillRect(0,y,288,1);
   history.slice(-144).forEach((v,i)=>{
    const h=Math.min(55,55*v/max);
    ctx.fillStyle=v>summary.budget?'#fe917c':'#5ad5b2';ctx.fillRect(i*2,55-h,1.8,h);
   });
  }
  const lines=[
   '1% low '+fixed(summary.onePercent)+'  ·  0.1% '+fixed(summary.pointOnePercent),
   'P50/95/99 '+[summary.p50,summary.p95,summary.p99].map(v=>fixed(v)).join(' / ')+' ms',
   'CPU '+fixed(cpu,2)+'  ·  '+(software?'SW dotaz '+fixed(timing?.total,2):'GPU Σ '+fixed(gpu,2))+' ms',
   'Draws '+stats.draws+'  ·  Objekty '+stats.objects,
   'Trojúhelníky '+Math.round(stats.triangles).toLocaleString('cs'),
   'Pass '+stats.passes.length+'  ·  Stíny '+counts('shadow')+'  ·  Post '+counts('post'),
   'Odrazy '+counts('reflection')+'  ·  Compute '+stats.compute,
   ...(native?['GPU pass R/C '+stats.renderEncoders+'/'+stats.computeEncoders+' · Alpha '+stats.transparent]:[]),
   'Částice událostí '+particles+'  ·  Sprites '+stats.instanceSprites,
   'Materiály Δ '+stats.materials+'  ·  Pipeline Δ '+(native?stats.pipelines:'—'),
   'Geometrie '+memory.geometries+'  ·  Textury '+memory.textures,
   native?'Zápisy '+stats.uploads+' / '+fixed(stats.uploadBytes/1024)+' KiB · Tex '+stats.textureWrites:'Přenosy GPU —',
   'JS heap '+(heap?fixed(heap/1048576)+' MiB':'—')+' · Kompilace '+(data.compileMs??'—')+' ms',
   'Špičky '+summary.spikes+'  ·  Úlohy >50 ms '+(observer?tasks:'—'),
   evidence(cpu,gpu,summary.budget)
  ];
  if(mode==='Pass inspection'){
   lines.splice(3,lines.length-3,'CPU ms  Draws   Rozměry · Průchod',
    ...stats.passes.map(p=>fixed(p.submissionMs,2)+'  '+p.draws+'  '+p.width+'×'+p.height+' '+p.name.replace('UnrealBloomPass.','')),
    (software?'SW dotazy':'GPU ms')+' · poslední vzorek',...(timing?.passes.map(p=>fixed(p.ms,3)+' '+p.label)??['Nedostupné']));
  }
  ui.rows.textContent=lines.join('\n');
 }
 return {start,draw,finish,dispose(){diag.dispose();cap.dispose();observer?.disconnect();ui.node.remove();}};
}

export default function PerformancePanel({game,profile,engine,close}:{game:Game;profile:Profile;engine:Engine;close:()=>void}){
 const {scene,gl}=useThree();
 const session=useRef<ReturnType<typeof mount>|null>(null);
 useEffect(()=>{
  session.current=mount(gl as unknown as WebGPURenderer,scene,close);
  return ()=>{session.current?.dispose();session.current=null;};
 },[gl,scene,close,profile,engine,game]);
 useFrame(()=>session.current?.start(),-100);
 useFrame(()=>session.current?.draw(),.75);
 useFrame(({camera})=>session.current?.finish(game,profile,engine,camera),3);
 return null;
}
