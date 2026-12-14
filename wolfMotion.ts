import {MathUtils} from 'three';

// Signed clearance of the lowest paw, in mm, every 1/16 stride on the
// wolf-v1 clips at the phases used in partyMotion. The crossover needs
// its own samples because the supporting leg changes during a blend.
// Keep the gallop's flight phase intact. Only correct its contact arc.
const walk=[-31,-19,-3,36,32,30,-4,-35,-8,14,20,22,21,18,7,-11];
const crossover=[37,8,17,38,22,2,-20,-53,-37,-15,7,15,30,46,50,51];
const run=[0,0,0,0,-5,-13,-41,-34,-22,-23,-6,0,0,0,0,0];

export function pawCorrection(phase:number,walkWeight:number,runWeight:number){
 const moving=walkWeight+runWeight;
 if(moving<=0)return 0;
 const t=phase*8/Math.PI,i=Math.floor(t),u=t-i;
 const a=i&15,b=(i+1)&15;
 const fast=runWeight/moving;
 const left=fast<.5?walk:crossover,right=fast<.5?crossover:run;
 const correction=MathUtils.lerp(MathUtils.lerp(left[a],left[b],u),
  MathUtils.lerp(right[a],right[b],u),fast<.5?fast*2:fast*2-1);
 // A partial weight at low speed leaves room for the stationary stance.
 return -.001*correction*moving*moving;
}
