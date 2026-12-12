export const profiles = {
 performance: {name:'Performance', dpr:1, floor:.65, shadow:768, detail:false, bloom:0, motes:64},
 balanced: {name:'Balanced', dpr:1.25, floor:.75, shadow:1024, detail:false, bloom:.12, motes:128},
 high: {name:'High', dpr:1.5, floor:.85, shadow:2048, detail:true, bloom:.16, motes:224},
 ultra: {name:'Ultra', dpr:2, floor:1, shadow:3072, detail:true, bloom:.19, motes:384},
 cinematic: {name:'Cinematic Extreme', dpr:2.5, floor:1, shadow:4096, detail:true, bloom:.22, motes:640},
} as const;
export type Profile = keyof typeof profiles;
export const profileKeys = Object.keys(profiles) as Profile[];
export function savedProfile(value:string|null, compact:boolean):Profile {
 if(value==='low')return 'performance';
 if(profileKeys.includes(value as Profile))return value as Profile;
 return compact?'balanced':'high';
}

export function budgetRatio(profile:Profile, width:number, height:number, deviceRatio:number, limit:number){
 const pixels=profile==='cinematic'?16777216:profile==='ultra'?10000000:6000000;
 return Math.min(deviceRatio,profiles[profile].dpr,limit/Math.max(1,width,height),
  Math.sqrt(pixels/Math.max(1,width*height)));
}

// Slow frames lower resolution before scenery detail. Recovery takes twice as long.
export class ResolutionBudget {
 private elapsed=0;
 private count=0;
 private slowFrames=0;
 private good=0;
 private bad=0;
 private warmup=2;
 sample(dt:number, ratio:number, max:number, profile:Profile){
  if(profile==='cinematic'||dt<=0||!Number.isFinite(dt))return ratio;
  if(this.warmup>0){this.warmup-=dt;return ratio;}
  this.elapsed+=Math.min(.25,dt);
  this.count++;
  if(dt>1/40)this.slowFrames++;
  if(this.elapsed<2)return ratio;
  const ms=this.elapsed*1000/this.count;
  // Repeated missed frames can be hidden by high-refresh bursts.
  const uneven=this.slowFrames/this.count>=.15;
  this.elapsed=0;this.count=0;this.slowFrames=0;
  this.good=!uneven&&ms<17.3?this.good+1:0;
  this.bad=uneven||ms>19.5?this.bad+1:0;
  const minimum=Math.min(max,profiles[profile].floor);
  if(this.bad>=2){
   this.bad=0;
   return Math.max(minimum,ratio-(ms>30?.2:.1));
  }
  if(this.good>=4){
   this.good=0;
   return Math.min(max,ratio+.08);
  }
  return ratio;
 }
}

export function frameStats(samples:number[]){
 const sorted=samples.filter(t=>t>0&&Number.isFinite(t)).sort((a,b)=>a-b);
 if(!sorted.length)return null;
 const n=sorted.length;
 const average=(series:number[])=>series.reduce((a,b)=>a+b,0)/series.length;
 const percentile=(p:number)=>sorted[Math.ceil(p*n)-1];
 const rounded=(v:number)=>Number(v.toFixed(2));
 return {frames:n,fps:rounded(1000/average(sorted)),low1:rounded(1000/average(sorted.slice(-Math.ceil(n*.01)))),
  p95Ms:rounded(percentile(.95)),p99Ms:rounded(percentile(.99)),slowFrames:sorted.filter(t=>t>1000/30).length};
}
