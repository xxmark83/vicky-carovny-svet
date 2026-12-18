import {MathUtils} from 'three';
import type {Vec} from './map';

export const kingdomRoles=['cottage','mill','dragon','palace','tower','rock','arch','tree','pink','lantern','hare','hedgehog','tortoise','sword','shrine','chest'] as const;
export type KingdomRole=typeof kingdomRoles[number];
export type Friend='hare'|'hedgehog'|'tortoise';
type Bend=(x:number,y:number,z:number)=>[number,number,number];
const ramp=MathUtils.smoothstep;

// Versioned GLBs face +Z. Deform in rest coordinates before any scene scaling.
// Different angular weights at shoulder, wing tip and tail give a delayed stroke.
function span(x:number,y:number,z:number){
 return ramp(Math.abs(x),.104,.20)*ramp(y,-.172,-.085)*ramp(z,-.22,-.13)*(1-ramp(z,.14,.24));
}
export const kingdomShapes:Partial<Record<KingdomRole,Bend[]>>={
 dragon:[
  (x,y,z)=>{
   const a=span(x,y,z),r=Math.max(0,Math.abs(x)-.098);
   return [-Math.sign(x)*(y-.045)*.55*a,r*.62*a,-r*.10*a];
  },
  (x,y,z)=>{
   const a=span(x,y,z)*ramp(Math.abs(x),.22,.47);
   return [0,.054*a,-.048*a];
  },
  (x,y,z)=>{
   const a=ramp(-z,.10,.34)*(1-ramp(y,-.17,-.05));
   return [.12*a,.05*a,-.19*x*a];
  },
  (x,y,z)=>{
   const a=ramp(y,-.025,.058)*ramp(z,.06,.18);
   return [a*(z-.10)*.19,0,-x*a*.19];
  },
  (x,y,z)=>{
   const a=span(x,y,z);
   return [-Math.sign(x)*Math.max(0,Math.abs(x)-.094)*.17*a,-.12*(y-.045)*a,0];
  }
 ],
 hare:[...[-1,1].map(s=>(x:number,y:number):[number,number,number]=>{
  const a=ramp(y,.15,.46)*ramp(s*x,0,.082);
  return [s*a*.052,-.026*a,-.115*a];
 }), (_,y,z)=>{
  const a=ramp(y,-.14,.015);return [0,-a*z*.18,a*(y+.1)*.18];
 }],
 hedgehog:[(x,y,z)=>{
  const a=ramp(y,-.25,.04);return [a*z*.17,.018*a,-a*x*.17];
 },(_,y,z)=>[0,.045*ramp(y,-.4,.15),.026*ramp(z,.075,.29)]],
 tortoise:[(x,_y,z)=>{
  const a=ramp(z,.21,.38);return [a*(z-.18)*.34,.067*a,-a*x*.34];
 },(x,y,z)=>{
  const a=(1-ramp(y,-.25,-.13))*Math.tanh(x*18)*Math.tanh(z*17);
  return [0,a*.021,.055*a];
 }],
 shrine:[(_,y)=>[0,ramp(y,-.169,-.112)*.062,0]]
};

export function nearestSpark(origin:Vec,gems:Vec[],found:Set<number>){
 let out:Vec|undefined,best=Infinity;
 for(let i=0;i<gems.length;i++){
  if(found.has(i))continue;
  const p=gems[i],d=(p.x-origin.x)**2+(p.z-origin.z)**2;
  if(d<best){best=d;out=p;}
 }
 return out;
}

// Close the ground contact at both ends of each hop. The turtle walks
// continuously. All travelling stays inside a small planted patch.
export function greeting(kind:Friend,t:number,attention:number,calm:boolean){
 const bunny=kind==='hare',turtle=kind==='tortoise';
 const cycle=t*(bunny?2.36:turtle?1.12:2.08);
 const hop=calm?0:Math.max(0,Math.sin(cycle))**2;
 const trot=calm?0:Math.sin(cycle*.50);
 return {lift:turtle?0:hop*(bunny?.21:.045)*(.45+attention),
  dx:trot*(turtle?.52:.32)*(1-attention),tilt:calm?0:Math.sin(cycle)*(.035+.056*attention),
  beat:hop,step:calm?0:Math.sin(cycle*2)};
}
