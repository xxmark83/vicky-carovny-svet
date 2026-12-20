// A gentle six-minute morning/day/evening cycle. Weather changes smoothly, never flashes.
export function weatherAt(time:number){const phase=(time%360)/360,angle=phase*Math.PI*2;const daylight=.5+.5*Math.sin(angle);const cloud=.5+.5*Math.sin(time/49-1.4);const overcast=Math.max(0,(cloud-.35)/.65);return {phase,daylight,overcast,sunX:Math.cos(angle)*65,sunY:24+daylight*58,sunZ:-38,intensity:1.65+daylight*2-overcast*.65,sky:daylight>.7?'#a9d9f1':daylight<.3?'#d1a5bb':'#e8c5b1',sun:daylight>.7?'#fff1c1':'#ffc08d',label:daylight>.7?'Den':phase>.35&&phase<.85?'Večer':'Ráno'};}
// Victory clears the clouds over three seconds; the saved adventure clock stays unchanged.
type LocalStorm={living?:{rain:number;bow:number};flying?:boolean;landing?:boolean};
function worldWeather(g:LocalStorm&{mode:string;elapsed:number;introTime:number;portalTime:number;level?:string}){const base=weatherAt((g.mode==='intro'?g.introTime*.9:g.elapsed)+(g.level==='forest'?45:0));if(g.mode!=='won'){
 const r=g.level==='forest'&&!g.flying&&!g.landing&&g.mode==='playing'&&!(g as World).inCave?g.living?.rain??0:0;
 if(r){base.overcast=Math.max(base.overcast,r);base.intensity*=1-r*.52;}
 return base;
}const p=Math.min(1,Math.max(0,g.portalTime/3)),clear={...weatherAt(60),overcast:0,intensity:3.6,sky:'#acdff3',sun:'#fff2bf'};
 const blendColor=(a:string,b:string)=>{const av=parseInt(a.slice(1),16),bv=parseInt(b.slice(1),16);return '#'+[16,8,0].map(shift=>Math.round(((av>>shift)&255)*(1-p)+((bv>>shift)&255)*p).toString(16).padStart(2,'0')).join('');};
 return {...base,daylight:base.daylight+(clear.daylight-base.daylight)*p,overcast:base.overcast*(1-p),intensity:base.intensity+(clear.intensity-base.intensity)*p,sunX:base.sunX+(clear.sunX-base.sunX)*p,sunY:base.sunY+(clear.sunY-base.sunY)*p,sky:blendColor(base.sky,clear.sky),sun:blendColor(base.sun,clear.sun)};}
// 3.5.0 atmosphere: a gentle shower under the heaviest cloud, a rainbow while it clears, fireflies in low light.
const ramp=(v:number)=>{const x=Math.min(1,Math.max(0,v));return x*x*(3-2*x);};
export const RAINBOW_LAG=40;
export function rainAt(time:number){return ramp((weatherAt(time).overcast-.8)/.15);}
export function atmosphereAt(time:number){const w=weatherAt(time),rain=ramp((w.overcast-.8)/.15);return {rain,rainbow:(1-rain)*rainAt(time-RAINBOW_LAG)*ramp((w.daylight-.15)/.25),glow:ramp((.5-w.daylight)/.3)};}
// Rain belongs to the open forest only: never in the desert, the cave, the menu or the building meadow. Victory always ends with a rainbow.
function worldAir(g:LocalStorm&{mode:string;elapsed:number;introTime:number;portalTime:number;level?:string;inCave?:boolean}){const base=atmosphereAt((g.mode==='intro'?g.introTime*.9:g.elapsed)+(g.level==='forest'?45:0));const open=g.level!=='desert'&&!g.inCave,wet=open&&(g.mode==='playing'||g.mode==='paused'||g.mode==='won');const p=g.mode==='won'?Math.min(1,Math.max(0,g.portalTime/3)):0;const story=wet&&!g.flying&&!g.landing&&g.mode!=='won'?g.living:undefined;
 const rain=Math.max((story?.bow?0:base.rain),story?.rain??0);
 return {rain:wet?rain*(1-p):0,rainbow:open?Math.max(wet?base.rainbow:0,p,story?.bow??0):0,glow:g.inCave?0:base.glow*(1-p)};}
// 3.18.0 desert weather, view only: a warm breeze that swells into a soft sand gust about every two minutes, and a sunset sky.
export function sandAt(time:number){return ramp((Math.sin(time/19-1.5)-.55)/.3);}
export function sandForWorld(g:{mode:string;elapsed:number;portalTime:number;level?:string;inCave?:boolean}){if(g.level!=='desert'||g.inCave||(g.mode!=='playing'&&g.mode!=='paused'&&g.mode!=='won'))return 0;return sandAt(g.elapsed)*(1-(g.mode==='won'?Math.min(1,Math.max(0,g.portalTime/3)):0));}
export function desertSky(daylight:number){return daylight>.45?'#9ddce8':daylight<.22?'#e2a48f':'#f1cfa4';}

// All consumers read a snapshot. Level, intro, victory and cave transitions
// must invalidate even when the simulation clock is stopped.
type World=Parameters<typeof worldAir>[0];
function snapshot<T>(calculate:(world:World)=>T){
 const cache=new WeakMap<World,World&{storm?:number;arc?:number;result:Readonly<T>}>();
 return (world:World)=>{
  const {mode,level,elapsed,portalTime,introTime,inCave,flying,landing}=world,storm=world.living?.rain,arc=world.living?.bow;
  const prev=cache.get(world);
  if(prev&&prev.mode===mode&&prev.level===level&&prev.elapsed===elapsed&&prev.portalTime===portalTime&&
     prev.introTime===introTime&&prev.inCave===inCave&&prev.flying===flying&&prev.landing===landing&&prev.storm===storm&&prev.arc===arc)return prev.result;
  const result=calculate(world);
  cache.set(world,{mode,level,elapsed,portalTime,introTime,inCave,flying,landing,storm,arc,result});
  return result;
 };
}
export const weatherForWorld=snapshot(worldWeather);
export const atmosphereForWorld=snapshot(worldAir);
