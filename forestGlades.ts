import {CREATIVE_MEADOW,MEADOWS,NEW_GLADES,PATH,distance,pathDistance,segmentDistance,type Vec} from './map';
import {CASCADES,CASTLE,forestPoint} from './valleyLayout';

// Clear the gentler shoulders of the valley, keeping the heightfield
// (including the height of every saved block) intact. Radii are in metres.
export const buildingGlades=[
 {x:-34,z:-20,r:11},{x:55,z:-6,r:9},{x:-20,z:-132,r:10},
 {x:50,z:-158,r:10},{x:-52,z:-284,r:12},{x:-88,z:-359,r:11},
 {x:-25,z:-371,r:11},{x:53,z:-464,r:11}
];
const lawns=[...MEADOWS.slice(0,-1),...NEW_GLADES,CREATIVE_MEADOW];
const vistas:[Vec,Vec,number][]=[
 [{x:2,z:-65},CASCADES[3],12],
 [{x:56,z:-206},CASCADES[2],14],
 [{x:65,z:-273},CASCADES[1],11],
 [{x:55,z:-367},CASCADES[0],13],
 [{x:-39,z:-310},CASTLE,12],
 [{x:0,z:-392},CASTLE,16],
 [{x:5,z:-12},{x:54,z:-4},8],
 [{x:-2,z:-17},{x:-36,z:-20},9]
];
const keepTrees=2700;
const caveWall=forestPoint({x:17,z:-52});
export function buildingCore(p:Vec,pad=0){
 return buildingGlades.some(a=>Math.abs(p.x-a.x)<a.r+pad&&Math.abs(p.z-a.z)<a.r+pad&&distance(p,a)<a.r+pad);
}
type Site=Vec&{kind:string;radius:number};
export function shapeForest<T extends Site>(sites:T[]){
 const ranked:{i:number;priority:number}[]=[];
 let count=0;
 for(const [i,p] of sites.entries()){
  if(p.kind!=='tree')continue;
  count++;
  // Preserve the cherry grove, the entrance branches, every pair of
  // lantern trees along the path and the dense western forest.
  if(distance(p,caveWall)<7||p.radius<.69||Math.abs(p.x)<17&&p.z> -34||p.x< -162||pathDistance(p)<=10)continue;
  if(PATH.some((a,j)=>j>0&&j<PATH.length-1&&Math.hypot(p.x-a.x-(j%2? -8:8),p.z-a.z+3)<4))continue;
  let priority=0;
  for(const a of buildingGlades){
   const d=distance(p,a);
   if(d<a.r)priority=Math.max(priority,4-d/a.r);
   else priority=Math.max(priority,1-(d-a.r)/6);
  }
  for(const a of lawns)priority=Math.max(priority,1.26-(distance(p,a)-a.r)/11);
  for(const [a,b,width] of vistas){
   const d=segmentDistance(p,a,b);
   priority=Math.max(priority,1.45-d/width);
  }
  if(priority<=0)continue;
  // Broad lobes make scalloped edges. Stable ordering avoids thinning
  // the rest of the map when switching graphics profiles.
  priority+=.16*Math.sin(.28*p.x+.19*p.z)+.11*Math.cos(.18*p.x-.32*p.z);
  ranked.push({i,priority});
 }
 ranked.sort((a,b)=>b.priority-a.priority||a.i-b.i);
 const cleared=new Set(ranked.slice(0,Math.max(0,count-keepTrees)).map(e=>e.i));
 const obstacles:T[]=[],fringes:T[]=[],artIndices:number[]=[];
 sites.forEach((p,i)=>{
  if(cleared.has(i))fringes.push(p);
  else{obstacles.push(p);artIndices.push(i);}
 });
 return {obstacles,fringes,artIndices};
}
