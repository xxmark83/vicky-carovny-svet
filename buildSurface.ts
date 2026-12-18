import {BufferGeometry,Float32BufferAttribute} from 'three';
import type {Color} from 'three';
import type {BuildCell} from './building';

type Point=Pick<BuildCell,'x'|'y'|'z'>;
type Face={u:number;v:number;rgb:number[];extension:number};
type Axis=[number,number,number];
// Outward normal and texture axes as in BoxGeometry. The top has -Z as V.
const faces:[Axis,Axis,Axis][]=[
 [[1,0,0],[0,0,-1],[0,1,0]],[[-1,0,0],[0,0,1],[0,1,0]],
 [[0,1,0],[1,0,0],[0,0,-1]],[[0,-1,0],[1,0,0],[0,0,1]],
 [[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[-1,0,0],[0,1,0]]
];
const dot=(p:Point,a:Axis)=>p.x*a[0]+p.y*a[1]+p.z*a[2];
const key=(u:number,v:number)=>u+':'+v;

// Greedy surface for a completed batch of identical, unrotated opaque tiles.
// Edit and cutaway views retain individual pickable cells. The occupancy
// lookup includes other materials as well as buried cells omitted from draws.
export function buildSurface(cells:BuildCell[],occupied:(p:Point)=>boolean,
 light:(c:BuildCell)=>Color,extension:(c:BuildCell)=>number){
 const pos:number[]=[],normal:number[]=[],uv:number[]=[],colors:number[]=[],indices:number[]=[];
 const tiles=cells.map(c=>({c,rgb:light(c).toArray(),ext:extension(c)}));
 for(const [n,u,v] of faces){
  const layers=new Map<number,Map<string,Face>>();
  for(const {c,rgb,ext} of tiles){
   // A plinth slopes down to meet uneven soil. Never cut that strip away.
   if((!ext||n[1]===1)&&occupied({x:c.x+n[0],y:c.y+n[1],z:c.z+n[2]}))continue;
   const h=dot(c,n),a=dot(c,u),b=dot(c,v);
   let layer=layers.get(h);
   if(!layer){layer=new Map();layers.set(h,layer);}
   layer.set(key(a,b),{u:a,v:b,rgb,extension:n[1]===1?0:ext});
  }
  for(const [h,layer] of layers){
   const sorted=[...layer.values()].sort((a,b)=>a.v-b.v||a.u-b.u);
   for(const tile of sorted){
    const {u:x,v:y,rgb,extension:ext}=tile;
    if(!layer.has(key(x,y)))continue;
    const matches=(a:number,b:number)=>{
     const next=layer.get(key(a,b));
     return !!next&&!next.extension&&next.rgb.every((val,i)=>val===rgb[i]);
    };
    let w=1,d=1;
    if(!ext){
     while(matches(x+w,y))w++;
     rows:while(true){
      for(let j=0;j<w;j++)if(!matches(x+j,y+d))break rows;
      d++;
     }
    }
    for(let i=0;i<d;i++)for(let j=0;j<w;j++)layer.delete(key(x+j,y+i));
    const first=pos.length/3;
    for(const [a,b] of [[0,0],[w,0],[w,d],[0,d]]){
     for(let k=0;k<3;k++){
      const drop=k===1&&(n[1]===-1||n[1]===0&&b===0)?ext:0;
      pos.push(n[k]*(h+.5)+u[k]*(x+a-.5)+v[k]*(y+b-.5)+(k===1?.5:0)-drop);
     }
     normal.push(...n);uv.push(a,b);colors.push(...rgb);
    }
    indices.push(first,first+1,first+2,first,first+2,first+3);
   }
  }
 }
 const g=new BufferGeometry();
 for(const [key,data,size] of [['position',pos,3],['normal',normal,3],['uv',uv,2],['color',colors,3]] as const)
  g.setAttribute(key,new Float32BufferAttribute(data,size));
 g.setIndex(indices);g.computeBoundingSphere();g.name='Workshop exterior';
 return g;
}
