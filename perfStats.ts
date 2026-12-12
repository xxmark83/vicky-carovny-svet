export function performanceSummary(samples:readonly number[],targetHz=60){
 const ms=samples.filter(t=>Number.isFinite(t)&&t>0).sort((a,b)=>a-b);
 const size=ms.length;
 if(!size)return null;
 const at=(p:number)=>ms[Math.ceil(size*p)-1];
 const mean=(series:number[])=>series.reduce((a,b)=>a+b,0)/series.length;
 // A tenth-percentile is meaningless in a short warm-up window.
 const low=(fraction:number)=>size*fraction>=1?1000/mean(ms.slice(-Math.ceil(size*fraction))):null;
 const budget=1000/targetHz;
 return {samples:size,fps:1000/mean(ms),onePercent:low(.01),pointOnePercent:low(.001),
  p50:at(.5),p95:at(.95),p99:at(.99),budget,misses:ms.filter(v=>v>budget).length,
  spikes:ms.filter(v=>v>Math.max(50,2*at(.5))).length};
}

export function evidence(cpu:number,gpu:number|null,budget:number){
 if(gpu===null)return cpu>budget?'CPU submission above budget · GPU unknown':'GPU timing unavailable';
 if(Math.max(cpu,gpu)<budget)return 'Sample within budget';
 if(gpu>cpu*1.35)return 'Likely GPU pressure';
 if(cpu>gpu*1.35)return 'CPU or driver wait suspected';
 return 'Mixed load · inspect passes';
}
