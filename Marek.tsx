import {useMemo} from 'react';
import {Color,Float32BufferAttribute,SphereGeometry} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Tapered tousled locks, merged so the hair uses one draw per pass.
function haircut(){
 const parts:SphereGeometry[]=[];
 function lock(x:number,y:number,z:number,w:number,h:number,d:number,angle:number,color:string){
  const g=new SphereGeometry(1,14,10);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)*(1+.29*p.getY(i)));
  g.scale(w,h,d).rotateZ(angle).translate(x,y,z);
  const tint=new Color(color),rgb=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++)tint.toArray(rgb,i*3);
  g.setAttribute('color',new Float32BufferAttribute(rgb,3));parts.push(g);
 }
 lock(0,.14,-.095,.399,.325,.335,0,'#61341f');
 lock(0,.035,-.21,.34,.27,.198,0,'#562d21');
 for(const s of [-1,1]){
  lock(.322*s,.12,.038,.078,.18,.173,s*.19,'#67361f');
  lock(.34*s,.078,-.084,.062,.197,.167,-s*.2,'#573023');
 }
 for(let i=0;i<6;i++)lock(-.27+i*.106,.29+.022*Math.sin(i),.227-Math.abs(i-2.5)*.032,
  .092,.172+.025*Math.cos(i),.116,i<4?-.68:.45,['#774125','#89502d','#743c23'][i%3]);
 lock(-.074,.416,.034,.22,.085,.185,.25,'#854928');
 lock(.127,.393,-.064,.185,.083,.176,-.32,'#71391e');
 const hair=mergeGeometries(parts)!;parts.forEach(p=>p.dispose());return hair;
}
export function ShortHair(){
 const hair=useMemo(haircut,[]);
 return <mesh geometry={hair} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={.83}/></mesh>;
}
export function MarekPortrait(){
 return <svg className="vicky-portrait" viewBox="0 0 64 64" aria-hidden="true">
  <circle cx="32" cy="32" r="31" fill="#ffda82"/><circle cx="32" cy="32" r="28.5" fill="#175463"/>
  <path fill="#257fb6" d="M12 52Q32 37 52 52Q32 70 12 52"/>
  <path fill="#ffb940" d="M19 48L32 57L45 48L40 44H24Z"/>
  <path fill="#562b1f" d="M11 33Q4 14 20 9L17 5L31 8Q53 3 54 28L50 40H15Z"/>
  <g fill="#e69f70"><circle cx="13" cy="34" r="5"/><circle cx="51" cy="34" r="5"/></g>
  <rect x="14" y="13" width="36" height="37" rx="16" fill="#ffcc9a"/>
  <path fill="#743b21" d="M12 34Q7 7 28 10Q54 3 52 33L43 21L35 25L37 19L22 27L24 21Z"/>
  <path fill="#a66031" d="M15 19Q20 9 37 12L27 17L29 14Z"/>
  {[24,40].map(x=><g key={x}><path d={'M'+(x-4)+' 29q4-3 8-1'} fill="none" stroke="#753f2e" strokeWidth="1.8" strokeLinecap="round"/><ellipse cx={x} cy="34.5" rx="3.3" ry="4.3" fill="#203841"/><circle cx={x+1} cy="33" r="1.25" fill="white"/><ellipse cx={x+(x<32?-4:4)} cy="40" rx="3.4" ry="1.8" fill="#f3a078"/></g>)}
  <path d="M27 41Q32 47 37 41" fill="#a14836" stroke="#a14836" strokeLinecap="round"/>
 </svg>;
}
