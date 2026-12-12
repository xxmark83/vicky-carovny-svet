import {BufferAttribute,Color,SphereGeometry} from 'three';
import type {BufferGeometry} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export type Coordinates=[number,number,number];

export function sculpt(
 position:Coordinates,radii:Coordinates,base:string,tip=base,
 shape?:(x:number,y:number,z:number)=>Coordinates,
 colorAt=(_x:number,y:number,_z:number)=>(y+1)*.5,
){
 const mesh=new SphereGeometry(1,16,10);
 const vertices=mesh.getAttribute('position');
 const shade=new Color(base),accent=new Color(tip),color=new Color();
 const colors=new Float32Array(vertices.count*3);
 for(let i=0;i<vertices.count;i++){
  const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i);
  color.copy(shade).lerp(accent,colorAt(x,y,z)).toArray(colors,i*3);
  const point=shape?.(x,y,z)??[x,y,z];
  vertices.setXYZ(i,
   position[0]+point[0]*radii[0],
   position[1]+point[1]*radii[1],
   position[2]+point[2]*radii[2],
  );
 }
 mesh.setAttribute('color',new BufferAttribute(colors,3));
 mesh.computeVertexNormals();
 return mesh;
}

export function assemble(...sections:BufferGeometry[]){
 const mesh=mergeGeometries(sections);
 if(!mesh)throw new Error("Character mesh attributes must match");
 for(const section of sections)section.dispose();
 return mesh;
}
