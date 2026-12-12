import {StoryMesh,type Point3} from './storybookMesh';
import {stalls} from './lanternFair';
import {koiColors} from './koiStory';
import {surfacePlane} from './walkSurface';
import {groundHeight} from './terrain';

const cream='#fff1bc',gold='#ffbd45',wood='#633124',dark='#302338',aqua='#217478';
const tau=2*Math.PI;
export function signArch(i:number,low:boolean){
 const m=new StoryMesh(),lit=new StoryMesh();
 const p=stalls[i],s=p.side,hue=koiColors[i];
 const level=groundHeight(p);
 const floor=(x:number,z:number)=>surfacePlane({inCave:false,desert:false},{x:p.x+x,z:p.z+z},low).y-level;
 // Carved posts set into the cart's rear supports. No obstruction on the approach.
 const at=(u:number,y:number,d=0):Point3=>[s*u,y,-.61+d];
 const cross=(u:number)=>3.66+.079*(u-.5)**2;
 for(const u of [-.97,2.77]){
  const h=floor(s*u,-.61);
  m.beam(at(u,h-.16),at(u,cross(u)+.24),.108,wood,.14);
  for(const y of [.23,.88,2.49,3.54,cross(u)])m.piece('cube',at(u,y),[.183,.12,.19],gold);
  m.piece('peak',at(u,cross(u)+.32),[.25,.4,.25],aqua);
  lit.piece('gem',at(u,cross(u)+.59),[.11,.16,.11],gold);
  const inward=u<0?1:-1;
  m.beam(at(u,2.7),at(u+inward*.74,3.67),.076,aqua);
  const potX=u+inward*.09;
  m.piece('rod',at(potX,h+.29,.04),[.434,.68,.414],p.cloth);
  m.piece('rod',at(potX,h+.56,.04),[.442,.12,.43],gold);
  for(let k=0;k<(low?6:14);k++){
   const a=k*2.39,b=at(potX+.26*Math.cos(a),h+.62,.04+.24*Math.sin(a));
   m.leaf(b,a,.34,-.16,.116,k%2?'#479562':'#a2c344',.19);
   const v=at(potX+.31*Math.cos(a),h+.73+.19*Math.sin(k*4),.088+.32*Math.sin(a));
   m.beam(b,v,.022,'#557640');
   m.piece('stone',v,[.126,.104,.123],k%2?cream:hue);
  }
  if(!low)for(let k=0;k<14;k++){
   const a=k*.71;
   m.leaf(at(u+.116*Math.cos(a),.83+.18*k,.11*Math.sin(a)),a,.318,-.21,.102,k%2?'#499765':'#8abb49');
  }
 }
 for(let j=0;j<10;j++){
  const u=-1.24+.434*j,v=u+.434;
  m.beam(at(u,cross(u)),at(v,cross(v)),.124,wood,.155);
  m.beam(at(u,cross(u)+.138),at(v,cross(v)+.138),.064,gold,.17);
  m.piece('cube',at(u+.217,cross(u+.217)+.274),[.454,.185,.845],j%2?p.cloth:aqua,-.175,0,s*(u-.5)*.156);
  if(j===0||j===9)continue;
  const h=cross(u)-.18,z=at(u,h,.04);
  const d=j<=2||j>=8;
  m.beam(at(u,cross(u)),z,.021,gold);
  if(d){
   lit.piece('round',at(u,h-.12,.04),[.148,.197,.15],j%2?cream:hue);
   m.piece('rod',at(u,h-.33,.04),[.085,.06,.085],wood);
   m.beam(at(u,h-.34,.04),at(u,h-.51,.04),.024,gold);
  }else{
   m.piece('cube',at(u,h-.12,.02),[.384,.39,.066],p.cloth);
   m.piece('cube',at(u,h-.29,.02),[.272,.272,.059],p.cloth,0,0,.785);
   lit.piece('gem',at(u,h-.23,.078),[.065,.104,.039],gold);
  }
 }
 // A copper fish weather vane with a pearl eye.
 const x=.86,y=4.26;
 m.beam(at(x,3.84),at(x,y),.049,wood);
 m.piece('round',at(x,y),[.619,.3,.164],hue);
 for(const d of [-1,1])m.piece('stone',at(x+.64,y+d*.156),[.276,.136,.096],gold,0,0,s*d*.69);
 lit.piece('round',at(x-.3,y+.044,.134),[.104,.104,.054],cream);
 m.piece('stone',at(x-.31,y+.043,.185),[.061,.064,.03],dark);
 for(let j=0;j<3;j++)m.piece('gem',at(x+j*.134,y,.163),[.056,.116,.032],cream);
 // A circular woven mat anchors the greeting on uneven ground.
 const center=floor(0,.27);
 const slope=surfacePlane({inCave:false,desert:false},p,low);
 for(let k=0;k<18;k++){
  const pt=(a:number,r:number):Point3=>{
   const dx=Math.cos(a)*r,dz=Math.sin(a)*r*.77;
   return [dx,center+dx*slope.dx+dz*slope.dz+.039,.27+dz];
  };
  const a=k*tau/18,b=(k+1)*tau/18;
  m.beam(pt(a,1.08),pt(b,1.08),.049,k%2?gold:cream);
  if(!low)m.beam(pt(a,.974),pt(b,.974),.056,p.cloth);
 }
 return [m.finish(),lit.finish()] as const;
}

// A small object held in the local coordinates of the free hand.
export function offering(i:number){
 const m=new StoryMesh();
 if(i===0){
  m.piece('round',[0,0,0],[.181,.144,.34],'#c66424');
  for(let k=-1;k<=1;k++)m.piece('stone',[0,.119,.146*k],[.119,.043,.039],cream,0,.37);
 }else if(i===1){
  m.piece('rod',[0,.07,0],[.184,.312,.18],aqua);
  m.piece('round',[0,.077,0],[.163,.126,.184],'#85ebff');
  for(const h of [-.09,.24])m.piece('rod',[0,h,0],[.18,.076,.181],gold);
 }else if(i===2){
  m.beam([0,0,0],[0,.36,0],.024,'#609645');
  for(let k=0;k<7;k++)m.piece('stone',[.13*Math.cos(k*tau/7),.36+.13*Math.sin(k*tau/7),.04],[.088,.107,.079],'#ff6890');
  m.piece('round',[0,.36,.076],[.113,.113,.088],gold);
 }else{
  m.piece('rod',[0,.062,0],[.14,.28,.14],'#f94291');
  for(const h of [-.085,.208])m.piece('rod',[0,h,0],[.18,.061,.18],cream);
 }
 return m.finish();
}
