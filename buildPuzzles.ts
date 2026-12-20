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
 const {shape,empty=[]}=goals[id];
 if(after.length<shape.length)return false;
 const old=new Set(before.map(key)),now=new Set(after.map(key));
 function matches(p:Cell,anchors:Offset[]){
  for(const [a,b,c] of anchors)for(const [u,v] of [[1,0],[0,1],[-1,0],[0,-1]]){
   const occupied=([x,y,z]:Offset)=>now.has(key({
    x:p.x+(x-a)*u-(z-c)*v,y:p.y+y-b,z:p.z+(x-a)*v+(z-c)*u
   }));
   if(shape.every(occupied)&&!empty.some(occupied))return true;
  }
  return false;
 }
 return after.some(p=>!old.has(key(p))&&matches(p,shape))||
  (empty.length>0&&before.some(p=>!now.has(key(p))&&matches(p,empty)));
}
