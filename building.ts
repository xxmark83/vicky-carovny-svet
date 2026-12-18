import {stampCopy} from './blueprints';
import {parts,part} from './creatorCatalog';
import {isWonder,type Wonder} from './dreamCatalog';
import {validFinish,paintCells,MusicTrail,type PaintMode} from './paint';
import {changeDepth,digLevels,digMessage,footDrop,indexPits,pitKey,pitLimit,validPits,type Pit,type Snapshot,type WorkshopFlash} from './earth';
import {CREATIVE_MEADOW,distance} from './map';
import type {Vec} from './map';
import {SHARED_FRIENDS} from './friends';
import type {Friends} from './friends';
export const BUILD_SAVE='vicky-creative-meadow-v1';
export const BUILD_LOT={x:-37,z:-2,size:18,height:12,limit:1800};
export const crystals=[
 {name:'Smaragd',color:'#39eac0',icon:'✦',place:'v lese'},
 {name:'Jantar',color:'#ffad32',icon:'✦',place:'v poušti'},
 {name:'Ametyst',color:'#bc92ff',icon:'✦',place:'v jeskyni'}
];
export const firstGem=15,WINDOW=18,FENCE=19,BEAM=20,PLANTER=21,firstOre=22,RAINBOW=25;
export const MARBLE=26,GLASS=27,DOOR=28,BED=29,TABLE=30,BASIN=31,SAPLING=32,CROWN=33,ICEGEM=34,RUBY=35;
export const isGem=(kind:number)=>kind>=firstGem&&kind<WINDOW;
export const orePieces=[
 {name:'Jadeit',color:'#208b78',icon:'🌿',place:'v lese'},
 {name:'Mozaika',color:'#249ec9',icon:'🔷',place:'v poušti'},
 {name:'Hvězdné sklo',color:'#8764d3',icon:'✨',place:'v jeskyni'}
];
export const BUILD_KINDS=[{name:'Tráva',color:'#80b849',icon:'🌱'},{name:'Dřevo',color:'#bd8d53',icon:'🪵'},{name:'Kámen',color:'#98a9ad',icon:'🪨'},{name:'Růžová',color:'#f29fc4',icon:'💗'},{name:'Květiny',color:'#eac55e',icon:'🌼'},{name:'Hvězda',color:'#f6aad4',icon:'⭐'},{name:'Voda',color:'#5cc3e8',icon:'💧'},{name:'Cihla',color:'#c9684f',icon:'🧱'},{name:'Mráček',color:'#f4f7fb',icon:'☁️'},{name:'Kouzlo',color:'#8d6fd1',icon:'🔮'},{name:'Zlato',color:'#f2c230',icon:'🪙'},{name:'Slunce',color:'#f59a3c',icon:'☀️'},
 {name:'Schody',color:'#b68052',icon:'🪜'},
 {name:'Střecha',color:'#a74e55',icon:'🏠'},
 {name:'Lucerna',color:'#edb858',icon:'🏮'},...crystals,
 {name:'Okno',color:'#78d9e5',icon:'🪟'},{name:'Plot',color:'#d9a367',icon:'🚧'},
 {name:'Trám',color:'#91603e',icon:'🪵'},{name:'Truhlík',color:'#dc7b61',icon:'🌷'},...orePieces,{name:'Duha',color:'#bc8eff',icon:'🌈'},
 {name:'Mramor',color:'#e4e6f4',icon:'🏛️'},{name:'Sklo',color:'#71d9fa',icon:'🔷'},
 {name:'Dveře',color:'#bc7039',icon:'🚪'},{name:'Postel',color:'#dc6996',icon:'🛏️'},
 {name:'Stolek',color:'#a67245',icon:'🪑'},{name:'Pramen',color:'#40caff',icon:'💧'},
 {name:'Sazenice',color:'#a5e842',icon:'🌻'},{name:'Pohár',color:'#ffc72a',icon:'🏆'},
 {name:'Modrý led',color:'#4acfff',icon:'❄️'},{name:'Rubín',color:'#fd3864',icon:'♦️'},...parts,
];
// Friends bring cubes as gifts: the adventure feeds the building, which is where children return.
export const FRIEND_GIFTS=[{kind:6,friends:1},{kind:7,friends:2},{kind:8,friends:3},{kind:9,friends:5},{kind:10,friends:7}];
export const STAR_KIND=5,SUN_KIND=11,STAIR_KIND=12,ROOF_KIND=13,LANTERN_KIND=14;
export const canRotatePiece=(kind:number)=>!!part(kind)||kind===DOOR||kind===BED||kind===STAIR_KIND||kind===ROOF_KIND||kind===FENCE||kind===WINDOW||kind===PLANTER;
export const giftAt=(friends:number)=>FRIEND_GIFTS.find(g=>g.friends===friends)?.kind??-1;
export type BuildCell={wonder?:Wonder;facing?:number;nest?:true;x:number;y:number;z:number;kind:number;turn?:number;finish?:number};
export type BuildSave={version:1;cells:BuildCell[];pits?:Pit[];rainbow?:boolean};
export const cellKey=(p:Pick<BuildCell,'x'|'y'|'z'>)=>`${p.x}:${p.y}:${p.z}`;
export const inBuildLot=(p:Vec,pad=0)=>p.x>=BUILD_LOT.x-pad&&p.x<BUILD_LOT.x+BUILD_LOT.size+pad&&p.z>=BUILD_LOT.z-pad&&p.z<BUILD_LOT.z+BUILD_LOT.size+pad;
export const meadowSanctuary=(p:Vec)=>distance(p,CREATIVE_MEADOW)<19;
export const validWonder=(p:BuildCell)=>p.wonder===undefined?p.facing===undefined:
 isWonder(p.wonder)&&p.kind===MARBLE&&p.nest===undefined&&Number.isInteger(p.facing)&&p.facing!>=0&&p.facing!<4;
export const overlapsWonder=(a:BuildCell,b:BuildCell)=>a.x===b.x&&a.z===b.z&&(
 !!a.wonder&&b.y>a.y&&b.y<=a.y+3||!!b.wonder&&a.y>b.y&&a.y<=b.y+3);
const validCell=(p:BuildCell)=>p&&validWonder(p)&&(p.nest===undefined||p.nest===true&&p.kind===BEAM)&&[p.x,p.y,p.z,p.kind].every(Number.isInteger)&&p.x>=0&&p.x<BUILD_LOT.size&&p.z>=0&&p.z<BUILD_LOT.size&&p.y>=0&&p.y<BUILD_LOT.height&&p.kind>=0&&p.kind<BUILD_KINDS.length&&(p.finish===undefined||validFinish(p.finish))&&(p.turn===undefined||canRotatePiece(p.kind)&&Number.isInteger(p.turn)&&p.turn>=0&&p.turn<4);
const neighbors=(p:BuildCell)=>[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].map(([x,y,z])=>({...p,x:p.x+x,y:p.y+y,z:p.z+z}));
// Every structure must connect back to the ground; unsupported cubes return to the basket.
export function supportedCells(cells:BuildCell[]){const map=new Map(cells.map(c=>[cellKey(c),c])),seen=new Set<string>(),queue=cells.filter(c=>c.y===0);for(const c of queue)seen.add(cellKey(c));for(let i=0;i<queue.length;i++)for(const n of neighbors(queue[i])){const k=cellKey(n);if(!seen.has(k)&&map.has(k)){seen.add(k);queue.push(map.get(k)!);}}return cells.filter(c=>seen.has(cellKey(c)));}
export function validateBuild(v:unknown):v is BuildSave{if(!v||typeof v!=='object')return false;const s=v as BuildSave;return s.version===1&&(s.pits===undefined||validPits(s.pits,p=>p.x>=0&&p.x<18&&p.z>=0&&p.z<18))&&Array.isArray(s.cells)&&s.cells.length<=BUILD_LOT.limit&&s.cells.every(validCell)&&new Set(s.cells.map(cellKey)).size===s.cells.length&&supportedCells(s.cells).length===s.cells.length&&!s.pits?.some(p=>s.cells.some(c=>c.x===p.x&&c.z===p.z&&c.y===0));}
export class CreativeBuild {
 crystals=new Set<number>();
 music=new MusicTrail();paint:PaintMode|null=null;dye=8;
 colour(p:BuildCell){
  if(this.paint!=='brush'&&this.paint!=='bucket')return false;
  const result=paintCells(this.cells,p,this.dye,this.paint==='bucket');
  if(!result){this.notice='Vyber jinou barvu nebo kostku.';return false;}
  this.remember();this.cells=result.cells;this.revision++;this.hover=null;
  this.flash={...p,finish:this.dye,at:performance.now(),remove:false,size:result.size};
  this.notice=result.size>1?'Nový kabátek pro celou stěnu!':'Zkus další barvu!';
  return true;
 }
 pits:Pit[]=[];pitIndex=indexPits(this.pits);rainbow=false;fill=false;flash:WorkshopFlash|null=null;
 setPits(pits:Pit[]){this.pits=pits;this.pitIndex=indexPits(pits);}
 pit(p:Vec){return this.pitIndex.get(pitKey(p.x,p.z));}
 drop(p:Vec){return footDrop(this.pitIndex,p.x-BUILD_LOT.x-.5,p.z-BUILD_LOT.z-.5);}
 snapshot():Snapshot{return {cells:this.cells,pits:this.pits};}
 restore(state:Snapshot){this.cells=state.cells;this.setPits(state.pits);this.revision++;this.hover=null;this.flash=null;}
 dig(p:BuildCell,fill=false){
  if(!validCell(p)||p.y!==0||this.at(p))return false;
  const delta=changeDepth(this.pits,p,fill);
  if(!delta){this.notice=fill?'Tady už je rovná zem.':!this.pit(p)&&this.pits.length>=pitLimit?'Nejdřív zasyp jednu jámu.':'Už jsi na dně. Zkus to vedle!';return false;}
  this.remember();this.setPits(delta.next);this.revision++;
  const prize=!this.rainbow&&delta.depth===digLevels;
  if(prize)this.rainbow=true;
  this.flash={...p,kind:prize?RAINBOW:0,at:performance.now(),remove:!fill,dig:true,prize,fill};
  this.notice=digMessage(delta.depth,fill,prize);this.hover=null;return true;
 }
 cells:BuildCell[]=[];starUnlocked=false;sunUnlocked=false;friends:Friends=SHARED_FRIENDS;
 unlocked(kind:number){if(part(kind))return true;if(kind>=MARBLE)return kind<=CROWN||this.crystals.has(kind);if(kind===RAINBOW)return this.rainbow;if(kind>=WINDOW&&kind<firstOre)return true;if(kind>=firstGem)return kind<BUILD_KINDS.length&&this.crystals.has(kind);const gift=FRIEND_GIFTS.find(g=>g.kind===kind);return kind===10&&this.crystals.has(10)?true:kind===STAR_KIND?this.starUnlocked:kind===SUN_KIND?this.sunUnlocked:gift?this.friends.size>=gift.friends:kind>=0&&kind<STAR_KIND||kind===LANTERN_KIND||canRotatePiece(kind);}
 // The next present is shown as a wrapped teaser so the child always sees one reachable goal.
 nextGift(){const g=FRIEND_GIFTS.find(g=>this.friends.size<g.friends);return g?{kind:g.kind,missing:g.friends-this.friends.size}:null;}
 lockedNotice(kind:number){if(kind>=MARBLE)return 'Najdi poklad pod zemí.';if(kind===RAINBOW)return 'Vykopej tři vrstvy na jednom místě.';if(kind>=firstOre&&kind<BUILD_KINDS.length)return 'Vzácný kámen najdeš '+orePieces[kind-firstOre].place+'.';if(isGem(kind))return 'Krystal najdeš '+crystals[kind-firstGem].place+'.';const gift=FRIEND_GIFTS.find(g=>g.kind===kind);return kind===STAR_KIND?'Hvězdnou kostku najdeš v Auriho pokladu.':kind===SUN_KIND?'Sluneční kostku najdeš v pokladu Zlaté pouště.':gift?`Tuhle kostku ti přinese kamarád. Osvoboď ještě ${gift.friends-this.friends.size}.`:'';}pan={x:0,z:0};inspiration=false;selected=0;turn=0;erase=false;hover:BuildCell|null=null;yaw=0;zoom=1;revision=0;storageError=false;notice='Vyber kostku a klepni na louku.';history:Snapshot[]=[];future:Snapshot[]=[];
 brush:'block'|'line'|'floor'|'wall'='block';origin:BuildCell|null=null;
 copy:BuildCell[]|null=null;
 copyAt(p:BuildCell){return this.copy?stampCopy(this.copy,p,this.turn):null;}
 planCenter:BuildCell={x:9,y:0,z:9,kind:0};
 preview:BuildCell[]=[];plan:import('./plans').Plan|null=null;
 canStamp(cells:BuildCell[]){
  if(!cells.length||this.cells.length+cells.length>BUILD_LOT.limit)return false;
  const occupied=new Set(this.cells.map(cellKey));
  return cells.every(c=>this.unlocked(c.kind)&&validCell(c)&&!this.cells.some(b=>overlapsWonder(c,b))&&!(c.y===0&&this.pit(c))&&!occupied.has(cellKey(c)))
   &&cells.some(c=>c.y===0||neighbors(c).some(n=>occupied.has(cellKey(n))));
 }
 stamp(cells:BuildCell[]){
  const next=[...this.cells,...cells];
  if(!this.canStamp(cells)||!validateBuild({version:1,cells:next,pits:this.pits})){
   this.notice='Zkus volný kousek louky.';return false;
  }
  this.remember();this.cells=next;this.revision++;this.preview=[];
  this.flash={...cells[Math.floor(cells.length/2)],at:performance.now(),remove:false,size:cells.length};this.plan=null;
  this.notice='Hotovo! Teď můžeš stavbu ozdobit.';return true;
 }
 redo(){const next=this.future.pop();if(!next)return;this.history.push(this.snapshot());this.restore(next);this.notice='Stavba je zpátky.';}
 constructor(saved?:unknown){
  if(validateBuild(saved)){
   this.cells=saved.cells.map(c=>({...c}));this.setPits(saved.pits??[]);
   this.rainbow=saved.rainbow===true||this.cells.some(c=>c.kind===RAINBOW);
  }
 }
 selectPiece(kind:number){
  this.paint=null;
  this.plan=null;this.origin=null;this.preview=[];this.selected=kind;
  this.erase=false;this.fill=false;
  this.hover=null;
  this.notice=this.brush!=='block'?'Táhni po louce a pusť.':canRotatePiece(kind)?'Otoč díl podle potřeby a klepni na jeho místo.':'Klepni na louku nebo na bok dílu.';
 }
 rotatePiece(){
  if(this.erase||!canRotatePiece(this.selected))return;
  this.turn=(this.turn+1)%4;
  if(this.hover)this.hover={...this.hover,turn:this.turn};
  this.notice='Díl je otočený.';
 }
 panBy(dx:number,dz:number){this.pan.x=Math.max(-7,Math.min(7,this.pan.x+dx));this.pan.z=Math.max(-7,Math.min(7,this.pan.z+dz));this.hover=null;}
 resetView(){this.pan={x:0,z:0};this.yaw=0;this.zoom=1;this.hover=null;}
 save():BuildSave{return {version:1,cells:this.cells.map(c=>({...c})),pits:this.pits.map(p=>({...p})),rainbow:this.rainbow};}
 at(p:Pick<BuildCell,'x'|'y'|'z'>){return this.cells.find(c=>c.x===p.x&&c.y===p.y&&c.z===p.z);}
 canPlace(p:BuildCell){return validCell(p)&&!this.cells.some(b=>overlapsWonder(p,b))&&!(p.y===0&&this.pit(p))&&this.unlocked(p.kind)&&this.cells.length<BUILD_LOT.limit&&!this.at(p)&&(p.y===0||neighbors(p).some(n=>this.at(n)));}
 private remember(){this.future=[];this.history.push(this.snapshot());if(this.history.length>50)this.history.shift();}
 place(p:BuildCell){if(!this.canPlace(p)){this.notice=validCell(p)&&!this.unlocked(p.kind)?this.lockedNotice(p.kind):this.cells.length>=BUILD_LOT.limit?'Košík je plný. Zkus krumpáč nebo krok zpátky.':p.y>=BUILD_LOT.height?'Věž už dosáhla na obláčky. Stav vedle.':p.x<0||p.z<0||p.x>=18||p.z>=18?'Stavíme jen na zelené louce.':this.at(p)?'Tady už kostka stojí. Klepni na její vršek.':'Kostka potřebuje volné místo a oporu.';return false;}this.remember();this.cells=[...this.cells,{...p}];this.revision++;this.flash={...p,at:performance.now(),remove:false};this.notice='Šikovné ruce, Vikoušku!';return true;}
 remove(p:BuildCell){if(!this.at(p))return false;this.remember();const left=this.cells.filter(c=>cellKey(c)!==cellKey(p));this.cells=supportedCells(left);this.revision++;this.flash={...p,at:performance.now(),remove:true};this.notice=this.cells.length<left.length?'Kostky bez opory se vrátily do košíku.':'Kostka je zpátky v košíku.';return true;}
 undo(){const last=this.history.pop();if(!last)return;this.future.push(this.snapshot());this.restore(last);this.notice='Poslední krok je zpátky.';}
 blocksColumn(p:Vec){if(!inBuildLot(p,.4))return false;return this.cells.some(c=>Math.abs(p.x-(BUILD_LOT.x+c.x+.5))<1&&Math.abs(p.z-(BUILD_LOT.z+c.z+.5))<1);}
 blocksWalking(p:Vec){if(!inBuildLot(p,.4))return false;return this.cells.some(c=>c.kind!==DOOR&&!['door','gate','arch','portal','track','curve','rug','bridge','bounce'].includes(part(c.kind)?.shape??'')&&c.y<2&&Math.abs(p.x-(BUILD_LOT.x+c.x+.5))<.85&&Math.abs(p.z-(BUILD_LOT.z+c.z+.5))<.85);}
}
// Optional picture guide, never inserts or replaces the child's saved cubes.
export const HOUSE_BLUEPRINT:BuildCell[]=(()=>{const b:BuildCell[]=[];for(let x=6;x<=11;x++)for(let z=6;z<=11;z++)for(let y=0;y<3;y++){if(x!==6&&x!==11&&z!==6&&z!==11)continue;if(z===11&&[8,9].includes(x)&&y<2)continue;if(y===1&&(x===6||x===11)&&[8,9].includes(z))continue;b.push({x,y,z,kind:1});}for(let y=3;y<=6;y++)for(let x=5+y-3;x<=12-(y-3);x++)for(let z=5;z<=12;z++)b.push({x,y,z,kind:3});return b;})();
