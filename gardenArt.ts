import {StoryMesh,type Point3} from './storybookMesh';
import {petals} from './lilies';
import {random} from './map';

const tau=Math.PI*2;
function blossom(m:StoryMesh,p:Point3,s:number,tint:string,layers=2){
 for(let layer=0;layer<layers;layer++){
  const n=layer===0?10:7;
  for(let i=0;i<n;i++)m.leaf(p,i*tau/n+layer*.23,(1-layer*.35)*s,(.31+layer*.41)*s,.248*s,layer?tint:i%2?tint:'#fff1d2',.09*s);
 }
 m.piece('stone',[p[0],p[1]+s*.28,p[2]],[s*.28,s*.21,s*.28],'#ffb32f');
}
export function lilyPad(note:number){
 const m=new StoryMesh();
 for(let i=0;i<11;i++)m.leaf([0,0,0],i*tau/12+.2,.67,.035,.2,i%2?'#2cb491':'#207d6c',.042);
 blossom(m,[0,.085,0],.54,petals[note]);
 const gold='#ffe291',edge='#fffbd2',pink='#ee4671';
 // A heart, a raindrop and a sun. Same silhouettes as the instrument.
 if(note===0){
  for(const s of [-1,1])m.piece('round',[s*.107,.868,0],[.151,.155,.091],pink);
  m.piece('cube',[0,.773,0],[.305,.305,.123],pink,0,0,Math.PI/4);
 }else if(note===1){
  m.piece('round',[0,.75,0],[.196,.198,.14],'#22d8fa');
  m.piece('peak',[0,.939,0],[.173,.35,.119],'#26e1fc');
 }else{
  m.piece('round',[0,.852,0],[.18,.18,.12],'#ffb327');
  for(let i=0;i<8;i++){
   const a=tau*i/8;
   m.piece('gem',[.257*Math.cos(a),.852+.257*Math.sin(a),0],[.084,.038,.045],gold,0,0,a);
  }
 }
 m.piece('gem',[-.072,.876,.125],[.034,.051,.035],edge);
 return m.finish();
}

export function songGarden(desert:boolean,low:boolean){
 const m=new StoryMesh(),r=random(9137);
 const wood=desert?'#218597':'#36566e',light=desert?'#ffcd61':'#9dfff3';
 // Curved petals open towards the player. Keep the path into the cave clear.
 for(let i=0;i<27;i++){
  const a=(i/26)*Math.PI*1.36-.18*Math.PI;
  const x=Math.cos(a)*2.19,z=-1.05-Math.sin(a)*1.84;
  m.piece('round',[x,-.056,z],[.34,.16+r()*.16,.42],i%2?'#537881':'#365663',0,a);
  for(let k=0;k<(low?4:9);k++)m.leaf([x,.07,z],a+k*2.39,.26+r()*.43,.21+r()*.51,.091,k%3?'#479a62':'#9cc64e',.17);
  if(i%2===0)blossom(m,[x,.42,z],.21+r()*.18,petals[i%3]);
 }
 for(const s of [-1,1]){
  let last:Point3=[s*1.84,0,-1.98];
  for(let k=0;k<=19;k++){
   const a=k*Math.PI/38;
   const node:Point3=[s*1.84*Math.cos(a),.66+2.35*Math.sin(a),-1.98-.2*Math.sin(a)];
   m.beam(last,node,.108,k%3===0?'#ecae47':wood);
   m.piece('gem',node,[.113,.13,.116],k%3?'#7fc685':light);
   for(let j=0;j<(low?1:4);j++)m.leaf(node,k*1.54+j*2.43,.2+r()*.27,.24*r()-.1,.106,j%2?'#88c054':'#36a885',.09);
   if(k%3===0)blossom(m,node,.208,petals[(k/3+(s>0?1:0))%3]);
   if(k%4===2){
    const drop:Point3=[node[0],node[1]-.25-r()*.45,node[2]];
    m.beam(node,drop,.014,'#ffe692');
    m.piece('gem',drop,[.078,.164,.078],light);
   }
   last=node;
  }
 }
 for(let i=0;i<12;i++){
  const a=i*tau/12;
  m.piece('gem',[.39*Math.cos(a),2.18+.39*Math.sin(a),-2.06],[i%2?.13:.25,.064,.071],'#ffb336',0,0,a);
 }
 m.piece('gem',[0,2.18,-2.06],[.24,.35,.24],light);
 return m.finish();
}

export function ribbonJewel(desert:boolean,count:number){
 const m=new StoryMesh();
 m.piece('rod',[0,-.013,0],[.038,.106,.034],'#f6bb5d');
 for(let i=0;i<(desert?count*4:8);i++){
  const a=i*tau/(desert?12:8);
  m.piece('gem',[Math.cos(a)*.091,-.151+Math.sin(a)*.091,0],[.053,.026,.031],desert?'#ffbf35':petals[i%3],0,0,a);
 }
 m.piece('round',[0,-.151,0],[.083,.092,.057],'#f29a32');
 m.piece('gem',[0,-.151,.034],[.066,.084,.057],desert?'#ffe780':'#80fff9');
 return m.finish();
}

export function oasisBlossoms(index:number){
 const m=new StoryMesh();
 for(let i=0;i<18;i++){
  const a=i*2.4,x=Math.sin(a)*5.8,z=Math.cos(a)*5.8,h=.38+.25*Math.sin(a*7)**2;
  m.beam([x,0,z],[x,h,z],.028,'#509761');
  for(let k=0;k<8;k++)m.leaf([x,0,z],k*2.4,.4,.18+.21*Math.cos(k)**2,.09,k%2?'#58a559':'#89bf47',.08);
  blossom(m,[x,h,z],.31,i%2?petals[index]:'#fff9cc');
 }
 return m.finish();
}
