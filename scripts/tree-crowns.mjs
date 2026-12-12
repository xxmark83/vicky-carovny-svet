import {BufferGeometry,Color,Float32BufferAttribute,Uint8BufferAttribute,Vector3} from 'three';

// Model coordinates are in metres, with the origin at the foot of the trunk.
// A branch and its crown share one endpoint at both distances.
const styles=[
 {bark:'#794a36',sap:'#a4734f',radius:.56,reach:2.52,base:4.46,rise:.51,wide:1.88,
  leaves:['#22674e','#368353','#699d41','#95bd57'],tips:['#afd85a','#7fbc53','#e4de70']},
 {bark:'#d9cdbc',sap:'#fff5cc',radius:.32,reach:1.76,base:4.76,rise:.65,wide:1.37,
  leaves:['#427646','#6b9f4d','#97bd4f','#c4d763'],tips:['#e8eb8d','#bbd852','#a8cc54']},
 {bark:'#67414a',sap:'#995e5a',radius:.43,reach:2.76,base:4.17,rise:.41,wide:1.93,
  leaves:['#a24e79','#ce6392','#f39eb5','#ffc3c9'],tips:['#ffe0d6','#ff96bc','#ffefd7']}
];
const TAU=Math.PI*2;
const point=(p,a,r,h)=>[p[0]+Math.cos(a)*r,p[1]+h,p[2]+Math.sin(a)*r];
export function treeGeometry(kind,far){
 const style=styles[kind],birch=kind===1,cherry=kind===2;
 const xyz=[],rgb=[],index=[],fine=[],paint=new Color();
 let seed=381+kind*147;
 const random=()=>((seed=seed*16807%2147483647)/2147483647);
 function vertex(p,tint,shade=1){
  xyz.push(...p);
  paint.set(tint).multiplyScalar(shade);
  rgb.push(paint.r,paint.g,paint.b);
  return xyz.length/3-1;
 }
 // Consecutive rings follow the bent centreline without internal caps.
 function limb(path,radii,n,tint){
  const first=xyz.length/3;
  for(let i=0;i<path.length;i++){
   const dir=new Vector3(...path[Math.min(i+1,path.length-1)]).sub(new Vector3(...path[Math.max(0,i-1)])).normalize();
   const side=new Vector3(.31,0,1).cross(dir).normalize();
   const cross=dir.clone().cross(side);
   for(let j=0;j<n;j++){
    const a=TAU*j/n,r=radii[i]*(1+.075*Math.sin(j*4.8));
    const q=new Vector3(...path[i]).addScaledVector(side,r*Math.cos(a)).addScaledVector(cross,r*Math.sin(a));
    const k=vertex(q.toArray(),tint,.74+.21*Math.cos(a*3)+.19*i/(path.length-1));
    if(i===0)continue;
    const next=first+i*n+(j+1)%n;
    index.push(k-n,next-n,k,k,next-n,next);
   }
  }
 }
 // Flattened clusters with a notched rim and painted undersides.
 function foliage(p,w,h,d,c,rot,detail=false){
  // Far crowns retain all nine branch tips, heights and colours.
  // A single equatorial ring replaces two bands on the distant silhouette.
  const n=detail?8:5,levels=far?1:detail?4:2;
  const bottom=vertex([p[0],p[1]-h,p[2]],c,.48);
  for(let j=0;j<levels;j++){
   const v=(j+1)/(levels+1),f=Math.sin(Math.PI*v)**.57;
   for(let i=0;i<n;i++){
    const a=rot+(i+j*.5)*TAU/n,kink=Math.sin(i*12.7+rot*14+j*.4);
    const r=f*(1+.135*Math.sin(i*4.15+rot)+.08*kink);
    const y=-Math.cos(Math.PI*v)+kink*.16;
    const k=vertex([p[0]+w*r*Math.sin(a),p[1]+h*y,p[2]+d*r*Math.cos(a)],c,.55+v*.63+.11*kink);
    const next=bottom+1+n*j+(i+1)%n;
    if(j===0)index.push(bottom,next,k);
    else index.push(k-n,next-n,k,k,next-n,next);
   }
  }
  const top=vertex([p[0],p[1]+h,p[2]],c,1.21);
  for(let i=0;i<n;i++)index.push(top,top-n+i,top-n+(i+1)%n);
 }
 function blade(p,a,length,drop,width,c){
  const mid=point(p,a,length*.46,-drop*.36),tip=point(p,a,length,-drop);
  const k=vertex(p,c,.53);
  vertex(point(mid,a+Math.PI/2,width,0),c,.82);
  vertex(point(mid,a-Math.PI/2,width,0),c,.96);
  vertex(tip,c,1.17);
  vertex(point(mid,a,0,width*.5),c,1.02);
  fine.push(k,k+1,k+4,k,k+4,k+2,k+1,k+3,k+4,k+4,k+3,k+2);
 }
 const R=style.radius;
 const trunk=[[0,-.19,0],[.09,1.02,.08],[.23,3.04,-.1],[-.17,4.87,.15],[.19,6.53,0],[.02,style.base+style.rise*8,0]];
 limb(far?[trunk[0],trunk[2],trunk[5]]:trunk,far?[R*1.3,R*.82,.12]:[R*1.55,R,R*.88,R*.71,.23,.09],far?5:10,style.bark);
 if(!far){
  for(let i=0;i<7;i++){
   const a=i*TAU/7;
   limb([trunk[1],point(trunk[0],a,R*1.36,.41),point(trunk[0],a,R*2.7,.12)],[.41*R,.54*R,.065],5,style.bark);
   if(!birch)limb([point(trunk[1],a,R*.95,0),point(trunk[2],a,R*.84,-.12),point(trunk[3],a,R*.67,0)],[.069,.048,.009],3,i%2?style.sap:'#543533');
  }
  if(birch)for(let i=0;i<19;i++){
   const s=1+i*.142,j=Math.floor(s),v=s-j;
   const p=trunk[j].map((x,k)=>x*(1-v)+trunk[j+1][k]*v);
   const a=i*2.4,r=R*(1-.12*(s-1));
   limb([point(p,a-.72,r,-.024),point(p,a,r+.01,0),point(p,a+.88,r,.057)],[.022,.059,.011],4,'#504850');
  }
 }
 for(let i=0;i<9;i++){
  const a=i*2.399+kind*.77,y=style.base+style.rise*i;
  const reach=style.reach*(i===8?.08:i===7?.65:.92+.11*Math.cos(i*3.1));
  const end=point([0,y,0],a,reach,0),root=trunk[y<5.96?2:y<7.7?3:4];
  const elbow=point(root,a,reach*.56,(y-root[1])*.64);
  if(!far||i<5)limb(far?[root,end]:[root,elbow,end],far?[R*.42,.072]:[R*.54,.17,.071],far?3:6,style.bark);
  const w=style.wide*(.94+.08*Math.sin(i*7)),h=birch?1.69:cherry?.85:1.21;
  const tone=style.leaves[i===8?3:i%3+1];
  foliage(end,w,h,w*.92,tone,a,!far);
  if(far)continue;
  for(let j=0;j<3;j++){
   const angle=a-1.6+j*1.6;
   const lobe=point(end,angle,w*.76,j===1?.37:-.21);
   foliage(lobe,w*.54,h*.72,w*.48,style.leaves[(i+j)%3+(j===1?1:0)],angle);
  }
  for(let j=0;j<13;j++){
   const angle=a+TAU*j/13;
   const start=point(end,angle,w*(.73+random()*.21),-h*(.26+random()*.36));
   const drop=birch?.72+random()*.72:.17+random()*.41;
   blade(start,angle,.48+random()*.41,drop,birch?.13:.24,style.leaves[(i+j)%3+1]);
   blade(start,angle+.56,.61,drop*.78,.15,style.tips[j%3]);
   // Break up the outer silhouette with notched, pendant sprays. The two
   // sides vary in length and catch skylight above the darker lower tier.
   if(j%2===0&&(!cherry||j===0||j===6)){
    const root=point(start,angle,.51,-drop*.69);
    const tint=style.tips[(i+j+1)%3];
    blade(root,angle-.73,.48,drop*.71,.132,tint);
    blade(root,angle+.39,.34,drop*.48,.105,style.leaves[2]);
    if(!cherry)blade(point(end,angle,w*.87,h*.29),angle+.32,.94,drop*.46,.18,tint);
   }
   if(cherry&&j%2===0)foliage(point(start,angle,.26,-.38),.21,.26,.23,style.tips[i%3],angle);
  }
 }
 const geo=new BufferGeometry();
 geo.setAttribute('position',new Float32BufferAttribute(xyz,3));
 // Normalized RGBA8 is naturally aligned for WebGPU, including on mobile.
 const packed=new Uint8BufferAttribute(new Uint8Array(rgb.length/3*4),4,true);
 for(let i=0;i<rgb.length;i+=3)packed.setXYZW(i/3,Math.min(rgb[i],1),Math.min(rgb[i+1],1),Math.min(rgb[i+2],1),1);
 geo.setAttribute('color',packed);
 if(fine.length)geo.userData.solidIndexCount=index.length;
 geo.setIndex(index.concat(fine));geo.computeVertexNormals();geo.computeBoundingSphere();geo.computeBoundingBox();
 return geo;
}
