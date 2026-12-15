import type {Game,Input} from './game';
import {distance,type Vec} from './map';
import {ease,pulse,shortest} from './wolfSong';

// Distances along the path are measured northwards. These two walkable lanes
// stay east of the first guard and west of the tree roots by the pool.
export const lastStep=25;
export const home=lastStep+1;
export const reunionLength=6.4;
export function featherAt(s:number):Vec{
 const u=Math.min(1,Math.max(0,s/lastStep));
 // Curve round the garden gate so the duck stays visible beside the hero.
 const bend=1.92*Math.sin(Math.PI*Math.min(1,Math.max(0,(u-.1)/.8)))**4;
 return {x:20.55+1.79*ease(u)+1.15*Math.sin(u*Math.PI*2)+bend,z:-15.53-u*lastStep};
}
export const nest=featherAt(0),shore=featherAt(lastStep);
export function leadAt(s:number){
 const p=featherAt(s+3.1);
 return {x:p.x-1.42,z:p.z-.32};
}
export function validFeather(n:unknown){
 return typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<=home;
}
function walkingWorld(g:Game){
 return g.mode==='playing'&&!g.inCave&&!g.desert&&!g.flying&&!g.landing&&!g.auriLanding;
}
function safe(g:Game){
 return walkingWorld(g)&&!g.song.shot&&!g.lantern.shot&&g.attackTime<=0&&
  !g.swordHeld&&g.hurtFlash<=0&&!g.enemies.some(e=>e.hp>0&&distance(g.player,e)<5.5)&&
  !g.crowd.some(e=>e.hp>0&&!e.air&&distance(g.player,e)<4);
}

export class FeatherTrail{
 // -1 means the side story hasn't started. Store the last whole metre,
 // never a camera, velocity, input, or countdown.
 step=-1;
 running=false;
 shot:{at:number;yaw:number;splash:boolean;reply:boolean}|null=null;
 get complete(){return this.step===home;}
 get active(){return this.step>=0&&this.step<home;}
 get point(){return featherAt(this.step);}
 nearby(g:Game){
  return this.active&&walkingWorld(g)&&distance(g.player,this.point)<10;
 }
 direction(g:Game){
  if(!this.nearby(g))return null;
  const p=this.point;
  if(distance(p,g.player)>5.5)return {...p,label:'Zpět k Pírku'};
  return {...featherAt(this.step+4),label:'S Pírkem k vodopádu'};
 }
 goal(g:Game){
  if(!this.nearby(g))return null;
  return leadAt(this.step);
 }
 offer(g:Game){
  if(this.shot)return 'Přeskočit setkání';
  const p=this.step<0?nest:shore;
  if((this.step>=0&&this.step<lastStep)||distance(p,g.player)>(this.step<0?4.25:3.85)||
     !safe(g)||g.petTime>0||g.player.y>0)return '';
  return this.step<0?'Pomoci káčátku':this.complete?'Přehrát setkání':'Zavolat maminku';
 }
 stop(){this.shot=null;}
 interact(g:Game){
  if(!this.offer(g))return false;
  if(this.shot){this.stop();return true;}
  g.guide.until=0;g.guide.path=[];g.friendIdle=0;
  if(this.step<0){
   this.step=0;
   g.react('surprise',1.25);
   g.wolfMood='sniff';g.wolfMoodTime=.6;
   g.say('Vikoušek: Pírko hledá maminku. Pojď za vlkem a zlatými pírky!','story');
   g.emitSound('peep');
   return true;
  }
  this.shot={at:g.elapsed,yaw:g.cameraYaw,splash:false,reply:false};
  this.step=home;
  g.walking=false;g.heroSpeed=g.wolfSpeed=0;g.velocity={x:0,z:0};
  g.messageUntil=0;
  g.heroGesture='shrine';g.heroGestureTime=1.42;
  g.wolfMood='happy';g.wolfMoodTime=1.55;g.react('joy',1.64);
  g.emitSound('peep');return true;
 }
 line(g:Game){
  if(!this.shot)return '';
  const age=g.elapsed-this.shot.at;
  return age<1.6?'Vikoušek: Slyšíš to?':age<3.6?'Pírko: Mami, už plavu!':
   'Vikoušek: Jsou zase spolu! Vlku, to zlaté pírko je pro tebe.';
 }
 tick(g:Game,dt:number,input:Input){
  this.running=false;
  const shot=this.shot;
  if(shot){
   if(input.interact){input.interact=false;this.stop();return;}
   const age=g.elapsed-shot.at;
   if(age>=reunionLength||!safe(g)||Math.hypot(input.x,input.z)>=.12||input.jump||input.magic||
     input.attack||input.jumpTap||input.magicTap||input.attackTap||g.player.y>0||input.turn||Math.abs(shortest(g.cameraYaw-shot.yaw))>.035){
    this.stop();return;
   }
   if(!shot.splash&&age>=.98){shot.splash=true;g.emitSound('splash');}
   if(!shot.reply&&age>=3.28){
    shot.reply=true;g.emitSound('chime',2);
    g.voiceHint='Už jsou zase spolu. Vlku, to zlaté pírko je pro tebe.';g.voiceHintId++;
   }
   return;
  }
  if(!this.active||this.step===lastStep||!walkingWorld(g)||g.petTime>0)return;
  const p=this.point;
  // The duck follows as long as the player stays in the clearing. Combat
  // can interrupt the camera without stranding the duck at the first guard.
  const ahead=p.z-g.player.z;
  if(Math.abs(g.player.x-p.x)>5.8||ahead< -2.55||ahead>9)return;
  const before=this.step;
  // Catch up on a short sprint, slow down when the player lingers.
  this.step=Math.min(lastStep,this.step+dt*Math.min(5.1,Math.max(1.65,3.8+(p.z-g.player.z)*.74)));
  this.running=this.step>before;
  if(this.step===lastStep)g.say('Vikoušek: Tamhle na vodě! Zavoláme maminku?','peep');
  else if(Math.floor(this.step/9)>Math.floor(before/9))g.emitSound('peep');
 }
}

// Layout of the little cove. The bank slopes up on the east so the birds
// swim in the deeper western channel. The last pose matches the idle loop.
export function familyAt(t:number,step:number,age=Infinity){
 const settled=step===home;
 const land=featherAt(step),hop=pulse(age,.21,1,.39);
 const swim=settled?ease((age-.96)/2.32):0;
 const push=settled?ease((age-.2)/.8):0;
 const hello=settled?pulse(age,2.77,5.48,.67):0;
 // Wait in the opening under the arch, then paddle down the channel as
 // the duckling rounds the last bend. Using trail distance keeps the wake,
 // the reflection and a restored game on the same continuous path.
 const approach=ease((step-15)/9);
 const rock=Math.sin(t*.92);
 const mother={
  x:21.57-.65*approach+(.15+.12*approach)*rock,
  z:-45.98+1.36*approach+(.18+.13*approach)*Math.cos(t*.71)
 };
 const child={
  x:land.x+(21.89-land.x)*push+(mother.x+1.15-21.89)*swim-.07*hello,
  z:land.z+(-41.94-land.z)*push+(mother.z+.34+41.94)*swim
 };
 return {child,mother,hop:hop*.74,hello,swim,push};
}

export function reunionCamera(g:Game,portrait:boolean){
 const s=g.trail.shot;if(!s)return null;
 const t=g.elapsed-s.at;
 const {child,mother}=familyAt(g.elapsed,g.trail.step,t);
 const close=t>=1.38;
 const move=ease((t-1.38)/3.7);
 const x=close?21.18+move*.58:24.92;
 const z=close?-40.30-move*.70:-37.72;
 const lookX=close?(child.x+mother.x)*.5:child.x;
 const lookZ=close?(child.z+mother.z)*.5:child.z;
 const wide=portrait?1.32:1;
 return {x:lookX+(x-lookX)*wide,z:lookZ+(z-lookZ)*wide,y:close?1.65-move*.41:2.24,
  lookX,lookZ,lookY:close?.8:.89,close,mix:pulse(t,0,reunionLength,.84)};
}
