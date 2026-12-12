import {StoryMesh,type Point3} from './storybookMesh';
import {MathUtils} from 'three';
import type {PartyModel} from './partyModels';
import {skyTint} from './skyTrail';

type Delta=(x:number,y:number,z:number)=>Point3;
const fade=MathUtils.smoothstep;
// Orthogonal components of a shoulder rotation. Weighting them by sin(a)
// and 1-cos(a) preserves the feather lengths throughout the downstroke.
export function flightRig(owl:boolean):Delta[]{
 const hinge=owl?.158:.106,height=owl?.052:-.012;
 const flight=(x:number,y:number,z:number)=>fade(Math.abs(x),hinge,hinge+.062)*
  fade(y,owl?-.094:-.224,owl?-.025:-.143)*(1-fade(z,owl?.064:.09,owl?.13:.15));
 return [
  (x,y,z)=>{
   const w=flight(x,y,z);
   return [-Math.sign(x)*(y-height)*w,(Math.abs(x)-hinge)*w,0];
  },
  (x,y,z)=>{
   const w=flight(x,y,z);
   return [(Math.sign(x)*hinge-x)*w,(height-y)*w,0];
  },
  (x,y,z)=>{
   const w=flight(x,y,z)*fade(Math.abs(x),.229,.444);
   return [0,-.061*w,-.127*w];
  },
  (x,y,z)=>{
   const head=fade(y,owl?-.03:0,.085)*fade(z,-.067,.079)*(1-flight(x,y,z));
   return [head*y*.25,-head*x*.25,0];
  },
  (x,y,z)=>{
   const tail=(1-fade(z,owl?-.31:-.205,-.116))*(1-fade(y,-.15,.016));
   return [tail*.057,tail*(z+.11)*.4,tail*x*.05];
  },
  (x,y)=>{
   const feet=(1-fade(y,-.349,-.241))*(1-fade(Math.abs(x),.124,.197));
   return [0,feet*.059,-.11*feet];
  }
 ];
}
export function birdPose(actor:PartyModel,t:number,pace:number,roll:number,calm:boolean){
 const cycle=t*(actor.role==='owl'?6.42:8.83);
 const q=actor.shape,rest=actor.role==='owl'?-.53:-.27;
 const flutter=calm?.22:1-.77*pace*fade(Math.sin(t*1.6),-.38,.46);
 const angle=rest+.68*Math.sin(cycle)*flutter;
 q[0]=Math.sin(angle);q[1]=1-Math.cos(angle);
 q[2]=(.5+.5*Math.cos(cycle))*flutter*.82;
 q[3]=calm?0:.45*Math.sin(t*1.76)+roll*.63;q[4]=calm?0:Math.sin(t*2.6);
 q[5]=.62+pace*.34;
}

const tau=Math.PI*2;
const ring=(angle:number,r:number,z=0):Point3=>[Math.sin(angle)*r,Math.cos(angle)*r,z];

// Enamel arch, scalloped gold rims and feathered outriggers. The opening
// stays clear to radius 3, matching the original flight collision volume.
export function skyArch(desert:boolean,index:number,low:boolean){
 const m=new StoryMesh(),hue=skyTint(desert)[index];
 const metal=desert?'#ae5626':'#274766',gold=desert?'#ffcd56':'#f1b859';
 const n=low?32:56;
 for(let i=0;i<n;i++){
  const a=i*tau/n,b=(i+1)*tau/n;
  m.beam(ring(a,3.36),ring(b,3.36),.258,i%2?metal:desert?'#ae402b':'#31607b',.42);
  for(const r of [3.09,3.62])m.beam(ring(a,r,.03),ring(b,r,.03),.074,gold);
  if(i%2===0)m.piece('gem',ring(a,3.36,.27),[.12,.195,.093],i%4?hue:'#ffec92',0,0,-a);
 }
 for(const s of [-1,1]){
  const count=desert?9:7;
  for(let f=0;f<count;f++){
   const k=f/(count-1),x=3.41+k*.15,y=.96-1.89*k,span=3.95-2.26*k;
   const lift=2.58-3.68*k;
   const angle=Math.atan2(lift,span)*s;
   const shade=desert?['#ea582f','#ff9e32','#ffc043']:['#208590','#43beb3','#8cdef2'];
   m.piece('gem',[s*(x+span*.49),y+lift*.5,-.05],[Math.hypot(span,lift)*.525,.405,.21],shade[(index+f)%3],0,0,angle);
   m.beam([s*x,y,.098],[s*(x+span*.95),y+lift*.95,.098],.044,gold);
   if(f%2===0)m.piece('gem',[s*(x+span),y+lift,.11],[.23,.09,.13],'#fff4bb',0,0,angle);
  }
  m.piece('gem',[s*3.59,.05,.22],[.47,1.48,.44],gold);
  m.piece('gem',[s*3.59,.05,.54],[.295,.72,.24],hue);
  for(let j=0;j<3;j++){
   const a=s*(1.97+j*.357),v=ring(a,3.62),l=.88+j*.29;
   m.beam(v,[v[0],v[1]-l,v[2]],.025,gold);
   m.piece('gem',[v[0],v[1]-l,0],[.128,.33,.13],hue);
  }
 }
 for(let i=-3;i<=3;i++){
  const a=i*.142,h=1.38-Math.abs(i)*.27;
  m.piece('gem',ring(a,3.41+h*.59),[.368,h,.205],i%2?hue:gold,0,0,-a);
 }
 m.piece('round',[0,3.8,.22],[.82,.82,.39],metal);
 m.piece('gem',[0,3.85,.56],[.51,.7,.27],hue);
 for(let i=0;i<=index;i++)m.piece('gem',[(i-index*.5)*.49,-3.39,.32],[.169,.325,.127],'#fff1c1');
 return m.finish();
}

// Each pair of floating islands shares a draw. Small towers, trees and
// tapered crystal roots sit off the approach line in the arch's local frame.
export function skyIsles(desert:boolean,i:number,low:boolean){
 const m=new StoryMesh(),accent=skyTint(desert)[i],ivory=desert?'#ffda87':'#ffefd1';
 const dark=desert?'#852e48':'#253c64',edge=desert?'#ea963e':'#64c9ad';
 for(const s of [-1,1]){
  const x=s*(11.7+i*.82),z=-4.5-2*s,y=-2.9+s*1.2;
  for(let j=0;j<9;j++){
   const a=j*tau/9,h=2.44+.83*Math.sin(a*4.4+i);
   const p:Point3=[x+Math.cos(a)*2.68,y-h*.51,z+Math.sin(a)*2.23];
   m.piece('stone',p,[1.82,h,1.69],j%2?dark:desert?'#ac5858':'#565390');
   m.piece('gem',[p[0],p[1]-h,p[2]],[.78,1.36+(j%3)*.52,.83],j%3?dark:accent);
  }
  m.piece('round',[x,y+.37,z],[4.58,1.2,3.68],edge);
  const tower=(u:number,v:number,h:number,w:number)=>{
   const base=y+1.07,top=base+h;
   m.piece('rod',[x+u,base+h*.48,z+v],[w,h,w],ivory);
   for(const [a,b] of [[base+.29,1.05],[top-.52,.88],[top-.17,1.06]])
    m.piece('rod',[x+u,a,z+v],[w*b,.27,w*b],'#e99b46');
   for(let j=0;j<7;j++){
    const a=tau*j/7;
    m.piece('cube',[x+u+Math.sin(a)*w*.816,top-1.38,z+v+Math.cos(a)*w*.816],[w*.31,1.08,.14],dark,0,a);
    m.piece('gem',[x+u+Math.sin(a)*w*.908,top-1.36,z+v+Math.cos(a)*w*.908],[.126,.364,.13],accent);
   }
   m.piece(desert?'round':'peak',[x+u,top+w*.88,z+v],[w*1.28,w*(desert?1.19:2.27),w*1.28],desert?'#0c94a7':'#5354ad');
   m.piece('peak',[x+u,top+w*2.3,z+v],[.31,1.14,.31],'#fba536');
   m.piece('gem',[x+u,top+w*2.3+.67,z+v],[.183,.325,.183],accent);
  };
  if(i===1||s===(i===2?1:-1)){
   tower(0,-.56,5.25+i*.62,1.39);
   tower(s*1.96,.21,3.33,.81);tower(-s*1.85,.86,2.52,.71);
  }else{
   m.piece('rod',[x,y+3,z],[.62,4.7,.62],'#754359');
   for(let k=0;k<8;k++){
    const a=k*2.399,dx=Math.sin(a)*2,dz=Math.cos(a)*1.83;
    const h=y+4.15+k*.37;
    m.beam([x,y+2.7,z],[x+dx,h,z+dz],.246,'#784560');
    m.piece('round',[x+dx,h,z+dz],[1.84,1.43,1.78],desert?(k%2?'#ff873e':'#ffbf5b'):(k%2?'#ee80a8':'#ffa6c7'));
    if(!low)for(let f=0;f<6;f++)m.leaf([x+dx,h-.48,z+dz],f*1.048,1.9,-1.34,.33,ivory);
   }
  }
  for(let k=0;k<(low?7:18);k++){
   const a=k*2.39,b=x+Math.sin(a)*3.1,c=z+Math.cos(a)*2.55;
   m.piece('gem',[b,y+1.24,c],[.32,.82+.37*Math.sin(k*41),.42],k%2?accent:'#fff189',0,a,.21);
  }
 }
 return m.finish();
}
