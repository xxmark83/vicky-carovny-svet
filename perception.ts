import type {Enemy,Game,Vec} from './game';
import {distance} from './map';
import {enemyKind} from './adventure';
import {findRoute} from './navigation';

// Short ground encounters use the same solid footprints and cliffs as walking.
export function clearApproach(game:Game,from:Vec,to:Vec){
 const span=distance(from,to);
 const steps=Math.ceil(span/.65);
 const start=game.floor(from),rise=game.floor(to)-start;
 // The walking test includes body padding. Leave the last body radius at either endpoint clear.
 for(let i=1;i<steps;i++){
  if(Math.min(i,steps-i)*span/steps<.85)continue;
  const t=i/steps,p={x:from.x+(to.x-from.x)*t,z:from.z+(to.z-from.z)*t};
  if(!game.canMove(p)||game.floor(p)>start+rise*t+1.4)return false;
 }
 return true;
}

// After losing sight, use only the last *visible* trail. Cautious pandas
// hold their ground, while inquisitive blue spirits check a nearby flank.
export function investigate(g:Game,e:Enemy,last:Vec){
 const kind=enemyKind(e);
 if(kind==='panda')return {x:e.x,z:e.z};
 if(kind==='blue'){
  const dx=last.x-e.x,dz=last.z-e.z,r=Math.hypot(dx,dz);
  if(r>2){
   for(const side of [1,-1]){
    const p={x:last.x+side*dz/r*1.65,z:last.z-side*dx/r*1.65};
    if(g.canMove(p)&&clearApproach(g,last,p))return p;
   }
  }
 }
 return last;
}
type Memory={detour?:Vec[];searchAt?:number;seen?:Vec;until:number;next:number;visible:boolean;route:Vec[]};
const memories=new WeakMap<Enemy,Memory>();
export function perceive(g:Game,e:Enemy){
 let memory=memories.get(e);
 if(!memory){
  memory={until:0,next:0,visible:false,route:[]};
  memories.set(e,memory);
 }
 if(g.elapsed>=memory.next){
  memory.next=g.elapsed+.22;
  const wasVisible=memory.visible;
  memory.visible=clearApproach(g,e,g.player);
  if(wasVisible&&!memory.visible&&memory.seen&&g.elapsed<memory.until){
   memory.seen=investigate(g,e,memory.seen);
  }
  if(memory.visible){
   memory.searchAt=undefined;
   memory.detour=undefined;
   memory.seen={x:g.player.x,z:g.player.z};
   memory.until=g.elapsed+2.4;
   memory.route=[];
  }else if(g.elapsed>=memory.until){
   if(memory.seen)memory.searchAt=g.elapsed;
   memory.seen=undefined;memory.detour=undefined;
   // Rejoin the patrol after losing sight. Reuse the local path until exhausted.
   if(!memory.route.length&&distance(e,e.home)>1.5){
    memory.route=findRoute(e,e.home,p=>g.canMove(p),90,false);
    memory.next=g.elapsed+.55;
   }
  }else if(memory.seen&&!memory.detour&&!clearApproach(g,e,memory.seen)){
   // One small, bounded detour to the last observed position. Replanning
   // against a hidden player's current location would reveal their movement.
   memory.detour=findRoute(e,memory.seen,p=>g.canMove(p),96,false);
  }
 }
 if(memory.route.length&&distance(e,memory.route[0])<.55)memory.route.shift();
 if(memory.detour?.length&&distance(e,memory.detour[0])<.55)memory.detour.shift();
 return {visible:memory.visible,goal:memory.detour?.[0]??memory.seen??memory.route[0]??e.home};
}

// Looking for a lost friend is a visual action only. Keep the patrol's
// combat facing and hit checks independent from the search gesture.
export function searchTurn(e:Enemy,time:number){
 const memory=memories.get(e);
 if(!memory||memory.visible||memory.searchAt===undefined||e.windup||e.charge||e.hit||e.stunned||e.hp<=0)return 0;
 const u=(time-memory.searchAt)/1.82;
 if(u<=0||u>=1)return 0;
 const kind=enemyKind(e);
 const speed=kind==='blue'?4:kind==='cow'?1.5:2;
 const strength=kind==='panda'?.48:kind==='skeleton'?.96:.81;
 return Math.sin(u*Math.PI*speed)*Math.sin(u*Math.PI)*(memory.route.length?.26:strength);
}
