import {segmentDistance,type Vec} from './map';

// Elliptical woodland rooms and the narrow rays that connect their views.
// Work on the finished seed so changing a clearing never re-rolls the forest.
const glades=[[-42,-312,21,21],[-50,-349,20,16],[0,-431,25,24],[25,-196,20,21],
 [59,-225,33,23],[102,-102,31,20],[46,-277,62,18],[-60,-116,30,18]];
const windows:[Vec,Vec,number][]=[
 [{x:0,z:-433},{x:0,z:-480},9],[{x:53,z:-203},{x:132,z:-250},11],
 [{x:-42,z:-312},{x:-72,z:-375},8],[{x:2,z:-25},{x:24,z:-43},8],
 [{x:20,z:-190},{x:26,z:-208},8]
];
export function openViews<T extends Vec & {kind:string}>(seed:T[]){
 let tree=0;
 return seed.filter(p=>{
  if(p.kind!=='tree')return true;
  const i=tree++;
  // The two trees either side of the mill camera sit in the sight
  // line even at full zoom. Keep the corresponding outer grove intact.
  if(p.z< -192&&p.z> -200&&p.x>26&&p.x<27)return false;
  if((p.x<13||p.x>31)&&p.z< -198&&p.z> -203&&p.x>11&&p.x<33)return true;
  const r=(.5+.5*Math.sin(i*23452+3.36)*Math.cos(8642*i))**.81;
  for(const [x,z,rx,rz] of glades){
   if(Math.abs(x-p.x)>rx||Math.abs(z-p.z)>rz)continue;
   const d=Math.hypot((p.x-x)/rx,(p.z-z)/rz);
   if(d<1&&r<.73-d*.28)return false;
  }
  for(const [a,b,width] of windows){
   const d=segmentDistance(p,a,b)/width;
   if(d<1&&r<.85-d*.38)return false;
  }
  return true;
 });
}

// Bands of low riverside trees open out onto the water. Higher on the
// slopes, the silhouettes rise in groups rather than in a single wall.
export function crown(p:Vec,kind:number,i:number){
 const patch=Math.sin(p.x*.079+p.z*.043)+Math.cos(p.z*.086-p.x*.026);
 const edge=Math.sin(p.x*.15-p.z*.21)*.5+.5;
 const brook=segmentDistance(p,{x:53,z:-203},{x:132,z:-250});
 const river=Math.max(0,1-brook/16);
 const size=.79+patch*.137+edge*.18;
 const lane=segmentDistance(p,{x:136,z:-242},{x:100,z:-121});
 const bank=lane<9?.52+(lane-4)*.085:1;
 const village=p.z< -186&&p.z> -205&&Math.abs(p.x-25)<5;
 const slope=p.x< -43&&p.x> -56&&p.z< -341&&p.z> -361;

 const gold=patch>1.17&&p.z< -80;
 const pink=kind===2;
 return {
  height:village?1.12:Math.max(.49,size-river*.46),width:village||slope?.46:bank*(.86+.13*size-river*.3),
  tint:pink?i%3?'#fff3ef':'#ffc4ed':gold?i%3?'#ffb453':'#ff964a':
   patch<-.79?i%3?'#67becb':'#83d7ca':patch>.64?'#fff07a':
   i%3?'#dfefe7':'#a0dcad'
 };
}
