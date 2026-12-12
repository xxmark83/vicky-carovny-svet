import type {Game,Input} from './game';
import {distance,type Vec} from './map';

export const gladeRadius=16.5;
export const glades=[
 {x:4.08,z:7.54,yaw:-1.07,place:'Brána',color:'#ffd875',line:'Slyšíš to? Jelen ti odpověděl!'},
 {x:-5.7,z:-26,yaw:1.04,place:'Háj',color:'#94ffcf',line:'I lístky zpívají s námi!'},
 {x:56.3,z:-224.7,yaw:.98,place:'Most',color:'#ff9dbe',line:'Náš tón přeskočil až na druhý břeh!'},
 {x:141,z:-310,yaw:.89,place:'Vodopád',color:'#95eaff',line:'Vlku, ty umíš zpívat i s vodopádem!'}
];
export const songLength=5.8;
const answerAt=2.05;
export function ease(t:number){const a=Math.max(0,Math.min(1,t));return a*a*(3-2*a);}
export const pulse=(t:number,a:number,b:number,edge:number)=>ease((t-a)/edge)*ease((b-t)/edge);
export function shortest(a:number){return Math.atan2(Math.sin(a),Math.cos(a));}
export const bearing=(p:Vec,q:Vec)=>Math.atan2(q.x-p.x,q.z-p.z);

function available(g:Game){
 return g.mode==='playing'&&!g.inCave&&!g.desert&&!g.flying&&!g.landing&&!g.lantern.shot&&!g.fair.visit&&!g.lilies.shot&&!g.chimes.shot&&
  g.player.y===0&&!g.walking&&g.petTime<=0&&!g.auriLanding&&!g.attackTime&&!g.hurtFlash&&!g.swordHeld&&
  g.guide.until<=g.elapsed&&g.wolfMood!=='roll'&&g.wolfMood!=='play'&&
  distance(g.player,g.wolf)<3.6&&!g.enemies.some(e=>e.hp>0&&distance(g.player,e)<12)&&
  !g.crowd.some(e=>!e.air&&e.hp>0&&distance(g.player,e)<6);
}

// Optional encounters. Only answered notes survive a reload, never a camera or a timer.
export class WolfSong{
 notes=new Set<number>();
 shot:{index:number;at:number;yaw:number;origin:Vec;answered:boolean;called:boolean;finale:boolean}|null=null;
 get complete(){return this.notes.size===glades.length;}
 near(g:Game){
  if(g.desert||g.inCave||g.flying||g.landing)return -1;
  return glades.findIndex(p=>{const d=distance(p,g.player);return d>=2.65&&d<=9.5;});
 }
 offer(g:Game){
  const i=this.near(g);
  return i>=0&&available(g)?i:-1;
 }
 line(){
  const s=this.shot;
  if(!s)return '';
  if(!s.answered)return 'Vlk: Aúúú… Zazpívej se mnou!';
  if(s.finale)return 'Vikoušek: Všechny čtyři tóny! Teď je nosíš na šátku.';
  return 'Vikoušek: '+glades[s.index].line;
 }
 stop(){this.shot=null;}
 toggle(g:Game){
  if(this.shot){this.stop();return;}
  const index=this.offer(g);
  if(index<0)return;
  this.shot={index,at:g.elapsed,yaw:g.cameraYaw,origin:{x:g.wolf.x,z:g.wolf.z},called:false,answered:false,finale:false};
 }
 tick(g:Game,input:Input){
  const s=this.shot;
  if(!s)return;
  const age=g.elapsed-s.at;
  if(age>=songLength||!available(g)||this.near(g)!==s.index||input.interact||
    Math.hypot(input.x,input.z)>=.12||input.turn||Math.abs(shortest(g.cameraYaw-s.yaw))>.035||
    input.jump||input.jumpTap||input.magic||input.magicTap||input.attack||input.attackTap){
   this.stop();return;
  }
  if(!s.called&&age>=.55){
   s.called=true;g.emitSound('howl',s.index);
  }
  if(!s.answered&&age>=answerAt){
   s.answered=true;
   this.notes.add(s.index);
   s.finale=this.complete;
   g.emitSound(s.finale?'chorus':'chime',s.index);
  }
 }
}

// Layers over locomotion. No pose writes to the collision body or changes its route.
export function listen(g:Game,t:number){
 const s=g.song.shot,age=s?g.elapsed-s.at:0;
 const index=s?.index??g.song.near(g);
 const idle=g.mode==='playing'&&!g.flying&&!g.landing&&!g.petTime&&!g.attackTime&&
  !g.lantern.shot&&g.wolfMood==='follow'&&g.guide.until<=g.elapsed;
 const interest=index>=0&&idle?(1-ease((g.wolfSpeed-.25)/1.9))*
  ease((9.5-distance(g.player,glades[index]))/2.5):0;
 const response=s?pulse(age,0,5.75,.64):0;
 const howl=s?pulse(age,.25,2.1,.52):0;
 const answer=s?pulse(age,2.08,5.42,.84):0;
 const watch=idle&&index<0?pulse(t%9,4.2,7.85,.88)*(1-ease(g.wolfSpeed/.62)):0;
 const focus=index<0?g.player:glades[index];
 const yaw=bearing(g.wolf,focus);
 const pupil=bearing(g.wolf,g.player);
 const target=yaw+shortest(pupil-yaw)*answer;
 return {howl,answer,response,weight:Math.max(response,interest*.86,watch*.6),target,
  ears:interest*.32+response*.45,tip:Math.sin(t*2.7)*.07*watch+.16*answer};
}
