import {BufferGeometry,Color,Float32BufferAttribute,SphereGeometry} from 'three';
import type {Coordinates} from './characterMesh';

// Small pieces use fewer segments than the main character sculpt. All have
// matching vertex layouts so each moving joint can be drawn as one mesh.
export function bead(p:Coordinates,r:Coordinates,base:string,turn=0,tilt=0,tip=base){
 const g=new SphereGeometry(1,9,6),v=g.attributes.position;
 const colors=[],a=new Color(base),b=new Color(tip),color=new Color();
 for(let i=0;i<v.count;i++){
  const t=v.getY(i)*.5+.5;
  color.copy(a).lerp(b,t).multiplyScalar(.73+.27*t);
  colors.push(color.r,color.g,color.b);
 }
 g.setAttribute('color',new Float32BufferAttribute(colors,3));
 g.scale(...r);g.rotateX(tilt);g.rotateZ(turn);g.translate(...p);
 return g;
}

type Row=[height:number,width:number,depth:number,tint:string];
// Oval cloth rings with an optional opening at the front. The silhouette
// can dip at the back and the folds darken in their valleys.
export function cloth(rows:Row[],gap=0,fold=0,dip=0,z=0){
 const xyz:number[]=[],rgb:number[]=[],uv:number[]=[],idx:number[]=[];
 const steps=32,color=new Color();
 rows.forEach(([y,w,d,tone],row)=>{
  const t=row/(rows.length-1);
  for(let i=0;i<=steps;i++){
   const a=gap+(Math.PI*2-gap*2)*i/steps;
   const crease=Math.cos(a*11),s=1+crease*fold*(.18+t*.82);
   xyz.push(Math.sin(a)*w*s,y-dip*(1-Math.cos(a))*.5,z+Math.cos(a)*d*s);
   uv.push(i/steps,1-t);
   color.set(tone).multiplyScalar(.93+fold*2.7*crease-.07*t);
   rgb.push(color.r,color.g,color.b);
   if(row===0||i===0)continue;
   const k=row*(steps+1)+i,prev=k-steps-1;
   idx.push(prev-1,k-1,prev,prev,k-1,k);
  }
 });
 const g=new BufferGeometry();
 for(const [name,array,size] of [['position',xyz,3],['color',rgb,3],['uv',uv,2]] as const)
  g.setAttribute(name,new Float32BufferAttribute(array,size));
 g.setIndex(idx);g.computeVertexNormals();
 return g;
}

export function plume(p:Coordinates,size:Coordinates,root:string,tip:string,turn=0,tilt=0){
 const g=bead([0,0,0],[1,1,1],tip,0,0,root),v=g.attributes.position;
 for(let j=0;j<v.count;j++){
  const y=v.getY(j),scale=.81+y*.53;
  v.setXYZ(j,v.getX(j)*scale,y,v.getZ(j)*scale-.37*(1-y)**2);
 }
 g.computeVertexNormals();g.scale(...size);g.rotateX(tilt);g.rotateZ(turn);g.translate(...p);
 return g;
}
