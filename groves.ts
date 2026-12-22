import {Float32BufferAttribute} from 'three';
import {StoryMesh,type Point3} from './storybookMesh';
import {groundHeight} from './terrain';
import {random,PATH,distance} from './map';
import {BRIDGE,CASTLE,valleyWaterSurface} from './valleyLayout';
import {reservedForestPlace} from './forestPlaces';
import {inBuildLot} from './building';
import {lanternLights} from './bloomLayout';

export type TreeAnchor={kind:string;x:number;z:number;height:number};
const gold='#f5c46b',teal='#22595c';
const leaves=['#245b48','#387c50','#639642','#7faf50','#99bf54'];
const blossom=['#8561bd','#b574da','#ce9bed','#ebc0f6','#ffe2fc'];

export function entranceTrees(trees:TreeAnchor[]){
 const targets=[[-11,-7],[10,1],[-12,-19],[12,6],[-11,-22],[11,-27]];
 const placed:TreeAnchor[]=[];
 for(const [x,z] of targets){
  let best:TreeAnchor|undefined,closest=12;
  for(const tree of trees){
   if(tree.kind!=='tree'||tree.x*x<0||placed.includes(tree))continue;
   const d=Math.hypot(tree.x-x,tree.z-z);
   if(d<closest&&Math.abs(tree.x)>7&&Math.abs(tree.x)<17){closest=d;best=tree;}
  }
  if(best)placed.push(best);
 }
 return placed;
}

// An old branch reaches over each side of the entrance. Its roots are centred
// on an existing tree. Hanging flowers stop high above the walking surface.
export function welcomeGrove(trees:TreeAnchor[],low:boolean){
 const m=new StoryMesh(),r=random(8041);
 const weights:number[]=[];
 // Bend each cluster about its own attachment, never the trunk or roots.
 const weight=(amount:number)=>{while(weights.length<m.vertexCount)weights.push(amount);};
 for(const tree of entranceTrees(trees)){
  const {x,z}=tree,y=groundHeight(tree),side=Math.sign(x);
  const point=(u:number,h:number,d:number):Point3=>[x-side*u,y+h,z+d];
  const bark='#623d34';
  m.beam(point(0,-.22,0),point(.8,5.1,.2),.94,bark);
  m.beam(point(.8,4.7,.2),point(.45,10,-.28),.67,'#784933');
  for(let i=0;i<6;i++){
   const a=i*1.047;
   m.beam(point(.65*Math.sin(a),1.6,.65*Math.cos(a)),point(1.95*Math.sin(a),-.2,1.95*Math.cos(a)),.3,'#76513e');
  }
  // The old gate trees have broad trunks. Asymmetric shelf fungi and
  // climbing ivy provide scale on the side facing the path.
  if(!low){
   for(let j=0;j<4;j++){
    const angle=.29+j*.52+z*.13,h=.72+j*.42;
    const px=.75*Math.cos(angle)+h*.15,pz=.83*Math.sin(angle)+h*.04;
    const w=j%2?.28:.43;
    m.piece('stone',point(px,h-.07,pz),[w,.093,w],'#ffce87');
    m.piece('round',point(px,h,pz),[w,.122,w],j%2?'#e98a3f':'#c95a35',0,j,.09);
   }
   for(let i=0;i<23;i++){
    const h=.09+i*.176,a=i*.196+z*.35;
    const p=point(.15*h+.85*Math.cos(a),h,.04*h+.86*Math.sin(a));
    const yaw=side>0?Math.PI-a:a;
    m.leaf(p,yaw+.79,.32,-.33,.16,leaves[2+i%3],.09);
    m.leaf(p,yaw-.79,.31,-.27,.14,leaves[1+i%3],.11);
   }
   for(let i=0;i<6;i++){
    const a=1.047*i;
    m.piece('stone',point(Math.sin(a)*1.46,.298,Math.cos(a)*1.46),[.47,.24,.45],leaves[1+i%3]);
   }
  }
  weight(0);
  for(const dir of [-1,1]){
   const len=Math.max(3,Math.abs(x)-5.35-r()*1.36);
   const joints=[point(.6,3.8,0),point(2.8,6+dir*.6,dir*1.8),point(len*.69,6.65,dir*2.7),point(len,7.88,dir*3.8)];
   for(let j=1;j<joints.length;j++)m.beam(joints[j-1],joints[j],.78-j*.14,bark);
   weight(0);
   for(let j=0;j<13;j++){
    const u=2.2+r()*(len-1),h=7.1+r()*2.2,v=dir*(2+r()*3);
    const p=point(u,h,v);
    m.piece('stone',p,[1.6+r(),.87+r()*.65,1.8+r()],leaves[j%5],r()*.3,r(),0);
    weight(.15);
    for(let k=0;k<(low?3:12);k++){
     const a=r()*6.28;
     m.leaf([p[0]+Math.cos(a)*1.25,p[1]-.7,p[2]+Math.sin(a)*1.45],a,.68+r()*.6,-.28-r()*.58,.22+r()*.26,leaves[k%5],.14);
    }
   }
   weight(.34);
   for(let j=0;j<(low?9:17);j++){
    const u=1.5+r()*(len-1.6),d=dir*(1.9+r()*2.6),h=6.9+r()*.65;
    const length=.68+r()*2.32,tip=point(u,h-length,d);
    m.beam(point(u,h+.45,d),tip,.036,'#477441');
    weight(.11);
    const flowers=j%3!==0;
    for(let k=0;k<8;k++){
     const s=1-k/10,p=point(u+Math.cos(k*2)*s*.09,h-length*k/7,d+Math.sin(k*2)*s*.11);
     if(flowers)m.piece(k%2?'gem':'stone',p,[s*.3,s*.39,s*.28],blossom[Math.floor(k*.6)],0,j+k);
     else m.leaf(p,k*2,.4*s,-.3*s,.17*s,leaves[k%5],.02);
     weight(.12+.88*(k/7)**2);
    }
    if(j%4===0){
     // Folded petals opening around a pearl on the tip of a hanging bough.
     for(let i=0;i<6;i++)m.leaf(tip,i*Math.PI/3,.25,-.28,.134,i%2?'#ff8b67':'#ffce61',.04);
     m.piece('gem',[tip[0],tip[1]-.224,tip[2]],[.129,.176,.129],'#fff4af');
     weight(1);
    }
   }
  }
 }
 weight(0);
 const geometry=m.finish();
 geometry.setAttribute('sway',new Float32BufferAttribute(weights,1));
 return geometry;
}

export function vergeSites(){
 const rng=random(24701),sites=[];
 for(let i=1;i<PATH.length;i++){
  const a=PATH[i-1],b=PATH[i],len=distance(a,b);
  for(let d=2;d<len;d+=3.8+rng()*4.3){
   const side=rng()>.5?1:-1,off=side*(3.25+rng()*2.5);
   const p={x:a.x+((b.x-a.x)*d-(b.z-a.z)*off)/len,z:a.z+((b.z-a.z)*d+(b.x-a.x)*off)/len};
   if(Math.abs(p.z-BRIDGE.z)<13||distance(p,CASTLE)<23||reservedForestPlace(p,1)||inBuildLot(p,2)||valleyWaterSurface(p)!==undefined)continue;
   sites.push(p);
  }
 }
 return sites;
}

export function woodlandFloor(low:boolean){
 const r=random(3118),cells=new Map<number,StoryMesh>();
 for(const site of vergeSites()){
  const key=Math.floor(site.z/45);
  if(!cells.has(key))cells.set(key,new StoryMesh());
  const m=cells.get(key)!;
  for(let i=0;i<(low?4:8);i++){
   const x=site.x+r()*1.8-.9,z=site.z+r()*1.8-.9,y=groundHeight({x,z});
   for(let k=0;k<7;k++){
    const a=k*2.4+i;
    m.leaf([x,y-.05,z],a,.25+r()*.6,.22+r()*.53,.06+r()*.1,leaves[(i+k)%5],.17);
   }
   if(i<3){
    const s=i===0?1:.42+r()*.45;
    m.beam([x,y,z],[x+.09*s,y+.54*s,z],.085*s,'#fff2ca');
    const cap:Point3=[x+.09*s,y+.55*s,z];
    m.piece('round',cap,[.34*s,.2*s,.34*s],key%3===0?'#eb6157':'#db8050');
    m.piece('stone',[cap[0],cap[1]-.085*s,z],[.34*s,.105*s,.34*s],'#fff4cd');
    for(let j=0;j<(low?3:6);j++){
     const a=j*2.4,b=j===0?0:.19;
     m.piece('stone',[cap[0]+Math.cos(a)*b*s,cap[1]+(b?.136:.18)*s,z+Math.sin(a)*b*s],[.05*s,.025*s,.05*s],'#ffefd3');
    }
   }
  }
 }
 return Array.from(cells.values(),m=>m.finish());
}

export function trailLamps(){
 const m=new StoryMesh(),glass=new StoryMesh();
 for(const {x,y,z} of lanternLights()){
  const at=(h:number):Point3=>[x,y+h,z];
  m.beam(at(-2.78),at(-.28),.132,'#5e3a32');
  m.piece('rod',at(-2.5),[.28,.55,.28],'#596965');
  for(const dy of [-2.2,-.68,-.46])m.piece('rod',at(dy),[.174,.085,.174],gold);
  for(const sign of [-1,1]){
   m.piece('cube',at(sign*.36),[.74,.085,.74],teal);
   m.piece('cube',at(sign*.31),[.61,.045,.61],gold);
   for(const t of [-1,1])m.beam([x+sign*.254,y-.35,z+t*.254],[x+sign*.254,y+.35,z+t*.254],.038,teal);
  }
  glass.piece('cube',at(0),[.5,.61,.5],'#ffd47d');
  m.piece('peak',at(.54),[.52,.38,.52],teal,0,Math.PI/8);
  m.piece('stone',at(.78),[.089,.19,.089],gold);
  for(let j=0;j<4;j++){
   const a=Math.PI*.5*j;
   m.piece('cube',[x+Math.sin(a)*.265,y,z+Math.cos(a)*.265],[.165,.165,.025],'#88511d',0,a,Math.PI*.25);
   glass.piece('stone',[x+Math.sin(a)*.287,y,z+Math.cos(a)*.287],[.067,.105,.067],'#caffea');
  }
 }
 return [m.finish(),glass.finish()];
}
