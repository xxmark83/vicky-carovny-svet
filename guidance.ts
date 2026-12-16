import {FIRST_OASIS} from './desert';
import {CAVE} from './adventure';
import type {Game} from './game';
import {distance} from './map';
import type {Vec} from './map';
import {findRoute} from './navigation';
export type GuideState={opening:boolean;progress:string;idle:number;wander:number;key:string;best:number;until:number;retry:number;cooldown:number;path:Vec[]};
export const newGuide=():GuideState=>({opening:false,progress:'',idle:0,wander:0,key:'',best:Infinity,until:0,retry:0,cooldown:0,path:[]});
export function guidanceDanger(g:Game){return g.enemies.some(e=>e.hp>0&&distance(e,g.player)<10)||g.crowd.some(e=>e.hp>0&&!e.air&&distance(e,g.player)<5);}
export function guideTarget(g:Game):Vec&{label:string}{
 const target=g.target();
 // A sleeping shrine cannot be activated until its own guards are free.
 const shrine=g.layout.shrines.findIndex((p,i)=>!g.shrines.has(i)&&distance(p,target)<.1);
 if(shrine>=0){const guards=g.enemies.filter(e=>e.hp>0&&distance(e.home,g.layout.shrines[shrine])<15).sort((a,b)=>distance(g.player,a)-distance(g.player,b));if(guards.length)return {...guards[0],label:'Osvoboď zvířátko'};}
 return target;
}
export function hintFor(g:Game,target:Vec&{label:string}){
 if(g.flying)return 'Diamanty jsou dole. Přistaň na mýtině.';
 if(g.rootsActive)return g.desert?'Rozbij tři sluneční pečeti mečem.':'Rozbij tři svítící kořeny mečem.';
 if(g.layout.gems.some((p,i)=>!g.gems.has(i)&&distance(p,target)<.1))return 'Pojď za tlapkami k modrému diamantu.';
 if(g.desert&&!g.shrines.has(FIRST_OASIS)&&distance(g.layout.shrines[FIRST_OASIS],target)<.1)return distance(g.player,target)<4?'Otoč stavidlem a pusť vodu k palmám.':'Pojď za tlapkami ke stavidlu.';
 if(g.layout.shrines.some((p,i)=>!g.shrines.has(i)&&distance(p,target)<.1))return distance(g.player,target)<4?(g.desert?'Stiskni Rozsvítit a vrať oáze vodu.':'Stiskni Rozsvítit a probuď světlo.'):(g.desert?'Pojď za tlapkami. Oáza potřebuje vodu.':'Pojď za tlapkami. Rozsvítíme svatyni.');
 if(distance(target,g.layout.chest)<.1)return distance(g.player,target)<4?'Stiskni Otevřít poklad. Dokázala jsi to!':'Poklad čeká! Pojď za zlatými tlapkami.';
 return g.inCave?'Vlk ti ukáže cestu jeskyní.':'Pojď za vlkem. Zvířátko potřebuje pomoc.';
}
export function updateGuidance(g:Game,dt:number){
 if(g.freePlay){g.guide.until=0;if(g.guide.path.length)g.guide.path=[];return;}
 const s=g.guide,progress=`${g.gems.size}:${g.shrines.size}:${g.defeated}:${g.secretFound}`;if(s.progress&&s.progress!==progress){s.until=0;s.path=[];s.idle=0;s.wander=0;}s.progress=progress;s.cooldown=Math.max(0,s.cooldown-dt);
 const target=guideTarget(g),key=`${target.label}:${Math.round(target.x/3)}:${Math.round(target.z/3)}`,d=distance(g.player,target);
 if(s.key!==key){s.key=key;s.best=d;s.wander=0;s.until=0;s.path=[];}
 if(d<s.best-2){s.best=d;s.wander=0;}else s.wander+=dt;
 s.idle=g.walking||g.attackTime>0||g.swordHeld?0:s.idle+dt;
 const danger=guidanceDanger(g);
 if(danger||g.butterflies.active||g.dragon.nearby(g)||g.sky.course>=0||g.chimes.active&&!g.inCave&&distance(g.player,g.chimes.target(g))<21||g.trail.nearby(g)||g.trail.shot||g.landing||g.song.shot||g.petTime>0||g.auriLanding||(!g.desert&&!g.inCave&&!g.passageOpen&&distance(g.player,CAVE.entry)<22)){s.until=0;s.path=[];s.idle=0;s.wander=0;return;}
 if(s.until>g.elapsed&&g.elapsed>=s.retry&&!g.flying){s.retry=g.elapsed+1.5;s.path=findRoute(g.player,target,p=>g.canMove(p),4000,!g.desert);}
 const opening=s.opening&&g.gems.size===0&&g.elapsed<12;
 if(s.until<=g.elapsed){s.path=[];if((opening||s.idle>=12||s.wander>=35)&&s.cooldown===0&&g.messageUntil<g.elapsed){
  s.opening=false;
  s.path=g.flying?[]:findRoute(g.player,target,p=>g.canMove(p),6000,!g.desert);s.retry=g.elapsed+1.5;
  if(s.path.length||g.flying){s.until=g.elapsed+9;s.cooldown=32;s.idle=0;s.wander=0;g.voiceHint=hintFor(g,target);g.voiceHintId++;g.say(g.voiceHint,'wolf');}
 }}
 while(s.path.length&&distance(g.player,s.path[0])<1.5)s.path.shift();
}
