import * as T from 'three';

export type Point3=[number,number,number];
const up=new T.Vector3(0,1,0);
const cube=new T.BoxGeometry(),stone=new T.IcosahedronGeometry(1,0);
const round=new T.DodecahedronGeometry(1,0);
const rod=new T.CylinderGeometry(.76,1,1,7,1,false);
const peak=new T.ConeGeometry(1,1,8);
// The smallest flower centres and brass inlays are octahedra. Six-sided
// stems meet foliage or a frame at both ends, so their hidden caps can go.
const gem=new T.OctahedronGeometry(1,0);
const stem=new T.CylinderGeometry(.76,1,1,6,1,true);
const shapes={cube,stone,round,rod,peak,gem,stem};
type Shape=keyof typeof shapes;

// Bake the small, differently oriented pieces of a landmark into one indexed mesh.
// The source primitives never enter the scene or allocate per-piece GPU resources.
export class StoryMesh {
 private xyz:number[]=[];
 get vertexCount(){return this.xyz.length/3;}
 private rgb:number[]=[];
 private indices:number[]=[];
 private readonly color=new T.Color();
 private readonly vertex=new T.Vector3();
 private readonly rotation=new T.Quaternion();
 private readonly angles=new T.Euler();
 private readonly delta=new T.Vector3();
 private readonly origin=new T.Vector3();
 constructor(x=0,y=0,z=0){this.origin.set(x,y,z);}
 private point(x:number,y:number,z:number,shade:number){
  this.xyz.push(this.origin.x+x,this.origin.y+y,this.origin.z+z);
  this.rgb.push(this.color.r*shade,this.color.g*shade,this.color.b*shade);
 }
 private bake(shape:Shape,x:number,y:number,z:number,w:number,h:number,d:number,tint:string){
  if(shape==='stone'&&Math.max(w,h,d)<.116)shape='gem';
  if(shape==='round'&&Math.max(w,h,d)<.14)shape='stone';
  const g=shapes[shape],v=g.getAttribute('position'),index=g.index,start=this.xyz.length/3;
  this.color.set(tint);
  for(let i=0;i<v.count;i++){
   const p=this.vertex.fromBufferAttribute(v,i);
   const shade=shape==='stone'||shape==='round'||shape==='gem'?.84+.16*p.y:1;
   p.set(p.x*w,p.y*h,p.z*d).applyQuaternion(this.rotation);
   this.point(p.x+x,p.y+y,p.z+z,shade);
  }
  for(let i=0;i<(index?.count??v.count);i++)this.indices.push(start+(index?index.getX(i):i));
 }
 piece(shape:Shape,p:Point3,s:Point3,tint:string,rx=0,ry=0,rz=0){
  this.rotation.setFromEuler(this.angles.set(rx,ry,rz,'YXZ'));
  this.bake(shape,...p,...s,tint);
 }
 beam(a:Point3,b:Point3,width:number,tint:string,depth?:number){
  const [x,y,z]=a;
  const dir=this.delta.set(b[0]-x,b[1]-y,b[2]-z),length=dir.length();
  if(length<.0001)return;
  this.rotation.setFromUnitVectors(up,dir.normalize());
  this.bake(depth?'cube':width<.1?'stem':'rod',(x+b[0])*.5,(y+b[1])*.5,(z+b[2])*.5,width,length,depth??width,tint);
 }
 // A folded blade with a shaded base and raised midrib. Render both sides.
 leaf(p:Point3,yaw:number,reach:number,rise:number,width:number,tint:string,arch=.1){
  const [x,y,z]=p,c=Math.cos(yaw),s=Math.sin(yaw),i=this.xyz.length/3;
  this.color.set(tint);
  this.point(x,y,z,.54);
  this.point(x+c*reach*.46-s*width,y+rise*.6+arch,z+s*reach*.46+c*width,.89);
  this.point(x+c*reach*.46+s*width,y+rise*.6+arch,z+s*reach*.46-c*width,.82);
  this.point(x+c*reach,y+rise,z+s*reach,1.12);
  this.point(x+c*reach*.52,y+rise*.58+arch+width*.38,z+s*reach*.52,1);
  this.indices.push(i,i+1,i+4,i,i+4,i+2,i+1,i+3,i+4,i+2,i+4,i+3);
 }
 finish(){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3));
  g.setIndex(this.indices);g.computeVertexNormals();g.computeBoundingSphere();
  return g;
 }
}
