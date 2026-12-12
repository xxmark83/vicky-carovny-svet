export const engines={
 original:'Original Quality',
 optimized:'Optimized Quality',
 adaptive:'Adaptive Performance',
 benchmark:'Benchmark Mode'
} as const;
export type Engine=keyof typeof engines;
export function getEngine(value:string|null):Engine{
 return value==='original'||value==='adaptive'||value==='benchmark'?value:'optimized';
}
export const canAdapt=(engine:Engine)=>engine==='adaptive';
