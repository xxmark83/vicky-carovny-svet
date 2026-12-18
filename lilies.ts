import type {Game,Input} from './game';
import {distance} from './map';
import {oasisPond} from './desert';
import {shore,lastStep} from './featherTrail';
import {pulse,shortest} from './wolfSong';

// The waterfall mouth is reserved for the existing cave and duck reunion.
export const brook={x:22.88,z:-42.26};
export const waters=[brook];
export const springs=[0,1,2].map(oasisPond);
export const petals=['#ff8ab0','#70deff','#ffcd57'];
export const symbols=['Srdce','Kapka','Slunce'];
const songs=[[0,2,1],[1,0,2],[2,1,0,1],[0,2,1,2,0]];
export const revealTime=5.8;

export class LilySong {
 solved=new Set<number>();
 active=-1;
 pattern:number[]=[];
 cursor=0;
 help=false;
 shot:{index:number;at:number;yaw:number}|null=null;
 get hint(){return this.help?'Vlk: Haf! Teď je na řadě '+symbols[this.pattern[this.cursor]]+'.':'Zahraj stejnou melodii. Nespěchej.';}
 get spoken(){return this.active<0?'':this.help?this.hint:'Zahraj se mnou. '+this.pattern.map(n=>symbols[n]).join(', ')+'.';}
 near(g:Game){
  if(g.mode!=='playing'||g.flying||g.landing||g.inCave||g.player.y>0||g.trail.shot||g.fair.visit||
   this.shot||g.lantern.shot||g.song.shot||g.petTime>0||g.attackTime>0||g.swordHeld||g.hurtFlash>0)return -1;
  let index=0;
  if(g.desert){
   index=springs.findIndex((p,i)=>g.shrines.has(i)&&distance(g.player,p)<5.9);
   if(index<0)return -1;
  }else{
   if(!g.fair.stars.size||distance(g.player,brook)>5.45)return -1;
   // Keep the duck's final handoff, and its repeat button on the left bank.
   if(distance(g.player,shore)<=3.85&&(g.trail.step===lastStep||g.trail.complete&&g.player.x<21.9))return -1;
  }
  // Roamers at a restored shrine are bystanders (population.ts). They
  // must not lock the song, especially at the third spring.
  const safeBank=g.desert&&distance(g.player,g.layout.shrines[index])<6;
  if(g.enemies.some(e=>e.hp>0&&distance(g.player,e)<6)||
   !safeBank&&g.crowd.some(e=>e.hp>0&&!e.air&&distance(g.player,e)<4))return -1;
  return index;
 }
 offer(g:Game){
  const i=this.near(g);
  return i<0?'':this.solved.has(i)?'Přehrát píseň leknínů':g.desert?'Rozeznít oázu':'Zahrát na lekníny';
 }
 open(g:Game){
  const i=this.near(g);
  if(i<0)return false;
  this.active=i;this.pattern=songs[g.desert?i+1:0];this.cursor=0;this.help=false;
  g.cancelSword();g.mode='paused';return true;
 }
 close(g:Game){
  if(this.active<0)return;
  this.active=-1;this.cursor=0;this.help=false;
  if(g.mode==='paused')g.mode='playing';
 }
 choose(g:Game,n:number){
  const index=this.active;
  if(index<0||g.mode!=='paused'||!Number.isInteger(n)||n<0||n>2)return;
  this.help=n!==this.pattern[this.cursor];
  if(this.help||++this.cursor<this.pattern.length)return;
  this.solved.add(index);this.close(g);
  this.shot={index,at:g.elapsed,yaw:g.cameraYaw};
  g.velocity={x:0,z:0};g.walking=false;g.heroSpeed=g.wolfSpeed=0;
  g.guide.until=0;g.guide.path=[];g.friendIdle=0;
  g.heroGesture='shrine';g.heroGestureTime=2.2;g.react('surprise',2.4);
  g.wolfMood='sniff';g.wolfMoodTime=2.5;
  g.burst(g.player,petals[index],18);
  g.say(g.desert?'Vlk: '+['','Zpívá první oáza!','Už zpívají dvě oázy!','Zpívají všechny tři oázy!'][this.solved.size]:'Vikoušek: Tajná zahrada! Vlku, ten přívěsek je pro tebe!','secret');
 }
 tick(g:Game,input:Input,dt:number){
  const s=this.shot;if(!s)return;
  const t=g.elapsed-s.at;
  if(t>=revealTime||g.inCave||g.flying||g.landing||Math.hypot(input.x,input.z)>=.12||input.turn||
   Math.abs(shortest(g.cameraYaw-s.yaw))>.035||input.jump||input.magic||input.attack||input.jumpTap||input.magicTap||input.attackTap||input.interact){
   this.shot=null;input.interact=false;return;
  }
  if(t<2.5&&t+dt>=2.5){
   g.wolfMood='happy';g.wolfMoodTime=2.3;g.react('joy',2.8);
   g.emitSound('chime',s.index);g.burst(g.wolf,'#fff78d',15);
  }
 }
 line(g:Game){
  if(!this.shot)return '';
  const t=g.elapsed-this.shot.at;
  if(t<2.5)return g.desert?'Vikoušek: Slyšíš? Písek zpívá!':'Vikoušek: Za lekníny je tajná zahrada!';
  if(g.desert&&this.solved.size===3)return 'Vlk: Haf! Mám na šátku celé sluníčko!';
  return g.desert?'Vlk: Zlatý paprsek na můj šátek!':'Vlk: Jé, z leknínu je svítící přívěsek!';
 }
}

export function showsPin(g:Game){
 const s=g.lilies.shot;
 if(!s||g.elapsed-s.at<3.72||distance(g.wolf,g.player)>6)return false;
 return distance(g.wolf,g.desert?springs[s.index]:brook)>2.6;
}

export function gardenCamera(g:Game,portrait:boolean){
 const s=g.lilies.shot;if(!s)return null;
 const p=g.desert?springs[s.index]:brook,t=g.elapsed-s.at,y=g.floor(p);
 if(showsPin(g)){
  const w=g.wolf,d=distance(w,p),angle=Math.atan2(p.x-w.x,p.z-w.z);
  const side=Math.sin(angle)*(g.player.z-w.z)-Math.cos(angle)*(g.player.x-w.x);
  const a=angle+(side>0?.23:-.23);
  const r=Math.min(portrait?3.2:2.43,d-.25),x=w.x+Math.sin(a)*r,z=w.z+Math.cos(a)*r;
  return {x,z,y:Math.max(g.floor({x,z})+.95,g.standing(w)+1.18),
   lookX:w.x,lookZ:w.z,lookY:g.standing(w)+1.07,mix:pulse(t,0,revealTime,.84),close:true};
 }
 const a=(t-2.7)*.14,d=portrait?8.7:5.7;
 return {x:p.x+d*Math.sin(a),z:p.z+d*Math.cos(a)-1.4,y:y+4.25-t*.23,
  lookX:p.x,lookZ:p.z-.94,lookY:y+.45+.15*t,mix:pulse(t,0,revealTime,1.12),close:false};
}
