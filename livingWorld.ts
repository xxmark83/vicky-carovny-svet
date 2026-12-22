import type {Game,Input} from './game';
import {distance,type Vec} from './map';
import {finishId} from './paint';
import {ease,shortest} from './wolfSong';
import type {gameStorage} from './gameStorage';

export const kingdomKey='vikousek-kingdom-v1';
export const bank={x:-6,z:-10},island={x:-6,z:-18};
export const caches=[{x:6,z:-9},{x:-6,z:0}];
export const span=5;
export const bridgeCell=(index:number)=>({x:bank.x,y:0,z:bank.z-2-index});
export const bridgeColors=[{name:'Malina',tone:0},{name:'Sluníčko',tone:2},{name:'Tyrkys',tone:4},{name:'Šeřík',tone:6}];
export const honors=['Záchrana zajíčků','Vlčí poklad v lese','Vlčí poklad v poušti','Dračí vývrtka','Stavitel','Strážce lesa','Sluneční srdce'];
type Store=Pick<typeof gameStorage,'getItem'|'setItem'>;
// Shared by the two stories. A restart may clear story checkpoints, never the town.
export class Kingdom {
 flags=0;
 constructor(private store?:Store){
  const raw=store?.getItem(kingdomKey);
  if(raw&&/^\d{1,3}$/.test(raw)&&+raw<128)this.flags=+raw;
 }
 has(i:number){return !!(this.flags&(1<<i));}
 get rank(){let n=0;for(let i=this.flags;i;i&=i-1)n++;return n;}
 earn(i:number){
  if(this.has(i))return false;
  this.flags|=1<<i;
  this.store?.setItem(kingdomKey,String(this.flags));
  return true;
 }
}

export const crossingDuration=5.8;
export function isWater(p:Vec){
 const x=p.x-bank.x,z=p.z+15;
 return x*x/16.73+z*z/27.77<1&&distance(p,island)>1.65&&distance(p,bank)>1.6;
}
export function filled(g:Game,i:number){
 const f=g.craft.fields.forest,p=bridgeCell(i);
 return f.at(p)!==undefined&&f.deck(p)===1;
}

export class LivingWorld {
 kingdom=new Kingdom();
 phase:'quiet'|'storm'|'build'|'cross'|'sun'='quiet';
 age=0;
 rain=0;bow=0;
 private checkAt=0;
 private oldRevision=-1;
 private seen=false;
 private inPool=false;
 // A shared set of three positions lets both kinds of doors react to visitors.
 residents:Vec[]=[];
 doorVisitor(x:number,z:number){
  for(const p of this.residents)if((p.x-x)**2+(p.z-z)**2<1.6)return true;
  return false;
 }
 private directing=false;
 private treasureAt=-100;
 private focus:Vec|null=null;
 private shotAt=-100;
 private count=-1;
 private awardAt=-100;
 private awardLabel='';
 rollTime=0;
 rollDirection=1;
 rollCooldown=0;
 yaw=0;
 bankAngle=0;
 get busy(){return this.phase==='build'||this.phase==='cross';}
 get rescued(){return this.kingdom.has(0);}
 get crossing(){return this.phase==='cross';}
 get rolling(){return this.rollTime>0;}
 get spin(){return this.rollTime?this.rollDirection*Math.PI*2*ease(1-this.rollTime/1.12):0;}
 get lift(){return this.rollTime?Math.sin((1-this.rollTime/1.12)*Math.PI)*1.6:0;}
 label(g:Game){return g.elapsed-this.awardAt<3.6?this.awardLabel:'';}
 treasureAge(g:Game){return g.elapsed-this.treasureAt;}
 visit(g:Game){
  if(g.mode!=='playing'||!this.outside(g)||this.busy||!this.free(g))return;
  g.visitHome();
  if(!g.build.cells.length){
   // The meadow entrance faces the castle on the north side.
   Object.assign(g.player,{x:-17,z:3.3,yaw:.91-Math.PI});
   Object.assign(g.wolf,{x:-17,z:1.75});
   g.cameraYaw=.91;
  }
  g.guide.until=0;g.guide.path=[];g.guide.opening=false;
  this.phase='quiet';this.rain=this.bow=0;
 }

 cache(g:Game){return caches[+g.desert];}
 cacheOpen(g:Game){return this.kingdom.has(g.desert?2:1);}
 private grant(g:Game,i:number){
  if(!this.kingdom.earn(i))return;
  this.awardAt=g.elapsed;
  this.awardLabel=honors[i];
  g.emitSound('chorus');
 }
 outside(g:Game){return !g.desert&&!g.inCave&&!g.flying&&!g.landing;}
 private free(g:Game){
  return !g.inCave&&!g.flying&&!g.landing&&!g.inDialog&&!g.studio.ride&&!g.petTime&&!g.song.shot&&
   !g.trail.shot&&!g.lantern.shot&&!g.fair.visit&&!g.lilies.shot&&!g.chimes.shot&&!g.dragon.shot;
 }
 offer(g:Game){
  if(g.mode!=='playing'||!this.free(g))return '';
  if(this.busy)return this.crossing?'Přeskočit oslavu':'Položit kostku';
  if(!g.desert&&this.phase==='sun'&&distance(g.player,bank)<5)return 'Za zajíčky na louku';
  if(!g.desert&&!this.rescued&&distance(g.player,bank)<4.4&&!(g.butterflies.active&&g.butterflies.offer(g)))return 'Zachránit zajíčky';
  if(!this.cacheOpen(g)&&distance(g.player,this.cache(g))<2.8)return 'Otevřít vlčí poklad';
  return '';
 }
 scent(g:Game){
  if(this.busy||g.guide.until>g.elapsed||g.butterflies.active||!this.free(g))return;
  if(!g.desert&&!this.rescued&&distance(g.player,bank)<8.7)return bank;
  if(!this.cacheOpen(g)&&distance(g.player,this.cache(g))<8.5)return this.cache(g);
 }
 installed(g:Game){let n=0;for(let i=0;i<span;i++)if(filled(g,i))n++;return n;}
 done(g:Game){let i=0;while(i<span&&filled(g,i))i++;return i;}
 act(g:Game){
  const offer=this.offer(g);
  if(!offer)return false;
  if(this.crossing){this.finish(g);return true;}
  if(this.busy){this.place(g,this.done(g)%4);return true;}
  if(offer==='Za zajíčky na louku'){this.visit(g);return true;}
  if(offer==='Otevřít vlčí poklad'){
   this.treasureAt=g.elapsed;
   g.health=Math.min(5,g.health+1);
   g.magicCooldown=0;
   g.burst(this.cache(g),'#ffdf67',35);g.react('joy',1.2);
   this.grant(g,g.desert?2:1);
   g.say('Vlk: Haf! Srdíčko pro tebe. Kouzlo je připravené!','treasure');
   this.focus=this.cache(g);this.shotAt=g.elapsed;
   return true;
  }
  g.cancelSword();g.velocity={x:0,z:0};g.walking=false;
  g.guide.until=0;g.guide.path=[];g.guide.opening=false;
  g.wolfPath=[];g.wolfPlanAt=0;
  this.phase='build';this.age=0;this.directing=false;
  this.rain=Math.max(this.rain,.47);
  g.messageUntil=0;g.emitSound('splash');
  if(this.done(g)===span)this.beginCross(g);
  else g.outdoors.bridge(g,this.installed(g));
  return true;
 }
 place(g:Game,color:number){
  if(this.phase!=='build'||g.mode!=='playing'||!bridgeColors[color])return;
  const i=this.done(g);
  if(i<span){
   const p=bridgeCell(i),finish=finishId(3,bridgeColors[color].tone);
   const result=g.craft.bridgeBlock(g,{...p,kind:1,finish});
   if(result){g.say(result);return;}
   g.burst(p,['#ff4265','#ffdc33','#17e2ce','#ae69ff'][color],12);
   g.messageUntil=0;
  }
  if(this.done(g)===span)this.beginCross(g);
  else g.outdoors.bridge(g,this.installed(g));
 }
 private beginCross(g:Game){
  this.phase='cross';this.age=0;g.emitSound('chime');g.outdoors.bridge(g,span);
  g.react('joy',2);g.wolfMood='happy';g.wolfMoodTime=3;
 }
 leave(g:Game){
  if(this.crossing){this.finish(g);return;}
  if(!this.busy)return;
  this.age=0;this.phase='storm';g.messageUntil=0;
 }
 private finish(g:Game){
  if(!this.crossing)return;
  this.phase='sun';this.age=0;this.bow=1;this.rain=0;
  this.grant(g,0);g.burst(bank,'#ffec90',38);g.react('joy',1.6);
  g.say('Vlk: Všichni tři jsou v bezpečí! Najdeš je doma na louce.','wolf');
  g.invulnerable=Math.max(g.invulnerable,3);
 }
 // Short interactive cutaway. No enemy turns or weapon presses carry through.
 scene(g:Game,dt:number,input:Input){
  this.age+=dt;g.elapsed+=dt;g.animateParticles(dt);
  const action=input.interact;
  input.interact=false;input.attackTap=input.jumpTap=input.magicTap=false;
  if(this.crossing){
   this.rain=1-ease(this.age/2.5);
   this.bow=ease((this.age-1.6)/1.8);
   for(const at of [2.4,3.2,4.0])if(this.age>=at&&this.age-dt<at){
    g.burst(bank,'#ffdf85',12);g.emitSound('peep',5);
   }
   if(this.age>=crossingDuration||action)this.finish(g);
  }else{
   this.rain=Math.min(.91,this.rain+dt*.32);
   if(action)this.place(g,this.done(g)%4);
  }
 }
 trick(g:Game,side=1){
  if(g.riverRide.active||g.mode!=='playing'||!g.flying||g.landing||this.rollCooldown>0||g.flightY<g.floor(g.player)+4)return false;
  this.rollDirection=side<0?-1:1;this.rollTime=1.12;this.rollCooldown=2.6;
  g.emitSound('takeoff');return true;
 }
 resetFlight(g:Game){this.yaw=g.player.yaw;this.rollTime=this.rollCooldown=this.bankAngle=0;}
 tick(g:Game,dt:number,input:Input){
  if(g.flying){
   if(this.phase!=='quiet'){this.phase='quiet';this.rain=this.bow=0;}
   const turn=shortest(g.player.yaw-this.yaw);
   this.yaw+=turn*(1-Math.exp(-dt*14));
   this.bankAngle=g.calm?0:Math.min(.26,Math.max(-.26,-turn*.28));
   this.rollCooldown=Math.max(0,this.rollCooldown-dt);
   if(input.jumpTap)this.trick(g,input.x);
   if(this.rollTime>0){
    this.rollTime=Math.max(0,this.rollTime-dt);
    if(!this.rollTime){this.grant(g,3);g.emitSound('ring');}
   }
   return;
  }
  if(this.phase!=='quiet'){
   this.age+=dt;
   if(!this.outside(g)||distance(g.player,bank)>16||this.phase==='sun'&&this.age>10){
    this.phase='quiet';this.rain=0;this.bow=0;
   }else if(this.phase==='storm')this.rain=ease(this.age/2.7)*.84;
   else if(this.phase==='sun')this.bow=1-ease((this.age-6)/4);
  }
  const splash=this.rain>.3&&this.outside(g)&&isWater(g.player)&&g.player.y===0&&!g.craft.fields.forest.deck(g.player);
  if(splash&&!this.inPool){g.emitSound('splash');g.burst(g.player,'#91f7ff',9);}
  this.inPool=splash;
  if(g.elapsed<this.checkAt)return;
  this.checkAt=g.elapsed+.22;
  if(this.count<0)this.count=g.shrines.size;
  if(g.shrines.size>this.count){
   this.count=g.shrines.size;
   const shrine=g.layout.shrines[[...g.shrines].at(-1)!];
   if(shrine&&distance(g.player,shrine)<6){this.focus=shrine;this.shotAt=g.elapsed;}
  }
  if(this.oldRevision!==g.build.revision+g.craft.revision){
   this.oldRevision=g.build.revision+g.craft.revision;
   if(g.build.cells.length+g.craft.fields.forest.cells.length+g.craft.fields.desert.cells.length>=12)this.grant(g,4);
  }
  if(!this.free(g)||g.guide.until>g.elapsed||g.butterflies.active)return;
  const goal=this.scent(g);
  if(!goal){this.directing=false;return;}
  const rescue=goal===bank;
  if(rescue&&this.phase==='quiet'){this.phase='storm';this.age=0;this.directing=false;}
  if(!this.directing&&(g.messageUntil<g.elapsed||rescue&&!this.seen&&this.age>.38&&!g.butterflies.active)){
   this.directing=true;g.wolfMood='sniff';g.wolfMoodTime=2;
   if(!rescue||!this.seen){
    g.say(rescue?'Vlk: Zajíčci uvízli na ostrůvku! Pojď za mnou.':'Vlk: Haf! Cítím poklad. Pojď za mnou!','wolf');
    if(rescue)this.seen=true;
   }
  }
 }
 camera(g:Game,portrait:boolean){
  if(this.busy){
   const crossing=this.crossing,w=crossing&&!g.calm?ease(this.age/2):0;
   return {mix:1,close:false,x:-6+(portrait?1.95:2.55)*w,y:4.7-w*2.4,z:(portrait?-5.7:-6.6)-1.35*w,
    lookX:-6,lookY:.75+w*.46,lookZ:-14.9+3.4*w};
  }
  const age=g.elapsed-this.shotAt;
  if(!this.focus||age>=2.4||g.walking||!this.free(g)||g.calm){if(g.walking)this.focus=null;return;}
  const p=this.focus,y=g.standing(p),a=g.cameraYaw+.5*ease(age/2.4);
  return {mix:ease(age/.62)*ease((2.4-age)/.76)*.85,close:false,x:p.x+Math.sin(a)*5.8,
    y:y+2.5,z:p.z+Math.cos(a)*5.8,lookX:p.x,lookY:y+1,lookZ:p.z};
 }
}
