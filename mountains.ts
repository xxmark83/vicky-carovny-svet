import {WORLD_BOUNDS} from './map';
import {groundHeight} from './terrain';
// A continuous ridge surrounds the playable rectangle, including all four corners.
// Its foot begins just outside the collision boundary; the crest is above flight.
export const RIDGE_DISTANCE=105;
export function mountainHeight(x:number,z:number){
 const b=WORLD_BOUNDS,cx=Math.max(b.minX,Math.min(b.maxX,x)),cz=Math.max(b.minZ,Math.min(b.maxZ,z));
 const d=Math.max(b.minX-x,x-b.maxX,b.minZ-z,z-b.maxZ,0);
 if(d===0)return groundHeight({x:cx,z:cz})-.15;
 const peaks=24*Math.sin(x*.039+z*.031)+17*Math.sin(z*.057-x*.051)+11*Math.cos(x*.087+z*.063);
 // Intersect two ridgelines. The broken crest stays above the flight plane.
 const spur=1-Math.abs(Math.sin(.035*x+.032*z+Math.sin(.059*z-.038*x)*.35));
 const ridge=Math.max(166,203+peaks*.9+spur*spur*27),outer=173+peaks*.7;
 const smooth=(n:number)=>{const t=Math.min(1,Math.max(0,n));return t*t*(3-2*t);};
 const base=groundHeight({x:cx,z:cz});
 let h=d<RIDGE_DISTANCE?base+(ridge-base)*Math.pow(smooth(d/RIDGE_DISTANCE),1.3):ridge+(outer-ridge)*smooth((d-RIDGE_DISTANCE)/35);
 // Small rock strata break the slopes without the old repeated pyramid steps.
 const along=Math.abs(x-cx)>Math.abs(z-cz)?z:x;
 const folded=Math.pow(Math.abs(Math.sin(along*.083+Math.sin(along*.028)*1.8)),3);
 // Eroded gullies, broad shoulders and projecting buttresses between the wooded foot and crest.
 if(d<105)h+=(folded*15-5)*Math.sin(Math.PI*d/105)**2+Math.sin(along*.21+d*.16)*Math.min(3,d*.12)*Math.sin(Math.PI*d/105);
 // A second, offset ridge breaks up the skyline behind the river and
 // castle. Its shoulders fade before the crest and the walkable boundary.
 if(d>12&&d<100){
  const shoulder=52+11*Math.sin(x*.027-z*.038);
  const ledge=1-smooth(Math.abs(d-shoulder)/27);
  const spurLine=Math.cos(.038*x-.026*z+Math.sin(z*.049)*.83);
  h+=ledge*(12+24*spurLine+8*folded);
 }
 const seam=Math.abs(Math.sin(.175*along+.036*d+Math.cos(.088*along)*1.6));
 h+=(spur*8-seam*7+Math.sin(x*.3+z*.23)*Math.sin(d*.18)*4)*smooth((d-6)/52);
 if(d>=RIDGE_DISTANCE&&d<111)h=Math.max(163,h);
 if(d>145)h*=1-.17*smooth((d-145)/50);
 return Math.max(base,Math.round(h*2)/2);
}
// Exact barycentric height of the rendered triangles. Sampling only the
// analytical ridge can leave pines suspended in air above a sharp ridge.
export function mountainSurface(x:number,z:number){
 const a=WORLD_BOUNDS.minX+5*Math.floor((x-WORLD_BOUNDS.minX)/5);
 const b=WORLD_BOUNDS.minZ+5*Math.floor((z-WORLD_BOUNDS.minZ)/5);
 const u=(x-a)/5,v=(z-b)/5;
 return (1-Math.max(u,v))*mountainHeight(a,b)+Math.min(u,v)*mountainHeight(a+5,b+5)+
  (u>v?(u-v)*mountainHeight(a+5,b):(v-u)*mountainHeight(a,b+5));
}
export function mountainMeshData(){
 const positions:number[]=[],colors:number[]=[],step=5,b=WORLD_BOUNDS;
 // Bake albedo into the ridge. Irregular snow tongues descend through
 // shaded ravines, while sunlit rock ribs stay exposed at the same height.
 const shade=(x:number,y:number,z:number)=>{
  const vein=Math.sin(x*.14+z*.092+Math.sin(z*.078-x*.082)*1.25);
  const frost=vein*17+Math.sin(x*.33-z*.19)*7+Math.sin(z*.21+x*.07)*9;
  const mix=(a:number[],b:number[],t:number)=>a.map((v,i)=>v+(b[i]-v)*Math.max(0,Math.min(1,t)));
  const rock=mix([.058,.083,.162],[.305,.257,.293],.45+vein*.42);
  const slope=mix([.028,.116,.135],[.101,.288,.197],vein*.6+.46);
  const foot=mix(slope,rock,(y+frost*.55-44)/66);
  return mix(foot,[.86,.922,1],(y+frost-169)/34);
 };
 const add=(points:number[][])=>{for(const v of points){positions.push(...v);colors.push(...shade(v[0],v[1],v[2]));}};
 // No faces or hidden box interiors inside the playable map.
 for(let z=b.minZ-165;z<b.maxZ+165;z+=step)for(let x=b.minX-165;x<b.maxX+165;x+=step){
 if(x>=b.minX&&x+step<=b.maxX&&z>=b.minZ&&z+step<=b.maxZ)continue;
 const a=[x,mountainHeight(x,z),z],c=[x+step,mountainHeight(x+step,z+step),z+step],d=[x,mountainHeight(x,z+step),z+step],e=[x+step,mountainHeight(x+step,z),z];
 add([a,d,c,a,c,e]);}
 return {positions,colors};
}
