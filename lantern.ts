import type {Game,Input} from './game';
import {FOREST_COTTAGES} from './forestPlaces';
import {distance} from './map';
import type {Vec} from './map';

export type LanternStage=0|1|2;
export type Neighbor='lipa'|'knot';
export const hosts={
 lipa:{x:-2.06,z:1.75},
 knot:{x:FOREST_COTTAGES[0].x+1.4,z:FOREST_COTTAGES[0].z+4.65}
};
export const shotLength=5.6;
export const lanternRoute:Vec[]=[hosts.lipa,{x:0,z:-1},{x:0,z:-12},{x:26,z:-13.3},hosts.knot];
export const smooth=(t:number)=>{const a=Math.max(0,Math.min(1,t));return a*a*(3-2*a);};

function safe(g:Game){
 return g.mode==='playing'&&!g.desert&&!g.inCave&&!g.flying&&!g.landing&&g.player.y<.1&&
  g.attackTime<=0&&g.hurtFlash<=0&&!g.enemies.some(e=>e.hp>0&&distance(e,g.player)<8)&&
  !g.crowd.some(e=>!e.air&&e.hp>0&&distance(e,g.player)<6);
}

// Only the completed handoffs persist. A reload never puts the camera into a cutscene.
export class LanternStory{
 stage:LanternStage=0;
 shot:{host:Neighbor;at:number;yaw:number}|null=null;
 action(g:Game){
  if(this.shot)return 'Přeskočit rozhovor';
  const point=this.stage===0?hosts.lipa:hosts.knot;
  if(this.stage===2||distance(g.player,point)>4.4||!safe(g))return '';
  return this.stage===0?'Oslovit Lípu':'Vrátit světlušku';
 }
 talk(g:Game){
  if(this.shot){this.stop(g);return true;}
  if(!this.action(g))return false;
  const host=this.stage===0?'lipa':'knot';
  this.shot={host,at:g.elapsed,yaw:g.cameraYaw};
  this.stage=host==='lipa'?1:2;
  g.heroGesture='shrine';g.heroGestureTime=1.6;
  g.wolfMood='happy';g.wolfMoodTime=1.6;
  g.react('joy',1.8);
  g.say(host==='lipa'?'Lípa: Světluška zabloudila. Doprovodíte ji s vlkem domů?':
    'Knotek: Naše světluška! Podívej, jak se lucerny probouzejí!',host==='lipa'?'ring':'secret');
  g.messageUntil=g.elapsed+shotLength;
  return true;
 }
 stop(g:Game){
  this.shot=null;
  if(/^(Lípa|Knotek):/.test(g.message)||g.message.startsWith('Vlk: Haf! Za bránou')||g.message.startsWith('Vlk: Haf! Mám na šátku'))g.messageUntil=g.elapsed;
 }
 tick(g:Game,input:Input){
  const shot=this.shot;
  if(!shot)return;
  const t=g.elapsed-shot.at;
  if(t>=shotLength||!safe(g)||Math.hypot(input.x,input.z)>.15||input.turn||
    Math.abs(g.cameraYaw-shot.yaw)>.04||input.attack||input.jump||input.magic||
    input.jumpTap||input.magicTap||input.attackTap){this.stop(g);return;}
  if(t>=2.6&&g.message.startsWith(shot.host==='lipa'?'Lípa:':'Knotek:')){
   g.message=shot.host==='lipa'?'Vlk: Haf! Za bránou doprava, po zlatých světýlkách až ke Knotkovi.':
    'Vlk: Haf! Mám na šátku svou vlastní hvězdičku!';
   g.emitSound('wolf');g.wolfMood='happy';g.wolfMoodTime=1.4;
  }
 }
 cameraWeight(time:number){
  if(!this.shot)return 0;
  const t=time-this.shot.at;
  return smooth(t/.88)*smooth((shotLength-t)/1.1);
 }
}

// A blink, then a different ear twitches. Keep the response tied to the game clock.
export function wolfResponse(t:number,pet:number,waiting:boolean,wet:number){
 const rub=pet>0?smooth((2.2-pet)*4)*smooth(pet*3):0;
 const idle=waiting?smooth(1-Math.abs(t%8-4)/1.4):0;
 const shake=wet* Math.max(0,1-Math.abs(t%10-7)/.5);
 return {rub,tilt:.24*rub+idle*.17+.14*shake*Math.sin(t*35),
  twitch:Math.pow(Math.max(0,Math.cos(t*2.15)),16)*.19,shake};
}

// Foreground actors can end up between the eye and the speaker after a save
// is restored. Only trim a silhouette while the conversation camera is active.
export function masksSpeaker(eye:Vec,host:Vec,actor:Vec,radius:number){
 const dx=host.x-eye.x,dz=host.z-eye.z;
 const t=((actor.x-eye.x)*dx+(actor.z-eye.z)*dz)/Math.max(.001,dx*dx+dz*dz);
 if(t>=1.02||t<-.35)return false;
 return Math.hypot(actor.x-eye.x-dx*t,actor.z-eye.z-dz*t)<radius;
}
