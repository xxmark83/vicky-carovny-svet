import {StoryMesh,type Point3} from './storybookMesh';
import {stalls} from './lanternFair';
import {groundHeight} from './terrain';
import {FOREST_COTTAGES} from './forestPlaces';
import {cottageBase} from './valleyCraft';
import {surfacePlane} from './walkSurface';

const wood='#643425',oak='#b65832',gold='#ffbb43',cream='#fff0c8',ink='#301e2b';
const fur=['#f5cb91','#99604b','#d76527','#e96131'];
const sides=[-1,1];
const tau=2*Math.PI;
function rosette(m:StoryMesh,p:Point3,s:number,color:string){
 const [x,y,z]=p;
 for(let j=0;j<6;j++){
  const a=tau*j/6;
  m.piece('stone',[x+Math.sin(a)*s,y+Math.cos(a)*s,z],[s*.73,s*.91,s*.53],color,0,0,-a);
 }
 m.piece('round',[x,y,z+s*.32],[s*.88,s*.88,s*.68],gold);
}

// One master per articulated part. Local pivots are at neck, shoulders and hips.
export function villager(i:number){
 const {cloth,color}=stalls[i],coat=fur[i];
 const face=new StoryMesh(),eyes=new StoryMesh(),body=new StoryMesh(),foot=new StoryMesh(),arm=new StoryMesh();
 face.piece('round',[0,.015,0],[.57,.517,.496],coat);
 face.piece('round',[0,-.12,.054],[.609,.39,.455],coat);
 face.piece('round',[0,-.19,.25],[.458,.259,.26],cream);
 for(const d of sides){
  const long=i===0,point=i===3;
  const h=long?.445:point?.295:.207, x=d*(long?.275:.403);
  face.piece(point?'peak':'round',[x,point?.44:long?.58:.315,-.04],[.176,point?.55:h,.13],coat,0,0,-.27*d);
  face.piece(point?'peak':'round',[x,point?.45:long?.594:.33,.021],[.108,point?.29:h*.78,.089],long?'#f18a86':'#7a3335',0,0,-.27*d);
  face.piece('round',[d*.122,-.157,.414],[.178,.128,.139],cream);
  face.piece('stone',[d*.365,-.105,.383],[.1,.051,.035],'#fc8877',0,d*.56,-d*.145);
  eyes.piece('round',[d*.222,0,.448],[.08,.109,.063],ink,0,d*.37);
  eyes.piece('stone',[d*.222-.012,.036,.509],[.031,.033,.019],'#ffffff');
  face.piece('stone',[d*.222,.212,.375],[.069,.021,.029],wood,0,.36*d,-d*.27);
  face.beam([0,-.268,.513],[.104*d,-.225,.551],.017,ink);
  if(i===1)for(let k=0;k<2;k++)face.beam([d*.21,-.14-k*.043,.472],[d*.63,-.09-k*.121,.447],.011,cream);
 }
 face.piece('round',[0,-.092,.534],[.088,.062,.059],i===0?'#ab5254':ink);
 if(i===0){
  face.piece('rod',[0,.443,.131],[.344,.161,.31],cream);
  for(let j=-1;j<2;j++)face.piece('round',[.179*j,.575-.03*j*j,.124],[.201,.196,.231],'#fff9e7');
 }else if(i===1||i===2){
  face.piece('rod',[0,.386,0],[i===1?.49:.704,.083,.56],i===1?'#304472':gold);
  face.piece('round',[0,.472,-.016],[.422,.237,.381],i===1?'#e7fcff':'#f8bc5c');
  face.piece('rod',[0,.46,0],[.432,.084,.392],cloth);
  if(i===2)rosette(face,[.263,.491,.319],.102,'#ff7388');
 }else{
  for(const d of sides)face.piece('round',[.268+d*.129,.325,.28],[.168,.104,.079],cloth,0,0,d*.31);
  rosette(face,[.268,.337,.363],.078,color);
 }
 body.piece('round',[0,.59,0],[.417,.45,.316],cloth);
 body.piece('rod',[0,.47,0],[.434,.37,.352],cloth);
 body.piece('rod',[0,.32,0],[.437,.072,.355],color);
 body.piece('round',[0,.532,.245],[.251,.256,.113],i===0?cream:color);
 body.piece('rod',[0,.883,0],[.399,.123,.312],gold);
 body.piece('gem',[.005,.811,.325],[.112,.144,.082],color);
 for(const y of [.5,.645])body.piece('stone',[0,y,.362],[.044,.048,.03],gold);
 body.piece('round',[0,.447,-.343],[.218,.203,.22],i===0?cream:coat);
 if(i>0){
  body.piece('round',[.309,.53,-.497],[.49,.215,.246],coat,0,.31,.423);
  body.piece('round',[.63,.8,-.522],[.234,.312,.219],i===3?cream:coat,0,0,.25);
 }
 arm.piece('round',[0,-.143,0],[.144,.219,.153],cloth);
 arm.piece('rod',[0,-.258,0],[.145,.077,.14],color);
 arm.piece('round',[0,-.39,.015],[.12,.155,.129],cream);
 foot.piece('round',[0,-.07,0],[.138,.19,.132],coat);
 foot.piece('round',[0,-.194,.058],[.16,.116,.22],wood);
 return {face:face.finish(),body:body.finish(),eyes:eyes.finish(),arm:arm.finish(),foot:foot.finish()};
}

// Park the barrow beside the seller. Follow the actual terrain under the
// wheels and brass poles instead of extending the house's raised foundation.
export function barrow(i:number,low:boolean){
 const m=new StoryMesh(),paper=new StoryMesh(),lamps:Point3[]=[];
 const p=stalls[i],{color,cloth,side}=p,x=1.58*side,base=groundHeight(p);
 const floor=(x:number,z:number)=>surfacePlane({inCave:false,desert:false},{x:p.x+x,z:p.z+z},low).y-base;
 const y=floor(x,0)+.98;
 const box=(p:Point3,s:Point3,c:string)=>m.piece('cube',p,s,c);
 for(const d of sides){
  const u=x+d*.69;
  box([u,y-.34,0],[.17,.57,1.04],wood);
  const a=floor(u,.53)+.382;
  m.piece('rod',[u,a,.532],[.402,.14,.402],wood,Math.PI/2);
  m.piece('rod',[u,a,.603],[.319,.093,.319],oak,Math.PI/2);
  for(let j=0;j<6;j++)m.beam([u,a,.653],[u+.29*Math.sin(j*tau/6),a+.29*Math.cos(j*tau/6),.653],.024,gold);
  m.piece('stone',[u,a,.675],[.103,.103,.071],gold);
  m.beam([u,a,0],[u,y,-.06],.069,wood);
  m.beam([u,y-.25,-.28],[u,y+1.66,-.28],.059,wood);
 }
 box([x,y-.207,0],[1.84,.388,.965],oak);
 box([x,y-.215,.49],[1.84,.31,.062],cloth);
 for(const h of [y-.381,y])box([x,h,0],[1.93,.085,1.1],gold);
 for(let j=-3;j<=3;j++){
  const u=x+.302*j,c=j%2?cream:cloth;
  m.piece('cube',[u,y+1.667,.025],[.307,.087,1.51],c,.23);
  box([u,y+1.43,.753],[.307,.189,.072],c);
  m.piece('round',[u,y+1.337,.753],[.166,.155,.053],c);
  m.piece('gem',[x+.228*j,y-.207,.548],[.068,.099,.034],j%2?cream:gold);
 }
 for(let j=0;j<(low?3:6);j++){
  const u=x+(j%3-1)*.52,v=Math.floor(j/3),z=v?.22:-.181,h=y+(v?.16:.278);
  if(i===0){
   m.piece('round',[u,h,z],[.242,.171,.414],v?'#e78429':'#c56320',-.55,.16);
   for(let k=-1;k<=1;k++)m.piece('stone',[u,h+.13+k*.074,z+k*.121],[.134,.05,.058],'#ffe098',-.46,.36);
  }else if(i===1){
   m.piece('round',[u,h,z],[.145,.314,.11],v?'#67bccc':'#5685bb',.29,0,-.499);
   m.piece('gem',[u-.147,h-.19,z-.05],[.16,.14,.04],gold);
   m.piece('stone',[u+.07,h+.141,z+.106],[.037,.041,.018],ink);
  }else if(i===2){
   m.piece('rod',[u,h,z],[.186,.242,.18],oak);
   m.beam([u,h,z],[u,h+.33,z],.029,'#296536');
   rosette(m,[u,h+.371,z],.11,j%2?'#ff8baf':'#fff6b8');
  }else{
   m.piece('rod',[u,h,z],[.213,.31,.213],[color,cloth,'#42b7a5'][j%3]);
   for(const d of sides)m.piece('rod',[u,h+d*.164,z],[.211,.056,.211],gold);
  }
 }
 // The sloping valley exposes tall stone plinths. Grow climbing roses
 // from the foot of the wall, keeping all branches behind the walkable strip.
 const house=FOREST_COTTAGES[i],top=cottageBase(house)-base,center=-side*4.68;
 for(const d of sides){
  const u=center+2.95*d,bottom=floor(u,-2.16);
  if(top-bottom<.72)continue;
  const steps=Math.ceil((top-bottom)*(low?2:4));
  for(let j=0;j<=steps;j++){
   const k=j/steps,v=bottom+(top-bottom)*k;
   const a=u+Math.sin(k*7.9)*.177;
   m.piece('round',[a,v,-2.295],[.39,.334,.27],j%2?'#357655':'#78a845');
   m.piece('stone',[a-.43*d,v,-2.318],[.36,.254,.268],j%2?'#5e9437':'#448146');
   if(j%3===0)rosette(m,[a-.29*d,v+.053,-2.071],.122,j%2?color:'#ffa9ae');
  }
  if(d===side)for(const z of [-1.76,-1.34,-.99]){
   const u=side*1.07,h=floor(u,z);
   m.piece('round',[u,h+.13,z],[.47,.34,.338],'#3c864f');
   rosette(m,[u-.19*side,h+.34,z+.23],.126,color);
  }
 }
 // A dipped strand of origami pennants above the street, between two uprights.
 const across=(u:number):Point3=>{
  const a=side*(7.51-14.9*u)-4.68*side;
  return [a,5.08+.48*Math.cos(tau*u)+Math.max(0,floor(a,-.78)),-.78+.42*Math.sin(Math.PI*u)];
 };
 for(const v of [0,1]){
  const [a,b,z]=across(v);
  m.beam([a,floor(a,z)-.35,z],[a,b+.17,z],.084,wood);
  m.piece('peak',[a,b+.34,z],[.217,.492,.217],gold);
  for(const h of [b-.35,b+.11])m.piece('rod',[a,h,z],[.137,.128,.137],gold);
 }
 for(let j=0;j<24;j++){
  const a=across(j/24),b=across((j+1)/24);
  m.beam(a,b,.025,wood);
  const [u,h,z]=across((j+.5)/24);
  if(j%4!==1){
   m.piece('peak',[u,h-.25,z],[.235,.529,.042],[cloth,cream,color,'#199789'][j%4],Math.PI,0,Math.sin(j)*.15);
   continue;
  }
  const pos:Point3=[u,h-.406,z];lamps.push(pos);
  m.beam([u,h,z],[u,h-.2,z],.029,gold);
  paper.piece('round',pos,[.254,.331,.247],j%8===1?color:'#ffdf8a');
  for(const d of sides)m.piece('rod',[u,pos[1]+d*.28,z],[.158,.085,.158],wood);
  m.piece('gem',[u,h-.87,z],[.074,.167,.071],gold);
 }
 return {wood:m.finish(),paper:paper.finish(),lamps};
}

export function skyLantern(){
 const m=new StoryMesh();
 m.piece('round',[0,0,0],[.238,.326,.238],'#ffda79');
 m.piece('round',[0,.033,0],[.252,.188,.252],cream);
 for(const d of sides)m.piece('rod',[0,d*.251,0],[.181,.061,.181],'#ce4c2b');
 m.piece('gem',[0,-.386,0],[.064,.132,.064],'#ff883e');
 return m.finish();
}

export function hedgehog(){
 const m=new StoryMesh();
 m.piece('round',[0,.264,0],[.317,.278,.475],'#6c372d');
 for(let i=0;i<32;i++){
  const a=i*2.4,r=Math.sqrt(i/32);
  m.piece('peak',[Math.sin(a)*.292*r,.3+Math.sqrt(1-r*r)*.245,Math.cos(a)*.399*r-.042],
   [.096,.2,.102],i%2?'#9c5030':'#b26a39',Math.cos(a)*r-.414,0,-Math.sin(a)*r);
 }
 m.piece('round',[0,.225,.338],[.25,.214,.245],cream);
 m.piece('stone',[0,.224,.575],[.07,.06,.055],ink);
 for(const d of sides){
  m.piece('stone',[d*.115,.292,.523],[.039,.056,.044],ink);
  m.piece('stone',[d*.199,.391,.321],[.09,.1,.049],oak);
  for(const z of [.23,-.216])m.piece('stone',[d*.123,.065,z],[.077,.069,.081],wood);
 }
 return m.finish();
}
