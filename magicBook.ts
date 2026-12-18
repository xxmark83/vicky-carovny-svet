import {wonders,wonderIds} from './dreamCatalog';
import {BUILD_LOT} from './building';
import type {Game} from './game';
import {distance,type Vec} from './map';
import {BRIDGE,valleyWaterSurface} from './valleyLayout';
import {attackCrowd,release,shootBall} from './population';
import {pigments} from './paint';

export const bookKey='vikousek-magic-book-v1';
export const helpers=[
 {title:'Dráček',desc:'Létá s tebou a sesílá jiskry.',color:6,rows:['.1.....1.','.1311131.','..11111..','..10101..','3.12221.3','131121131','..12H21..','..11211..','..33.33..']},
 {title:'Obr',desc:'Zachytí úder a obnoví štít.',color:4,rows:['..33333..','..11111..','..10101..','331222133','111111111','1211H1121','13.111.31','..11.11..','.333.333.']},
 {title:'Robůtek',desc:'Přitáhne vzdálené diamanty.',color:5,rows:['....3....','....2....','.1111111.','310222013','.1111111.','..13H31..','.21.1.12.','..11.11..','..33.33..']},
 {title:'Pejsek',desc:'Najde diamant a ukáže cestu.',color:1,rows:['.1.....1.','.1311131.','.1111111.','.1011101.','.1120211.','..12221..','..33H33.1','..111111.','..22.22..']},
 {title:'Skřítek',desc:'Vrátí ti ztracené srdíčko.',color:3,rows:['.....33..','....113..','...1111..','..111111.','.3333333.','121020121','..22H22..','..11111..','.33...33.']}
];
export const spells=[
 ['Most','Přejdi vodu i jámy.','#e49c48','bridge'],
 ['Hradba','Schovej se za štít.','#54b1ff','wall'],
 ['Trampolína','Vyskoč ke krystalu!','#8ad64b','spring'],
 ['Věž','Pomůže ti se zakletím.','#ce91ff','tower'],
 ['Ledová cesta','Rozběhni se po ledu.','#24cddd','ice'],
 ['Duhový tunel','Přenese tě dopředu.','#ff80ba','gate']
] as const;
export type Spell=typeof spells[number][3];
export const finds=[
 ['Duhový krystal','Kouzla zanechají duhové jiskry.','#ff80cf'],
 ['Smaragd','Tráva ti občas vrátí srdíčko.','#2deeb5'],
 ['Modrý krystal','Ledová cesta tě ještě zrychlí.','#52cbff'],
 ['Ametyst','Duhový tunel dosáhne dál.','#b48aff'],
 ['Zlato','Věž bude kouzlit rychleji.','#ffcd38'],
 ['Rubín','Pomocník má silnější kouzlo.','#ff5165']
] as const;
export type Figure={sculpt?:boolean;id:number;hue:number;material:number;rows:string[]};
export function figure(id:number):Figure{return {id,hue:helpers[id].color,material:0,rows:helpers[id].rows.slice()};}
export function ink(f:Figure,n:string){
 return n==='H'?'#ff3466':n==='0'?'#1e163b':n==='2'?'#fff5cd':n==='3'?['#ffb432','#77ebff','#9bec77'][f.material]:pigments[f.hue].hex;
}
export function validFigure(f:Figure){
 const ok=(n:number,last:number)=>Number.isInteger(n)&&n>=0&&n<=last;
 return f&&(f.sculpt===undefined||typeof f.sculpt==='boolean')&&ok(f.id,4)&&ok(f.hue,7)&&ok(f.material,2)&&Array.isArray(f.rows)&&f.rows.length===9&&
  f.rows.every((s,i)=>typeof s==='string'&&/^[.0123H]{9}$/.test(s)&&s.indexOf('H')===helpers[f.id].rows[i].indexOf('H')&&s.lastIndexOf('H')===s.indexOf('H'))&&f.rows.join('').replaceAll('.','').length>=8;
}
type Store={getItem:(key:string)=>string|null;setItem:(key:string,value:string)=>boolean};
export class MagicBook{
 // Flight badges belong to the family, like the constructions they unlock.
 skyBadges=0;
 awardNest(desert:boolean){
  const next=this.skyBadges|(desert?2:1);
  if(next!==this.skyBadges){this.skyBadges=next;this.save();}
 }
 active=-1;
 figures:Record<number,Figure>={};
 discoveries:string[]=[];
 loot=0;growth=0;error=false;
 constructor(private store?:Store){
  try{
   const s=JSON.parse(store?.getItem(bookKey)??'null');if(s?.v!==1)return;
   for(let id=0;id<helpers.length;id++){const f=s.figures?.[id];if(validFigure(f)&&id===f.id)this.figures[id]=f;}
   if(Number.isInteger(s.active)&&this.figures[s.active])this.active=s.active;
   if(Array.isArray(s.discoveries))this.discoveries=[...new Set<string>(s.discoveries.filter((k:unknown)=>typeof k==='string'&&/^(forest|cave|desert|home):-?\d{1,3}:-?\d{1,3}$/.test(k)))].slice(0,6);
   if([1,2,3].includes(s.skyBadges))this.skyBadges=s.skyBadges;
   if([1,2,3].includes(s.loot))this.loot=s.loot;
   if([1,2,3].includes(s.growth))this.growth=s.growth;
  }catch{/* Old stories and builds are independent of this optional album. */}
 }
 save(){
  const {active,figures,discoveries,loot,growth}=this;
  if(this.store)this.error=!this.store.setItem(bookKey,JSON.stringify({v:1,skyBadges:this.skyBadges,active,figures,discoveries,loot,growth}));
 }
 get current(){return this.figures[this.active];}
 get count(){return this.discoveries.length;}
 get room(){return this.count>=2&&!(this.loot&1)||this.count>=4&&!(this.loot&2);}
 awaken(f:Figure){
  if(!validFigure(f))return false;
  this.active=f.id;this.figures[f.id]={...f,rows:f.rows.slice()};this.save();return true;
 }
 find(g:Game,p:Vec,home=false){
  const key=[home?'home':g.inCave?'cave':g.level,p.x,p.z].join(':');
  if(this.count>=finds.length||this.discoveries.includes(key))return;
  this.discoveries.push(key);this.save();
  const f=finds[this.count-1];
  const b=home?g.build:g.craft;
  if(b.flash)b.flash.prize=true;
  b.notice=f[0]+'! '+(this.room?'Otevři poklad v Kouzlech.':'Nová stavba • '+wonders[wonderIds[this.count+5]].name);g.soundQueue.emit('treasure');
 }
 open(chest:1|2){
  if(this.count<chest*2||(this.loot&chest))return false;
  this.loot|=chest;
  if(chest===2){const baby=figure(0);baby.sculpt=true;baby.hue=7;baby.material=1;if(!this.figures[0])this.figures[0]=baby;this.active=0;}
  this.save();return true;
 }
}
export type Construct=Vec&{id:number;kind:Spell;yaw:number;born:number;length:number;y:number;endY:number;life:number;next:number;area:string};
export function along(p:Vec,yaw:number,forward:number,side=0){return {x:p.x+Math.sin(yaw)*forward+Math.cos(yaw)*side,z:p.z+Math.cos(yaw)*forward-Math.sin(yaw)*side};}
export function projection(a:Construct,p:Vec){
 const x=p.x-a.x,z=p.z-a.z,s=Math.sin(a.yaw),c=Math.cos(a.yaw);
 return {along:s*x+c*z,side:c*x-s*z};
}
const region=(g:Game)=>g.inCave?'cave':g.level;
export const river=(p:Vec)=>valleyWaterSurface(p)!==undefined||Math.abs(p.z-BRIDGE.z)<7&&Math.abs(p.x-BRIDGE.x)>5.3;
const inArea=(g:Game,p:Vec)=>p.x>=g.bounds.minX&&p.x<=g.bounds.maxX&&p.z>=g.bounds.minZ&&p.z<=g.bounds.maxZ;
export class MagicRun {
 structures:Construct[]=[];chosen:Spell='wall';
 growthCheck=0;growthTime=0;serial=0;combo=0;lastHit=-9;slow=0;blast:Vec&{at:number}={x:0,z:0,at:-10};
 nextAid=0;nextShield=0;nextGrass=0;birthday=-10;hatch=-20;nextWonder=0;springUntil=0;
 shieldUntil=0;wind=0;stormNext=0;stormWarning=0;crystal=false;crystalClaimed=false;
 beam:{from:Vec;to:Vec;at:number;height:number}|null=null;
 sniff:Vec|null=null;
 inFinal(g:Game){return !g.inCave&&!g.flying&&!g.landing&&g.enemies[12].hp>0&&distance(g.player,g.enemies[12])<17;}
 speed(g:Game){
  for(const a of this.structures)if(a.kind==='ice'&&a.area===region(g)){
   const q=projection(a,g.player);
   if(q.along>=-1&&q.along<=a.length+1&&Math.abs(q.side)<1.6)return g.book.count>=3?2.45:1.9;
  }
  return 1;
 }
 deck(p:Vec,area:string){
  for(const a of this.structures)if(a.kind==='bridge'&&a.area===area){
   const q=projection(a,p);
   if(q.along>=-.6&&q.along<=a.length+.6&&Math.abs(q.side)<1.35)
    return a.y+(a.endY-a.y)*Math.min(1,Math.max(0,q.along/a.length));
  }
 }
 bridge(g:Game,p:Vec){
  return !g.inCave&&!g.desert&&river(p)&&this.deck(p,'forest')!==undefined;
 }
 cast(g:Game,kind:Spell){
  if(g.mode!=='playing'||g.flying||g.landing||g.inDialog||g.player.y>0)return false;
  const p={x:g.player.x,z:g.player.z},yaw=g.player.yaw,at=g.elapsed;
  if(g.inCave&&kind==='bridge'&&g.caveBoards<3&&Math.abs(p.x-17)<3&&p.z<=-48&&p.z>=-60){
   g.caveBoards=3;g.boardGlow=1;g.burst({x:17,z:-54},'#6bfffe',22);g.say('Most je hotový! Přejdi jezírko.','shrine');return true;
  }
  if(g.inCave&&kind==='spring'){g.say('Tady je nízký strop. Zkus trampolínu venku.');return false;}
  const heading=(d:number,s=0)=>along(p,yaw,d,s);
  const target=kind==='tower'?heading(1.6,1.35):kind==='wall'?heading(1.95):p;
  let length=kind==='ice'?11:kind==='bridge'?8:kind==='gate'?(g.book.count>=4?16:10):1;
  let dest=heading(length);
  if(kind==='gate'||kind==='bridge'||kind==='ice'){
   let safe=0,wet=false;
   for(let d=.5;d<=(kind==='bridge'?27:length);d+=.5){
    const q=heading(d);
    if(!inArea(g,q))break;
    if(kind==='bridge'&&!g.inCave&&!g.desert&&river(q)){wet=true;continue;}
    if(!g.canMove(q)||Math.abs(g.floor(q)-g.floor(p))>Math.max(2,d*.6))break;
    safe=d;
    if(kind==='bridge'&&d>=length&&(!wet||!river(q)))break;
   }
   if(safe<2||(wet&&river(heading(safe+.5))&&safe<length)){
    g.say('Otoč se k volné cestě a zkus to znovu.');return false;
   }
   length=safe;dest=heading(safe);
  }
  if(!inArea(g,target)){g.say('Ustup kousek od okraje.');return false;}
  const area=region(g);
  // Never remove the deck from under a child. Other spells replace only their own kind.
  const old=this.structures.find(s=>s.area===area&&s.kind===kind);
  if(old&&kind==='bridge'&&this.bridge(g,p)){g.say('Nejdřív přejdi na břeh.');return false;}
  this.structures=this.structures.filter(s=>s.area!==area||s.kind!==kind);
  const y=g.standing(target)+.18;
  const a:Construct={...target,kind,id:++this.serial,area,y,yaw,born:at,length,endY:kind==='bridge'?g.standing(dest)+.18:y,life:kind==='bridge'?Infinity:kind==='gate'?6:kind==='wall'?12:22,next:at+.4};
  this.structures.push(a);
  if(kind==='gate'){Object.assign(g.player,dest);g.velocity={x:0,z:0};g.invulnerable=Math.max(g.invulnerable,1);g.wolfPath=[];}
  if(kind==='spring'){g.player.vy=11.6;g.player.y=.05;this.springUntil=at+1.6;a.next=at+2;}
  if(kind==='wall'){this.shieldUntil=at+12;g.invulnerable=Math.max(g.invulnerable,.5);}
  g.burst(g.player,g.book.count?'#ff9cca':'#7df6ff',18);g.emitSound('construct',203);
  const help={bridge:'Most je na místě. Můžeš přejít!',wall:'Hradba tě chrání. Zůstaň u ní!',tower:'Věž střeží okolí.',spring:'Hup! Trampolína tě vynese vzhůru.',gate:'Už jsi na druhém konci duhy!',ice:'Rozběhni se po ledu!'};
  g.say(help[kind]);return true;
 }
 protection(g:Game){
  return this.shieldUntil>g.elapsed?this.structures.find(a=>a.kind==='wall'&&a.area===region(g)&&distance(a,g.player)<4.4):undefined;
 }
 guard(g:Game){
  const wall=this.protection(g);
  if(wall){
   g.burst(wall,'#81ffff',14);g.emitSound('shield');g.invulnerable=1.1;return true;
  }
  if(g.book.active===1&&g.elapsed>=this.nextShield){
   this.nextShield=g.elapsed+(g.book.count>=6?5:8);g.invulnerable=1.5;g.burst(g.player,'#7ae8ff',15);g.say('Obr tě ochránil!','shield');return true;
  }
  return false;
 }
 strike(g:Game){
  this.combo=g.elapsed-this.lastHit>1.8?1:this.combo+1;this.lastHit=g.elapsed;
  if(this.combo<3){if(this.combo===2)g.soundQueue.emit('construct',212);return;}
  this.combo=0;this.blast={x:g.player.x,z:g.player.z,at:g.elapsed};this.slow=.16;
  for(const e of g.enemies)if(e.hp>0&&distance(g.player,e)<6.8&&!(e.type===2&&g.rootsActive))g.hitEnemy(e,1,'magic');
  attackCrowd(g,6.8,1);g.projectiles=[];g.crowdAttacks=[];
  g.burst(g.player,'#ffb4e9',29);g.emitSound('construct',213);
 }
 private pulse(g:Game,from:Vec,radius:number,height:number){
  const story=g.enemies.find(e=>e.hp>0&&distance(from,e)<radius&&(e.id!==12||!g.rootsActive));
  const animal=!story&&g.crowd.find(e=>!e.air&&e.hp>0&&distance(from,e)<radius);
  const e=story||animal;if(!e)return;
  this.beam={from:{x:from.x,z:from.z},to:e,at:g.elapsed,height};
  if(story)g.hitEnemy(story,1,'magic');else if(animal)release(g,animal,1);
  g.soundQueue.emit('construct',212);
 }
 private visitWonder(g:Game){
  // Throttle proximity scans. The world's columns are already indexed.
  this.nextWonder=g.elapsed+.3;
  const p=g.player,field=g.craft.field(g);
  let nearest=2.8,found:import('./dreamCatalog').Wonder|undefined;
  const check=(c:import('./building').BuildCell,x:number,z:number)=>{
   if(!c.wonder)return;
   const d=Math.hypot(p.x-x,p.z-z);
   if(d<nearest&&Math.abs(g.floor(p)+p.y-c.y-1)<3){nearest=d;found=c.wonder;}
  };
  for(let x=Math.round(p.x)-3;x<=Math.round(p.x)+3;x++)for(let z=Math.round(p.z)-3;z<=Math.round(p.z)+3;z++){
   const column=field.column({x,z});
   if(column)for(const c of column)check(c,x,z);
  }
  if(!g.desert&&!g.inCave&&p.x< -15&&p.z>=-6&&p.z<20)
   for(const c of g.build.cells)if(c.wonder)check(c,BUILD_LOT.x+.5+c.x,BUILD_LOT.z+.5+c.z);
  if(!found)return;
  this.nextWonder=g.elapsed+12;
  const gift=found==='well'||found==='candy'||found==='dolphin'||found==='housecap';
  if(gift&&g.health<5){g.health=Math.min(5,g.health+1);g.emitSound('heal');g.say('Srdíčko pro tebe!');}
  else if(found==='forge'||found==='loco'||found==='treehut'){
   g.invulnerable=Math.max(g.invulnerable,3);g.say('Na chvíli tě chrání zlatý štít!','shield');
  }else if(found==='scope'||found==='orrery'||found==='storybook'){
   this.nextAid=Math.min(this.nextAid,g.elapsed);g.say('Hvězdy ti posílají kouzlo!','chime');
   this.pulse(g,p,8,2);
  }else g.soundQueue.emit('chime');
  g.burst(p,gift?'#ff8daa':'#ffdc62',g.calm?4:18);
 }
 tick(g:Game,dt:number){
  const t=g.elapsed,p=g.player,area=region(g);
  if(t-this.lastHit>1.8)this.combo=0;
  if(this.structures.some(a=>a.area!==area||t-a.born>=a.life))this.structures=this.structures.filter(a=>a.area===area&&t-a.born<a.life);
  if(g.flying||g.landing){
   this.wind=this.stormWarning=this.stormNext=0;this.crystal=false;
   if(g.book.active===0&&t>=this.nextAid&&g.flying&&g.flightY>=g.flightPlane-1&&g.crowd.some(c=>c.air&&c.hp>0&&distance(c,p)<16)){shootBall(g);this.nextAid=t+2.6;}
   return;
  }
  if(t>=this.nextWonder&&(g.craft.field(g).cells.length||g.build.cells.length))this.visitWonder(g);
  for(const a of this.structures){
   if(a.next>t)continue;
   if(a.kind==='spring'&&p.y===0&&distance(a,p)<1.1&&g.walking){
    p.vy=11.6;p.y=.05;this.springUntil=t+1.6;a.next=t+2;g.emitSound('jump');
   }
   if(a.kind==='tower'&&!g.inCave&&distance(a,p)<18){this.pulse(g,a,9,3.8);a.next=t+(g.book.count>=5?1.15:1.85);}
  }
  if(g.inCave){this.wind=this.stormNext=this.stormWarning=0;this.crystal=false;return;}
  const who=g.book.active;
  if(who===3)this.sniff=g.layout.gems.reduce<Vec|null>((best,q,i)=>!g.gems.has(i)&&(!best||distance(p,q)<distance(p,best))?q:best,null);
  else this.sniff=null;
  if(who>=0&&t>=this.nextAid){
   this.nextAid=t+(g.book.count>=6?1.9:3.1);
   if(who===0)this.pulse(g,along(p,g.cameraYaw,0,1.4),7,1.9);
   if(who===4&&g.health<5){g.health=Math.min(5,g.health+1);g.emitSound('heal');g.burst(p,'#9bff91',12);this.nextAid=t+(g.book.count>=6?6:9);}
  }
  if(g.book.count>=2&&g.health<5&&t>=this.nextGrass&&g.craft.field(g).column(p)?.[0]?.kind===0){
   this.nextGrass=t+10;g.health=Math.min(5,g.health+1);g.burst(p,'#7aff97',10);g.emitSound('heal');
  }
  if(!this.inFinal(g)){this.wind=this.stormNext=this.stormWarning=0;this.crystal=false;return;}
  this.wind=Math.min(1,this.wind+dt*.65);
  if(g.rootsActive){
   this.crystal=true;
   if(t<this.springUntil&&p.y>2.45&&!this.crystalClaimed){
    g.projectiles=[];g.crowdAttacks=[];g.invulnerable=Math.max(g.invulnerable,1.5);
    this.crystalClaimed=true;this.crystal=false;g.roots.forEach((_,i)=>g.hitRoot(i,2));
    g.burst(p,'#fffd97',30);g.say('Krystal je tvůj! Štít se rozplynul.','shrine');this.slow=.22;
   }
  }else this.crystal=false;
  if(!this.stormNext)this.stormNext=t+3;
  if(t>=this.stormNext){
   this.stormNext=t+8;
   if(this.stormWarning>0){
    this.stormWarning=0;
    if(p.y<.8)g.damage();
    g.burst(p,g.desert?'#ffbe62':'#bc98ff',16);
   }else{this.stormWarning=2.9;this.stormNext=t+2.9;g.emitSound('boss');}
  }else if(this.stormWarning>0)this.stormWarning=this.stormNext-t;
 }
}
