import type {Game,Input} from './game';
import {distance} from './map';
import {shortest} from './wolfSong';

export const birdName=(g:Game)=>g.desert?'Fénix':'Sovička';
export const skyNames=(desert:boolean)=>desert?
 ['Brána jantaru','Dům slunce','Koruna dun']:['Měsíční brána','Stříbrná zvonice','Koruna lesa'];
export const skyTint=(desert:boolean)=>desert?['#ffb537','#ff708a','#ffdf85']:['#7ffbff','#c3a2ff','#ffdb71'];

// The three existing ring IDs are the sole source of truth. Course assist,
// turn smoothing and celebrations never survive a reload.
export class SkyTrail{
 course=-1;
 last=-1;
 newNest=false;
 at=-100;
 private linger=0;
 private heading=0;
 private expectedYaw=0;
 private lastRange=Infinity;
 private stalled=0;
 next(g:Game){
  if(this.course>=0)return this.course;
  let index=-1,range=Infinity;
  for(let i=0;i<g.layout.rings.length;i++){
   const d=distance(g.player,g.layout.rings[i]);
   if(!g.flightRings.has(i)&&d<range){range=d;index=i;}
  }
  return index;
 }
 stop(){this.course=-1;this.linger=0;this.stalled=0;this.lastRange=Infinity;}
 reset(){this.stop();this.last=-1;this.at=-100;}
 offer(g:Game){
  if(!g.flying||g.landing||g.mode!=='playing'||g.inCave)return '';
  if(this.course>=0)return 'Volný let';
  if(this.next(g)<0)return '';
  return g.desert?'Letět s fénixem':'Letět se sovou';
 }
 toggle(g:Game){
  if(!this.offer(g))return false;
  if(this.course>=0){this.stop();return true;}
  this.course=this.next(g);
  this.linger=0;this.expectedYaw=g.cameraYaw;
  g.guide.until=0;g.guide.path=[];
  g.say(birdName(g)+': '+skyNames(g.desert)[this.course]+'! Pohybem převezmeš řízení.');
  g.emitSound('peep',g.desert?22:21);
  return true;
 }
 steer(g:Game,input:Input,dt:number){
  if(this.course<0)return 0;
  if(!g.flying||g.landing||g.inCave||Math.hypot(input.x,input.z)>=.12||input.turn||
    input.jump||input.jumpTap||input.magic||input.magicTap||input.attack||input.attackTap||
    input.interact||Math.abs(shortest(g.cameraYaw-this.expectedYaw))>.008){
   this.stop();
   // An action-button press while following must not immediately restart it.
   if(g.flying)input.interact=false;
   return 0;
  }
  if(this.linger>0){
   this.linger-=dt;
   if(this.linger<=0){this.stop();return 0;}
   return 1;
  }
  const r=g.layout.rings[this.course],d=distance(r,g.player);
  this.heading=Math.atan2(g.player.x-r.x,g.player.z-r.z);
  const a=shortest(this.heading-g.cameraYaw);
  const turn=Math.min(dt*1.72,Math.abs(a)*(1-Math.exp(-dt*5.7)));
  g.cameraYaw+=Math.sign(a)*turn;
  this.expectedYaw=g.cameraYaw;
  if(g.flightY<g.flightPlane-.12||Math.abs(a)>.58)return 0;
  // A blocked route should never keep moving against an obstacle.
  if(d<this.lastRange-.16){this.stalled=0;this.lastRange=d;}
  else if((this.stalled+=dt)>1.4){this.stop();return 0;}
  return 1;
 }
 cross(g:Game,i:number){
  this.last=i;this.at=g.elapsed;
  if(g.flightRings.size===3){this.newNest=true;g.book.awardNest(g.desert);}
  if(this.course===i)this.linger=.77;
  else if(this.course>=0)this.stop();
  g.lightPulse={...g.layout.rings[i],power:1.55,start:g.elapsed,color:skyTint(g.desert)[i]};
 }
 // A feather earned in each gate. The completed bird helps spot the nearest
 // remaining diamond while the wolf can continue his ground errands.
 scout(g:Game){
  if(g.flightRings.size<3||g.flying||g.landing||g.inCave||g.mode!=='playing')return null;
  let best=null,range=16;
  for(let i=0;i<g.layout.gems.length;i++){
   if(g.gems.has(i))continue;
   const p=g.layout.gems[i],d=distance(g.player,p);
   if(d<range&&d>2.65){best=p;range=d;}
  }
  return best;
 }
}
