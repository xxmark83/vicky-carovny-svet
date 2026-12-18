import {MathUtils} from 'three';
import {guardNames,skyFriends,type DreamRole} from './dreamCatalog';
import type {PartyModel} from './partyModels';
import type {Enemy} from './game';
type Shape=(x:number,y:number,z:number)=>[number,number,number];
const ramp=MathUtils.smoothstep;
const tilt:Shape=(x,y)=>{const a=ramp(y,.34,.63)*.115;return [a*(y-.52),-a*x,0];};
const swing:Shape=(x,y)=>{
 const arm=ramp(Math.abs(x),.135,.3)*ramp(y,.09,.22)*(1-ramp(y,.42,.64));
 return [Math.sign(x)*.016*arm,.052*arm,.082*arm];
};
const stride:Shape=(x,y)=>{
 const phase=(1-ramp(y,.04,.32))*Math.tanh(x*22);
 return [0,0,.105*phase];
};
const wings:Shape=(x,y)=>{
 const reach=ramp(Math.abs(x),.22,.55);
 return [-.03*reach*Math.sign(x),(.11+.044*y)*reach,-.035*reach];
};
export const dreamPoses:Partial<Record<DreamRole,Shape[]>>={
 spark:[(x,y)=>{
   const w=ramp(Math.abs(x),.22,.415)*(1-ramp(y,.42,.6))*ramp(y,.15,.3);
   return [-.045*w*Math.sign(x),.112*w,-.05*w];
  },tilt],
 golem:[swing,tilt],bot:[swing,tilt],pixie:[swing,tilt],
 pup:[(x,y,z)=>{const a=ramp(y,.69,.97)*ramp(Math.abs(x),.09,.21);return [a*.045*Math.sign(x),-.023*a,.071*a-z*.06*a];},tilt]
};
for(const id of Object.keys(guardNames) as DreamRole[])dreamPoses[id]=[stride,id==='moth'?wings:swing,tilt];
for(const id of skyFriends.flat())dreamPoses[id]=[wings];

export function poseDreamGuard(a:PartyModel,e:Enemy,t:number,calm:boolean,phase:number){
 const free=e.hp<=0,charge=e.windup>0?1-e.windup/e.windupMax:0;
 const lively=calm?0:1,flutter=a.role==='moth';
 a.shape[0]=lively*(free?0:Math.sin(e.gait));
 a.shape[1]=lively*(free?.7+.3*Math.sin(t*7):flutter?Math.sin(t*9):charge+.2*Math.sin(t*3+e.id));
 a.shape[2]=lively*(free?Math.sin(t*5):.27*Math.sin(t*2+e.id));
 const {Look,PawL,PawR,StepL,StepR}=a.bones;
 if(Look){
  const stride=free||flutter?0:lively*.145*Math.sin(e.gait);
  const reach=lively*(free?.33+.15*Math.sin(t*5):charge*.39);
  Look.rotation.set(lively*(.06*Math.sin(t*3+e.id)-.14*charge),lively*.125*Math.sin(t*1.73+e.id),0);
  PawL.rotation.set(reach-stride,0,reach);PawR.rotation.set(reach+stride,0,-reach);
  StepL.rotation.x=stride;StepR.rotation.x=-stride;
 }
 const hot=e.type===2&&phase===2;
 a.material.emissive.set(free?0x52ffbf:e.hit>0?0xffe6a3:hot?0xff6226:0xffb331);
 a.material.emissiveIntensity=free?.27:e.hit>0?.47:charge*.25+(hot?.18:0);
}
