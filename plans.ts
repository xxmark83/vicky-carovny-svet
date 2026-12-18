import {partKind as K} from './creatorCatalog';
import {isWonder,wonders,type Wonder} from './dreamCatalog';
import {finishId} from './paint';
import {MARBLE,DOOR,BED,TABLE,BASIN,SAPLING,CROWN,GLASS,canRotatePiece,cellKey,ROOF_KIND,LANTERN_KIND,WINDOW,FENCE,BEAM,PLANTER,type BuildCell,type CreativeBuild,BUILD_LOT} from './building';

export type Tool='block'|'line'|'floor'|'wall'|'plan';
export type Plan=Wonder|'railway'|'playpark'|'villa'|'ranch'|'nest'|'cottage'|'tower'|'garden'|'shelter'|'gate'|'pavilion'|'piano'|'heart'|'lodge'|'pond'|'pen'|'fountain'|'orchard'|'cup';
export const plans:Record<Plan,{name:string;icon:string}>={
 ...wonders,
 railway:{name:'Vláčkodráha',icon:'🚂'},playpark:{name:'Hřiště',icon:'🛝'},
 villa:{name:'Domek s růžemi',icon:'🏡'},ranch:{name:'Zvířecí farma',icon:'🐇'},
 nest:{name:'Auriho hnízdo',icon:'🪺'},
 cottage:{name:'Chaloupka',icon:'🏡'},tower:{name:'Rozhledna',icon:'🏰'},
 garden:{name:'Zahrádka',icon:'🌷'},shelter:{name:'Vlčí pelíšek',icon:'🐾'},
 gate:{name:'Květná brána',icon:'🌸'},pavilion:{name:'Altánek',icon:'🏮'},
 piano:{name:'Duhové piano',icon:'🎹'},heart:{name:'Velké srdce',icon:'💖'},
 lodge:{name:'Můj domek',icon:'🏠'},pond:{name:'Jezírko',icon:'🐠'},pen:{name:'Výběh',icon:'🐾'},
 fountain:{name:'Kašna',icon:'⛲'},orchard:{name:'Sad',icon:'🌳'},cup:{name:'Síň slávy',icon:'🏆'}
};
// The footprint is relative to the centre. Leave a two-block entry and
// enough clear headroom for the hero and the companion.
export function design(id:Plan,origin:BuildCell,turn:number){
 const cells=new Map<string,BuildCell>();
 const add=(x:number,y:number,z:number,kind:number,r=0,finish?:number)=>{
  for(let i=0;i<turn;i++)[x,z]=[z,-x];
  const c:BuildCell={x:origin.x+x,z:origin.z+z,y:origin.y+y,kind};
  if(finish!==undefined)c.finish=finish;
  if(canRotatePiece(kind))c.turn=(r+turn)%4;
  cells.set(cellKey(c),c);
 };
 if(id==='railway'){
  for(const z of [-1,1])for(let x=-1;x<=1;x++)add(x,0,z,K('track'),1);
  for(const x of [-2,2])add(x,0,0,K('track'));
  add(-2,0,-1,K('curve'));add(2,0,-1,K('curve'),3);
  add(-2,0,1,K('curve'),1);add(2,0,1,K('curve'),2);
  add(0,0,-2,K('station'));add(-2,0,-2,K('lamp',2));
 }else if(id==='playpark'){
  add(-2,0,0,K('swing'));add(0,0,0,K('slide'));add(2,0,0,K('bounce'));
  add(2,0,-2,K('kiosk'));add(-2,0,-2,K('seat',2));add(0,0,-2,K('flower'));
 }else if(id==='ranch'){
  for(const z of [-2,2])for(let x=-2;x<=2;x++)add(x,0,z,K(!x&&z===2?'gate':'fence'));
  for(const x of [-2,2])for(let z=-1;z<=1;z++)add(x,0,z,K('fence',1),1);
  add(0,0,-1,K('feed'));add(-1,0,-1,K('flower',1));
 }else if(id==='villa'){
  for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++){
   if(Math.abs(x)===2||Math.abs(z)===2)for(let y=0;y<3;y++){
    if(x===0&&z===2&&y<2){if(!y)add(x,0,z,K('door'));continue;}
    add(x,y,z,Math.abs(x*z)===4?BEAM:y===1&&(z===0||Math.abs(x)===1)?K('window'):y?1:MARBLE,x===2?1:x===-2?3:z===-2?2:0);
   }
   add(x,3,z,x?K('roof'):K('ridge'),x>0?1:3);
  }
  add(1,4,-1,K('chimney'));add(-1,0,-1,K('seat'));add(1,0,-1,K('lamp'));add(1,0,0,K('rug'));
 }else if(isWonder(id)){
  // All nine cells stay editable. Only the central marble carries the sculpture.
  const garden=id==='treehut'||id==='housecap'||id==='well';
  const brass=id==='forge'||id==='loco'||id==='scope';
  for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++){
   const corner=x*z!==0,centre=!x&&!z;
   add(x,0,z,centre?MARBLE:corner?garden?PLANTER:brass?BEAM:3:garden?0:brass?2:MARBLE,
    0,corner&&!garden&&!brass?finishId(0,id==='dolphin'||id==='skiff'?4:7):undefined);
  }
  Object.assign(cells.get(cellKey(origin))!,{wonder:id,facing:turn});
 }else if(id==='nest'){
  // The central beam carries the nest. Its identity travels with the block
  // through painting, undo, redo, pickaxe removal and existing save files.
  add(0,0,0,BEAM);
  cells.get(cellKey(origin))!.nest=true;
  for(const x of [-1,1]){add(x,0,0,PLANTER);add(x,0,-1,BEAM);add(x,1,-1,LANTERN_KIND);}
  add(0,0,-1,1);
 }else if(id==='lodge'){
  for(let x=-3;x<=3;x++)for(let z=-2;z<=2;z++){
   if(Math.abs(x)===3||Math.abs(z)===2)for(let y=0;y<3;y++){
    if(x===0&&z===2&&y<2){if(!y)add(x,0,z,DOOR);continue;}
    add(x,y,z,Math.abs(x)===3&&Math.abs(z)===2?BEAM:y===1&&(z===0||Math.abs(x)===2)?GLASS:y?1:MARBLE);
   }
   add(x,3+Math.floor((3-Math.abs(x))*.56),z,x===0?BEAM:ROOF_KIND,x<0?3:1);
  }
  for(const z of [-2,2])for(let x=-1;x<=1;x++)add(x,3,z,1);
  for(const x of [-2,2])add(x,0,3,PLANTER);
  add(-2,0,-1,BED);add(2,0,-1,TABLE);add(2,1,-1,LANTERN_KIND);
 }else if(id==='pen'){
  for(let x=-3;x<=3;x++)for(const z of [-2,2])if(z===-2||x)add(x,0,z,FENCE);
  for(let z=-1;z<=1;z++)for(const x of [-3,3])add(x,0,z,FENCE,1);
  add(-3,1,2,LANTERN_KIND);add(3,1,2,LANTERN_KIND);
  add(-2,0,-1,PLANTER);add(2,0,-1,PLANTER);
  // Connect the planters to the posts. The open gate is always walkable.
 }else if(id==='pond'||id==='fountain'){
  const r=id==='pond'?2:1;
  for(let x=-r;x<=r;x++)for(let z=-r;z<=r;z++){
   if(Math.abs(x*z)===4)continue;
   add(x,0,z,id==='fountain'&&(x||z)?MARBLE:BASIN);
  }
  if(id==='fountain'){add(0,1,0,MARBLE);add(0,2,0,BASIN);}
  else for(const x of [-2,2])add(x,0,2,PLANTER);
 }else if(id==='orchard'){
  for(let x=-2;x<=2;x++)add(x,0,-1,FENCE);
  for(const x of [-2,0,2])add(x,0,0,SAPLING);
  for(const x of [-1,1])add(x,0,0,PLANTER);
 }else if(id==='cup'){
  for(let x=-2;x<=2;x++)add(x,0,0,MARBLE);
  add(0,1,0,MARBLE);add(0,2,0,CROWN);
  for(const x of [-2,2])add(x,1,0,LANTERN_KIND);
 }else if(id==='piano'){
  for(let i=0;i<8;i++)add(i-4,0,0,3,0,finishId(3,i));
 }else if(id==='heart'){
  const rows=['.##.##.','#######','#######','.#####.','..###..','...#...'];
  rows.forEach((row,j)=>[...row].forEach((ch,i)=>{
   if(ch==='#')add(i-3,5-j,0,3,0,finishId(j===2&&i===3?1:0,j<2?7:0));
  }));
  add(0,4,0,3,0,finishId(2,2));
  add(-1,0,0,PLANTER);add(1,0,0,PLANTER);
 }else if(id==='cottage'){
  for(let y=0;y<3;y++)for(let x=-2;x<=2;x++)for(let z=-1;z<=1;z++){
   if(Math.abs(x)!==2&&!z||z===1&&x===0&&y<2)continue;
   const corner=Math.abs(x)===2&&z!==0;
   add(x,y,z,corner?BEAM:y===1&&(z===0||Math.abs(x)===1)?WINDOW:y===0?2:1,z===0?1:0);
  }
  for(let z=-1;z<=1;z++)for(let x=-2;x<=2;x++)add(x,5-Math.abs(x),z,x===0?BEAM:ROOF_KIND,x<0?3:1);
  for(const z of [-1,1])for(let x=-1;x<=1;x++){add(x,3,z,1);if(x===0)add(x,4,z,z<0?1:WINDOW);}
  add(0,3,0,LANTERN_KIND);
 }else if(id==='tower'){
  for(let y=0;y<5;y++)for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++){
   if(!x&&!z||!x&&z===1&&y<2)continue;
   add(x,y,z,y===3&&(!x||!z)?WINDOW:y===2?BEAM:2,!z?1:0);
  }
  for(const x of [-1,1])for(const z of [-1,1])add(x,5,z,2);
  add(0,4,0,1);add(0,5,0,LANTERN_KIND);
 }else if(id==='garden'){
  for(let x=-1;x<=1;x++){add(x,0,-1,FENCE);if(x)add(x,0,0,PLANTER);if(x)add(x,0,1,FENCE,1);}
  add(-1,1,-1,LANTERN_KIND);add(1,1,-1,LANTERN_KIND);
 }else if(id==='gate'){
  for(const x of [-2,2]){
   add(x,0,0,2);add(x,1,0,BEAM);add(x,2,0,BEAM);
   add(x,0,1,PLANTER);add(x,4,0,LANTERN_KIND);
   add(x/2,2,0,4);
  }
  for(let x=-2;x<=2;x++)add(x,3,0,4);
  for(let x=-1;x<=1;x++)add(x,4,0,3);
  add(0,5,0,4);
 }else if(id==='pavilion'){
  for(const x of [-2,2])for(const z of [-1,1]){
   add(x,0,z,2);add(x,1,z,BEAM);add(x,2,z,BEAM);
  }
  for(const x of [-2,2])add(x,0,0,FENCE,1);
  for(let x=-2;x<=2;x++){
   for(const z of [-1,1])add(x,3,z,ROOF_KIND,z===1?0:2);
   add(x,3,0,1);add(x,4,0,3);
  }
  add(0,2,0,LANTERN_KIND);
  for(const x of [-1,1])add(x,0,-1,PLANTER);
 }else{
  for(const x of [-1,1])for(let z=-1;z<=1;z++){
   add(x,0,z,1);add(x,1,z,z===0?WINDOW:BEAM,1);add(x,2,z,ROOF_KIND,x<0?3:1);
  }
  for(let z=-1;z<=1;z++)add(0,2,z,3);
  add(0,0,-1,1);add(0,1,-1,WINDOW);add(0,3,-1,LANTERN_KIND);
 }
 return [...cells.values()];
}

// A drag is one atomic tool operation. Do not silently skip blocked cells.
export function stroke(a:BuildCell,b:BuildCell,tool:Tool){
 if(tool==='block'||tool==='plan')return [a];
 const dx=b.x-a.x,dz=b.z-a.z;
 const nx=tool==='floor'||Math.abs(dx)>=Math.abs(dz)?Math.abs(dx):0;
 const nz=tool==='floor'||Math.abs(dx)<Math.abs(dz)?Math.abs(dz):0;
 if(nx>18||nz>18)return [];
 const result:BuildCell[]=[];
 for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++)
  for(let h=0;h<(tool==='wall'?3:1);h++)result.push({...a,x:a.x+i*Math.sign(dx),z:a.z+j*Math.sign(dz),y:a.y+h});
 return result;
}

// Reserve whole footprints, including empty interiors and the path to the door.
// Existing free builds always take priority over a suggested location.
const plots:Partial<Record<Plan,[number,number]>>={
 lodge:[5,4],pen:[13,4],orchard:[3,14],pond:[9,15],cup:[15,15],fountain:[13,10]
};
export function homeSite(b:CreativeBuild,id:Plan){
 const [x,z]=plots[id]??[9,9],size=BUILD_LOT.size;
 const pos={x:0,z:0,y:0,kind:0},shape=design(id,pos,0);
 const xs=shape.map(c=>c.x),zs=shape.map(c=>c.z);
 const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...zs),bottom=Math.max(...zs);
 const sites=Array.from({length:size*size},(_,i)=>({...pos,x:i%size,z:Math.floor(i/size)}))
  .filter(q=>q.x+left>=0&&q.z+top>=0&&q.x+right<size&&q.z+bottom<size)
  .sort((a,c)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(c.x-x,c.z-z));
 const occupied=[...b.cells,...b.pits];
 for(const gap of [1,0])for(const q of sites){
  if(occupied.some(c=>c.x>=q.x+left-gap&&c.x<=q.x+right+gap&&c.z>=q.z+top-gap&&c.z<=q.z+bottom+gap))continue;
  if(b.canStamp(design(id,q,0)))return q;
 }
}

export function prepareMeadowPlan(b:CreativeBuild,id:Plan){
 b.copy=null;b.paint=null;b.inspiration=false;b.hover=null;b.erase=false;b.fill=false;
 b.turn=0;b.plan=id;b.brush='block';b.origin=null;
 b.planCenter=(id==='nest'||['railway','playpark','villa','ranch'].includes(id)||isWonder(id)?homeSite(b,id):undefined)??{x:9,y:0,z:9,kind:0};
 b.preview=design(id,b.planCenter,0);b.resetView();
 b.notice=id==='nest'&&b.canStamp(b.preview)?'Klepni na Postavit, nebo vyber jiné místo.':'Klepni na místo pro stavbu.';
}
