import type {Game} from './game';
import {guideTarget,hintFor,guidanceDanger} from './guidance';
import {distance} from './map';
import {findRoute} from './navigation';
import {musical} from './paint';
import {SAPLING,PLANTER,type BuildCell} from './building';
import type {gameStorage} from './gameStorage';

export const journeyKey='vikousek-medals-v1';
export const badges=[
 {title:'Rozkvetlá zahrada',hint:'Polož tři květiny, sazenice nebo truhlíky.',color:'#ff91bf',limit:3},
 {title:'Zpívající cesta',hint:'Postav z pěti kostek s notami vlastní melodii.',color:'#62ddff',limit:5},
 {title:'Věž až k mrakům',hint:'Postav na sebe šest kostek.',color:'#ffdb65',limit:6}
];
export function countProjects(sets:BuildCell[][]){
 let flowers=0,music=0,highest=0;
 for(const cells of sets){
  const blocks=new Set(cells.map(c=>[c.x,c.z,c.y].join('/')));
  for(const c of cells){
   if(c.kind===SAPLING||c.kind===PLANTER||c.kind===4)flowers++;
   if(musical(c))music++;
   if(highest===6||blocks.has([c.x,c.z,c.y-1].join('/')))continue;
   let h=1;
   while(h<6&&blocks.has([c.x,c.z,c.y+h].join('/')))h++;
   highest=Math.max(highest,h);
  }
 }
 return [Math.min(3,flowers),Math.min(5,music),highest];
}
export class Journey{
 private lastBuild=-1;private lastField=-1;
 counts=[0,0,0];earned=0;fresh=-1;remaining=0;
 constructor(private store?:Pick<typeof gameStorage,'getItem'|'setItem'>){
  const v=store?.getItem(journeyKey);if(v&&/^[0-7]$/.test(v))this.earned=Number(v);
 }
 inspect(g:Game,announce=true){
  if(g.build.revision===this.lastBuild&&g.craft.revision===this.lastField)return;
  this.lastBuild=g.build.revision;this.lastField=g.craft.revision;
  const f=g.craft.fields;
  this.counts=countProjects([g.build.cells,f.forest.cells,f.desert.cells,f.cave.cells]);
  const before=this.earned;
  this.counts.forEach((v,i)=>{if(v===badges[i].limit)this.earned|=1<<i;});
  if(before!==this.earned){
   this.store?.setItem(journeyKey,String(this.earned));
   if(announce){
    this.fresh=badges.findIndex((_,i)=>!!((before^this.earned)&1<<i));this.remaining=4.4;
    g.soundQueue.emit('treasure');g.burst(g.player,badges[this.fresh].color,22);
   }
  }
 }
}
export function nextStep(g:Game){
 if(g.freePlay)return 'Svět je zachráněný. Co postavíme?';
 if(g.flying||g.landing)return 'Přistaň na volném místě';
 if(g.inCave)return g.caveBoards<3?'Postav most přes jezírko':g.secretFound?'Vrať se k vodopádu':'Najdi lesní věneček';
 if(g.rootsActive&&g.magic.inFinal(g))return 'Vyskoč ke krystalu';
 if(g.ready)return 'Otevři zlatou truhlu';
 const q=guideTarget(g);
 if(q.label==='Diamant')return 'Najdi modrý diamant';
 if(g.enemies.some(e=>e.hp>0&&distance(e,q)<.1))return distance(g.player,q)<6?'Mávni mečem':'Osvoboď strážce';
 if(g.layout.shrines.some(s=>distance(s,q)<.1))return g.desert?'Probuď oázu':'Rozsviť svatyni';
 return q.label;
}
export function askWolf(g:Game){
 if(g.mode!=='playing'||g.freePlay||g.inDialog)return false;
 const target=guideTarget(g),s=g.guide;
 const danger=!g.inCave&&guidanceDanger(g);
 const path=g.flying||g.landing||danger?[]:findRoute(g.player,target,p=>g.canMove(p),6500,!g.desert&&!g.inCave);
 const q=path.find(a=>distance(g.player,a)>2)??target;
 if(!g.flying&&!g.landing&&!g.calm&&distance(g.player,q)>1.4)g.cameraYaw=Math.atan2(g.player.x-q.x,g.player.z-q.z);
 s.key=[target.label,Math.round(target.x/3),Math.round(target.z/3)].join(':');
 s.progress=[g.gems.size,g.shrines.size,g.defeated,g.secretFound].join(':');
 s.path=path;s.until=g.elapsed+12;s.retry=g.elapsed+2;s.cooldown=22;s.idle=s.wander=0;
 const line=g.flying||g.landing?nextStep(g):danger||!path.length?nextStep(g):hintFor(g,target);
 g.voiceHint=line;g.voiceHintId++;g.say('Vlk: '+line,'wolf');
 return true;
}
