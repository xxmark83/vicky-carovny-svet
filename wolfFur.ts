import * as T from 'three';
import {random} from './map';

// Root each small lock in a triangle of the original wolf, preserving UVs
// and skin weights. Hair follows animated ears and all five tail segments.
export function wolfFur(body:T.SkinnedMesh,low:boolean){
 const src=body.geometry,idx=src.index!;
 const {position,normal,uv,skinIndex,skinWeight}=src.attributes;
 const rng=random(24711);
 const breeze:number[]=[];
 const points:number[]=[],axes:number[]=[],colors:number[]=[],indices:number[]=[],tex:number[]=[],joints:number[]=[],weights:number[]=[];
 const a=new T.Vector3(),b=a.clone(),c=a.clone(),p=a.clone(),n=a.clone(),v=a.clone();
 const tangent=a.clone(),dir=a.clone(),end=a.clone();
 const bary=[0,0,0],tri=[0,0,0],influences=new Map<number,number>();
 const ids=[0,0,0,0],values=[0,0,0,0];
 for(let i=0;i<idx.count;i+=3){
  for(let k=0;k<3;k++)tri[k]=idx.getX(i+k);
  a.fromBufferAttribute(position,tri[0]);
  b.fromBufferAttribute(position,tri[1]);c.fromBufferAttribute(position,tri[2]);
  const area=v.subVectors(b,a).cross(end.subVectors(c,a)).length()*.5;
  const count=Math.floor(rng()+area*(low?360:1550));
  for(let j=0;j<count;j++){
   const r=Math.sqrt(rng());
   bary[0]=1-r;bary[1]=r*rng();bary[2]=r-bary[1];
   p.copy(a).multiplyScalar(bary[0]).addScaledVector(b,bary[1]).addScaledVector(c,bary[2]);
   const {y,z}=p,x=p.x+.111,side=Math.sign(x),w=Math.abs(x);
   const tail=(z<-.44||x>.31&&z<-.14);
   const ear=y>1.08&&w>.242;
   const cheek=y>.59&&y<1.005&&w>.285;
   const mane=y>.665&&z<.16;
   const forehead=y>1.045&&w<.24&&z<.395;
   if(!(tail||ear||cheek||mane||forehead))continue;
   if(ear&&z>.098&&y<1.39)continue;
   if(cheek&&z>.29||y<.113||w<.266&&z>.23&&y<1.04)continue;
   if(w<.34&&y<.69&&z>-.19)continue;
   n.set(0,0,0);influences.clear();
   let u=0,vv=0;
   for(let k=0;k<3;k++){
    const corner=tri[k],f=bary[k];
    n.addScaledVector(v.fromBufferAttribute(normal,corner),f);
    u+=f*uv.getX(corner);vv+=f*uv.getY(corner);
    for(let s=0;s<4;s++){
     const bone=skinIndex.getComponent(corner,s);
     const weight=skinWeight.getComponent(corner,s)*f;
     if(weight>.0001)influences.set(bone,(influences.get(bone)??0)+weight);
    }
   }
   const best=[...influences].sort((a,b)=>b[1]-a[1]).slice(0,4);
   const sum=best.reduce((total,t)=>total+t[1],0);
   if(sum<.001||n.lengthSq()<.001)continue;
   for(let k=0;k<4;k++){
    ids[k]=best[k]?.[0]??0;values[k]=(best[k]?.[1]??0)/sum;
   }
   n.normalize();
   if(tail)dir.set(1,-.28-x,z<-.52&&x<.3?-.46:.42);
   else if(ear)dir.set(side*.76,1,-.4);
   else if(cheek)dir.set(side,-.45,-.58);
   else if(forehead)dir.set(side*.23,.68,-.95);
   else dir.set(side*.31,-.85,-.56);
   dir.addScaledVector(n,-dir.dot(n)).normalize();
   tangent.crossVectors(n,dir).normalize();
   dir.addScaledVector(tangent,(rng()-.5)*.51).normalize();
   const length=(tail?.103:cheek?.072:ear?.03:forehead?.039:.053)*(.57+rng()*.72);
   const width=length*(low?.39:.318),lift=length*(.19+rng()*.21);
   const tint=.84+.26*rng(),base=points.length/3;
   function blade(t:number,h:number,lateral:number,brightness:number){
    end.copy(p).addScaledVector(dir,t*length).addScaledVector(n,h*lift).addScaledVector(tangent,lateral*width);
    points.push(end.x,end.y,end.z);
    // Keep roots fixed and let just the long guard hairs flick in the wind.
    // The existing skin weights carry the displacement through each joint.
    if(!low){
     const f=Math.max(t,0)**2*length*(tail?.31:ear?.12:.23);
     breeze.push(f*(.74+.23*Math.sin(p.z*18)),f*.31,-f*.56);
    }
    v.copy(n).addScaledVector(tangent,lateral*.11).addScaledVector(dir,t*.19).normalize();
    axes.push(v.x,v.y,v.z);
    colors.push(tint*brightness*.93,tint*brightness,tint*brightness*1.12);
    tex.push(u,vv);joints.push(...ids);weights.push(...values);
   }
   blade(-.13,-.29,0,.78);blade(.28,.29,-1,.89);
   blade(.28,.29,1,.96);blade(.38,.66,0,1.098);blade(1,1,0,1.24);
   indices.push(base,base+1,base+3,base,base+3,base+2,base+1,base+4,base+3,base+3,base+4,base+2);
  }
 }
 const g=new T.BufferGeometry();
 for(const [key,data] of Object.entries({position:points,normal:axes,color:colors,uv:tex,skinWeight:weights}))
  g.setAttribute(key,new T.Float32BufferAttribute(data,key==='uv'?2:key==='skinWeight'?4:3));
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));
 if(!low){
  g.morphTargetsRelative=true;
  g.morphAttributes.position=[new T.Float32BufferAttribute(breeze,3)];
 }
 g.setIndex(indices);g.name='Wolf coat';g.computeBoundingSphere();return g;
}
