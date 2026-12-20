import type {BuildCell} from './building';
import {hue} from './paint';
// A design is a set of cells in a local coordinate system, independent of
// the block material. The same data drives the illustration and checker.
type Offset=[number,number,number];
export type Goal={title:string;tip:string;shape:Offset[];empty?:Offset[]};
export const goals:Goal[]=[
 {title:'Věž',tip:'Postav tři kostky na sebe.',shape:[[0,0,0],[0,1,0],[0,2,0]]},
 {title:'Cestička',tip:'Polož čtyři kostky do rovné řady.',shape:[[0,0,0],[1,0,0],[2,0,0],[3,0,0]]},
 {title:'Zahrádka',tip:'Vytvoř čtverec ze čtyř kostek.',shape:[[0,0,0],[1,0,0],[0,0,1],[1,0,1]]},
 {title:'Schody',tip:'Postav tři schody. Jedna kostka, pak dvě a nakonec tři.',shape:[[0,0,0],[1,0,0],[1,1,0],[2,0,0],[2,1,0],[2,2,0]],empty:[[0,1,0],[1,2,0]]},
 {title:'Brána',tip:'Postav dva sloupky. Spoj je nahoře a nech uprostřed průchod.',shape:[[0,0,0],[0,1,0],[2,0,0],[2,1,0],[0,2,0],[1,2,0],[2,2,0]],empty:[[1,0,0],[1,1,0]]},
 {title:'Krychle',tip:'Postav čtverec ze čtyř kostek a na něj ještě jeden stejný.',shape:[[0,0,0],[1,0,0],[0,0,1],[1,0,1],[0,1,0],[1,1,0],[0,1,1],[1,1,1]]},
];
type Cell={x:number;y:number;z:number};
const key=({x,y,z}:Cell)=>x+':'+y+':'+z;
export const validGoal=(id:number)=>Number.isInteger(id)&&id>=0&&id<goals.length;

// Only inspect footprints touching a changed cell. Never reward a saved
// building for loading, a recolour, or an unrelated edit on another plot.
export function completedDesign(id:number,before:readonly Cell[],after:readonly Cell[]){
 if(!validGoal(id)||before===after)return false;
 if(after.length<goals[id].shape.length)return false;
 const old=new Set(before.map(key)),now=new Set(after.map(key));
 return after.some(p=>!old.has(key(p))&&fits(id,p,now,false))||
  (!!goals[id].empty&&before.some(p=>!now.has(key(p))&&fits(id,p,now,true)));
}

function fits(id:number,p:Cell,now:ReadonlySet<string>,removed:boolean){
 const {shape,empty=[]}=goals[id];
 for(const [a,b,c] of removed?empty:shape)for(const [u,v] of [[1,0],[0,1],[-1,0],[0,-1]]){
  const occupied=([x,y,z]:Offset)=>now.has(key({
   x:p.x+(x-a)*u-(z-c)*v,y:p.y+y-b,z:p.z+(x-a)*v+(z-c)*u
  }));
  if(shape.every(occupied)&&!empty.some(occupied))return true;
 }
 return false;
}

// Only real blocks count here. A bed beside a table is not a square.
// Use colour across different finishes, or material for undecorated blocks.
const block=(c:BuildCell)=>!c.wonder&&!c.nest&&(c.kind<12||c.kind>=22&&c.kind<=27||c.kind===34||c.kind===35);
const tint=(c:BuildCell)=>c.finish===undefined?'k'+c.kind:'c'+hue(c.finish);
const footprints=[[5,13],[4,16],[3,14],[2,12],[0,15]] as const;
export function spontaneousDesign(before:readonly BuildCell[],after:readonly BuildCell[]){
 if(before===after||after.length<3)return;
 const old=new Map(before.filter(block).map(c=>[key(c),tint(c)]));
 const now=new Map(after.filter(block).map(c=>[key(c),tint(c)]));
 const edits=after.filter(c=>block(c)&&old.get(key(c))!==tint(c));
 if(!edits.length)return;
 // A long ABABA border is both alternating and symmetrical. Recognise
 // the centre once both sides are present, including along the Z axis.
 for(const n of [5,4])for(const p of edits)for(const dir of [0,1]){
  for(let offset=0;offset<n;offset++){
   const line:string[]=[];
   for(let i=0;i<n;i++){
    const c=now.get(key({x:p.x+(i-offset)*dir,y:p.y,z:p.z+(i-offset)*(1-dir)}));
    if(c===undefined)break;
    line.push(c);
   }
   if(line.length!==n)continue;
   const [a,b,c,d,e]=line;
   if(n===5&&a===e&&b===d&&(a!==b||a!==c))return 11;
   if(n===4&&a!==b&&a===c&&b===d)return a[0]==='c'&&b[0]==='c'?10:17;
  }
 }
 const added=edits.filter(p=>!old.has(key(p)));
 if(!added.length)return;
 const positions=new Set(now.keys());
 for(const [goal,voice] of footprints){
  if(positions.size>=goals[goal].shape.length&&added.some(p=>fits(goal,p,positions,false)))return voice;
 }
}
