import type {Game} from './game';
import {distance,type Vec} from './map';

type Garden={start:Vec;bud:Vec;name:string};
const forest:Garden[]=[
 {start:{x:0,z:-10},bud:{x:-10,z:-13},name:'Měsíční kapradí'},
 {start:{x:-47,z:-70},bud:{x:-36,z:-74},name:'Zvonková skrýš'}
];
const desert:Garden[]=[
 {start:{x:-2,z:4},bud:{x:8,z:-2},name:'Studna úsvitu'},
 {start:{x:-10,z:-75},bud:{x:0,z:-74},name:'Jantarová zahrada'}
];
export const gardens=(g:Game)=>g.desert?desert:forest;
export const bloomTime=4.2;
export class Butterflies{
 found=0;
 guiding=-1;
 started=0;
 opened=-1;
 at=-100;
 get count(){return (this.found&1)+(this.found>>1);}
 get complete(){return this.found===3;}
 get active(){return this.guiding>=0;}
 target(g:Game){return gardens(g)[this.guiding]?.bud;}
 private available(g:Game){
  return g.mode==='playing'&&!g.inCave&&!g.flying&&!g.landing&&!g.inDialog&&!g.dragon.shot&&!g.chimes.shot&&
   !g.song.shot&&!g.lantern.shot&&!g.lilies.shot&&!g.trail.shot&&!g.fair.visit&&!g.attackTime&&!g.hurtFlash;
 }
 private safe(g:Game){
  return !g.enemies.some(e=>e.hp>0&&distance(g.player,e)<8)&&!g.crowd.some(e=>e.hp>0&&!e.air&&distance(g.player,e)<5);
 }
 private nearby(g:Game){
  if(!this.available(g)||g.player.y>.24)return -1;
  return gardens(g).findIndex(({start,bud},i)=>distance(g.player,bud)<2.35||
   (this.guiding!==i&&!(this.found&(1<<i))&&distance(g.player,start)<2.65));
 }
 offer(g:Game){
  const i=this.nearby(g);
  if(i<0||!this.safe(g))return '';
  if(this.found&(1<<i))return 'Přivolat motýly';
  return distance(g.player,gardens(g)[i].bud)<2.35?'Probudit květ':'Za motýlkem';
 }
 interact(g:Game){
  const action=this.offer(g);
  if(!action)return false;
  const i=this.nearby(g),garden=gardens(g)[i];
  g.guide.until=0;
  if(distance(g.player,garden.bud)>=2.35){
   this.guiding=i;this.started=g.elapsed;
   g.wolfMood='sniff';g.wolfMoodTime=1.5;
   g.emitSound('chime',i);
   return true;
  }
  this.guiding=-1;this.opened=i;this.at=g.elapsed;
  const fresh=!(this.found&(1<<i));
  this.found|=1<<i;
  g.nature.notice(g,'Motýlí návštěva');
  g.wolfMood='happy';g.wolfMoodTime=2.4;
  g.react('joy',1.45);
  g.burst(garden.bud,g.desert?'#ffcd5b':'#9bfff2',18);
  if(fresh&&!this.complete&&g.outdoors.explain(g,6)){g.emitSound('chorus');return true;}
  g.say(!fresh?garden.name+' znovu tančí!':this.complete?
   'Vlk: Obě zahrádky kvetou! Motýlek poletí se mnou.':
   garden.name+' · 1/2. Najdi ještě jednoho motýlka u cesty!', 'chorus');
  return true;
 }
 tick(g:Game){
  if(!this.active)return;
  // Leaving the trail, an encounter or taking off returns control to the
  // main guide. A start marker remains reusable until the flower opens.
  if(!this.available(g)||distance(g.player,this.target(g))>19||!this.safe(g))this.guiding=-1;
 }
 lead(g:Game){
  if(!this.active||!this.available(g))return;
  const dest=this.target(g),r=distance(g.player,dest);
  if(r<.1)return dest;
  const f=Math.min(3.35,Math.max(0,r-1.05))/r;
  return {x:g.player.x+(dest.x-g.player.x)*f,z:g.player.z+(dest.z-g.player.z)*f};
 }
}
