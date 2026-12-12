import type {Game,Input} from './game';
import {distance} from './map';
import {ease,pulse,shortest} from './wolfSong';
import {clearApproach} from './perception';

export const meetMira={x:3.12,z:10.46};
export const sigils=['Měsíc','Slunce','Hvězda'];
export const jewels=['#7af3ff','#ffbf44','#ff83c2'];
function trail(desert:boolean){
 const spring=desert?{x:-11,z:-8.4}:{x:14.8,z:-12.25};
 const {x,z}=spring;
 const stones=[{x:x-2.45,z:z+.35},{x:x+2.45,z:z+.35},{x,z:z+3.45}];
 const steps=desert?[{x:1.55,z:6.42},{x:-4,z:4},{x:-8,z:-.4}]:
  [{x:7,z:4.36},{x:12.74,z:2.9},{x:12.38,z:-5.16}];
 return {spring,stones,steps,order:desert?[1,0,2]:[0,2,1]};
}
const routes=[trail(false),trail(true)];
export const starRoute=(g:Game)=>routes[Number(g.desert)];
type Shot={at:number;ending:boolean;yaw:number;released:boolean};
export const duration=(ending:boolean)=>ending?6.6:4.8;

// Index 1–3 is the trail, 4–6 is the sequence on the ground, 7 is
// the permanent constellation. A restored checkpoint never forces a shot.
export class DragonQuest{
 stage=0;
 shot:Shot|null=null;
 lastStone=-1;
 lastChime=-100;
 waiting=false;
 private lastContact=-1;
 private checkAt=-1;
 private clear=true;
 private spoken=-1;
 get active(){return this.stage>0&&this.stage<7;}
 get solved(){return this.stage===7;}
 get count(){return Math.max(0,Math.min(3,this.stage-4));}
 get hunting(){return this.stage>=1&&this.stage<=3;}
 get playingStones(){return this.stage>=4&&this.stage<=6;}
 target(g:Game){
  const r=starRoute(g);
  return this.hunting?r.steps[this.stage-1]:this.playingStones?r.stones[r.order[this.count]]:this.solved?r.spring:meetMira;
 }
 available(g:Game){
  return !g.flying&&!g.landing&&!g.inCave&&g.mode==='playing'&&!g.inDialog&&!g.chimes.shot&&!g.lilies.shot&&
   !g.song.shot&&!g.lantern.shot&&!g.fair.visit&&!g.trail.shot;
 }
 nearby(g:Game){
  return this.active&&this.available(g)&&!this.shot&&distance(g.player,this.target(g))<25;
 }
 private safe(g:Game){
  return !g.hurtFlash&&!g.attackTime&&!g.enemies.some(e=>e.hp>0&&distance(e,g.player)<8)&&
   !g.crowd.some(e=>!e.air&&e.hp>0&&distance(e,g.player)<5);
 }
 offer(g:Game){
  if(!this.available(g)||g.player.y>.2)return '';
  if(this.shot)return 'Přeskočit příběh';
  const p=this.solved?starRoute(g).spring:meetMira;
  if(distance(g.player,p)>2.57||!this.safe(g))return '';
  return this.solved?'Rozsvítit souhvězdí':this.active?'Kam za Mírou?':'Pomoci Míře';
 }
 stop(){this.shot=null;this.spoken=-1;this.waiting=false;this.lastContact=-1;this.checkAt=-1;}
 private cut(g:Game,ending:boolean){
  this.shot={at:g.elapsed,ending,yaw:g.cameraYaw,released:!ending};
  this.spoken=-1;g.guide.until=0;g.guide.path=[];g.guide.opening=false;
  g.walking=false;g.heroSpeed=g.wolfSpeed=g.petTime=g.friendIdle=0;
  g.velocity={x:0,z:0};g.wolfPath=[];g.cancelSword();g.react(ending?'joy':'surprise',2.4);
  g.wolfMood=ending?'happy':'sniff';g.wolfMoodTime=2;
  g.emitSound('peep',23);
 }
 open(g:Game){
  if(!this.offer(g))return false;
  if(this.shot){this.stop();return true;}
  if(this.active){
   g.say('Míra: Hledej stopu, kterou ti ukazuje vlk!','wolf');
  }else{
   if(!this.stage)this.stage=1;
   this.cut(g,this.solved);
  }
  return true;
 }
 line(g:Game){
  if(!this.shot)return '';
  const t=g.elapsed-this.shot.at;
  if(!this.shot.ending)return t<1.6?'Míra: Z oblohy mi spadla hvězda!':
   t<3.12?'Vlk: Haf! Cítím hvězdný prach.':'Míra: Běž za vlkem po třech stopách.';
  return t<2.1?'Míra: Moje hvězda! Poletíme spolu?':
   t<4.4?(g.desert?'Vikoušek: Nad dunami svítí drak!':'Vikoušek: Mezi listy svítí drak!'):
    'Míra: Vlku, tahle hvězdička je pro tebe.';
 }
 tick(g:Game,input:Input){
  const s=this.shot;if(!s)return;
  const t=g.elapsed-s.at;
  // Don't skip the reveal with the same held stick that lit the last stone.
  const moving=Math.hypot(input.x,input.z)>=.12;
  if(!moving)s.released=true;
  if(t>=duration(s.ending)||!this.available(g)||moving&&(s.released||t>.65)||input.turn||
   Math.abs(shortest(g.cameraYaw-s.yaw))>.035||input.jump||input.magic||input.attack||
   input.attackTap||input.magicTap||input.jumpTap||input.interact){
   this.stop();input.interact=false;return;
  }
  const beat=s.ending?(t<2.1?0:t<4.4?1:2):(t<1.6?0:t<3.12?1:2);
  if(this.spoken===beat)return;
  this.spoken=beat;
  g.voiceHint=this.line(g).split(': ')[1];g.voiceHintId++;
  if(beat===1){g.emitSound(s.ending?'secret':'wolf');g.wolfMood='happy';g.wolfMoodTime=1.35;}
  if(beat===2&&s.ending){g.emitSound('chorus');g.burst(starRoute(g).spring,'#ffdb7c',18);}
 }
 // The wolf abandons the lead near danger, stops for the child, then
 // gently turns to face them. Avoid pulling him through solid scenery.
 lead(g:Game){
  if(!this.nearby(g)||!this.safe(g))return;
  const dest=this.target(g),r=distance(g.player,dest);
  if(r>10)return;
  if(g.elapsed>=this.checkAt){
   this.clear=clearApproach(g,g.player,dest);this.checkAt=g.elapsed+.32;
  }
  if(!this.clear)return;
  this.waiting=r>4.65;
  const f=Math.min(1,3.8/Math.max(r,.01));
  if(this.waiting)return {x:g.player.x+(dest.x-g.player.x)*f,z:g.player.z+(dest.z-g.player.z)*f};
  return dest;
 }
 advance(g:Game){
  if(!this.nearby(g)||g.player.y>.55)return;
  const r=starRoute(g);
  if(this.hunting){
   if(distance(this.target(g),g.player)>1.78)return;
   g.burst(this.target(g),jewels[this.stage-1],8);g.emitSound('chime',this.stage-1);
   this.stage++;this.checkAt=-1;g.guide.until=0;
   if(this.stage===4)g.say('Míra: Šlápni na zářící znamení. Vlk ti napoví!');
   return;
  }
  const i=r.stones.findIndex(p=>distance(p,g.player)<1.17);
  if(i<0){this.lastContact=-1;return;}
  if(i===this.lastContact)return;
  this.lastContact=i;
  if(i!==r.order[this.count]){
   if(!r.order.slice(0,this.count).includes(i))g.say('Vlk: Haf! Teď září '+sigils[r.order[this.count]]+'.','peep');
   return;
  }
  if(this.count===2&&!this.safe(g)){this.lastContact=-1;return;}
  this.lastStone=i;this.lastChime=g.elapsed;this.checkAt=-1;
  g.burst(r.stones[i],jewels[i],14);g.emitSound('chime',this.count);
  g.lightPulse={...r.stones[i],y:g.standing(r.stones[i])+.47,power:1.34,start:g.elapsed,color:jewels[i]};
  this.stage++;g.react('joy',1.17);
  if(this.solved)this.cut(g,true);
 }
}
export function dragonCamera(g:Game,portrait:boolean){
 const s=g.dragon.shot;if(!s)return null;
 const t=g.elapsed-s.at,end=s.ending,p=end?starRoute(g).spring:meetMira;
 const bias=Math.abs(g.player.x-p.x)<1.02&&g.player.z>p.z?(end?-.59:1.23):0;
 const a=bias+.42-.84*ease(t/duration(end)),rise=end?pulse(t,.6,6.3,1.8):0;
 const r=(portrait?3.72:2.79)+rise*(portrait?3.76:3.88);
 const h=g.standing(p),x=p.x+r*Math.sin(a),z=p.z+r*Math.cos(a);
 return {x,z,y:Math.max(g.floor({x,z})+.65,h+1.78+rise*1.91),lookX:p.x,lookY:h+(end?1.52:1.27)+rise*2.26,
  lookZ:p.z,close:true,mix:pulse(t,0,duration(end),.82)};
}
