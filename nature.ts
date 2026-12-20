import type {Game} from './game';
import {FRIEND_CAST} from './friends';
import {distance} from './map';
import type {LevelId} from './levelConfig';

// Stable ids are shared with the album. Never reuse an id in a later save.
export const sites=[
 {icon:'🐺',name:'Vlk',tag:'Vlčí stopa'},
 {icon:'🌱',name:'Zahrádka',tag:'Žíznivé kořeny'},
 {icon:'🦋',name:'Motýl',tag:'Motýlí návštěva'},
 {icon:'💧',name:'Vodopád',tag:'Cesta kapky'},
 {icon:'🌴',name:'Oáza',tag:'Život v oáze'},
 {icon:'⛰️',name:'Hory',tag:'Výlet do hor'},
 {icon:'🏜️',name:'Duny',tag:'Písečné kopce'},
] as const;
export type Site=typeof sites[number]['tag'];
export const topics=[...FRIEND_CAST,...sites];
export const siteId=(tag:Site)=>FRIEND_CAST.length+sites.findIndex(s=>s.tag===tag);
export const natureTrail=(world:LevelId):Site[]=>world==='forest'?
 ['Vlčí stopa','Žíznivé kořeny','Motýlí návštěva','Cesta kapky','Výlet do hor']:
 ['Vlčí stopa','Písečné kopce','Motýlí návštěva','Život v oáze'];
export const topicValid=(id:number)=>Number.isInteger(id)&&id>=0&&id<topics.length;
export function invitationName(id:number){
 const item=topics[id];
 return 'tag' in item?item.tag:'Poznej mě · '+item.name;
}

// Offers start only after an action. No new render loop, proximity scan or
// automatic pause. A new friend can always be revisited through the album.
export class NatureOffers {
 private pending:{id:number;start:number;end:number}|null=null;
 private shown=new Set<number>();
 private quietUntil=-1;
 available=true;
 learned:(id:number)=>boolean=()=>false;
 notice(g:Game,topic:number|Site){
  const id=typeof topic==='number'?topic:siteId(topic);
  if(!this.available||g.mode!=='playing'||!topicValid(id)||this.shown.has(id)||this.learned(id))return;
  if(this.pending&&this.pending.end>g.elapsed)return;
  if(g.elapsed<this.quietUntil)return;
  const start=g.elapsed+(typeof topic==='number'?6.1:.25);
  this.pending={id,start,end:start+17};
 }
 visible(g:Game){
  const p=this.pending;
  if(!this.available||!p||g.elapsed<p.start||g.elapsed>=p.end||g.mode!=='playing'||g.flying||g.landing||
    g.messageUntil+.25>g.elapsed||g.inDialog||g.living.busy||g.living.label(g)||g.studio.ride||g.song.shot||g.trail.shot||
    g.chimes.shot||g.lilies.shot||g.fair.visit||g.dragon.shot||g.lantern.shot||g.butterflies.active||
    g.hurtFlash||g.attackTime||g.swordHeld||g.player.y>.15||g.newFriend&&g.newFriend.until>g.elapsed)return -1;
  if(!g.inCave&&(g.enemies.some(e=>e.hp>0&&distance(e,g.player)<10)||
     g.crowd.some(e=>!e.air&&e.hp>0&&distance(e,g.player)<6)))return -1;
  return p.id;
 }
 // Measure visibility in simulation seconds, so pausing cannot eat the window.
 present(g:Game,id:number){
  const p=this.pending;
  if(!p||id!==p.id||this.shown.has(id))return;
  this.shown.add(id);this.quietUntil=g.elapsed+20;
  p.end=g.elapsed+8;
 }
 dismiss(){this.pending=null;}
}
