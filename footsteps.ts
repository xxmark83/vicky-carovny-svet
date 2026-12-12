import type {Game} from './game';
import type {Vec} from './map';
import {distance} from './map';
import {offset} from './walkSurface';
import {surfaceAt} from './soundscape';
import {footArc} from './characterMotion';

export const rigs={
 vicky:{rate:3.5,scale:.8,reach:.254,lift:.185,side:.19,toe:.08,sole:.068,hip:.74,upper:.34,lower:.33},
 chicken:{rate:3.5,scale:.82,reach:.215,lift:.14,side:.2,toe:.1,sole:.09,hip:.57,upper:.48,lower:0},
 wolf:{rate:4.8,scale:1,reach:.176,lift:.128,side:.205,toe:.076,sole:.104,hip:.587,upper:.25,lower:.26}
};
export type Walker=keyof typeof rigs;
export type Contact=Vec & {walker:Walker;time:number;yaw:number;surface:ReturnType<typeof surfaceAt>};
export const trackLimit=72;
export function footSide(walker:Walker,i:number){
 return (i<(walker==='wolf'?2:1)?-1:1)*rigs[walker].side;
}
export function footBase(walker:Walker,i:number){
 return walker==='wolf'?(i%2?.335:-.405):0;
}
function alternate(walker:Walker,i:number){
 return walker==='wolf'?i===1||i===2:i===1;
}

// At full stride, the horizontal travel during support is exactly 2 * reach.
// Use the same distance clock for animation, the sound queue and the tracks.
export function stride(walker:Walker,i:number,phase:number,weight:number){
 const r=rigs[walker];
 const support=r.reach*r.scale*r.rate/Math.PI;
 return footArc(phase+(alternate(walker,i)?Math.PI:0),weight,r.reach,r.lift,support);
}

export function advanceFeet(g:Game,walker:Walker,before:Vec,dt:number,grounded:boolean){
 const wolf=walker==='wolf',p=wolf?g.wolf:g.player,r=rigs[walker];
 const length=distance(p,before);
 const speed=length/Math.max(dt,.001),smooth=1-Math.exp(-dt*12);
 const phase=wolf?g.wolfGait:g.heroGait,next=phase+length*r.rate;
 if(wolf){g.wolfSpeed+=(speed-g.wolfSpeed)*smooth;g.wolfGait=next;}
 else{g.heroSpeed+=(speed-g.heroSpeed)*smooth;g.heroGait=next;}
 if(!grounded||g.mode!=='playing'||length<1e-6||length>1)return;
 // Interpolate the instant of touchdown within this simulation step. At most one
 // half-cycle per ordinary 50 ms update, even when the companion catches up.
 for(let k=Math.floor(phase/Math.PI)+1;k*Math.PI<=next;k++){
  const t=(k*Math.PI-phase)/(next-phase);
  const mid={x:before.x+(p.x-before.x)*t,z:before.z+(p.z-before.z)*t};
  for(let i=0;i<(wolf?4:2);i++){
   if(alternate(walker,i)!==!!(k%2))continue;
   const pos=offset(mid,p.yaw,footSide(walker,i)*r.scale,(footBase(walker,i)+r.reach+r.toe)*r.scale);
   const surface=surfaceAt(g,pos);
   if(!wolf)g.soundQueue.step(surface);
   if(surface!=='sand'&&surface!=='grass')continue;
   // The hind paw often lands in the impression made by the front paw.
   if(wolf&&i%2===0){
    let overlap=false;
    for(let j=g.tracks.length-1;j>=0;j--){
     const old=g.tracks[j];
     if(g.elapsed-old.time>.55)break;
     if(old.walker==='wolf'&&distance(old,pos)<.16){overlap=true;break;}
    }
    if(overlap)continue;
   }
   if(g.tracks.length>=trackLimit)g.tracks.shift();
   g.tracks.push({...pos,walker,surface,yaw:p.yaw,time:g.elapsed-(1-t)*dt});
  }
 }
}
