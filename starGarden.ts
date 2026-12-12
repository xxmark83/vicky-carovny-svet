import {StoryMesh,type Point3} from './storybookMesh';
import {jewels} from './dragon';

const tau=Math.PI*2;
const brass='#eaa64e',pale='#fff2af',teal='#12636c',navy='#223751';
function star(m:StoryMesh,c:Point3,s:number,tint:string){
 const [x,y,z]=c;
 for(let k=0;k<4;k++){
  const a=k*tau/4;
  m.piece('gem',[x+Math.sin(a)*s*.39,y+Math.cos(a)*s*.39,z],[s*.23,s*.62,s*.155],tint,0,0,-a);
 }
 m.piece('gem',[x,y,z+.03*s],[s*.32,s*.32,s*.24],pale);
}
function hoop(m:StoryMesh,x:number,y:number,z:number,r:number,n:number,tint:string,w:number,vertical=false){
 const v=(i:number):Point3=>[x+Math.sin(tau*i/n)*r,y+(vertical?Math.cos(tau*i/n)*r:0),z+(vertical?0:Math.cos(tau*i/n)*r)];
 for(let i=0;i<n;i++)m.beam(v(i),v(i+1),w,tint,w);
}

export function marker(symbol:number){
 const m=new StoryMesh();
 if(symbol===0){
  // A crescent with two fine tips.
  for(let i=0;i<13;i++){
   const a=i/12*4.64-.79;
   m.piece('round',[-.27*Math.sin(a),.345*Math.cos(a),0],[.047+.113*Math.sin(i/12*Math.PI),.103,.078],i%3?'#aeffff':'#66dbff');
  }
  star(m,[.138,.19,.031],.133,pale);
 }else if(symbol===1){
  for(let i=0;i<10;i++){
   const a=tau*i/10;
   m.piece('gem',[Math.sin(a)*.344,Math.cos(a)*.344,0],[.063,.128,.05],pale,0,0,-a);
  }
  m.piece('round',[0,0,0],[.24,.24,.135],'#ffb82e');
 }else if(symbol===2)star(m,[0,0,0],.49,'#ff95ca');
 else{
  // Wolf paw
  m.piece('round',[0,-.116,0],[.215,.184,.078],pale);
  for(let i=0;i<4;i++)m.piece('round',[(i-1.5)*.148,.22-.118*Math.abs(i-1.5),0],[.072,.098,.047],'#9cffff');
 }
 return m.finish();
}
export function moonPad(symbol:number){
 const m=new StoryMesh(),accent=symbol<3?jewels[symbol]:pale;
 m.piece('rod',[0,0,0],[1.05,.128,1.05],navy);
 hoop(m,0,.076,0,.91,18,brass,.086);
 hoop(m,0,.086,0,.71,18,accent,.043);
 for(let i=0;i<12;i++){
  const a=i*tau/12;
  m.piece('gem',[Math.sin(a)*.81,.12,Math.cos(a)*.81],[.062,.07,.111],i%2?pale:accent,0,a);
 }
 return m.finish();
}
export function springGarden(desert:boolean,low:boolean){
 const m=new StoryMesh();
 const roof=desert?'#098e9b':'#6152ad',stucco=desert?'#efae62':'#edd8aa',accent=desert?'#ff8b38':'#a068d9';
 const n=low?14:22;
 // The water lily in the centre and the enamel dial above it.
 m.piece('rod',[0,.18,0],[1.33,.45,1.33],teal);
 hoop(m,0,.49,0,1.09,n,brass,.154);
 m.piece('rod',[0,.433,0],[1.04,.061,1.04],'#2abbc2');
 for(let i=0;i<12;i++){
  const a=i*tau/12;
  m.leaf([0,.398,0],a,1.37,.35,.32,i%3?accent:pale,.197);
  m.leaf([0,.41,0],a+.23,.83,.57,.225,'#e7ffdb');
 }
 hoop(m,0,2.34,-1.69,1.97,n,brass,.149,true);
 hoop(m,0,2.34,-1.69,1.79,n,teal,.077,true);
 for(let i=0;i<16;i++){
  const a=i*tau/16;
  m.piece('gem',[Math.sin(a)*1.955,2.34+Math.cos(a)*1.955,-1.59],[.108,.202,.101],i%2?'#72eeeb':pale,0,0,-a);
 }
 star(m,[0,4.52,-1.56],.68,pale);
 // Twin observatories with shutters and projecting balconies. The
 // geometry is behind the play area and shares a single vertex buffer.
 for(const s of [-1,1]){
  const x=s*3.65,z=-2.84,h=s<0?4.25:5.21;
  m.piece('rod',[x,h/2-.3,z],[1.32,h+1.2,1.32],stucco);
  for(const a of [.51,h-2.22,h-.13,h+.18])
   m.piece('rod',[x,a,z],[1.36,.16,1.36],a===h-.13?teal:brass);
  for(let i=0;i<7;i++){
   const a=i*tau/7,dx=Math.sin(a),dz=Math.cos(a);
   m.piece('cube',[x+dx*.994,h-1.12,z+dz*.994],[.572,1.36,.22],navy,0,a);
   for(const j of [-1,1])m.piece('cube',[x+dx*1.126+j*.116*dz,h-1.12,z+dz*1.126-j*.116*dx],[.17,.98,.09],'#ffd789',0,a);
   m.piece('gem',[x+dx*1.145,h-.583,z+dz*1.145],[.263,.29,.098],pale,0,a);
  }
  m.piece('rod',[x,h+.33,z],[1.67,.31,1.67],teal);
  if(desert){
   m.piece('round',[x,h+1.01,z],[1.62,1.37,1.62],roof);
   m.piece('peak',[x,h+2.32,z],[.576,1.42,.576],brass);
  }else{
   for(let j=0;j<3;j++)m.piece('peak',[x,h+1.39+j*.82,z],[1.97-j*.57,2.21-j*.33,1.97-j*.57],j===1?'#8a6ac5':roof);
  }
  star(m,[x,h+(desert?3.12:3.98),z],.444,brass);
  const c=s*1.89;
  m.piece('rod',[c,.84,-1.78],[.4,2.21,.4],teal);
  m.piece('gem',[c,2.08,-1.78],[.41,.63,.41],pale);
  for(let i=0;i<(low?6:14);i++){
   const a=i*2.39,b=s*(3.52+Math.sin(a)*1.42),v=z+Math.cos(a)*1.37;
   for(let j=0;j<(low?3:6);j++)m.leaf([b,.09,v],a+j*1.8,.72,.44,.187,j%2?teal:'#55b969',.46);
   m.piece('stone',[b,.64,v],[.212,.246,.197],i%3?accent:pale);
  }
 }
 return m.finish();
}
export function constellation(){
 const m=new StoryMesh();
 // Head, two horns, arched wing, belly and a curled tail.
 const points:Point3[]=[[-3,1,0],[-2.2,1.18,0],[-2.03,1.94,0],[-1.42,1.14,0],[-1.29,.34,0],
  [-.52,1.28,0],[1.15,2.18,0],[.63,1.05,0],[1.85,1.09,0],[.74,-.08,0],[2.25,-.28,0],[3.17,.27,0],[3.08,.97,0],[2.57,.79,0],
  [-.24,-.69,0],[-1.75,-.126,0],[-2.51,.49,0]];
 for(const [i,p] of points.entries()){
  star(m,p,i%3?.132:.221,i%3?pale:'#80ffff');
  m.beam(p,points[(i+1)%points.length],.018,'#93faff');
 }
 for(const [a,b] of [[4,9],[5,7],[9,14],[1,3]])m.beam(points[a],points[b],.014,'#98fff2');
 return m.finish();
}
