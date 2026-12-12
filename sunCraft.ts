import {StoryMesh,type Point3} from './storybookMesh';
import {desertDune,DESERT_SHRINES} from './desert';
import {random} from './map';

const saffron='#ffbf4c',indigo='#283a68',jade='#0c8387',ivory='#ffedbd',red='#bc3852';
const tau=2*Math.PI;
function disk(m:StoryMesh,[x,y,z]:Point3,size:number,base:string){
 for(let j=0;j<20;j++){
  const a=j*tau/20;
  m.piece('gem',[x+Math.sin(a)*size,y+Math.cos(a)*size,z],[size*.138,size*(j%2?.29:.5),size*.13],j%2?ivory:saffron,0,0,-a);
 }
 m.piece('rod',[x,y,z],[size*.91,.15,size*.91],base,Math.PI*.5);
 m.piece('round',[x,y,z+.13],[size*.65,size*.65,size*.27],saffron);
 m.piece('gem',[x,y,z+.25],[size*.27,size*.47,size*.28],ivory);
}

export function bazaar(){
 const m=new StoryMesh(-18,1,-14);
 // Scalloped canopy over the caravan. Keep the centre free to walk through.
 for(let i=0;i<15;i++){
  const x=(i-7)*.64,c=i%4===0?ivory:i%2?red:'#df6645';
  const y=3.38+1.01*Math.cos(x*.34);
  for(const s of [-1,1]){
   const tilt=Math.atan2(y-2.95,2.7);
   m.piece('cube',[x,(y+2.95)/2,s*1.35],[.654,.13,2.72/Math.cos(tilt)],c,s*tilt);
   m.piece('round',[x,2.78,s*2.7],[.37,.39,.093],c);
   m.piece('gem',[x,2.4,s*2.7],[.071,.137,.064],saffron);
  }
  m.piece('cube',[x,2.91,2.79],[.65,.18,.062],indigo);
  m.piece('cube',[x,2.91,2.84],[.108,.108,.03],saffron,0,0,.785);
 }
 for(const s of [-1,1]){
  const x=s*4.12;
  for(const side of [-1,1]){
   const z=side*2.23;
   m.piece('rod',[x,1.58,z],[.115,3.54,.115],indigo);
   for(const y of [.48,2.58,3.31])m.piece('rod',[x,y,z],[.165,.18,.165],saffron);
   m.piece('gem',[x,3.58,z],[.15,.295,.15],ivory);
   m.beam([x,1.7,z],[x*.66,3,z],.05,jade);
  }
  for(let i=0;i<5;i++){
   const k=s*(1.9+i*.44),h=1.96+(i%3)*.14;
   m.beam([k,2.9,2.24],[k,h,2.24],.017,indigo);
   m.piece('gem',[k,h,2.24],[.14,.28,.14],i%2?'#79f8ff':'#ffb03d');
   m.piece('peak',[k,h+.18,2.24],[.173,.13,.173],jade);
  }
  for(let i=0;i<3;i++){
   const k=s*(1.98+i*.83);
   m.piece('cube',[k,.42,-.45],[.81,.78,1.1],i%2?jade:indigo);
   m.piece('cube',[k,.71,-.45],[.83,.08,1.14],saffron);
   m.piece('rod',[k,.86,-.45],[.405,.16,.405],ivory);
   for(let j=0;j<10;j++)m.piece('stone',[k+Math.sin(j*2.4)*.254,.995+(j%3)*.06,-.45+Math.cos(j*2.4)*.218],[.111,.139,.105],[red,'#98c04e',saffron][i]);
  }
  for(let i=0;i<4;i++){
   const q=s*(3.46+i*.38),h=.32+(i%3)*.156;
   m.piece('round',[q,h+.13,1.38],[.32,h,.31],i%2?jade:'#b44b30');
   m.piece('rod',[q,h*2+.09,1.38],[.21,.17,.21],saffron);
   m.piece('rod',[q,h*2+.18,1.38],[.127,.03,.127],indigo);
  }
 }
 disk(m,[0,3.25,2.85],.54,indigo);
 return m.finish();
}

export function temple(){
 const m=new StoryMesh();
 for(const s of [-1,1]){
  for(const z of [-279,-289,-308]){
   const x=s*10;
   for(const y of [.37,1.06,5.9,7.53,8.87,9.33])
    m.piece('cube',[x,y,z],[2.57,y===.37?.74:.38,2.52],y===.37||y>8?jade:saffron);
   for(let i=0;i<7;i++){
    const a=i/6*Math.PI;
    m.piece('gem',[x-.92*s*Math.sin(a),6.74+.61*Math.cos(a),z+1.1],[.227,.252,.078],jade);
   }
   for(let j=0;j<3;j++)m.piece('cube',[x,j*1.42+2.29,z+1.124],[.56,.56,.117],j===1?jade:indigo,0,0,.785);
   // Gem-cut capitals and a suspended pennant.
   m.piece('cube',[x,10.03,z],[2.52,1.11,2.6],indigo);
   m.piece('peak',[x,11.3,z],[1.84,1.6,1.84],'#ffd174');
   m.piece('gem',[x,12.24,z],[.29,.57,.29],jade);
   m.beam([x,7.8,z],[x-3.1*s,7.8,z],.11,saffron);
   m.piece('cube',[s*7.92,5.63,z],[1.36,4.35,.066],z===-289?red:jade);
   m.piece('cube',[s*7.92,3.47,z],[.948,.948,.072],z===-289?red:jade,0,0,.785);
   for(let i=0;i<3;i++)m.piece('gem',[s*7.92,4.1+i*1.31,z+.1],[.39,.613,.089],i===1?ivory:saffron);
  }
  for(let i=0;i<8;i++){
   const x=(2+i*.74)*s;
   m.piece('gem',[x,7.95+i*.133,-307.48],[.38,1.5-i*.084,.45],i%2?jade:indigo,0,0,-s*.44);
  }
 }
 m.piece('cube',[0,9.14,-308],[19,.89,1.12],saffron);
 disk(m,[0,8.86,-307.19],2.08,indigo);
 return m.finish();
}

export function springBanks(index:number,low:boolean){
 const m=new StoryMesh(),p=DESERT_SHRINES[index],r=random(5401+index);
 const color=[jade,indigo,red][index];
 for(let i=0;i<(low?32:75);i++){
  const a=i*2.4,d=4.4+r()*2.2;
  const x=p.x+4+Math.cos(a)*d,z=p.z-3+Math.sin(a)*d;
  if(Math.hypot(x-p.x,z-p.z)<3)continue;
  const h=desertDune({x,z}),s=.14+r()*.29;
  m.piece('stone',[x,h,z],[s*1.2,s*.64,s*.89],i%2?'#c08861':'#e5af72',0,a);
  if(i%2===0)for(let k=0;k<8;k++)m.leaf([x,h,z],k*2.39,.14+r()*.33,r()*.58,.07,k%2?'#aab34d':'#6c935b',.09);
 }
 for(const side of [-1,1]){
  const x=p.x+side*5.2,z=p.z-7.5,h=desertDune({x,z});
  m.piece('rod',[x,h+2.8,z],[.108,5.68,.108],color);
  m.piece('gem',[x,h+5.88,z],[.17,.46,.17],saffron);
  let prev:Point3=[x,h+5.38,z];
  for(let j=1;j<=7;j++){
   const q:Point3=[x-side*j*.745,h+5.38-1.42*Math.sin(Math.PI*j/14),z];
   m.beam(prev,q,.026,indigo);
   m.piece('gem',[q[0],q[1]-.34,z],[.326,.49,.041],j%2?color:saffron);
   m.piece('gem',[q[0],q[1]-.32,z+.053],[.103,.155,.029],ivory);
   prev=q;
  }
 }
 disk(m,[p.x,3.82,p.z-7.4],.69,color);
 return m.finish();
}
