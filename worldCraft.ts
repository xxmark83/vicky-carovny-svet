import {albumKey,capture,loadAlbum,stampCopy,type Album} from './blueprints';
import {part} from './creatorCatalog';
import {passable} from './creatorRun';
import {heroCue,speakPart} from './creatorVoice';
import {validWonder,overlapsWonder} from './building';
import {isWonder,needed} from './dreamCatalog';
import {changeDepth,digLevels,digMessage,footDrop,indexPits,pitKey,pitLimit,validPits,type Pit,type Snapshot,type WorkshopFlash} from './earth';
import {validFinish,paintCells,MusicTrail,musical,noteCode,type PaintMode} from './paint';
import {RAINBOW,MARBLE,DOOR,BEAM} from './building';
import type {Game} from './game';
import {design,stroke,plans,type Plan,type Tool} from './plans';
import {BUILD_KINDS,firstOre,isGem,WINDOW,FENCE,PLANTER,firstGem,canRotatePiece,cellKey,inBuildLot,LANTERN_KIND,STAIR_KIND,type BuildCell} from './building';
import {distance,type Vec} from './map';
import {CAVE} from './adventure';
import {meetMira,starRoute} from './dragon';
import {den,woodland,dunes} from './chimes';
import {hosts} from './lantern';
import {stalls} from './lanternFair';
import {glades} from './wolfSong';
import {brook,springs} from './lilies';
import {FOREST_GARDENS} from './forestPlaces';
import {DESERT_SECRET} from './desert';
import {plankHeight,surfacePlane} from './walkSurface';

export const craftAreas=['forest','desert','cave'] as const;
export type Area=typeof craftAreas[number];
export const areaOf=(g:Game):Area=>g.inCave?'cave':g.level;
export const craftKey=(area:Area)=>'vikousek-workshop-v1-'+area;
export const limit=1800,reach=10;
export const pieces=BUILD_KINDS;
export {firstGem} from './building';
export const crystalOf=(a:Area)=>firstGem+craftAreas.indexOf(a);
export const gridKey=(x:number,z:number)=>x*2048+z;
const directions=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const point=(x:number,z:number)=>({x,z});
const outside=(g:Game,p:Vec)=>distance(g.player,p)>reach+.01;
export function baseY(area:Area,p:Vec):number{
 return Math.round(surfacePlane({desert:area==='desert',inCave:area==='cave'},p,false).y);
}
export function crystalPoint(area:Area):Vec{
 return area==='cave'?{x:14,z:-49}:area==='desert'?{x:-3,z:9}:{x:2,z:8};
}
export const oreOf=(a:Area)=>firstOre+craftAreas.indexOf(a);
export const outcrop=(a:Area)=>a==='cave'?{x:21,z:-51}:a==='forest'?{x:-5,z:7}:{x:5,z:8};
export const mineSteps=3;
export const heightLimit=(area:Area)=>area==='cave'?4:12;
function protectedSite(g:Game,p:Vec){
 if(g.inCave)return Math.abs(p.x-17)<=2||p.x<=10||p.x>=24||p.z< -60||p.z> -46;
 const route=starRoute(g);
 const close=(q:Vec)=>distance(q,p)<1.55;
 return (!g.desert&&(inBuildLot(p,1)||plankHeight(p)!==undefined||
  [CAVE.entry,{...CAVE.entry,z:CAVE.entry.z+2},brook,...FOREST_GARDENS,...Object.values(hosts),...stalls,...glades].some(close)))||
  (g.desert&&[DESERT_SECRET,...springs].some(close))||
  [meetMira,den,...(g.desert?dunes:woodland),route.spring,...route.stones,...route.steps,{x:0,z:12},g.layout.chest,
   ...g.layout.gems,...g.layout.shrines,...g.layout.homes,...g.layout.roots,...g.layout.heals].some(close);
}
function connected(area:Area,cells:BuildCell[]){
 const byKey=new Map(cells.map(c=>[cellKey(c),c]));
 const queue=cells.filter(c=>c.y===baseY(area,c)),seen=new Set(queue.map(cellKey));
 for(const c of queue)for(const [x,y,z] of directions){
  const k=cellKey({x:c.x+x,y:c.y+y,z:c.z+z});
  const n=byKey.get(k);
  if(n&&!seen.has(k)){seen.add(k);queue.push(n);}
 }
 return cells.filter(c=>seen.has(cellKey(c)));
}
function valid(area:Area,c:BuildCell){
 if(!c||!validWonder(c)||c.nest!==undefined&&(c.nest!==true||c.kind!==BEAM)||![c.x,c.z,c.y,c.kind].every(Number.isInteger)||c.kind<0||c.kind>=pieces.length||c.finish!==undefined&&!validFinish(c.finish))return false;
 const [x,minZ,maxZ]=area==='desert'?[87,-318,28]:[200,-520,30];
 if(Math.abs(c.x)>x||c.z<minZ||c.z>maxZ||area==='cave'&&(c.x<11||c.x>23||c.z< -60||c.z> -46||Math.abs(c.x-17)<=2))return false;
 if(c.turn!==undefined&&(!canRotatePiece(c.kind)||!Number.isInteger(c.turn)||c.turn<0||c.turn>3))return false;
 const y=c.y-baseY(area,c);
 return y>=0&&y<heightLimit(area);
}
type Store={getItem:(key:string)=>string|null;setItem:(key:string,value:string)=>boolean};

export class Field {
 cells:BuildCell[]=[];
 mined=false;
 chips=0;
 future:Snapshot[]=[];
 history:Snapshot[]=[];
 pits:Pit[]=[];pitIndex=indexPits(this.pits);rainbow=false;
 setPits(pits:Pit[]){this.pits=pits;this.pitIndex=indexPits(pits);}
 pit(p:Vec){return this.pitIndex.get(pitKey(Math.round(p.x),Math.round(p.z)));}
 drop(p:Vec){return footDrop(this.pitIndex,p.x,p.z);}
 snapshot():Snapshot{return {cells:this.cells,pits:this.pits};}
 remember(){this.future=[];this.history.push(this.snapshot());if(this.history.length>40)this.history.shift();}
 private columns=new Map<number,BuildCell[]>();
 private index=new Map<string,BuildCell>();
 constructor(readonly area:Area,raw?:string|null){
  if(!raw)return;
  try{
   const data=JSON.parse(raw);
   if(data?.version!==1||!Array.isArray(data.cells)||data.cells.length>limit)return;
   const cells:BuildCell[]=data.cells;
   if(!cells.every(c=>valid(area,c))||new Set(cells.map(cellKey)).size!==cells.length)return;
   this.mined=data.mined===true;
   if(Number.isInteger(data.chips)&&data.chips>=0&&data.chips<=mineSteps)this.chips=data.chips;
   this.replace(connected(area,cells));
   this.rainbow=data.rainbow===true||cells.some(c=>c.kind===RAINBOW);
   if(validPits(data.pits,p=>Math.abs(p.x)<=200&&Math.abs(p.z)<530&&valid(area,{...p,y:baseY(area,p),kind:0})))
    this.setPits(data.pits.filter((p:Pit)=>!this.at({...p,y:baseY(area,p)})));
  }catch{ /* A broken drawing must never prevent loading the story. */ }
 }
 replace(cells:BuildCell[]){
  this.cells=cells;this.columns.clear();this.index.clear();
  for(const c of cells){
   this.index.set(cellKey(c),c);
   const id=gridKey(c.x,c.z),column=this.columns.get(id)??[];
   column.push(c);this.columns.set(id,column);
  }
  for(const column of this.columns.values())column.sort((a,b)=>a.y-b.y);
 }
 at(c:Pick<BuildCell,'x'|'y'|'z'>){return this.index.get(cellKey(c));}
 column(p:Vec){return this.columns.get(gridKey(Math.round(p.x),Math.round(p.z)));}
 // A stair tower can be walked from its low end. A bridge with two free
 // spaces underneath is a doorway to someone approaching from the ground.
 private surface(p:Vec,column:BuildCell[]){
  const floor=baseY(this.area,column[0]);
  const first=column[0];
  if(first.nest||first.wonder)return null;
  if(first.kind===DOOR||first.y>floor+1)return undefined;
  const shape=part(first.kind)?.shape;
  if(shape==='bridge')return first.y+.19;
  if(passable(first.kind))return undefined;
  if(shape&&shape!=='stairs')return null;

  // A continuous column topped with stairs is never an invisible wall.
  // Stop at the first gap, leaving the overhead roof intact.
  let c=first;
  for(let i=1;i<column.length&&column[i].y===c.y+1;i++)c=column[i];
  const next=column[c.y-first.y+1];
  if(next&&next.y<c.y+3)return null;
  if([LANTERN_KIND,WINDOW,PLANTER,FENCE].includes(c.kind))return null;
  if(c.kind!==STAIR_KIND&&part(c.kind)?.shape!=='stairs'){
   if(first.y!==floor||c.y>floor)return null;
   return c.y+1;
  }
  const u=p.x-c.x,v=p.z-c.z,depth=[-v,-u,v,u][c.turn??0];
  return c.y+Math.max(1,Math.min(3,Math.ceil((depth+.5)*3)))/3;
 }
 deck(p:Vec):number|undefined{
  const column=this.column(p);
  return column?this.surface(p,column)??undefined:undefined;
 }
 solid(p:Vec){
  if(!this.cells.length)return false;
  const col=this.column(p);
  if(!col)return false;
  const height=this.surface(p,col);
  return height===null||height!==undefined&&height>baseY(this.area,p)+1.01;
 }
 canStep(from:Vec,to:Vec){
  const column=this.column(to);
  if(!column)return true;
  const h=this.surface(to,column);
  if(h===null)return false;
  if(h===undefined||h<=baseY(this.area,column[0])+1.01)return true;
  // High steps can be reached from below, never through a tall side wall.
  return h-(this.deck(from)??baseY(this.area,from))<=1.01;
 }
 save(){return JSON.stringify({version:1,mined:this.mined,chips:this.chips,cells:this.cells,pits:this.pits,rainbow:this.rainbow});}
}
export class WorldCraft {
 fields:Record<Area,Field>;
 album:Album=[];copy:BuildCell[]|null=null;
 rememberDesign(g:Game,meadow=false){
  const b=meadow?g.build:this,all=meadow?g.build.cells:this.field(g).cells;
  const origin=(!meadow&&this.focus)||b.flash||all.at(-1);
  const items=origin?capture(all,origin):[];
  if(!items.length){b.notice='Polož díl doprostřed stavby a zkus to znovu.';return false;}
  const same=JSON.stringify(items);
  this.album=[items,...this.album.filter(c=>JSON.stringify(c)!==same)].slice(0,3);
  let stored=false;
  try{stored=this.storage?.setItem(albumKey,JSON.stringify(this.album))??false;}catch{/* Session copy still works. */}
  b.notice=stored===false?'Předloha zůstane jen do zavření hry.':'Hotovo! Předlohu najdeš v dílcích.';
  g.emitSound('chime');return true;
 }
 proposal(p:BuildCell,turn:number){return this.copy?stampCopy(this.copy,p,turn):design(this.plan,p,turn);}
 music=new MusicTrail();paint:PaintMode|null=null;dye=8;
 colour(g:Game,hit:BuildCell){
  if(g.mode!=='craft'||(this.paint!=='bucket'&&this.paint!=='brush'))return false;
  const f=this.field(g);
  const result=paintCells(f.cells,hit,this.dye,this.paint==='bucket',
   c=>!outside(g,c)&&(!this.cut||c.y-baseY(f.area,c)<this.cut));
  if(!result){this.notice='Zkus jinou barvu nebo bližší kostku.';return false;}
  f.remember();f.replace(result.cells);this.record(g);this.hover=null;
  this.flash={...hit,finish:this.dye,at:performance.now(),remove:false,size:result.size};
  this.notice=result.size>1?'Nový kabátek pro celou stěnu!':'Zkus další barvu!';
  g.soundQueue.emit('construct',noteCode(this.dye));return true;
 }
 focus:BuildCell|null=null;
 tool:Tool='block';plan:Plan='cottage';cut=0;
 preview:BuildCell[]=[];validPreview=false;anchor:BuildCell|null=null;
 selected=1;turn=0;erase=false;yaw=0;zoom=1;
 fill=false;hover:BuildCell|null=null;flash:WorkshopFlash|null=null;storageError=false;
 notice='';revision=0;
 constructor(private storage?:Store){
  this.album=loadAlbum(storage?.getItem(albumKey));
  const read=(a:Area)=>new Field(a,storage?.getItem(craftKey(a)));
  this.fields={forest:read('forest'),desert:read('desert'),cave:read('cave')};
 }
 field(g:Game){return this.fields[areaOf(g)];}
 unlocked(g:Game,kind:number){if(kind>=MARBLE)return g.build.unlocked(kind);if(kind===RAINBOW)return g.build.rainbow||craftAreas.some(a=>this.fields[a].rainbow);if(isGem(kind))return this.fields[craftAreas[kind-firstGem]].mined;
  if(kind>=firstOre)return this.fields[craftAreas[kind-firstOre]]?.chips===mineSteps;
  return g.build.unlocked(kind);}
 begin(g:Game){
  if(g.mode==='playing')g.studio.stop(g);
  if(g.mode!=='playing'||g.living.busy||g.flying||g.landing||g.player.y>0||g.inDialog||g.song.shot||g.lantern.shot||
    g.fair.visit||g.dragon.shot||g.chimes.shot||g.lilies.shot||g.trail.shot||g.auriLanding)return false;
  if(!g.desert&&!g.inCave&&inBuildLot(g.player))return g.enterBuild();
  g.cancelSword();g.attackTime=0;g.velocity={x:0,z:0};g.walking=false;g.heroSpeed=0;
  g.mode='craft';this.focus=null;this.resetTool();this.cut=0;this.yaw=g.cameraYaw;this.zoom=1;this.hover=null;this.erase=false;
  this.flash=null;
  if(g.sky.newNest&&!g.inCave&&g.book.skyBadges){this.selectPlan(g,'nest');g.sky.newNest=false;return true;}
  this.notice=this.field(g).pits.length?'Zasyp jámu, nebo stav vedle ní.':this.field(g).cells.length?'Klepni na zem nebo na kostku.':'Ťukni na políčko a polož první kostku!';
  return true;
 }
 finish(g:Game){
  if(g.mode!=='craft')return;
  this.music.stop();this.focus=null;this.resetTool();this.cut=0;g.mode='playing';g.wolfPath=[];g.wolfPlanAt=0;
 }
 // Reserved five-cell workbench at the flooded bank. It uses the same
 // geometry, saved cells, paint and undo history as ordinary construction.
 bridgeBlock(g:Game,c:BuildCell){
  const f=this.fields.forest;
  if(!g.living.busy||g.desert||g.inCave||g.mode!=='playing'||c.x!==-6||c.z> -12||c.z< -16||
   c.y!==0||c.kind!==1||!valid('forest',c))return 'Zkus to znovu u břehu.';
  if(f.column(c)||f.pit(c))return 'V dílně uvolni označené místo nebo zasyp jámu.';
  if(f.cells.length>=limit)return 'Košík je plný. Uvolni pár kostek v dílně.';
  f.remember();f.replace([...f.cells,c]);this.record(g);
  g.soundQueue.emit('construct',noteCode(c.finish!));
  return '';
 }
 nearCrystal(g:Game){return !this.field(g).mined&&!outside(g,crystalPoint(areaOf(g)));}
 private record(g:Game){
  this.revision++;
  const f=this.field(g);
  if(this.storage)this.storageError=!this.storage.setItem(craftKey(f.area),f.save());
 }
 mine(g:Game){
  if(g.mode!=='craft'||!this.nearCrystal(g))return false;
  const f=this.field(g),p=crystalPoint(f.area);
  f.mined=true;this.resetTool();this.selected=crystalOf(f.area);g.build.crystals.add(this.selected);this.erase=false;
  this.flash={...p,y:baseY(f.area,p),kind:this.selected,at:performance.now(),remove:false};
  this.notice=pieces[this.selected].name+' září! Teď z něj můžeš stavět všude.';
  g.soundQueue.emit('gem');this.record(g);return true;
 }
 nearOre(g:Game){return this.field(g).chips<mineSteps&&!outside(g,outcrop(areaOf(g)));}
 chip(g:Game){
  if(g.mode!=='craft'||!this.nearOre(g))return false;
  const f=this.field(g),p=outcrop(f.area),kind=oreOf(f.area);
  f.chips++;this.resetTool();
  this.flash={...p,y:baseY(f.area,p)+1-f.chips/3,kind,remove:true,at:performance.now()};
  if(f.chips===mineSteps){
   this.selected=kind;g.build.crystals.add(kind);
   this.notice=pieces[kind].name+' je v košíku pro všechny světy!';
   g.soundQueue.emit('chime');
  }else{
   this.notice='Úlomek '+f.chips+' ze 3. Klepni znovu na kámen!';
   g.soundQueue.emit('unbuild',kind);
  }
  this.record(g);return true;
 }
 resetTool(tool:Tool='block'){
  this.copy=null;
  this.paint=null;this.tool=tool;this.erase=false;this.fill=false;this.hover=null;this.preview=[];this.anchor=null;this.validPreview=false;
 }
 choose(kind:number){this.resetTool(this.tool==='plan'?'block':this.tool);this.selected=kind;this.erase=false;this.hover=null;this.notice=pieces[kind].name+' · Klepni na místo.';}
 allowed(g:Game,p:Vec){
  if(outside(g,p)||distance(p,g.player)<1.32||distance(p,g.wolf)<1.15||!g.terrainOpen(p)||protectedSite(g,p))return false;
  if(!this.field(g).mined&&distance(p,crystalPoint(areaOf(g)))<1)return false;
  if(this.field(g).chips<mineSteps&&distance(p,outcrop(areaOf(g)))<1)return false;
  if(!g.inCave&&g.enemies.some(e=>e.hp>0&&distance(e,p)<1.25))return false;
  const plane=surfacePlane({inCave:g.inCave,desert:g.desert},p,false);
  return Math.hypot(plane.dx,plane.dz)<.85;
 }
 candidates(g:Game){
  const cells:BuildCell[]=[],area=areaOf(g);
  for(let i=-reach;i<=reach;i++)for(let j=-reach;j<=reach;j++){
   const p=point(Math.round(g.player.x)+i,Math.round(g.player.z)+j);
   if(this.allowed(g,p))cells.push({...p,y:baseY(area,p),kind:0});
  }
  return cells;
 }
 dig(g:Game,p:BuildCell,fill=false){
  const f=this.field(g);
  if(g.mode!=='craft'||!valid(f.area,p)||p.y!==baseY(f.area,p)||!this.allowed(g,p)||f.at(p)){
   this.notice='Zkus volné políčko vedle.';return false;
  }
  const delta=changeDepth(f.pits,p,fill);
  if(!delta){
   this.notice=fill?'Tady už je rovná zem.':!f.pit(p)&&f.pits.length>=pitLimit?'Nejdřív zasyp jednu jámu.':'Už jsi na dně. Zkus to vedle!';
   return false;
  }
  f.remember();f.setPits(delta.next);
  const prize=delta.depth===digLevels&&!this.unlocked(g,RAINBOW);
  if(prize){f.rainbow=true;g.build.rainbow=true;g.build.revision++;}
  this.flash={...p,kind:prize?RAINBOW:g.inCave?2:0,at:performance.now(),remove:!fill,dig:true,fill,prize};
  this.hover=null;this.notice=digMessage(delta.depth,fill,prize);
  if(!fill&&delta.depth===digLevels)g.book.find(g,p);
  this.record(g);g.soundQueue.emit(fill?'construct':'dig',delta.depth);
  if(prize)g.soundQueue.emit('treasure');
  return true;
 }
 canPlace(g:Game,c:BuildCell){
  const f=this.field(g);
  if(g.mode!=='craft'||!valid(f.area,c)||f.column(c)?.some(b=>overlapsWonder(c,b))||!this.unlocked(g,c.kind)||!this.allowed(g,c)||f.at(c)||c.y===baseY(f.area,c)&&f.pit(c)||f.cells.length>=limit)return false;
  return c.y===baseY(f.area,c)||directions.some(([x,y,z])=>f.at({...c,x:c.x+x,y:c.y+y,z:c.z+z}));
 }
 edit(g:Game,c:BuildCell){
  const f=this.field(g);
  if(g.mode!=='craft'||outside(g,c))return false;
  if(this.erase?!f.at(c):!this.canPlace(g,c)){
   this.notice=this.erase?'Klepni přímo na svou kostku.':f.cells.length>=limit?'Košík je plný. Zkus krumpáč.':'Zkus volné políčko nebo vršek kostky.';
   return false;
  }
  f.remember();
  const next=this.erase?connected(f.area,f.cells.filter(k=>cellKey(k)!==cellKey(c))):[...f.cells,{...c}];
  f.replace(next);this.record(g);this.hover=null;this.focus=null;
  this.flash={...c,at:performance.now(),remove:this.erase};
  this.notice=this.erase?'Kostka je zpátky v košíku.':c.kind===LANTERN_KIND?'Lucerna ti ukáže cestu zpátky!':'Klepni na vršek nebo bok a stav dál.';
  g.soundQueue.emit(this.erase?'unbuild':'construct',!this.erase&&c.finish!==undefined?noteCode(c.finish):c.kind);
  if(!this.erase&&part(c.kind)){this.notice=part(c.kind)!.done;speakPart(g,this.notice);}
  if(!this.erase&&musical(c))this.notice='Zkus po kostkách přeběhnout!';
  return true;
 }

 // Validate a complete footprint before writing anything. Support can come
 // from another part in the same gesture, including the last one in its list.
 fits(g:Game,cells:BuildCell[]){
  const f=this.field(g);
  if(g.mode!=='craft'||!cells.length||cells.length+f.cells.length>limit)return false;
  if(cells.some(c=>c.wonder&&needed(c.wonder)>g.book.count||c.nest&&(!g.book.skyBadges||g.inCave)))return false;
  const columns=new Set<number>(),keys=new Set<string>();
  for(const c of cells){
   if(!valid(f.area,c)||f.column(c)?.some(b=>overlapsWonder(c,b))||!this.unlocked(g,c.kind)||f.at(c)||c.y===baseY(f.area,c)&&f.pit(c)||keys.has(cellKey(c)))return false;
   if(this.cut&&c.y-baseY(f.area,c)>=this.cut)return false;
   keys.add(cellKey(c));
   const key=gridKey(c.x,c.z);
   if(!columns.has(key)&&!this.allowed(g,c))return false;
   columns.add(key);
  }
  // Existing cells already have a path to the ground. Only traverse new cells.
  const queue=cells.filter(c=>c.y===baseY(f.area,c)||directions.some(([x,y,z])=>f.at({...c,x:c.x+x,y:c.y+y,z:c.z+z})));
  for(const c of queue)keys.delete(cellKey(c));
  for(const c of queue)for(const [x,y,z] of directions){
   const q={...c,x:c.x+x,y:c.y+y,z:c.z+z};
   if(keys.delete(cellKey(q)))queue.push(q);
  }
  return !keys.size;
 }
 showPlan(g:Game,p:BuildCell){
  this.anchor=p;
  this.preview=this.proposal(p,this.turn);
  this.validPreview=this.fits(g,this.preview);
  this.notice=this.validPreview?'Klepni na fajfku, nebo vyber jiné místo.':'Tady není dost místa. Zkus jiné políčko.';
 }
 selectPlan(g:Game,plan:Plan,copy:BuildCell[]|null=null){
  if(isWonder(plan)&&needed(plan)>g.book.count){
   this.resetTool();this.notice='Vykopej další krystal.';return;
  }
  if(plan==='nest'&&(!g.book.skyBadges||g.inCave)){
   this.resetTool();this.notice='Proleť třemi nebeskými branami venku.';return;
  }
  this.resetTool('plan');this.copy=copy;this.plan=plan;this.cut=0;this.turn=0;
  // Prefer a footprint in front of the player. A populated area may
  // have no viable anchor. Never erase the child's work to make room.
  const sin=Math.sin(this.yaw),cos=Math.cos(this.yaw);
  // Put the first house beside the path so the way ahead stays visible.
  const showpiece=plan==='nest'||plan==='piano'||plan==='heart';
  const score=(c:BuildCell)=>showpiece
   ?Math.hypot(c.x-g.player.x+sin*4,c.z-g.player.z+cos*4)
   :Math.hypot(c.x-g.player.x+sin*3.1+cos*5,c.z-g.player.z+cos*3.1-sin*5);
  const options=this.candidates(g).sort((a,b)=>score(a)-score(b));
  for(const turn of plan==='nest'?[0,1,2,3]:plan==='piano'?(g.inCave?[1,0]:[0,1]):[0])for(const cell of options){
   if(this.field(g).column(cell))continue;
   const proposal=this.proposal(cell,turn);
   if(this.fits(g,proposal)){this.turn=turn;this.showPlan(g,cell);return;}
  }
  this.notice='Najdi větší rovné místo nebo vyber menší stavbu.';
 }
 rotate(g:Game){
  this.turn=(this.turn+1)%4;this.hover=null;
  if(this.tool==='plan'&&this.anchor)this.showPlan(g,this.anchor);
  else this.notice='Díl je otočený.';
 }
 trace(g:Game,a:BuildCell,b:BuildCell){
  const area=areaOf(g),onGround=a.y===baseY(area,a);
  this.preview=stroke(a,b,this.tool);
  if(onGround)for(const c of this.preview)c.y+=baseY(area,c)-a.y;
  this.validPreview=this.fits(g,this.preview);
  this.notice=this.validPreview?'Počet dílů: '+this.preview.length:'Zkus to na volném místě.';
 }
 commit(g:Game){
  const f=this.field(g),cells=this.preview;
  if(cells.some(c=>c.wonder&&needed(c.wonder)>g.book.count))return false;
  if(cells.some(c=>c.nest)&&(!g.book.skyBadges||g.inCave))return false;
  if(!this.fits(g,cells)){
   this.notice=cells.length+f.cells.length>limit?'Košík je plný. Zkus krumpáč.':'Zkus volná políčka s oporou.';
   return false;
  }
  f.remember();
  f.replace([...f.cells,...cells]);this.record(g);
  const c=cells[Math.floor(cells.length/2)];
  this.flash={...c,at:performance.now(),remove:false,size:cells.length};
  const kit=this.tool==='plan';
  if(kit)this.focus=cells.find(x=>x.wonder)??this.anchor;
  this.notice=this.copy?'Tvoje stavba je na světě!':kit?plans[this.plan].name+' čeká na tvoje ozdoby!':'Hotovo! Přidáno dílů: '+cells.length;
  const paint=this.paint;
  this.resetTool(kit?'block':this.tool);if(!kit)this.paint=paint;
  g.soundQueue.emit(kit?'gem':'construct',c.finish!==undefined?noteCode(c.finish):c.kind);
  if(kit&&cells.some(b=>part(b.kind)))heroCue(g,8);
  if(kit&&isWonder(this.plan)){
   this.notice=plans[this.plan].name+' je na světě! Přijď blíž.';
   g.soundQueue.emit('treasure');
  }
  if(kit&&this.plan==='nest'){
   g.sky.newNest=false;this.notice='Auri má svůj pelíšek!';
   g.soundQueue.emit('treasure');
  }
  if(kit&&this.plan==='piano'){
   this.music.start(f.cells);
   this.notice='Zvol Hotovo a přeběhni po klávesách!';
  }
  return true;
 }
 undo(g:Game,redo=false){
  if(g.mode!=='craft')return;
  const f=this.field(g),from=redo?f.future:f.history,to=redo?f.history:f.future,prev=from.at(-1);
  if(!prev)return;
  const before=new Set(prev.cells);
  if(f.pits!==prev.pits){
   const prior=indexPits(prev.pits);
   const p=prev.pits.find(q=>q.depth!==f.pit(q)?.depth)??f.pits.find(q=>!prior.has(pitKey(q.x,q.z)));
   if(p&&!this.allowed(g,p)){this.notice='Vrať se k jámě a postav se vedle ní.';return;}
  }
  const changed=prev.cells.find(c=>!f.at(c))??f.cells.find(c=>!before.has(c));
  if(changed&&outside(g,changed)){this.notice='Vrať se k poslední stavbě.';return;}
  if(prev.cells.some(c=>!f.at(c)&&(distance(c,g.player)<1.32||distance(c,g.wolf)<1.15))){
   this.notice='Ustup kousek od stavby a zkus to znovu.';return;
  }
  from.pop();to.push(f.snapshot());f.replace(prev.cells);f.setPits(prev.pits);this.flash=null;this.record(g);this.resetTool();
  this.notice=redo?'Stavba je zpátky.':'Poslední krok je zpátky.';g.soundQueue.emit(redo?'construct':'unbuild');
 }
}
