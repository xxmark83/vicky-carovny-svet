import {StoryMesh,type Point3} from './storybookMesh';
import {buildingCore,buildingGlades} from './forestGlades';
import {distance,pathDistance,GEMS,SHRINES,CHEST,CREATIVE_MEADOW,MEADOWS,random,type Vec} from './map';
import {BRIDGE,valleyWaterSurface,valleyCliffBlocked,castleBlocked} from './valleyLayout';
import {reservedForestPlace} from './forestPlaces';
import {groundHeight} from './terrain';
import type {Field} from './worldCraft';

export type BorderPlant=Vec&{size:number;angle:number;kind:number;tint:string};
const palettes=['#ffedc4','#d8ffff','#ffd4e4','#fff4ff'];
// Flat centres stay bare. Garlands follow the edges in groups, leaving
// gaps for entering from the trail. Plants are decoration, never obstacles.
export function meadowPlants(openings:Vec[],low:boolean){
 const result:BorderPlant[]=[],r=random(1201);
 function place(x:number,z:number,kind:number,size:number,tint:string,angle:number){
  const p={x,z};
  if(buildingCore(p,.65)||distance(p,CREATIVE_MEADOW)<19||pathDistance(p)<4.6||
   Math.abs(z-BRIDGE.z)<13||valleyWaterSurface(p)!==undefined||valleyCliffBlocked(p)||
   reservedForestPlace(p,1)||castleBlocked(p,3)||distance(p,CHEST)<8||
   GEMS.some(q=>distance(q,p)<2.5)||SHRINES.some(q=>distance(q,p)<5))return;
  const h=groundHeight(p);
  if(Math.abs(h-groundHeight({x:x+.7,z}))>.46||Math.abs(h-groundHeight({x,z:z+.7}))>.46)return;
  result.push({x,z,kind,size,tint,angle});
 }
 for(const [i,p] of [...buildingGlades,...MEADOWS.slice(0,-1)].entries()){
  for(let k=0;k<11;k++){
   const a=k*2.39996+i*1.3,dist=p.r+2+r()*2,kind=(k+i)%3;
   const tint=palettes[i%4];
   for(let j=0;j<5;j++){
    const u=a+(j-2)*.098,d=dist+Math.sin(j*2.2+i)*1.13;
    const size=.68+.62*r();
    if(low&&j%2)continue;
    place(p.x+Math.cos(u)*d,p.z+Math.sin(u)*d,j===2?kind:j%2?1:0,size,tint,-u);
   }
  }
 }
 for(const [i,p] of openings.entries()){
  const a=r()*Math.PI*2,tint=palettes[Math.floor(r()*4)];
  if(low&&i%2)continue;
  place(p.x,p.z,i%3,.88+r()*.34,tint,a);
  if(!low)place(p.x+Math.cos(a)*1.33,p.z+Math.sin(a)*1.33,(i+1)%3,.72,tint,a+2);
 }
 return result;
}

// All three patches share one material. Only three geometry submissions
// are needed even where several clearing borders overlap in the same view.
export function meadowPatch(kind:number,low:boolean){
 const m=new StoryMesh();
 if(kind===0){
  // Three clusters of leaves and a scatter of bright berries.
  for(let i=0;i<3;i++){
   const x=(i-1)*.37,y=i===1?.36:.2;
   m.piece('stone',[x,y-.08,0],[.47,y+.19,.42],['#467133','#599442','#338453'][i],0,i);
   m.piece('stone',[x,y*1.45,.055],[.32,.19,.3],i%2?'#a1ce49':'#7fc752',0,i+.1);
   if(!low)m.piece('gem',[x,y*1.45+.12,.26],[.074,.095,.073],i===1?'#ffc82e':'#ff5164');
  }
 }else if(kind===1){
  for(let i=0;i<(low?2:4);i++){
   const a=i*2.4,x=.33*Math.cos(a),z=.32*Math.sin(a),y=.36+.23*Math.cos(a*.58)**2;
   const center:Point3=[x,y,z];
   m.beam([x*.68,-.08,z*.68],center,.022,'#67ac4b');
   for(let j=0;j<5;j++)m.leaf(center,a+j*1.257,.22,.077,.084,i%2?'#fff9e6':'#ff7292',.023);
   m.piece('gem',[x,y+.06,z],[.079,.077,.079],'#ffc334');
   m.leaf([x*.73,.04,z*.73],a+.47,.32,.2,.11,'#84b82c');
  }
 }else{
  m.piece('stone',[-.27,.1,.07],[.47,.36,.33],'#78867a',.26,.8);
  m.piece('stone',[-.23,.29,.12],[.39,.18,.34],'#98b553',.26,.8);
  for(let j=0;j<(low?3:5);j++){
   const a=j*2.4,dx=Math.sin(a),dz=Math.cos(a);
   const h=.38+.25*Math.sin(a*1.7),root:Point3=[.18,-.07,0];
   m.leaf(root,Math.PI/2-a,.71,h,.049,'#81b92c',.16);
   for(let i=1;i<=(low?2:4);i++)for(const side of [-1,1]){
    const t=i*.188,y=h*t+.16*Math.sin(t*Math.PI)-.07;
    m.leaf([.18+dx*.71*t,y,dz*.71*t],Math.PI/2-a+side*.97,.24-.12*t,.095,.068,
     i%2?'#62ae53':'#abd652',.04);
   }
  }
 }
 return m.finish();
}

// Do not let a bush overlap a child's wall or grow over a dug column.
// Re-evaluated only when the field changes, including undo and reload.
export function clearOfBuild(p:BorderPlant,field:Field){
 const x=Math.round(p.x),z=Math.round(p.z);
 for(let i=x-1;i<=x+1;i++)for(let j=z-1;j<=z+1;j++){
  const q={x:i,z:j};
  if(field.column(q)||field.pit(q))return false;
 }
 return true;
}
