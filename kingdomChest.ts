import {BufferGeometry,Float32BufferAttribute,Vector3} from 'three';
import type {BufferAttribute} from 'three';

// Clip textured faces at the real seam. Unlike assigning whole triangles by
// their centres this produces a continuous hinge even across large panels.
const seam=.081;
type Corner={x:number;y:number;z:number;nx:number;ny:number;nz:number;u:number;v:number};
function intersect(a:Corner,b:Corner){
 const t=(seam-a.y)/(b.y-a.y),mix=(p:number,q:number)=>p+(q-p)*t;
 return {x:mix(a.x,b.x),y:seam,z:mix(a.z,b.z),nx:mix(a.nx,b.nx),ny:mix(a.ny,b.ny),
  nz:mix(a.nz,b.nz),u:mix(a.u,b.u),v:mix(a.v,b.v)};
}
export function splitChest(g:BufferGeometry){
 const {position:p,normal:n,uv:t}=g.attributes as Record<string,BufferAttribute>;
 const corners=Array.from({length:p.count},(_,i)=>({x:p.getX(i),y:p.getY(i),z:p.getZ(i),
  nx:n.getX(i),ny:n.getY(i),nz:n.getZ(i),u:t.getX(i),v:t.getY(i)}));
 const ix=g.index!,normal=new Vector3();
 return [false,true].map(lid=>{
  const positions:number[]=[],normals:number[]=[],uv:number[]=[],indices:number[]=[];
  const id=new Map<Corner,number>();
  function emit(v:Corner){
   const existing=id.get(v);if(existing!==undefined){indices.push(existing);return;}
   const i=id.size;id.set(v,i);indices.push(i);
   positions.push(v.x,v.y-(lid?seam:0),v.z+(lid?.33:0));
   normal.set(v.nx,v.ny,v.nz).normalize();normals.push(normal.x,normal.y,normal.z);
   uv.push(v.u,v.v);
  }
  for(let i=0;i<ix.count;i+=3){
   const face:Corner[]=[];
   for(let j=0;j<3;j++){
    const a=corners[ix.getX(i+j)],b=corners[ix.getX(i+(j+1)%3)];
    if(lid?a.y>=seam:a.y<=seam)face.push(a);
    if((a.y-seam)*(b.y-seam)<0)face.push(intersect(a,b));
   }
   for(let k=2;k<face.length;k++){emit(face[0]);emit(face[k-1]);emit(face[k]);}
  }
  const geo=new BufferGeometry();
  geo.setAttribute('position',new Float32BufferAttribute(positions,3));
  geo.setAttribute('normal',new Float32BufferAttribute(normals,3));
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2));
  geo.setIndex(indices);geo.computeBoundingSphere();return geo;
 });
}
