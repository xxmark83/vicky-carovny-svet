import type {Game,Input} from './game';
import {distance,type Vec} from './map';
import {ease,pulse,shortest} from './wolfSong';
import {clearApproach} from './perception';

export const den={x:-2.34,z:8.65};
export const woodland=[{x:3.3,z:4.5},{x:6.05,z:.28},{x:3.35,z:-4.3}];
export const dunes=[{x:-5.85,z:4.7},{x:-10.9,z:1.75},{x:-14.8,z:-2.3}];
export const chimeColors=['#60fff1','#ffe273','#ff93ae'];
const duration=5.8;
type Meeting={at:number;yaw:number;returning:boolean;beat:number};

// Only the durable story step is saved. The shot, scent and look-back are local.
export class Chimes {
 step=0;
 shot:Meeting|null=null;
 waiting=false;
 private lastCheck=-1;
 private visible=true;
 private home(g:Game){return !g.inCave&&!g.flying&&!g.landing&&distance(g.player,den)<31;}
 target(g:Game):Vec{
  return (g.desert?dunes:woodland)[this.step-1]??den;
 }
 get active(){return this.step>0&&this.step<5;}
 offer(g:Game){
  if(g.mode!=='playing'||!this.home(g)||distance(g.player,den)>3.08||g.player.y>.15||
   g.inDialog||g.attackTime>0||g.hurtFlash>0||g.lantern.shot||g.song.shot||g.trail.running||
   g.enemies.some(e=>e.hp>0&&distance(e,g.player)<8)||g.crowd.some(e=>!e.air&&e.hp>0&&distance(e,g.player)<5))return '';
  return this.step===0?'Pomoci lišáčkovi':this.step===4?'Vrátit zvonky':this.step===5?'Pozdravit Cinka':'Kde je zvonek?';
 }
 open(g:Game){
  if(!this.offer(g))return false;
  if(this.step>0&&this.step<4){
   g.say('Cink: Poběž za vlkem! '+['','Hledáme ještě tři zvonky.','Chybí nám dva zvonky.','Už jen jeden zvonek!'][this.step],'story');
   g.emitSound('chime',this.step-1);
   return true;
  }
  const returning=this.step>=4;
  this.step=returning?5:1;
  this.shot={at:g.elapsed,yaw:g.cameraYaw,returning,beat:-1};
  g.guide.opening=false;g.walking=false;g.heroSpeed=g.wolfSpeed=g.friendIdle=g.petTime=0;
  g.velocity={x:0,z:0};g.guide.until=0;g.guide.path=[];g.wolfPath=[];
  g.cancelSword();g.react('surprise',1.25);
  g.wolfMood='sniff';g.wolfMoodTime=2.4;
  g.emitSound('peep');
  return true;
 }
 line(g:Game){
  const s=this.shot;if(!s)return '';
  const t=g.elapsed-s.at;
  if(!s.returning){
   if(t<1.88)return 'Cink: Jsem Cink. Ztratil jsem tři zvonky!';
   if(t<3.86)return 'Vlk: Haf! Já je vyčenichám!';
   return 'Vikoušek: Poběž za vlkem a dotkni se zvonků.';
  }
  if(t<2.1)return 'Cink: Všechny tři! Teď poslouchej…';
  if(t<4.2)return g.desert?'Vikoušek: Slyším déšť v písku!':'Vikoušek: Slyším, jak se budí les!';
  return 'Cink: Tuhle písničku už znáš i ty.';
 }
 tick(g:Game,input:Input){
  const s=this.shot;if(!s)return;
  const t=g.elapsed-s.at;
  if(t>=duration||!this.home(g)||Math.hypot(input.x,input.z)>=.12||input.turn||
     Math.abs(shortest(g.cameraYaw-s.yaw))>.035||input.jump||input.magic||input.attack||
     input.attackTap||input.magicTap||input.jumpTap||input.interact){
   this.shot=null;input.interact=false;return;
  }
  const beat=Math.min(2,Math.floor((t-2.08)/.59));
  if(beat<=s.beat)return;
  s.beat=beat;
  if(!beat){g.wolfMood='happy';g.wolfMoodTime=2;g.react('joy',1.65);}
  if(s.returning){g.emitSound('chime',beat);g.burst(den,chimeColors[beat],10);}
  else if(!beat)g.emitSound('peep');
 }
 collect(g:Game){
  if(!this.active||this.shot||this.step===4||!this.home(g)||g.player.y>.95)return;
  const p=this.target(g);
  if(distance(p,g.player)>1.65)return;
  g.emitSound('chime',this.step-1);g.burst(p,chimeColors[this.step-1],17);
  this.step++;this.waiting=false;this.lastCheck=-1;
  g.react('joy',.82);
  g.say(this.step===4?'Vlk: Máme všechny! Zpátky za Cinkem.':'Vlk: Cink! '+(this.step===2?'První':'Druhý')+' zvonek! Pojď dál!','wolf');
 }
 // Never send the wolf across the entire map or pull him away from danger.
 lead(g:Game){
  if(!this.active||!this.home(g)||g.trail.running||
    g.enemies.some(e=>e.hp>0&&distance(e,g.player)<10))return;
  const p=this.target(g),r=distance(g.player,p);
  if(r>21)return;
  const gap=distance(g.player,g.wolf);
  if(g.elapsed>=this.lastCheck){
   this.visible=gap<3||clearApproach(g,g.wolf,g.player);
   this.lastCheck=g.elapsed+.19;
  }
  if(!this.visible||gap>8)return;
  this.waiting=gap>(this.waiting?3.15:5.25);
  if(this.waiting)return g.wolf;
  // Give the child a clear approach to both the bell and the returning fox.
  const side=g.desert?-1:1;
  return {x:p.x+side*(this.step===4?1.85:1.12),z:p.z-.32};
 }
}

export function foxCamera(g:Game,portrait:boolean){
 const s=g.chimes.shot;if(!s)return null;
 const t=g.elapsed-s.at;
 const slope=ease((t-.8)/3.96),end=s.returning?1:0;
 const a=.31-.63*slope,r=(portrait?3.13:2.34)+end*(portrait?1.95:1.03)*slope;
 const x=den.x+r*Math.sin(a),z=den.z+r*Math.cos(a);
 const floor=g.standing(den);
 return {x,z,y:Math.max(g.floor({x,z})+.68,floor+1.14+.24*slope),
  lookX:den.x,lookY:floor+(portrait?.83:.78)+end*.45*slope,lookZ:den.z,close:true,mix:pulse(t,0,duration,.92)};
}
