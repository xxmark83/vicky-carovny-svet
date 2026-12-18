import {BufferGeometry,Float32BufferAttribute} from 'three';

// At ~250 metres a whole tree is only a few pixels wide. Sample the colour
// and actual outline of its GLB crown rather than substituting a billboard.
export function skylineCrown(source:BufferGeometry){
 const p=source.attributes.position,c=source.attributes.color;
 if(!p||!c)return;
 const pos:number[]=[],col:number[]=[],indices:number[]=[];
 const add=(x:number,y:number,z:number,i:number,k:number)=>{
  pos.push(x,y,z);col.push(c.getX(i)*k,c.getY(i)*k,c.getZ(i)*k);
  return pos.length/3-1;
 };
 let top=0,bottom=0;
 for(let i=1;i<p.count;i++){
  if(p.getY(i)>p.getY(top))top=i;
  if(p.getY(i)<p.getY(bottom))bottom=i;
 }
 const high=p.getY(top),low=p.getY(bottom),sides=8;
 if(high-low<3)return;
 for(let j=0;j<2;j++)for(let n=0;n<4;n++){
  add(Math.sin(n*Math.PI/2)*.36,j?high*.55:low,Math.cos(n*Math.PI/2)*.36,bottom,1);
  if(!j){const k=(n+1)%4;indices.push(n,k,4+n,k,4+k,4+n);}
 }
 const base=add(0,high*.285,0,top,.33);
 for(let row=0;row<2;row++)for(let n=0;n<sides;n++){
  const a=(n+row*.38)*Math.PI*2/sides,x=Math.sin(a),z=Math.cos(a);
  let edge=0,score=-Infinity;
  for(let i=0;i<p.count;i++){
   const h=p.getY(i);
   if(h<high*.32)continue;
   const d=p.getX(i)*x+p.getZ(i)*z-Math.abs(h-high*(row?.785:.5))*.86;
   if(d>score){edge=i;score=d;}
  }
  const radius=Math.max(.31,p.getX(edge)*x+p.getZ(edge)*z)*(row?.91:.96);
  add(x*radius,high*(row?.56:.29)+p.getY(edge)*.32,z*radius,edge,row?1.09:.78);
 }
 const apex=add(p.getX(top),high,p.getZ(top),top,1);
 for(let n=0;n<sides;n++){
  const i=base+1+n,j=base+1+(n+1)%sides;
  indices.push(base,j,i,i,j,i+sides,j,j+sides,i+sides,i+sides,j+sides,apex);
 }
 const g=new BufferGeometry();
 g.setAttribute('position',new Float32BufferAttribute(pos,3));
 g.setAttribute('color',new Float32BufferAttribute(col,3));g.setIndex(indices);
 g.computeVertexNormals();g.computeBoundingSphere();g.name='Distant crowns';
 return g;
}
