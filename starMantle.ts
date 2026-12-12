import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {StoryMesh,type Point3} from './storybookMesh';

const gold='#ffc452',ivory='#fff1ab',bronze='#ac4f23',aqua='#5effee';
const sides=[-1,1];
function star(m:StoryMesh,p:Point3,s:number,front:number){
 const [x,y,z]=p;
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,h=i%2?s*.54:s;
  m.piece('stone',[x+Math.sin(a)*h*.47,y+Math.cos(a)*h*.47,z],[s*.17,h*.68,s*.11],i%2?gold:ivory,0,0,-a);
 }
 m.piece('gem',[x,y,z+front*s*.08],[s*.43,s*.51,s*.29],bronze);
 m.piece('gem',[x,y,z+front*s*.21],[s*.36,s*.41,s*.26],aqua);
}
function circlet(low:boolean){
 const m=new StoryMesh();
 const at=(a:number,h=0):Point3=>[.306*Math.sin(a)-.01,1.81+h-.107*(1-Math.cos(a)),.105+.32*Math.cos(a)];
 for(const side of sides){
  for(let i=0;i<12;i++){
   const a=side*i*.14,b=side*(i+1)*.14;
   m.beam(at(a),at(b),.032,gold);
   if(!low)m.beam(at(a,-.032),at(b,-.032),.009,ivory);
   if(i%2===1){
    const [x,y,z]=at(a,.033);
    m.piece('stone',[x,y,z],[.034,.095-.005*i,.018],i%4===1?ivory:gold,0,a,-side*.61);
    m.piece('gem',at(a,-.017),[.023,.03,.021],aqua);
   }
  }
  for(const [j,z] of [[0,.407],[1,.337],[2,.249]]){
   const x=side*(.107+.064*j)-.01,y=1.896-.042*j;
   m.piece('stone',[x,y,z],[.038,.106-j*.01,.022],gold,0,0,-side*.34);
   m.piece('gem',[x,y+.078-j*.009,z],[.026,.03,.027],j===1?'#ff8baf':aqua);
  }
  // Silk loops around the tie at the back of the ponytail.
  m.piece('round',[side*.115-.01,1.72,-.406],[.134,.109,.052],'#146a96',0,side*.33,side*.28);
  m.piece('stone',[side*.145-.01,1.73,-.431],[.109,.078,.041],'#23bcd1',0,side*.33,side*.33);
 }
 star(m,[-.01,1.904,.448],.142,1);
 star(m,[-.01,1.727,-.475],.091,-1);
 return m.finish();
}

// Flowing cloth, with the piping and embroidery on the same curved grid.
// Coordinates are in the v1 skin bind space. z points towards the face.
function fabric(low:boolean){
 const points:number[]=[],colors:number[]=[],indices:number[]=[],color=new T.Color();
 const row=(v:number)=>v>.966?'#492978':v>.916?gold:v>.89?'#fff5b0':v>.82?'#993778':v>.792?gold:'';
 function grid(cols:number,rows:number,shape:(u:number,v:number)=>Point3,ribbon:boolean){
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const u=2*i/cols-1,v=j/rows,id=points.length/3;
   points.push(...shape(u,v));
   const piping= i===0||i===cols||j===rows-1;
   const band=row(v);
   color.set(piping?gold:ribbon?'#28c5cc':band||'#14799a');
   if(!ribbon&&!piping&&!band)color.lerp(new T.Color('#443385'),v*v);
   color.multiplyScalar(.84+.17*Math.cos(4*Math.PI*u)+.09*(1-v));
   colors.push(color.r,color.g,color.b);
   if(i&&j)indices.push(id-cols-2,id-1,id,id-cols-2,id,id-cols-1);
  }
 }
 const cape=(u:number,v:number):Point3=>{
  const y=1.14-.585*v+.065*u*u*v-.051*Math.cos(u*3*Math.PI)*v*v;
  return [-.015+u*(.169+v*.214),y,-.074-.258*v+u*u*(.128+.076*v)-.027*v*Math.cos(u*4*Math.PI)];
 };
 grid(low?18:32,low?12:24,cape,false);
 for(const d of sides)grid(5,low?10:17,(u,v)=>[
  -.01+d*(.047+.136*v+.082*Math.sin(v*4)+.04*u),
  1.713-v*.62+.035*u*v,
  -.423-.068*Math.sin(v*4.38)+.042*u*d+.026*v*Math.cos(v*10)
 ],true);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
 const m=new StoryMesh();
 star(m,[-.015,.823,-.307],.124,-1);
 for(const d of sides)for(let j=0;j<7;j++){
  const [x,y,z]=cape(d*(.72-.11*Math.sin(j*.55)),.26+j*.087);
  m.piece('gem',[x,y,z-.012],[.015,.023,.013],j%2?ivory:aqua,0,0,d*.27);
 }
 return [g,m.finish()];
}

export function starMantle(mesh:T.SkinnedMesh,low:boolean){
 const parts=[circlet(low),...fabric(low)];
 const g=mergeGeometries(parts);
 const crown=parts[0].attributes.position.count;
 parts.forEach(part=>part.dispose());
 const p=g.attributes.position;
 const joints=[],weights=[],swing=[],rise=[];
 const joint=(name:string)=>{
  const i=mesh.skeleton.bones.findIndex(b=>b.name.replace('mixamorig','')===name);
  if(i<0)throw Error('Missing mantle anchor '+name);return i;
 };
 const head=joint('Head'),back=joint('Spine2'),waist=joint('Hips');
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  const tie=i>=crown&&y>1.04&&z<-.26;
  const hair=i<crown||tie;
  const w=hair?1:T.MathUtils.smoothstep(y,.71,1.13);
  joints.push(hair?head:back,waist,0,0);weights.push(w,1-w,0,0);
  const drop=tie?T.MathUtils.clamp((1.71-y)/.62,0,1):hair?0:T.MathUtils.clamp((1.14-y)/.61,0,1);
  swing.push(.085*drop,.025*x*drop,-x*drop*.14);
  rise.push(x*drop*.16,.165*drop*drop,-.235*drop);
 }
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));
 g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
 g.morphTargetsRelative=true;
 g.morphAttributes.position=[swing,rise].map(a=>new T.Float32BufferAttribute(a,3));
 g.name='Star mantle';g.computeBoundingSphere();
 return g;
}
