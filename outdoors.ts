import type {Game} from './game';
import {distance} from './map';
import {fieldLines} from './fieldLines';

export const bunny={x:2.14,z:3.8},clover={x:1.35,z:7.6},stone={x:-2.7,z:7.2},camel={x:-3.24,z:6.25};
export const discoveries=[2,4,5,6,9,10,11,12,13,14,15,16,17] as const;
type Cue={id:string;entry:[string,string,string]};
type Context='play'|'bridge'|'workshop';
const lengths=[5.28, 3.29, 5.16, 4.87, 6.0, 5.74, 6.7, 5.02, 4.08, 4.54, 4.73, 5.04, 3.0, 4.37, 3.91, 3.62, 4.97, 5.23];

// Small messages piggyback on the existing captions and single narrator.
// Simulation time pauses with the adventure. Building has its own wall clock.
export class Outdoors {
 carrying=false;
 fedAt=-Infinity;
 camelAt=-Infinity;
 onDiscovery:(id:number)=>void=()=>{};
 private seen=new Set<number>();
 private nextCheck=0;
 private serial=0;
 private lastBuild=-Infinity;
 private passedCamel=-Infinity;
 private voice?:{cue:Cue;context:Context;line:number;until:number};
 private play(g:Game,id:number,context:Context){
  const duration=Math.max(3.2,lengths[id]+.5);
  const now=context==='workshop'?performance.now()/1000:g.elapsed;
  this.seen.add(id);
  if(context==='play'){
   g.say(fieldLines[id]);g.messageUntil=g.elapsed+duration;
  }
  g.studio.line='';g.voiceHint='';g.voiceHintId++;
  this.voice={context,line:id,until:now+duration,
   cue:{id:'out'+(++this.serial),entry:['uceni-w'+id,'guide','0'.repeat(Math.ceil(lengths[id]*25))]}};
  if(discoveries.some(value=>value===id))this.onDiscovery(id);
 }
 narrator(g:Game){
  const v=this.voice;
  if(!v||!g.nature.available||g.inDialog)return;
  if(v.context==='workshop')return (g.mode==='craft'||g.mode==='building')&&performance.now()/1000<v.until?v.cue:undefined;
  if(g.mode!=='playing'||g.elapsed>=v.until)return;
  if(v.context==='bridge')return g.living.busy&&g.living.crossing===(v.line===9)?v.cue:undefined;
  if(!g.living.busy&&!g.flying&&!g.landing&&!g.inCave&&g.message===fieldLines[v.line]&&g.messageUntil>g.elapsed)return v.cue;
 }
 bridge(g:Game,count:number){
  if(!g.nature.available)return;
  const id=count===5?9:count===2?8:count===0?7:-1;
  if(this.voice?.context==='bridge'&&this.voice.line===8&&count!==2)this.voice=undefined;
  if(id<0||this.seen.has(id))return;
  this.play(g,id,'bridge');
 }
 // A visible reaction is optional. Still record a new shape if several
 // appear in quick succession, without a backlog of voices or extra stars.
 built(g:Game,id:number){
  if(!g.nature.available||this.seen.has(id))return false;
  const now=performance.now();
  if(now-this.lastBuild<5500){this.onDiscovery(id);return false;}
  this.lastBuild=now;this.play(g,id,'workshop');return true;
 }
 explain(g:Game,id:5|6){
  if(!g.nature.available||this.seen.has(id))return false;
  this.play(g,id,'play');return true;
 }
 private peaceful(g:Game){
  return g.mode==='playing'&&g.nature.available&&!g.flying&&!g.landing&&!g.inCave&&g.player.y<.24&&
   !g.living.busy&&!g.inDialog&&!g.studio.ride&&!g.petTime&&!g.song.shot&&!g.trail.shot&&!g.lantern.shot&&
   !g.fair.visit&&!g.lilies.shot&&!g.chimes.shot&&!g.dragon.shot&&!g.butterflies.active&&
   !g.attackTime&&!g.swordHeld&&!g.hurtFlash&&
   !g.enemies.some(e=>e.hp>0&&distance(g.player,e)<8)&&!g.crowd.some(e=>e.hp>0&&!e.air&&distance(g.player,e)<5);
 }
 offer(g:Game){
  return this.carrying&&!g.desert&&distance(g.player,bunny)<2.95&&this.peaceful(g)?'Dát zajíčkovi jetel':'';
 }
 feed(g:Game){
  if(!this.offer(g))return false;
  this.carrying=false;this.fedAt=g.elapsed;
  g.burst(bunny,'#ffe876',18);g.emitSound('chime');g.react('joy',1.45);
  g.wolfMood='happy';g.wolfMoodTime=1.6;
  this.play(g,2,'play');return true;
 }
 tick(g:Game){
  if(g.elapsed<this.nextCheck)return;
  this.nextCheck=g.elapsed+.14;
  if(this.carrying&&(g.inCave||!g.nature.available||distance(g.player,bunny)>17))this.carrying=false;
  if(!g.nature.available||g.player.z< -8||Math.abs(g.player.x)>16||
     (g.desert?this.seen.has(4):this.seen.has(2))||!this.peaceful(g))return;
  const p=g.player,quiet=g.elapsed>=g.messageUntil&&(!g.newFriend||g.newFriend.until<=g.elapsed);
  if(g.desert){
   const d=distance(p,camel);
   if(d<4.2)this.passedCamel=g.elapsed;
   // Let the opening line finish if the child walks straight past.
   if(quiet&&g.elapsed-this.passedCamel<6&&d<14){this.camelAt=g.elapsed;this.play(g,4,'play');}
   return;
  }
  if(!this.carrying&&distance(p,clover)<1.76){
   this.carrying=true;g.burst(clover,'#c7ff77',9);g.emitSound('ring');
  }
  if(!quiet&&g.message!==fieldLines[0]&&g.message!==fieldLines[3])return;
  if(this.carrying){
   if(!this.seen.has(1)&&distance(p,bunny)<9)this.play(g,1,'play');
  }else if(distance(p,stone)<1.3&&!this.seen.has(3))this.play(g,3,'play');
  else if(quiet&&distance(p,bunny)<6.8&&!this.seen.has(0))this.play(g,0,'play');
 }
}
