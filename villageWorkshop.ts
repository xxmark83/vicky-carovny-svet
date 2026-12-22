import {StoryMesh,type Point3} from './storybookMesh';
import {FOREST_COTTAGES} from './forestPlaces';
import {cottageBase,cottageColors} from './valleyCraft';
import {surfacePlane} from './walkSurface';
import {random} from './map';

const oak='#623830',edging='#bc743a',gold='#ffc05a',cream='#ffefbc',teal='#17505a';
export const chimneyTops=[7.35,8.35,6.12,6.12];
export const hub:Point3=[5.33,2.96,2.88];
export const drops:Point3[]=[[-4.34,2.48,2.78],[-5.21,2.91,2.78],[-6.06,2.44,2.78]];

// A different wind rose for each craft, built in the plane of the gable.
// The timber axle and the central boss stay fixed while the sails turn.
export function windRose(index:number,low:boolean){
 const m=new StoryMesh(),palette=cottageColors[index],blades=[8,6,9,10][index];
 const point=(a:number,r:number,z:number):Point3=>[Math.cos(a)*r,Math.sin(a)*r,z];
 if(index===1){
  // Two rims, wet oak paddles and a brass pin. The axle is shared
  // with the other workshops, so it rotates in the same draw.
  const count=low?10:16,step=Math.PI*2/count;
  for(let i=0;i<count;i++){
   const a=i*step;
   if(i%2===0)m.beam(point(a,0,0),point(a,1.18,0),.09,oak,.32);
   for(const z of [-.22,.22]){
    m.beam(point(a,1.15,z),point(a+step,1.15,z),.13,edging,.15);
    m.piece('gem',point(a,1.15,z+.08),[.065,.065,.044],gold);
   }
   m.piece('cube',point(a,1.21,0),[.23,.09,.69],i%2?'#95512d':'#713d2e',0,0,a);
  }
  m.piece('rod',[0,0,0],[.28,.69,.28],gold,Math.PI*.5);
  m.piece('gem',[0,0,.39],[.16,.16,.12],'#85fff0');
  return m.finish();
 }
 for(let i=0;i<blades;i++){
  const a=i*Math.PI*2/blades;
  m.beam(point(a,.12,.02),point(a,1.14,.02),.046,edging);
  m.piece('stone',point(a+.12,.71,.025),[.47,.191,.054],i%2?palette[1]:palette[3],.22,0,a+.36);
  m.piece('stone',point(a+.145,.72,.066),[.29,.073,.026],i%2?cream:palette[2],.22,0,a+.36);
  m.piece('gem',point(a,1.15,.016),[.109,.067,.067],gold,0,0,a);
  if(!low)m.beam(point(a,.95,.03),point(a+2*Math.PI/blades,.95,.03),.023,gold);
 }
 m.piece('rod',[0,0,.1],[.24,.185,.24],gold,Math.PI*.5);
 m.piece('stone',[0,0,.194],[.155,.155,.111],teal);
 m.piece('gem',[0,0,.285],[.077,.104,.052],'#95fff4');
 return m.finish();
}

export function workshop(index:number,low:boolean){
 const h=FOREST_COTTAGES[index],palette=cottageColors[index],base=cottageBase(h);
 const m=new StoryMesh(),lit=new StoryMesh(),rng=random(5303+index);
 const post=(p:Point3,s:Point3,c:string)=>m.piece('cube',p,s,c);
 // Both brackets cantilever from the original corner posts. No new poles
 // or barricades on the playable route.
 for(const side of [-1,1]){
  const end=side*6.37;
  post([side*4.74,3.54,2.62],[3.4,.15,.21],oak);
  post([side*4.74,3.65,2.62],[3.47,.066,.235],gold);
  m.beam([side*3.1,2.19,2.59],[side*4.69,3.54,2.59],.114,oak,.141);
  m.piece('stone',[end,3.64,2.62],[.14,.212,.14],gold);
  for(let i=0;i<(low?7:15);i++){
   const x=side*(3.28+rng()*2.9),y=3.64+rng()*.16;
   for(let j=0;j<4;j++)m.leaf([x,y,2.71],j*1.54,.315,-.22+rng()*.32,.112,j%2?'#3a855b':'#81b64a',.111);
   if(i%3)continue;
   for(let j=0;j<6;j++){
    const a=j*Math.PI/3;
    m.piece('gem',[x+.142*Math.cos(a),y+.141*Math.sin(a),2.96],[.106,.108,.088],i%2?palette[3]:'#fd9d96');
   }
   m.piece('stone',[x,y,3.002],[.098,.097,.06],cream);
  }
  // Trailing rose boughs and indigo foxgloves frame both sides of the door.
  for(let i=0;i<(low?7:15);i++){
   const u=i/(low?6:14);
   const p:Point3=[side*(.81+.08*Math.sin(u*11)),.35+u*2.35,3.15];
   for(let j=0;j<3;j++)m.leaf(p,j*2.2,.23,.121,.092,j===1?'#83af41':'#3e7953',.04);
   if(i%2===0)m.piece('stone',[p[0],p[1]+.085,p[2]+.16],[.09,.135,.091],i%4?palette[3]:'#f9a4cd');
  }
  // Flowers and grass at ankle height. Avoid the story host's standing spot.
  for(let j=0;j<(low?7:15);j++){
   const x=side*(3.74+rng()*2.84),z=2+rng()*2.9;
   const y=surfacePlane({inCave:false,desert:false},{x:h.x+x,z:h.z+z},low).y-base;
   for(let i=0;i<8;i++)m.leaf([x,y-.025,z],i*2.43,.37+rng()*.21,.19+rng()*.36,.071,
    i%2?'#52a75d':'#659539',.19);
   const tip:Point3=[x+.14,y+.68+rng()*.45,z];
   m.beam([x,y,z],tip,.025,'#467733');
   for(let k=0;k<6;k++){
    const p:Point3=[tip[0]+Math.cos(k*2.4)*.075,tip[1]-k*.077,z+Math.sin(k*2.4)*.075];
    m.piece('gem',p,[.086,.1,.086],j%3===0?cream:j%2?'#da9cf7':'#8983e3');
   }
  }
 }
 m.beam([hub[0],3.54,2.62],[hub[0],2.96,2.62],.159,oak,.146);
 m.beam([hub[0],2.96,2.5],[hub[0],2.96,2.99],.117,gold);
 for(const [i,[x,y,z]] of drops.entries()){
  const w=i===1?.417:.324;
  m.beam([x,3.57,2.64],[x,y+.26,z],.026,oak);
  const c=[palette[3],'#ffe39a','#fc8966'][i];
  lit.piece('round',[x,y,z],[w,w*1.17,w],c);
  for(const s of [-1,1]){
   m.piece('rod',[x,y+s*w,z],[w*.67,.096,w*.67],teal);
   m.piece('rod',[x,y+s*w*.875,z],[w*.671,.03,w*.671],gold);
  }
  for(let k=0;k<6;k++){
   const a=k*Math.PI/3;
   const seam:Point3=[x+w*Math.cos(a),y,z+w*Math.sin(a)];
   for(const s of [-1,1])m.beam(seam,[x+w*.48*Math.cos(a),y+w*s,z+w*.48*Math.sin(a)],.019,edging);
  }
  m.piece('gem',[x,y-w-.147,z],[.071,.149,.071],gold);
  m.piece('peak',[x,y-w-.285,z],[.065,.194,.065],palette[3]);
 }
 // Brass tracery, a diamond window and a distinct stamped door panel.
 for(let i=0;i<12;i++){
  const point=(a:number):Point3=>[.507*Math.cos(a),1.81+.507*Math.sin(a),3.045];
  m.beam(point(i*Math.PI/6),point((i+1)*Math.PI/6),.033,gold);
 }
 m.piece('rod',[0,1.81,3.02],[.48,.06,.48],palette[2],Math.PI*.5);
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4;
  lit.piece('gem',[.254*Math.cos(a),1.81+.254*Math.sin(a),3.074],[.183,.074,.035],
   i%2?cream:palette[3],0,0,a);
 }
 lit.piece('gem',[0,1.81,3.099],[.102,.14,.064],'#98fdff');
 // A fan of paving stones follows the ground in front of the porch.
 for(let i=0;i<9;i++){
  const x=.26*Math.sin(i*.65),z=4.18+i*.61;
  const plane=surfacePlane({inCave:false,desert:false},{x:h.x+x,z:h.z+z},low);
  if(Math.hypot(plane.dx,plane.dz)>.21)continue;
  m.piece('rod',[x,plane.y-base-.052,z],[.828+rng()*.14,.143,.46],
   ['#d9b791','#b8a995','#e8c599'][i%3],-Math.atan(plane.dz),rng()*.23-.13,Math.atan(plane.dx));
 }
 // Brass-capped chimneys, stepped eaves and hand-painted shutters.
 if(index<2){
  const top=chimneyTops[index],rise=top-6.1;
  post([1.7,top-rise/2,-1.3],[.76,rise,.82],'#995450');
  for(let j=0;j<4;j++)post([1.7,top-.36*j,-1.3],[j?.81:1,.13,j?.86:1.04],j?oak:edging);
 }
 for(const side of [-1,1]){
  const cx=side*2.08;
  // Flower boxes are one mesh, including the scalloped ends.
  post([cx,1.03,3.34],[1.37,.32,.43],palette[2]);
  post([cx,1.2,3.34],[1.47,.077,.5],gold);
  for(let j=0;j<(low?4:8);j++){
   const x=cx-.55+j*(low?.36:.156);
   m.leaf([x,1.24,3.5],j*2.37,.24,.14,.105,'#77af49');
   m.piece('gem',[x,1.35+.08*Math.sin(j),3.57],[.11,.136,.105],j%3?'#fb6279':cream);
  }
 }
 if(index===1){
  // Flume, lip and a shallow catch basin beneath the working wheel.
  post([4.25,4.46,2.77],[2.5,.15,.78],oak);
  post([4.25,4.55,2.77],[2.47,.06,.65],'#6be1e3');
  for(const z of [2.4,3.14])post([4.25,4.61,z],[2.49,.18,.1],edging);
  post([5.56,1.37,2.86],[2.58,.29,.88],'#278e9b');
  for(const z of [2.36,3.36])post([5.56,1.42,z],[2.63,.32,.13],oak);
  for(const x of [4.34,6.78]){
   const foot=Math.min(.96,surfacePlane({inCave:false,desert:false},{x:h.x+x,z:h.z+2.86},low).y-base-.14);
   post([x,(1.6+foot)/2,2.86],[.17,1.6-foot,.84],oak);
   post([x,1.42,2.86],[.26,.32,1.11],edging);
  }
 }
 return [m.finish(),lit.finish(),windRose(index,low)];
}

// Analytic integral of the slow wind bands. Changing the rain level or
// pausing cannot cause a jump in the rotor angle.
export function windAngle(t:number,index:number,calm:boolean){
 const turn=.68*t-.21/.47*Math.cos(.47*t)-.25/.13*Math.cos(.13*t+1.3);
 return index*.57+turn*(calm?.22:.78)*(index%2?-1:1);
}
