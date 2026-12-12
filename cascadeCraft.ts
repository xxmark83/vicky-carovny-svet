import {surfacePlane} from './walkSurface';
import {BufferGeometry,Float32BufferAttribute} from 'three';
import {StoryMesh,type Point3} from './storybookMesh';
import {basins} from './riverbank';
import {CASCADES} from './valleyLayout';
import {random} from './map';

const rock=['#415466','#586f78','#687d7a','#41596a','#7f8985'];
const green=['#2e7165','#88b942','#4b943d','#c3d754','#429167'];

// Local coordinates relative to the impact point. Keep the centre of the outlet
// open and let the existing collision surface define where the player can walk.
export function cascadeCraft(index:number,low:boolean){
 const b=basins[index],half=b.width/2,m=new StoryMesh();
 const r=random(17331+index*89),h=CASCADES[index].top-CASCADES[index].bottom;
 function tuft(p:Point3,s:number,flower:boolean){
  for(let i=0;i<(low?5:10);i++){
   const yaw=i*2.39;
   m.leaf(p,yaw,s*(.22+r()*.45),s*(.12+r()*.39),s*.073,green[i%5],s*.21);
  }
  if(flower){
   const bud:Point3=[p[0],p[1]+.55*s,p[2]];
   m.beam(p,bud,.026*s,'#638446');
   for(let j=0;j<7;j++)m.leaf(bud,j*.898,.18*s,.12*s,.088*s,j%2?'#ff8b96':'#ffb4bc',.035);
   m.piece('gem',bud,[.115*s,.18*s,.115*s],'#ffda57');
  }
 }
 for(const side of [-1,1]){
  // Layered basalt and trailing vines replace the hard, vertical seam where
  // the curtain meets the two walls. Every high ledge is inside the cliff.
  for(let j=0;j<Math.ceil(h/1.82);j++){
   const y=j*1.82,span=1.36+r()*1.37,d=.83+r()*1.33;
   const x=side*(half+.5+r()*.98),tilt=r()*.22-.11;
   m.piece('round',[x,y,.06],[span,1.56,d],rock[j%5],tilt,.23*j,.04);
   m.piece('stone',[x,y+.69,d*.34],[span*1.08,.72,d*.8],rock[(j+3)%5],0,tilt,.07);
   m.piece('round',[x,y+.99,d*.55],[span,.32,d*.67],green[j%3],tilt,0,.07);
   const p:Point3=[x-side*.8,y+1.12,d*.93];
   tuft(p,.94+r()*.6,j%3===0);
   if(!low||j%2===0){
    for(let k=0;k<2;k++){
     const px=x-side*k*.92;
     const tip:Point3=[px+.22,y-r()*1.29,d*1.15];
     m.beam([px,y+1.08,d*1.08],tip,.025,'#32634d');
     for(let i=0;i<8;i++){
      const u=i/8;
      m.leaf([px+.22*u,(y+1.08)*(1-u)+tip[1]*u,d*(1.08+u*.07)],i%2?.24:2.91,
       .27*(1-u*.5),-.34,.131,i%3?'#7dc954':'#61a84e',.02);
     }
    }
   }
  }
  function shelf(x:number,z:number,j:number){
   const w=.62+r()*.55,y=.17+r()*.24;
   m.piece('stone',[x,y-.24,z],[w,.59,w*1.43],rock[j%5],.1,r(),.18);
   m.piece('stone',[x,y+.08,z],[w*.87,.37,w*1.29],green[j%3],.09,.2,.11);
   m.piece('stone',[x-side*w*.73,.015,z+.39],[w*.64,.28,w*.77],rock[(j+2)%5],0,j);
   if(!low||j%2===0)tuft([x,y+.32,z],.77+r()*.68,j%3===0);
  }
  // Cover the landward half of the two-metre terrain triangles with
  // smaller fans of grass. Sample the actual face instead of water height.
  const blades=low?19:48;
  for(let i=0;i<blades;i++){
   const along=r()>.45;
   const x=side*(along?half+3.33+r()*1.35:4.71+r()*(half-1.6));
   const z=along?1+r()*16.7:b.length+.6+r()*.9;
   const floor=surfacePlane({inCave:false,desert:false},{x:b.x+x,z:b.z+z},low);
   if(floor.y<b.y+.05||floor.y>b.y+1)continue;
   tuft([x,floor.y-b.y-.04,z],.41+r()*.54,i%5===0);
  }
  for(let i=0;i<13;i++)shelf(side*(half+2.34+Math.sin(i*.94)*.6),2+i*1.28,i);
  for(let i=0;i<Math.ceil(half-1.6);i++)shelf(side*(4.42+i),b.length-.34+r()*.64,i);
  for(let i=0;i<4;i++)shelf(side*(3.74+r()*.56),b.length+i*1.25,4-i);
 }
 return m.finish();
}

// Partial spectrum in the spray, feathered both radially and along its arc.
// Unlike the distant weather rainbow this is visible only in sunlit mist.
export function sprayArc(width:number){
 const pos:number[]=[],colors:number[]=[],idx:number[]=[];
 const bands=[[.68,.4,1],[.36,.63,1],[.29,1,.91],[.54,1,.49],[1,.93,.35],[1,.48,.21],[1,.18,.24]];
 const steps=48;
 for(let j=0;j<9;j++){
  const color=bands[Math.max(0,Math.min(6,j-1))],radius=width*(.36+j*.009);
  for(let k=0;k<=steps;k++){
   const u=k/steps,theta=u*Math.PI;
   pos.push(Math.cos(theta)*radius,Math.sin(theta)*radius*.68-.31,2.4+u*.6);
   colors.push(...color,(j===0||j===8?0:.74)*Math.sin(theta)**.76);
   if(k&&j){
    const i=j*(steps+1)+k;
    idx.push(i-1,i-steps-2,i,i,i-steps-2,i-steps-1);
   }
  }
 }
 const g=new BufferGeometry();
 g.setAttribute('position',new Float32BufferAttribute(pos,3));
 g.setAttribute('color',new Float32BufferAttribute(colors,4));
 g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
 return g;
}
