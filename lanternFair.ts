import {beginVisit,type Visit} from './koiStory';
import type {Game} from './game';
import {FOREST_COTTAGES} from './forestPlaces';
import {distance} from './map';

const crafts=[
 {name:'Pekař Ouško',place:'Pekárna',color:'#ff9562',cloth:'#b64237',answer:1,
  clue:'Která dobrota vypadá jako měsíček a krásně křupe?',hint:'Hledej zahnutý rohlíček.',thanks:'Rohlíčky už voní!'},
 {name:'Vydra Ploutvička',place:'U rybníka',color:'#65ede1',cloth:'#226984',answer:2,
  clue:'Kdo dýchá pod vodou a má místo nohou ploutve?',hint:'Hledej rybku se šupinami.',thanks:'Rybka je zpátky v potoce!'},
 {name:'Veverka Šiška',place:'Květinářství',color:'#ffd251',cloth:'#397949',answer:0,
  clue:'Co vyroste ze semínka a voní včelkám?',hint:'Hledej květ s růžovými lístky.',thanks:'Včelky budou mít hostinu!'},
 {name:'Liška Mašlička',place:'Šicí dílna',color:'#ff91c1',cloth:'#943976',answer:2,
  clue:'Co provléknu ouškem jehly, abych mohla zašít šátek?',hint:'Hledej nit na cívce.',thanks:'Šátek je jako nový!'}
];
export const stalls=crafts.map((craft,i)=>{
 const h=FOREST_COTTAGES[i],side=i%2?1:-1;
 return {...craft,side,x:h.x+side*4.68,z:h.z+5.45};
});

// Only the stars on the map are permanent. Paused conversations and celebrations
// are transient so loading an older checkpoint always returns to normal play.
export class LanternFair{
 stars=new Set<number>();
 visit:Visit|null=null;
 active=-1;
 missed=-1;
 release:{index:number;at:number}|null=null;
 get complete(){return this.stars.size===stalls.length;}
 get question(){
  const p=stalls[this.active];
  return p?(this.stars.has(this.active)?'Pustíme spolu lampiony ještě jednou?':p.clue):'';
 }
 get spoken(){
  return this.missed>=0?stalls[this.active].hint:this.question;
 }
 near(g:Game){
  if(g.mode!=='playing'||g.desert||g.inCave||g.landing||g.flying||g.player.y>0||
   g.lantern.shot||g.song.shot||g.petTime>0||g.attackTime>0||g.swordHeld||g.hurtFlash>0)return -1;
  const i=stalls.findIndex(p=>distance(p,g.player)<3.9);
  if(i<0||g.enemies.some(e=>e.hp>0&&distance(e,g.player)<11)||
   g.crowd.some(e=>!e.air&&e.hp>0&&distance(e,g.player)<6))return -1;
  return i;
 }
 offer(g:Game){
  const i=this.near(g);
  return i<0?'':this.stars.has(i)?'Vypustit lampiony':stalls[i].place+' · Hádanka';
 }
 open(g:Game){
  const i=this.near(g);
  if(i<0)return false;
  this.active=i;this.missed=-1;g.cancelSword();g.mode='paused';
  return true;
 }
 close(g:Game){
  if(this.active<0)return;
  this.active=this.missed=-1;
  if(g.mode==='paused')g.mode='playing';
 }
 choose(g:Game,choice:number){
  const i=this.active;
  if(g.mode!=='paused'||i<0||!Number.isInteger(choice)||choice<0||choice>2)return;
  const p=stalls[i];
  if(choice!==p.answer){this.missed=choice;return;}
  this.close(g);
  const first=this.stars.size===stalls.length-1&&!this.stars.has(i);
  this.stars.add(i);
  this.release={index:i,at:g.elapsed};
  this.visit=beginVisit(g,i,p);
  g.heroGesture='shrine';g.heroGestureTime=1.6;g.react('joy',2);
  g.wolfMood='happy';g.wolfMoodTime=2;
  g.burst(p,p.color,18);
  g.say(first?'Vikoušek: Čtyři lampiony! Podívej, poletí s námi královna světlušek!':
   p.name+': '+p.thanks+' Lampiony '+this.stars.size+'/4.',first?'secret':'chime');
 }
}
