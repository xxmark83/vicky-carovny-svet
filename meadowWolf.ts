import {BUILD_LOT,LANTERN_KIND} from './building';
import type {BuildCell} from './building';
import type {Game} from './game';
import {distance} from './map';
import type {Vec} from './map';

const directions:Vec[]=[{x:1,z:0},{x:-1,z:0},{x:0,z:1},{x:0,z:-1}];
const key=({x,z}:Vec)=>x+':'+z;
const grid=({x,z}:Vec)=>({x:Math.floor(x-BUILD_LOT.x),z:Math.floor(z-BUILD_LOT.z)});
const center=({x,z}:Vec)=>({x:BUILD_LOT.x+x+.5,z:BUILD_LOT.z+z+.5});
const outside=({x,z}:Vec)=>x<0||z<0||x>=BUILD_LOT.size||z>=BUILD_LOT.size;
const meadowEdge={x:-17,z:17};

type WolfRoute={points:Vec[];restYaw:number|null};

function planRoute(cells:BuildCell[],wolf:Vec):WolfRoute{
 const blocked=new Set(cells.filter(c=>c.y<2).map(key));
 const roof=new Set(cells.filter(c=>c.y>=2&&c.kind!==LANTERN_KIND).map(key));
 const start=grid(wolf);
 if(blocked.has(key(start)))return {points:[],restYaw:null};

 const queue=[start];
 const parents=new Map<string,Vec|null>([[key(start),null]]);
 let exit:Vec|undefined;
 for(const cell of queue){
  if(outside(cell))exit??=cell;
  for(const d of directions){
   const next={x:cell.x+d.x,z:cell.z+d.z};
   if(next.x< -4||next.z< -4||next.x>=BUILD_LOT.size+4||next.z>=BUILD_LOT.size+4)continue;
   if(blocked.has(key(next)))continue;
   if(roof.has(key(cell))&&roof.has(key(next))){
    // Rest across two covered cells, with enough length for the wolf and its tail.
    const spot=center({x:(cell.x+next.x)/2,z:(cell.z+next.z)/2});
    return {points:[...waypoints(cell,parents),spot],restYaw:Math.atan2(d.x,d.z)};
   }
   if(!parents.has(key(next))){
    parents.set(key(next),cell);
    queue.push(next);
   }
  }
 }
 return {points:exit&&!outside(start)?waypoints(exit,parents):[],restYaw:null};
}

function waypoints(last:Vec,parents:Map<string,Vec|null>){
 const path:Vec[]=[];
 for(let cell:Vec|null=last;cell;cell=parents.get(key(cell))??null)path.push(center(cell));
 return path.reverse();
}

export class MeadowWolf {
 private revision=-1;
 private route:WolfRoute={points:[],restYaw:null};
 resting=false;

 update(g:Game,dt:number){
  const wolf=g.wolf;
  if(this.revision!==g.build.revision){
   this.revision=g.build.revision;
   const cell=grid(wolf);
   // Building on the wolf or enclosing it sends it back to the edge of the lot.
   this.route=planRoute(g.build.cells,wolf);
   if(!outside(cell)&&!this.route.points.length){
    Object.assign(wolf,meadowEdge);
    this.route=planRoute(g.build.cells,wolf);
   }
   this.resting=false;
  }
  g.wolfMood='sniff';
  const next=this.route.points[0];
  if(next){
   const d=distance(wolf,next),step=dt*3;
   if(d<=step){
    Object.assign(wolf,next);
    this.route.points.shift();
   }else{
    wolf.yaw=Math.atan2(next.x-wolf.x,next.z-wolf.z);
    wolf.x+=(next.x-wolf.x)*step/d;
    wolf.z+=(next.z-wolf.z)*step/d;
   }
   return;
  }
  if(this.route.restYaw!==null){
   wolf.yaw=this.route.restYaw;
   this.resting=true;
   return;
  }
  if(!g.build.cells.length)return;
  const angle=g.meadowTime*.24;
  const goal={x:BUILD_LOT.x+9+Math.sin(angle)*12,z:BUILD_LOT.z+9+Math.cos(angle)*12};
  const d=distance(wolf,goal);
  if(d>.8){
   wolf.yaw=Math.atan2(goal.x-wolf.x,goal.z-wolf.z);
   const step=Math.min(d,dt*2.2);
   g.move(wolf,Math.sin(wolf.yaw)*step,Math.cos(wolf.yaw)*step);
  }
 }
}
