import {MathUtils} from 'three';

export function blink(time:number,period:number,offset=0){
 const age=(time+offset)%period;
 const amount=Math.max(0,1-Math.abs(age-(period-.19))/.105);
 return 1-.93*MathUtils.smoothstep(amount,0,1);
}

// During contact the foot travels backwards in model space. On recovery it lifts and comes forward.
export function footArc(phase:number,weight:number,reach:number,lift:number,contact=.62){
 const cycle=((phase/(2*Math.PI))%1+1)%1;
 if(cycle<contact)return {z:reach*weight*(1-2*cycle/contact),lift:0};
 const t=(cycle-contact)/(1-contact);
 return {z:MathUtils.lerp(-reach,reach,MathUtils.smoothstep(t,0,1))*weight,
  lift:Math.sin(Math.PI*t)*lift*weight};
}

export function legAngles(z:number,down:number,upper:number,lower:number,direction=1){
 const distance=MathUtils.clamp(Math.hypot(z,down),Math.abs(upper-lower)+.0001,upper+lower-.0001);
 const bend=direction*(Math.PI-Math.acos(MathUtils.clamp(
  (upper*upper+lower*lower-distance*distance)/(2*upper*lower),-1,1)));
 const hip=Math.atan2(-z,down)-Math.atan2(lower*Math.sin(bend),upper+lower*Math.cos(bend));
 return {hip,bend};
}
