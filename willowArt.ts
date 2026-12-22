import {StoryMesh,type Point3} from './storybookMesh';
import {basins} from './riverbank';
import {random} from './map';
import {surfacePlane} from './walkSurface';
import {featherAt} from './featherTrail';

const tau=2*Math.PI;
const wood='#503238',bark='#805134',honey='#eeb843',sides=[-1,1];
const greens=['#154749','#21644d','#368459','#61994d','#96b954','#bfcc59'];
const flowers=['#f5a2c6','#ffe2d4','#c2acff','#ffbf53'];
const floor=(x:number,z:number)=>surfacePlane({desert:false,inCave:false},{x,z},false).y;
function lily(m:StoryMesh,p:Point3,s:number,tint:string){
 const [x,y,z]=p;
 for(let j=0;j<12;j++){
  const a=j*2.4,r=j>6?.73:1;
  m.leaf(p,a,s*r,s*(1.17-r*.72),s*.21,tint,s*.065);
 }
 m.piece('stone',[x,y+s*.29,z],[s*.23,s*.28,s*.23],'#ffc153');
}

function tuft(m:StoryMesh,x:number,z:number,s:number,r:()=>number,low:boolean){
 const y=floor(x,z);
 for(let i=0;i<(low?7:13);i++){
  const a=i*2.4,reach=(.46+r()*.59)*s;
  m.leaf([x,y-.08,z],a,reach,r()*.63*s,.12*s,greens[1+i%4],s*.34);
 }
 if(r()<.48){
  const h=y+s*.72;
  m.beam([x,y,z],[x+.11,h,z],.024,'#3f7431');
  lily(m,[x+.11,h,z],s*.27,flowers[Math.floor(r()*4)]);
 }
}

// Willow fronds are in a separate batch. Only the free ends bend in wind.
function willow(m:StoryMesh,fronds:StoryMesh,lamp:StoryMesh,x:number,z:number,d:number,s:number,seed:number,low:boolean){
 const r=random(seed),y=floor(x,z);
 const at=(u:number,h:number,w:number):Point3=>[x+u*s*d,y+h*s,z+w*s];
 const trunk=[at(0,-.55,0),at(-.28,1.45,.08),at(.16,3.54,.07),at(1.24,5.27,-.11)];
 for(let j=0;j<3;j++){
  m.beam(trunk[j],trunk[j+1],s*(.78-j*.126),j===1?bark:wood);
  const a=trunk[j+1];
  m.piece('round',a,[.57*s,.75*s,.61*s],bark);
 }
 for(let j=0;j<6;j++){
  const a=tau*j/6,u=Math.cos(a),v=Math.sin(a);
  m.beam(at(-.14,1.3,0),at(1.33*u,.24,1.33*v),s*.32,bark);
  m.beam(at(1.33*u,.24,1.33*v),at(2.24*u,-.15,2.24*v),s*.21,wood);
  m.piece('round',at(1.17*u,.24,1.12*v),[s*.6,s*.26,s*.69],greens[j%3+1]);
 }
 for(let k=0;k<6;k++){
  const a=k*tau/6,du=Math.cos(a),dv=Math.sin(a),lift=r()*1.34;
  const fork=at(1+du*1.35,5.5+lift,.26+dv*1.57);
  const top=at(1.26+du*3.12,5.85+lift,.28+dv*2.84);
  m.beam(trunk[2],fork,.29*s,bark);m.beam(fork,top,.17*s,bark);
  for(let i=0;i<6;i++){
   const h=i*.29;
   const pos=at(1.12+du*(3.25-i*.42)+r()-.53,6.17+h+lift,.25+dv*(3.42-i*.4)+r()-.5);
   m.piece('stone',pos,[s*1.78,s*(1+r()*.45),s*1.47],greens[Math.min(5,i+1)],r()*.32,a);
  }
  for(let j=0;j<(low?4:8);j++){
   const a1=a+(j/(low?4:8)-.5)*.96,u=Math.cos(a1),v=Math.sin(a1);
   const length=1.41+r()*2.58,reach=3.48+r()*.65;
   const strand=(t:number)=>at(1.19+u*(reach+t*.47)+.13*Math.sin(t*5),6.02+lift-length*t,.2+v*(reach+t*.48));
   const knots=low?5:10;
   for(let i=0;i<knots;i++){
    const t=i/knots,p=strand(t),q=strand(t+1/knots);
    fronds.beam(p,q,.019*s,'#638240');
    for(const dir of sides){
     const tint=(j%3===0?['#de763e','#ffad4b','#ffde75']:['#3c864f','#73b443','#bbd75b'])[Math.min(2,Math.floor(t*3))];
     fronds.leaf(p,a1+dir*1.18,.19*s,-s*(.224+length/knots*.64),.077*s,tint,.046);
    }
   }
   if(j===1||j===3){
    const p=strand(1);
    lamp.piece('gem',p,[.072*s,.151*s,.072*s],j===3?'#ffc751':'#9bfad6');
   }
  }
 }
}

export function riparianArt(index:number,low:boolean){
 const m=new StoryMesh(),fronds=new StoryMesh(),lamp=new StoryMesh(),r=random(8191+index);
 if(index<basins.length){
  const b=basins[index],small=b.width<6;
  for(const d of sides){
   const x=b.x+d*(small?5.83:b.width*.5+4.85),z=b.z+(small?3.53:d<0?6.6:12.1);
   willow(m,fronds,lamp,x,z,-d,small?.82:d<0?1.32:1.04,737+index*2+d,low);
   for(let j=0;j<(small?9:13);j++){
    const px=x+d*(r()-.5)*2.34,pz=z+(r()-.33)*7;
    tuft(m,px,pz,.52+r()*.64,r,low);
   }
   const count=small?6:14;
   for(let k=0;k<count;k++){
    const along=small?.14+.48*r():.35+.53*r();
    const cx=b.x+d*(small?(d===1?1.16:3.1):b.width*.5+1.04);
    const px=cx+(r()-.5)*(small?.56:2.7),pz=b.z+along*b.length;
    const s=(small?.159:.29)+r()*(small?.16:.33);
    if(floor(px,pz)>b.y+.03)continue;
    m.piece('rod',[px,b.y+.024,pz],[s,.034,s*.94],greens[k%2+2],0,r()*4);
    if(k%2===0)lily(m,[px,b.y+.056,pz],s*.81,k%4?'#ffe6c3':'#ff9fc6');
   }
  }
  if(small){
   // A curve of mossy stones and bluebells softens the square end of the pool.
   for(let j=0;j<20;j++){
    const x=19.26+j*.108,z=-39.97-.175*Math.sin(j*.47);
    const size=.139+.176*r();
    m.piece('stone',[x,.052,z],[size,size*.61,size*1.31],j%3?'#5c7975':'#829c5d');
    if(j%3===0)tuft(m,x,z+.25,.32+r()*.26,r,low);
   }
   for(let j=0;j<12;j++)tuft(m,18.48+r()*.76,-40.65-j*.37,.91,r,low);
   for(let j=0;j<10;j++)tuft(m,24.97+r()*.61,-42.5-j*.35,.7,r,low);
  }
 }else{
  const path=index===basins.length;
  // The entrance and duckling path each have a pair of tall boughs.
  for(const d of sides){
   willow(m,fronds,lamp,path?21.4+d*5.25:9.55*d,path?-24.5+d*3.2:-1.6+d*2.3,-d,path?1.03:1.18,4553+index*10+d,low);
   if(!path)continue;
   for(let i=0;i<32;i++){
    const u=i*.74,p=featherAt(u),x=p.x+d*(3.32+r()*1.32),z=p.z;
    tuft(m,x,z,.49+r()*.67,r,low);
    if(i%4===0){
     const y=floor(x,z);
     m.piece('round',[x,y+.05,z],[.571,.415,.73],'#518064');
     for(let j=0;j<3;j++){
      const s=.62+r()*.54,px=x+Math.sin(j*2.4)*.5,pz=z+Math.cos(j*2.4)*.5;
      m.piece('rod',[px,y+.249*s,pz],[.11*s,.498*s,.11*s],'#ffdaaa');
      m.piece('round',[px,y+.52*s,pz],[.28*s,.218*s,.28*s],'#d85442');
      lamp.piece('stone',[px,y+.706*s,pz],[.072,.053,.058],'#ffe8a6');
     }
    }
   }
  }
  if(path)for(let j=0;j<30;j++){
   const p=featherAt(j*.795),x=p.x+(r()-.5)*1.46;
   m.piece('rod',[x,floor(x,p.z)+.007,p.z],[.45+r()*.38,.069,.51],j%2?'#c3ab73':'#d0bc81',0,r());
  }
 }
 return [m.finish(),fronds.finish(),lamp.finish()] as const;
}

export function ivyDoor(side:number){
 const m=new StoryMesh(),r=random(752+side);
 for(let col=0;col<6;col++){
  // The ivy opens around the waterfall instead of hiding the entire curtain.
  const axis=side*(.21+col*.331),length=.58+col*.43+r()*.53;
  for(let k=0;k<12;k++){
   const y=3.3-k/12*length+r()*.109,z=.19*Math.sin(k*.65+col)+r()*.087;
   const x=axis+side*(.41*k/12+.086*Math.sin(col*.78+k*1.12));
   m.piece('round',[x,y,z],[.264,.311,.183],greens[(k+col)%3+1]);
   for(const d of sides)m.leaf([x,y+.08,z+.13],(d===1?.83:2.04)+(r()-.5)*.81,.27+r()*.23,-.25-r()*.27,.133,greens[1+Math.floor(r()*5)],.062);
   if((col*19+k)%5===0){
    for(let i=0;i<6;i++){
     const a=i*tau/6;
     m.piece('stone',[x+.109*Math.cos(a),y+.104*Math.sin(a),z+.24],[.084,.082,.054],col%2?'#f7acdc':'#ffe6a3');
    }
    m.piece('gem',[x,y,z+.304],[.074,.089,.056],honey);
   }
  }
 }
 return m.finish();
}
