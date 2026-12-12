import {market} from './villageMarket';
import {StoryMesh,type Point3} from './storybookMesh';
import {FOREST_COTTAGES} from './forestPlaces';
import {BRIDGE,CASTLE,valleyElevation} from './valleyLayout';
import {groundHeight} from './terrain';
import {random} from './map';

export const cottageColors=[
 ['#22767b','#369997','#184c60','#ffa775'],
 ['#365c9c','#5a8caf','#273469','#80e6e2'],
 ['#a64245','#cc634c','#752e45','#ffe290'],
 ['#87448d','#b164a3','#562e63','#ffb3cf'],
];
const wood='#6c3e30',light='#ffe3a1',brass='#e6a14b';
export function cottageBase(h:{x:number;z:number}){
 return Math.max(...[-3,0,3].flatMap(x=>[-2.6,0,2.6].map(z=>groundHeight({x:h.x+x,z:h.z+z}))))+.12;
}

function rosette(m:StoryMesh,glass:StoryMesh,center:Point3,s:number,tint:string){
 const [x,y,z]=center;
 for(let j=0;j<12;j++){
  const a=j*Math.PI/6;
  m.piece('cube',[x+Math.sin(a)*s,y+Math.cos(a)*s,z],[s*.55,s*.14,s*.19],j%2?light:brass,0,0,-a);
  glass.piece('stone',[x+Math.sin(a)*s*.58,y+Math.cos(a)*s*.58,z+.03*s],[.12*s,.35*s,.075*s],j%2?tint:'#ffeb9c',0,0,-a);
 }
 m.piece('round',center,[s,s,.04*s],'#473d5b');
 glass.piece('stone',[x,y,z+s*.12],[.2*s,.29*s,.12*s],'#c4fff9');
}

export function cottageCraft(index:number,low:boolean){
 const h=FOREST_COTTAGES[index],y=cottageBase(h);
 const m=new StoryMesh(h.x,y,h.z),glass=new StoryMesh(h.x,y,h.z),r=random(22233+index);
 const palette=cottageColors[index];
 market(m,glass,index,palette,low);
 const box=(p:Point3,s:Point3,c:string,angle=0)=>m.piece('cube',p,s,c,0,0,angle);
 // Stepped ivory gable set behind a curve of overlapping shingles.
 for(let j=0;j<14;j++)box([0,3.43+j*.175,2.73],[6.68-j*.45,.195,.34],j%3?'#ffe5b8':'#f6d2a7');
 box([0,3.33,3.04],[7,.2,.24],wood);
 box([0,3.43,3.17],[7,.07,.07],brass);
 for(const side of [-1,1]){
  const roof=(t:number,z:number):Point3=>[side*4.12*t,6.12-3.85*t+1.11*t*t,z];
  const tiles=low?8:14;
  for(let i=0;i<9;i++){
   const a=roof(i/9,0),b=roof((i+1)/9,0),slope=Math.atan2(b[1]-a[1],Math.abs(b[0]-a[0]))*side;
   const length=Math.hypot(b[1]-a[1],b[0]-a[0]);
   for(let j=0;j<tiles;j++){
    const z=(j+.5)*7.08/tiles-3.5;
    m.piece('cube',[(a[0]+b[0])/2,(a[1]+b[1])/2+r()*.025,z],
     [length+.16,.17,7.05/tiles],palette[r()<.28?1:r()<.25?2:0],0,0,slope+.08*side);
   }
   m.beam(roof(i/9,3.61),roof((i+1)/9,3.61),.29,palette[2],.32);
   m.beam(roof(i/9,3.795),roof((i+1)/9,3.795),.083,brass,.05);
   const p=roof((i+.5)/9,3.83);
   m.piece('stone',p,[.072,.09,.04],light);
  }
  for(const z of [-2.7,0,2.7])m.beam([side*3,2.42,z],[side*3.92,3.36,z],.18,wood,.21);
  m.beam([side*2.88,3.43,3],[side*.82,4.87,3],.15,wood,.17);
  for(const k of [1.01,2.44])box([side*k,1.77,3.025],[.12,2.85,.16],wood);
  const x=side*1.7;
  glass.piece('cube',[x,1.78,2.99],[.9,1.15,.025],'#ffd186');
  for(const dir of [-1,1]){
   const sx=x+dir*.613;
   for(let j=0;j<5;j++)box([sx,1.32+j*.23,3.11],[.245,.205,.135],palette[j%2]);
   box([sx,1.78,3.19],[.04,1.18,.03],brass);
   box([x+dir*.52,1.78,3.1],[.08,1.33,.115],'#ffecb4');
  }
  box([x,2.49,3.135],[1.55,.14,.36],wood);
  box([x,2.61,3.155],[1.65,.095,.43],palette[0]);
  for(let j=0;j<9;j++){
   const a=x-.59+j*.152,y=1.19+r()*.23;
   m.leaf([a,1.07,3.31],r()*3,.23,.1,.087,'#6dad54');
   m.piece('stone',[a,y,3.31],[.118,.115,.1],j%3?'#fb7597':'#ffc775');
   m.piece('stone',[a,y,3.407],[.051,.045,.04],'#ffe296');
  }
  for(let j=0;j<9;j++){
   const yy=3.55-j*.231;
   const xx=side*(3.25+Math.sin(j*.73)*.21);
   for(let k=0;k<4;k++)m.leaf([xx,yy,3.06],k*1.53,.39,-.21,.16,k%2?'#498548':'#83aa4e',.05);
   if(j%2)m.piece('stone',[xx,yy,3.39],[.145,.2,.11],palette[3]);
  }
  box([side*.66,1.37,2.95],[.15,2.5,.19],wood);
  box([side*.73,2.56,3.22],[.17,.23,.18],palette[2]);
  glass.piece('cube',[side*.82,2.37,3.201],[.19,.25,.12],'#ffe899');
 }
 box([0,2.62,3.03],[1.6,.18,.28],wood);
 for(let j=-2;j<=2;j++)box([j*.209,1.35,2.847],[.185,2.37,.047],j%2?palette[0]:palette[1]);
 for(const dy of [.59,1.4,2.15])box([0,dy,2.89],[1.09,.088,.08],palette[2]);
 m.piece('round',[.37,1.22,2.97],[.089,.089,.092],brass);
 rosette(m,glass,[0,4.44,3.23],.85,palette[3]);
 box([0,6.17,0],[.29,.19,7.7],brass);
 m.piece('stone',[0,6.46,3.72],[.17,.38,.17],brass);
 for(let j=0;j<4;j++)box([1.7,5.1+j*.235,-1.3],[.857,.095,.81],wood);
 box([1.7,6,-1.3],[1,.24,1],palette[2]);
 return [m.finish(),glass.finish()];
}

export function bridgeCraft(){
 const m=new StoryMesh(BRIDGE.x,valleyElevation(BRIDGE.z),BRIDGE.z);
 const glass=new StoryMesh(BRIDGE.x,valleyElevation(BRIDGE.z),BRIDGE.z);
 for(const side of [-1,1]){
  const x=4.9*side;
  for(let i=0;i<5;i++){
   const z=-10+i*4;
   for(let j=0;j<8;j++){
    const at=(t:number):Point3=>[x,2.25-.64*Math.sin(t*Math.PI),z+4*t];
    m.beam(at(j/8),at((j+1)/8),.048,'#42764b');
    const [a,b,c]=at((j+.5)/8);
    for(let k=0;k<5;k++)m.leaf([a,b,c],k*1.3,.28,-.2,.106,k%2?'#5c9542':'#91ac54',.05);
    m.piece('stone',[a-side*.19,b-.13,c],[.13,.14,.12],j%3?'#ed8491':'#fff1c2');
   }
   for(const dir of [-1,1])m.beam([x,.92,z+2],[x+side*.01,1.84,z+2+dir*1.88],.107,'#916438',.14);
   m.piece('cube',[x,1.35,z+2],[.21,.46,.46],brass,.785);
   glass.piece('stone',[x-side*.125,1.35,z+2],[.07,.2,.17],'#80ffdb');
  }
  for(const z of [-10,-6,-2,2,6,10]){
   const h=Math.abs(z)===10?3.24:2.63;
   m.piece('peak',[x,h,z],[.47,.38,.47],'#276069',0,Math.PI/4);
   m.piece('stone',[x,h+.24,z],[.09,.22,.09],brass);
   if(Math.abs(z)===10){
    for(const dir of [-1,1])for(const dz of [-1,1])
     m.beam([x+dir*.17,2.57,z+dz*.17],[x+dir*.17,3.01,z+dz*.17],.029,wood);
   }
  }
 }
 return [m.finish(),glass.finish()];
}

export function castleCraft(){
 const y=groundHeight(CASTLE),m=new StoryMesh(CASTLE.x,y,CASTLE.z),glass=new StoryMesh(CASTLE.x,y,CASTLE.z);
 for(const [i,x] of [-18,-9,0,9,18].entries()){
  const h=(i===2?37:i%2?29:23)*.84,z=i===2?-20:i%2?-15:-8,w=i===2?6:4.8;
  for(let j=0;j<5;j++){
   const width=w*(1-j/5)+.2;
   m.piece('peak',[x,h+4.5+j*.9,z],[width,9-j*1.8,width],j%2?'#9c4486':'#ce6090');
   m.piece('rod',[x,h+j*1.8+.05,z],[width+.06,.16,width+.06],brass);
  }
  for(let k=0;k<12;k++){
   const a=k*Math.PI/6;
   m.piece('cube',[x+Math.sin(a)*3.54,h+.42,z+Math.cos(a)*3.54],[.9,1.5,.8],light,0,a);
  }
  m.beam([x,h+9,z],[x,h+13.5,z],.124,brass);
  for(let j=0;j<7;j++)m.piece('cube',[x+j*.58+.28,h+12.28+Math.sin(j*.93)*.27,z+Math.sin(j*.86)*.33],[.66,1.7-j*.18,.12],j===2?light:i%2?'#d94475':'#259499',0,-Math.cos(j*.86)*.44);
 }
 for(const side of [-1,1]){
  for(let i=0;i<5;i++){
   const x=side*(2.94+i*1.85);
   m.piece('cube',[x,9,-7.16],[.24,18,.64],'#ffe7c2');
   m.piece('cube',[x,18.1,-6.5],[.67,.42,1.74],brass);
  }
  for(let i=0;i<9;i++)m.piece('cube',[side*2.26,.62+i*1.02,-6.77],[.57,.96,.8],i%2?'#bd8e79':'#f4cba3');
 }
 rosette(m,glass,[0,12.7,-6.37],2.42,'#68f3e1');
 for(let i=0;i<13;i++){
  const a=i/12*Math.PI;
  m.piece('cube',[Math.cos(a)*2.25,8.35+Math.sin(a)*2.2,-6.6],[.51,.64,.85],i%2?brass:light,0,0,a);
 }
 return [m.finish(),glass.finish()];
}
