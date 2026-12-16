import {finishId} from './paint';
import {canRotatePiece,cellKey,ROOF_KIND,LANTERN_KIND,WINDOW,FENCE,BEAM,PLANTER,type BuildCell} from './building';

export type Tool='block'|'line'|'floor'|'wall'|'plan';
export type Plan='cottage'|'tower'|'garden'|'shelter'|'gate'|'pavilion'|'piano'|'heart';
export const plans:Record<Plan,{name:string;icon:string}>={
 cottage:{name:'Chaloupka',icon:'🏡'},tower:{name:'Rozhledna',icon:'🏰'},
 garden:{name:'Zahrádka',icon:'🌷'},shelter:{name:'Vlčí pelíšek',icon:'🐾'},
 gate:{name:'Květná brána',icon:'🌸'},pavilion:{name:'Altánek',icon:'🏮'},
 piano:{name:'Duhové piano',icon:'🎹'},heart:{name:'Velké srdce',icon:'💖'}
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
 if(id==='piano'){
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
