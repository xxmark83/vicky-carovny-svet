import {pavingLift} from './forestLookLayout';
import type {Vec} from './map';
import {terrainBlockHeight,TERRAIN_CELL} from './terrain';
import {desertDune} from './desert';
import {BRIDGE,VALLEY_FOOTBRIDGES,valleyElevation} from './valleyLayout';

// The collision map is intentionally unchanged. Match each rendered triangle, including
// the opposite diagonals of Ground and Dunes, when positioning feet, shadows and tracks.
export function duneGrid(low:boolean){
 return {step:low?2.5:1.25,x0:-112,x1:112,z0:-342,z1:52};
}
type World={magic?:import('./magicBook').MagicRun;desert:boolean;inCave:boolean;build?:import('./building').CreativeBuild;craft?:import('./worldCraft').WorldCraft};
const dunes=[new Map<number,number>(),new Map<number,number>()];
function duneVertex(x:number,z:number,low:boolean){
 const cache=dunes[low?1:0],key=z*512+x;
 const hit=cache.get(key);
 if(hit!==undefined)return hit;
 const {step,x0,z0}=duneGrid(low);
 const height=desertDune({x:x0+x*step,z:z0+z*step});
 cache.set(key,height);
 return height;
}

export function plankHeight(p:Vec){
 if(Math.abs(p.x-BRIDGE.x)<=5.25&&Math.abs(p.z-BRIDGE.z)<=10.38)return valleyElevation(BRIDGE.z)+.275;
 for(const b of VALLEY_FOOTBRIDGES)
  if(Math.abs(p.x-b.x)<=13.48&&Math.abs(p.z-b.z)<=2.85)return b.y+.175;
}

export function surfacePlane(world:World,p:Vec,low:boolean){
 const platform=world.magic?.deck(p,world.inCave?'cave':world.desert?'desert':'forest');
 if(platform!==undefined)return {y:platform,dx:0,dz:0};
 const field=world.craft?.fields[world.inCave?'cave':world.desert?'desert':'forest'];
 const deckY=field?.cells.length?field.deck(p):undefined;
 if(deckY!==undefined)return {y:deckY,dx:0,dz:0};
 const drop=(field?.drop(p)??0)+(!world.inCave&&!world.desert?world.build?.drop(p)??0:0);
 if(world.inCave)return {y:drop?-drop:0,dx:0,dz:0};
 if(!world.desert){
  const deck=plankHeight(p);
  if(deck!==undefined)return {y:deck,dx:0,dz:0};
 }
 const {step,x0,z0}=world.desert?duneGrid(low):{step:TERRAIN_CELL,x0:0,z0:0};
 const x=(p.x-x0)/step,z=(p.z-z0)/step,ix=Math.floor(x),iz=Math.floor(z);
 const u=x-ix,v=z-iz;
 let dx:number,dz:number,y:number;
 if(world.desert){
  const b=duneVertex(ix+1,iz,low),c=duneVertex(ix,iz+1,low);
  if(u+v<=1){
   const a=duneVertex(ix,iz,low);
   dx=b-a;dz=c-a;y=a+dx*u+dz*v;
  }else{
   const d=duneVertex(ix+1,iz+1,low);
   dx=d-c;dz=d-b;y=d+dx*(u-1)+dz*(v-1);
  }
 }else{
  const a=terrainBlockHeight(ix,iz),d=terrainBlockHeight(ix+1,iz+1);
  dx=u>v?terrainBlockHeight(ix+1,iz)-a:d-terrainBlockHeight(ix,iz+1);
  dz=d-a-dx;y=a+dx*u+dz*v+pavingLift(p);
 }
 return {y:y-drop,dx:dx/step,dz:dz/step};
}

export function localSlope(plane:{dx:number;dz:number},yaw:number){
 const c=Math.cos(yaw),s=Math.sin(yaw);
 const forward=plane.dx*s+plane.dz*c,lateral=plane.dx*c-plane.dz*s;
 return {pitch:-Math.atan(forward),roll:Math.atan(lateral/Math.hypot(1,forward))};
}

export function offset(p:Vec,yaw:number,side:number,forward:number){
 const c=Math.cos(yaw),s=Math.sin(yaw);
 return {x:p.x+c*side+s*forward,z:p.z-s*side+c*forward};
}
