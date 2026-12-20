import {collisionCells} from './collisionCells';
import {distance,random,segmentDistance} from './map';
import type {Vec} from './map';
import type {Block} from './world';
export const DESERT_PATH:Vec[]=[{x:0,z:16},{x:-16,z:-22},{x:-28,z:-58},{x:16,z:-94},{x:35,z:-137},{x:30,z:-171},{x:-22,z:-205},{x:-26,z:-240},{x:15,z:-268},{x:0,z:-303}];
export function desertPathDistance(p:Vec){
 let nearest=Infinity;
 for(let i=1;i<DESERT_PATH.length;i++)nearest=Math.min(nearest,segmentDistance(p,DESERT_PATH[i-1],DESERT_PATH[i]));
 return nearest;
}
export const DESERT_GEMS:Vec[]=[{x:-10,z:-22},{x:-40,z:-43},{x:-17,z:-77},{x:30,z:-98},{x:45,z:-139},{x:20,z:-162},{x:-3,z:-197},{x:-42,z:-225},{x:3,z:-264},{x:17,z:-285}];
export const DESERT_SHRINES:Vec[]=[{x:-28,z:-60},{x:30,z:-170},{x:-26,z:-240}];
export const FIRST_OASIS=0;
export const oasisPond=(index:number)=>({x:DESERT_SHRINES[index].x+4,z:DESERT_SHRINES[index].z-3});
export function oasisChannelProgress(restored:boolean,pulse:number){
 if(!restored)return 0;
 return Math.min(1,Math.max(0,(8-pulse-.35)/2));
}
export const DESERT_CHEST={x:0,z:-303};
export const DESERT_HOMES:Vec[]=[{x:-12,z:-26},{x:-37,z:-54},{x:-21,z:-66},{x:15,z:-96},{x:42,z:-142},{x:38,z:-164},{x:23,z:-177},{x:-2,z:-196},{x:-35,z:-234},{x:-18,z:-245},{x:9,z:-265},{x:10,z:-285},{x:0,z:-295}];
export const DESERT_HEALS:Vec[]=[{x:-7,z:-15},{x:-20,z:-48},{x:8,z:-87},{x:31,z:-123},{x:20,z:-177},{x:-12,z:-212},{x:-15,z:-249},{x:5,z:-280}];
export const DESERT_ROOTS=[{x:-5.2,z:-292},{x:5.2,z:-292},{x:0,z:-301}];
export const DESERT_RINGS=[{x:-28,z:-60,y:41},{x:30,z:-170,y:41},{x:-26,z:-240,y:41}];
export const DESERT_SECRET={x:-61,z:-113};
export const DESERT_SCENES=[{x:-18,z:-18,r:14,name:'Brána slunečných dun',color:'#f7bd61'},{x:-28,z:-60,r:14,name:'Oáza palem',color:'#66d4bc'},{x:52,z:-117,r:19,name:'Spící pyramida',color:'#ffd97a'},{x:35,z:-138,r:14,name:'Údolí barevných skal',color:'#f49d95'},{x:30,z:-170,r:14,name:'Modrá oáza',color:'#78dbef'},{x:-22,z:-205,r:14,name:'Brána větrů',color:'#c5b3f0'},{x:-26,z:-240,r:14,name:'Kvetoucí oáza',color:'#f4add6'},{x:0,z:-282,r:16,name:'Chrám slunečního srdce',color:'#ffe9a8'}];
export const DESERT_STORIES=['Auri: Otevřela jsi stavidlo! Podívej, voda teče k palmám. Další oáza čeká za barevnými skalami.','Vikoušek: Druhá oáza září namodro! Ještě jedna a řeka se probudí.','Auri: Voda se vrátila! V chrámu čeká Sluneční srdce. Osvoboď jeho strážce.'];
export const DESERT_ZONES=['Brána dun','Palmy a pyramidy','Barevné skály','Tři živé oázy','Sluneční chrám'];
// 3.18.0: the smooth dune surface that is drawn; walking keeps using the same height rounded to fifths of a metre.
// Every moving grain, foot and plant samples the dunes. The flat zones
// stop influencing the shape at 22 m. Their centres are over 44 m apart.
const flats=[{x:0,z:12},...DESERT_SHRINES,DESERT_CHEST];
export function desertDune(p:Vec){
 const {x,z}=p;
 let weight=1;
 for(let i=0;i<flats.length;i++){
  const c=flats[i];
  if(Math.abs(z-c.z)>22||Math.abs(x-c.x)>22)continue;
  const d=distance(p,c);
  if(d<=10)return 0;
  weight=Math.min(weight,(d-10)/12);
 }
 return Math.max(0,(2.6+Math.sin(x*.062+z*.028)*2+Math.cos(z*.055)*1.6+Math.sin(x*.11-z*.021)*.8)*weight);
}
export function desertHeight(p:Vec){return Math.round(desertDune(p)*5)/5;}
export type DesertObstacle=Vec&{radius:number;height:number;kind:'tree'|'rock';variant:number};
export const DESERT_OBSTACLES:DesertObstacle[]=[];
const rng=random(22026);for(let i=0;i<450;i++){const p={x:-82+rng()*164,z:20-rng()*330};const route=desertPathDistance(p);if(route<5||distance(p,DESERT_SECRET)<9||[...DESERT_GEMS,...DESERT_HOMES,...DESERT_SHRINES,DESERT_CHEST,{x:0,z:12}].some(v=>distance(v,p)<7)||distance(p,{x:52,z:-117})<23||DESERT_OBSTACLES.some(o=>distance(o,p)<4))continue;DESERT_OBSTACLES.push({...p,radius:i%4?.65:1.4,height:i%4?2.4+rng()*2:1.3+rng()*3,kind:i%4?'tree':'rock',variant:i%5});}
// Keep the authored intro reunion clear from random foreground cacti.
for(let i=DESERT_OBSTACLES.length-1;i>=0;i--)if(distance(DESERT_OBSTACLES[i],{x:0,z:-280})<12)DESERT_OBSTACLES.splice(i,1);
DESERT_OBSTACLES.push({x:52,z:-117,radius:14,height:20,kind:'rock',variant:9});
const cells=collisionCells(DESERT_OBSTACLES,16);
export function desertBlocked(p:Vec,padding=.38){
 for(const o of cells(p)){
  const r=(o.variant===9?15:o.radius)+padding;
  if(Math.abs(p.x-o.x)<r&&Math.abs(p.z-o.z)<r&&(o.variant===9||distance(p,o)<r))return true;
 }
 return false;
}
export const DESERT_CAST=[{name:'Velbloud',icon:'🐪',action:'Hrby nahoru! Velbloud se kolébá přes duny.'},{name:'Pouštní liška',icon:'🦊',action:'Velká ouška, malé tlapky. Hop přes písek!'},{name:'Kouzelný skarabeus',icon:'🪲',action:'Lesklý brouček tančí se sluncem.'},{name:'Prasátko cestovatel',icon:'🐷',action:'Rypáček už našel oázu!'},{name:'Ovečka na výletě',icon:'🐑',action:'Vlněný obláček mezi palmami.'},{name:'Pouštní zajíček',icon:'🐰',action:'Hop, hop! Přeskoč stín palmy.'},{name:'Kočka z chrámu',icon:'🐱',action:'Hlídá tajemství slunečních kostek.'},{name:'Písečný skřítek',icon:'☀️',action:'Fú! Zkus odfouknout jeho kletbu.'},{name:'Strážce ruin',icon:'🦴',action:'Klap, klap! Vykračuje mezi sloupy.'},{name:'Sluneční strážce',icon:'👑',action:'Zlatý meč mu vrátí dobré srdce.'}];
export function desertCreature(kind:number,base:Block[]):Block[]{if(kind>2)return base.map(b=>({...b,c:b.c==='#7aaa4b'?'#dba458':b.c}));const b:Block[]=[],add=(p:Block['p'],s:Block['s'],c:string)=>b.push({p,s,c});if(kind===0){add([0,.9,0],[.65,.65,1.4],'#d9ab66');for(const z of [-.35,.3]){add([0,1.35,z],[.48,.45,.5],'#bf8c49');add([0,1.55,z],[.3,.2,.3],'#ebc886');}add([0,1.55,.7],[.32,1.25,.3],'#dfb578');add([0,2.15,.96],[.46,.42,.65],'#eac88b');add([0,2.05,1.26],[.42,.25,.28],'#f4d6a0');for(const side of [-1,1]){add([side*.21,2.4,.84],[.13,.3,.14],'#bd8b50');add([side*.24,2.2,1.12],[.06,.1,.09],'#26373b');for(const z of [-.5,.5]){add([side*.23,.4,z],[.17,.8,.2],'#d5a66b');add([side*.23,.09,z+.08],[.24,.18,.35],'#80654a');}}add([0,1,-.85],[.13,.45,.14],'#a47747');}
else if(kind===1){add([0,.6,0],[.45,.4,.9],'#e9bd81');add([0,.95,.4],[.5,.45,.45],'#efc78f');add([0,.84,.7],[.32,.22,.32],'#fff1d2');add([0,.87,.87],[.13,.1,.08],'#4a3d41');for(const side of [-1,1]){add([side*.2,1.42,.36],[.19,.75,.18],'#e8b775');add([side*.2,1.45,.46],[.09,.45,.04],'#efb3ac');add([side*.16,1.01,.64],[.08,.11,.05],'#343740');for(const z of [-.28,.27])add([side*.18,.23,z],[.12,.47,.15],'#f9deaf');}for(let i=0;i<5;i++)add([0,.65+i*.035,-.5-i*.15],[.3-i*.025,.27,.22],i>2?'#fff1d5':'#d5a069');}
else{add([0,.45,0],[.8,.55,1],'#3aaea9');add([0,.65,-.1],[.66,.36,.75],'#42d5c6');add([0,.6,.6],[.5,.4,.35],'#d2aa51');for(const side of [-1,1]){for(const z of [-.3,0,.3])add([side*.55,.2,z],[.5,.12,.13],'#826643');add([side*.18,.68,.8],[.1,.12,.06],'#253f4d');add([side*.2,.88,.68],[.07,.35,.07],'#f4d881');}add([0,.86,-.1],[.055,.1,.66],'#ffe992');}const voxels=new Map<string,Block>();const cell=.115;const range=(center:number,size:number,offset=0)=>{let lo=Math.ceil((center-size/2)/cell-offset),hi=Math.floor((center+size/2)/cell-offset);if(lo>hi)lo=hi=Math.round(center/cell-offset);return [lo,hi];};for(const box of b){const [x0,x1]=range(box.p[0],box.s[0]),[y0,y1]=range(box.p[1],box.s[1],.5),[z0,z1]=range(box.p[2],box.s[2]);for(let x=x0;x<=x1;x++)for(let y=Math.max(0,y0);y<=y1;y++)for(let z=z0;z<=z1;z++)voxels.set(`${x}:${y}:${z}`,{p:[x*cell,(y+.5)*cell,z*cell],s:[cell,cell,cell],c:box.c});}return [...voxels.values()];}
