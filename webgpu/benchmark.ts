import {DESERT_SHRINES,FIRST_OASIS} from '../desert';
import type {Game,Input} from '../game';
import {distance} from '../map';

const WARMUP_SECONDS=1.5;
const RUN_SECONDS=8;
const STEP=1/60;
const SLOW_FRAME_MS=1000/30;
const shrine=DESERT_SHRINES[FIRST_OASIS];

type Surface={width:number;height:number};
export type BenchmarkResult=Surface&{
 renderer:string;
 frames:number;
 fps:number;
 p95Ms:number;
 slowPercent:number;
};
export type BenchmarkEnd={result:BenchmarkResult}|{reason:string};
export type BenchmarkStatus={kind:'idle'}|{kind:'running';run:OasisBenchmark}|{kind:'stopped';reason:string};
export const STORAGE_KEY='vicky-oasis-benchmark-v1';

function isResult(value:unknown):value is BenchmarkResult{
 if(!value||typeof value!=='object')return false;
 const sample=value as BenchmarkResult;
 return typeof sample.renderer==='string'&&
  [sample.width,sample.height,sample.frames,sample.fps,sample.p95Ms,sample.slowPercent].every(Number.isFinite);
}

export function readBenchmarkResults():BenchmarkResult[]{
 try{
  const saved:unknown=JSON.parse(sessionStorage.getItem(STORAGE_KEY)??'[]');
  return Array.isArray(saved)?saved.filter(isResult).slice(0,6):[];
 }catch{return [];}
}

export class OasisBenchmark{
 private warmup=0;
 private elapsed=0;
 private pending=0;
 private durations:number[]=[];
 private surface:Surface|undefined;
 private finished=false;
 private control:Input={x:0,z:0,attack:false,jump:false,magic:false,interact:false};

 constructor(private renderer:string){}

 frame(game:Game,delta:number,surface:Surface):BenchmarkEnd|undefined{
  if(this.finished||delta<=0)return;
  if(this.warmup<WARMUP_SECONDS){
   this.warmup+=delta;
   return;
  }
  this.surface??={width:surface.width,height:surface.height};
  if(surface.width!==this.surface.width||surface.height!==this.surface.height){
   this.finished=true;
   return {reason:`Velikost scény se změnila z ${this.surface.width} × ${this.surface.height} na ${surface.width} × ${surface.height}. Spusť test znovu.`};
  }

  this.durations.push(delta*1000);
  this.pending+=Math.min(delta,.25);
  while(this.pending>=STEP&&this.elapsed<RUN_SECONDS){
   const closed=!game.shrines.has(FIRST_OASIS);
   const near=distance(game.player,shrine)<3.4;
   this.control.z=closed&&!near?-1:0;
   this.control.interact=closed&&near;
   this.control.turn=this.elapsed>=4?(this.elapsed<6?1:-1)*.52:0;
   game.update(STEP,this.control);
   this.pending-=STEP;
   this.elapsed+=STEP;
  }
  if(this.elapsed<RUN_SECONDS)return;

  this.finished=true;
  if(!game.shrines.has(FIRST_OASIS))return {reason:'Stavidlo se během testu neotevřelo.'};
  const frames=this.durations.length;
  const totalMs=this.durations.reduce((sum,ms)=>sum+ms,0);
  const slowFrames=this.durations.filter(ms=>ms>SLOW_FRAME_MS).length;
  this.durations.sort((a,b)=>a-b);
  return {result:{
   renderer:this.renderer,
   ...this.surface,
   frames,
   fps:Math.round(1000*frames/totalMs*10)/10,
   p95Ms:Math.round(this.durations[Math.ceil(frames*.95)-1]*10)/10,
   slowPercent:Math.round(slowFrames/frames*100),
  }};
 }
}
