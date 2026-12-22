import {StoryMesh,type Point3} from './storybookMesh';
import {random} from './map';
import {CRAG_FALLS,CRAG_TONES,cragLayout} from './cragLayout';
import {CASTLE,CASCADES} from './valleyLayout';
import {groundHeight} from './terrain';
import {riverArches} from './riverRide';

// The far castle and its ridge form a single low-detail silhouette. Only
// used beyond the main castle's fog range, always at the actual landmark.
export function highCourt(){
 const m=new StoryMesh(),r=random(9138);
 for(let i=-16;i<=16;i++){
  const h=7+r()*8+10*Math.cos(i*.18),x=i*3.1,z=-6+6*Math.cos(i*.28);
  m.piece('stone',[x,h-23,z],[6+r()*3,25,11],i%3?'#7c95b2':'#958faa',0,r(),i*.011);
  m.piece('stone',[x,h+.55,z],[6,2.4,8],i%2?'#699889':'#89b383');
  for(let j=0;j<4;j++){
   const height=1.6+r()*5;
   m.piece('peak',[x+r()*4-2,h+height*.5+1,z+2],[1.6,height,1.6],j%2?'#477982':'#498976');
  }
 }
 for(const x of [-23,-21,14,16,19]){
  m.piece('cube',[x,1,7.8],[1.75,32,1],x%2?'#bce3f6':'#edfaff',-.08);
 }
 m.piece('cube',[0,24,-3],[31,12,8],'#f4cb9c');
 m.piece('cube',[0,30,-3],[32,1,9],'#fff4bd');
 for(const [x,z,height,rad] of [[-25,0,22,3],[-16,1,29,3.8],[-10,-4,37,3],[-5,1,31,2.7],
  [0,-5,44,4.7],[7,1,34,3],[12,-5,40,2.6],[18,1,27,3.1],[24,-3,25,2.8]]){
  m.piece('rod',[x,height*.5,z],[rad,height,rad],'#ffe1b3');
  for(const yy of [height-1,height+.3])m.piece('rod',[x,yy,z],[rad*1.14,1.3,rad*1.14],'#fffacc');
  const tip=height+rad*3.6;
  m.piece('peak',[x,height+rad*1.8,z],[rad*1.23,rad*3.6,rad*1.23],x%3?'#ce4876':'#983774');
  m.beam([x,tip-.3,z],[x,tip+2.55,z],.212,'#ffc450');
  m.piece('gem',[x+1.23,tip+2,z],[1.86,.97,.56],'#ff6661');
  for(let j=-1;j<=1;j++){
   m.piece('cube',[x+j*rad*.47,height-3.1,z+rad*(j?.71:.88)],[.8,2.81,.67],'#675982');
  }
 }
 return m.finish();
}

// Each reach shares one indexed mesh for both banks, its stone span,
// plants and mineral seams. No individual draw call per flower or stone.
export function riverReach(index:number,low:boolean){
 const m=new StoryMesh(),a=CASCADES[index],b=CASCADES[index+1],r=random(1943+index);
 const step=low?3.2:1.75;
 for(let z=a.z+18;z<b.z-16;z+=step){
  const u=(z-a.z-18)/(b.z-a.z-27),cx=a.x+(b.x-a.x)*u;
  for(const side of [-1,1]){
   const x=cx+side*(4+r()*.64),y=groundHeight({x,z});
   const size=.47+r()*.84;
   m.piece('stone',[x,a.bottom+.025,z],[size,.39+size*.22,size*1.47],r()<.32?'#818b78':'#638481',r()*.24,r());
   const grass:Point3=[x+.31*side,y,z+.28];
   for(let j=0;j<(low?4:9);j++)m.leaf(grass,j*2.4,.42+r()*.48,.18+r()*.48,.125,j%2?'#7cad41':'#3e894b',.21);
   for(let j=0;j<(low?1:3);j++){
    const color=['#ffaf62','#ffeaa4','#ff8298','#ebb0fa'][Math.floor(r()*4)];
    m.piece('gem',[x+(r()-.5)*.81,y+.32+r()*.53,z+r()*.55],[.153,.214,.153],color);
   }
   if(r()<.37){
    const x2=cx+side*2.96;
    m.piece('rod',[x2,a.bottom+.081,z],[.43,.05,.38],'#2d916e',0,r());
    m.piece('gem',[x2,a.bottom+.22,z],[.145,.187,.145],'#ffaab4');
   }
  }
 }
 if(index!==1){
  const [x,y,z]=riverArches[index===2?0:1];
  const at=(a:number,radius:number,front=0):Point3=>[x+radius*Math.cos(a),y+1+radius*1.34*Math.sin(a),z+front];
  for(let j=0;j<21;j++){
   const k=Math.PI*j/20;
   m.piece('stone',at(k,7.7),[1.46,1.58,1.46],j%2?'#738589':'#a4a295',0,.26,k);
   m.piece('stone',at(k,8.7),[1.22,.91,1.58],j%2?'#87ae50':'#568748',0,.23,k);
   m.piece('cube',at(k,7.67,1.18),[.47,.47,.33],'#ffcf6a',0,0,k+.785);
   if(j%2)m.piece('gem',at(k,7.16,1.26),[.24,.39,.2],'#80fffb');
   if(j<5||j>15)for(let f=0;f<7;f++){
    m.leaf(at(k,7.8,1.2),f,.83,-r()*1.85,.19,'#72b94c');
    m.piece('gem',at(k,7.4+r(),1.42),[.23,.22,.21],f%2?'#f68cc4':'#ffd78a');
   }
  }
  m.piece('gem',at(Math.PI*.5,7.52,1.7),[.94,1.22,.52],'#ffb949');
  m.piece('gem',at(Math.PI*.5,7.52,1.94),[.65,.9,.42],'#a4ffff');
 }
 return m.finish();
}

// A broken line of buttresses below each spring. Build the moss into
// the rock at its shoulder, never as a floating plane above a point.
export function castleShelf(){
 const m=new StoryMesh(),base=groundHeight(CASTLE),r=random(9137);
 for(const c of cragLayout()){
  const top=c.y+c.h*.45;
  const w=c.w*.61,d=c.d*.64;
  m.piece('rod',[c.x,c.y-1,c.z],[w,c.h*1.11,d],CRAG_TONES[c.tone],0,c.yaw);
  m.piece('stone',[c.x,top-.9,c.z],[w*.84,c.h*.15,d*.9],CRAG_TONES[c.tone],0,c.yaw);
  if(!c.green)continue;
  m.piece('stone',[c.x,top-.12,c.z],[w*.89,c.h*.144,d*.95],r()<.4?'#729c51':'#47744d',0,c.yaw);
  for(let i=0;i<3;i++){
   const x=c.x+w*(r()-.5),z=c.z+d*(r()-.5),y=top+.044*c.h,h=3+r()*6;
   m.piece('rod',[x,y,z],[.32,h*.74,.32],'#6c4a34');
   for(let j=0;j<3;j++)m.piece('peak',[x,y+(.28+j*.21)*h,z],
    [h*(.25-j*.038),h*.63,h*(.25-j*.038)],['#154d4c','#25715a','#54924f'][j]);
  }
 }
 for(const f of CRAG_FALLS){
  const y=base+f.height;
  m.piece('rod',[f.x,base+f.height/2-2,f.z-8],[10,f.height+3.46,7.36],'#58707a');
  m.piece('stone',[f.x,y-1.42,f.z-5],[7,1.36,5.51],'#749773');
  for(const s of [-1,1])for(let i=0;i<7;i++){
   const x=f.x+s*(f.width*.5+2+r()*1.14);
   const v=base+2+i*5,z=f.z-1.65;
   m.piece('stone',[x,v,z],[3.42,5.25,3.8],i%2?'#7b8888':'#687675',0,r());
   m.piece('stone',[x,v+2.55,z+.31],[3.27,1.83,3.73],i%2?'#518046':'#699648',0,r());
   for(let j=0;j<4;j++)m.leaf([x-s*2,v+2.68,z+2],j*1.49,1.1,-3*r(),.36,'#9cc848');
  }
 }
 return m.finish();
}
