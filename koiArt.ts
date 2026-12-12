import * as T from 'three';
import {StoryMesh,type Point3} from './storybookMesh';
import {basins} from './riverbank';
import {koiColors} from './koiStory';
import {pulse} from './wolfSong';

// The axial rings, fins and ink spots share one deformation and one draw.
export function koi(index:number,low:boolean){
 const m=new StoryMesh(),ink=koiColors[index],gold='#ffc453',pearl='#fff4c4';
 const sections=[
  [-.52,.045,.052],[-.38,.078,.099],[-.22,.13,.161],[-.06,.169,.207],
  [.085,.18,.208],[.22,.161,.175],[.32,.125,.129],[.396,.061,.071],[.424,.006,.009]
 ];
 const n=low?10:18,pos:number[]=[],colors:number[]=[],indices:number[]=[];
 const c=new T.Color();
 for(const [j,[z,w,h]] of sections.entries())for(let i=0;i<n;i++){
  const a=i*2*Math.PI/n;
  pos.push(w*Math.cos(a),h*Math.sin(a)-.024*Math.sin(z*7),z);
  const mark=Math.sin(a*3+index*.93+j*1.52)+Math.cos(j*2.9+index*.26);
  c.set(Math.sin(a)<-.47?pearl:j===2||j===5&&Math.sin(a)>.58||mark>.97?'#fff9e8':ink);
  colors.push(c.r,c.g,c.b);
  if(!j)continue;
  const u=(j-1)*n+i,v=(j-1)*n+(i+1)%n;
  indices.push(u,v,v+n,u,v+n,u+n);
 }
 for(const s of [-1,1]){
  const eye:Point3=[s*.141,.025,.253];
  m.piece('stone',eye,[.046,.071,.074],gold);
  m.piece('round',[s*.16,.024,.266],[.044,.065,.067],'#201c3a');
  m.piece('gem',[s*.198,.045,.287],[.016,.021,.022],'#fffffd');
  m.beam([s*.04,-.05,.389],[s*.085,-.067,.427],.008,gold);
  m.beam([s*.085,-.067,.427],[s*.115,-.114,.443],.006,gold);
  for(let j=0;j<3;j++){
   m.leaf([s*.114,-.037,.09],s>0?-.44-j*.27:Math.PI+.44+j*.27,.26,-.095-j*.022,.088,j===1?pearl:ink,.052);
   m.leaf([0,0,-.441],-Math.PI/2+.24*s,.32+.039*j,s*(.092+.07*j),.068,j===1?pearl:ink,.028);
  }
  if(!low)for(let k=0;k<8;k++){
   const z=.11-.038*k;
   m.piece('gem',[s*(.169+z*.051-.48*z*z),.024*(k%2),z],[.009,.024,.026],k%2?gold:pearl);
  }
 }
 m.leaf([0,.148,.11],-Math.PI/2,.397,-.021,.031,ink,.182);
 m.leaf([0,.14,.054],-Math.PI/2,.26,.044,.036,pearl,.095);
 m.piece('stone',[0,-.035,.407],[.041,.021,.022],'#f59d68');
 const fins=m.finish(),start=pos.length/3;
 for(const x of fins.attributes.position.array)pos.push(x);
 for(const x of fins.attributes.color.array)colors.push(x);
 for(const i of fins.index!.array)indices.push(i+start);
 fins.dispose();
 const mesh=new T.BufferGeometry();
 mesh.setIndex(indices);mesh.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 mesh.setAttribute('color',new T.Float32BufferAttribute(colors,3));mesh.computeVertexNormals();
 // Opposite phases allow a travelling tail wave without allocating geometry per frame.
 const target=[0,Math.PI*.5].map(offset=>{
  const delta=new Float32Array(pos.length);
  for(let i=0;i<pos.length;i+=3){
   const z=pos[i+2];
   delta[i]=Math.sin(z*5.2+offset)*.183*Math.max(0,.35-z)**1.68;
   delta[i+1]=Math.cos(z*4+offset)*.137*Math.max(0,Math.abs(pos[i])-.157);
  }
  return new T.BufferAttribute(delta,3);
 });
 mesh.morphTargetsRelative=true;mesh.morphAttributes.position=target;
 mesh.computeBoundingSphere();return mesh;
}

export function shoal(i:number,b:number,t:number,calm:boolean){
 const p=basins[b],small=p.length<10;
 const r=(small?1.06:p.width*.31)*(1+i*.054);
 const a=t*(small?.58:.37)+i*1.571+b;
 const zScale=small?1.35:3.74;
 const event=(t+i*2.84+b)%12;
 const u=Math.min(1,event/1.26),jump=calm?0:4*u*(1-u);
 const x=p.x+(small?-.89:0)+Math.cos(a)*r,z=p.z+p.length*(small?.604:.64)+Math.sin(a)*zScale;
 const yaw=Math.atan2(-r*Math.sin(a),zScale*Math.cos(a));
 return {x,z,y:p.y-.046+.016*Math.sin(t*2+i)+jump*(small?.84:1.37),
  yaw,pitch:calm?0:1.04*(1-2*u)*pulse(event,0,1.26,.24),size:small?.75:1.24,
  ripple:calm?0:pulse(event,1.17,2.52,.29),radius:.21+Math.max(0,event-1.17)*.72};
}
