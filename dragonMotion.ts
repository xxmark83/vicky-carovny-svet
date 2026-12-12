import type {PartyModel} from './partyModels';
import {MathUtils} from 'three';
import {blink} from './characterMotion';
import type {Point3} from './storybookMesh';
type Shape=(x:number,y:number,z:number)=>Point3;
const fade=MathUtils.smoothstep;
export function starDragonRig():Shape[]{
 const wing=(x:number,y:number,z:number)=>fade(Math.abs(x),.094,.184)
  *fade(y,-.235,-.12)*(1-fade(y,.136,.198))*(1-fade(z,.153,.202));
 const head=(y:number)=>fade(y,.086,.18);
 return [
  // Hinge and fold the thin wing membranes behind the shoulders.
  (x,y,z)=>[0,(Math.abs(x)-.1)*wing(x,y,z),-(y+.18)*wing(x,y,z)*.28],
  (x,y,z)=>[(Math.sign(x)*.1-x)*wing(x,y,z),(y+.052)*-wing(x,y,z),0],
  (x,y)=>[-(y-.1)*head(y)*.29,x*head(y)*.29,-x*.04*head(y)],
  (_x,y,z)=>[0,-(z-.169)*head(y)*.21,(y-.14)*head(y)*.21],
  (x,y)=>{
   const w=fade(y,.11,.21)*fade(Math.abs(x),.177,.246)*(1-fade(y,.33,.41));
   return [0,.054*w,-.042*w];
  },
  (x,y,z)=>{
   const mouth=fade(z,.346,.402)*fade(y,.112,.166)*(1-fade(y,.18,.224));
   return [x*mouth*.11,mouth*fade(Math.abs(x),.027,.1)*.025,0];
  },
  (x,_y,z)=>{
   const w=fade(-z,.12,.43);
   return [w*.078,w*.061,w*x*.18];
  },
  (x,y,z)=>{
   const w=fade(z,.14,.29)*fade(y,-.36,-.23)*(1-fade(y,-.105,.035));
   return [x*w*.13,.066*w,.044*w];
  },
  (x,y,z)=>{
   const jaw=fade(z,.288,.389)*fade(y,.054,.134)*(1-fade(y,.164,.19))*(1-fade(Math.abs(x),.059,.128));
   return [0,-.021*jaw,-.007*jaw];
  }
 ];
}
export function poseDragon(actor:PartyModel,t:number,fly:number,joy:number,calm:boolean,voice=0){
 const m=actor.shape,flap=t*7.9;
 const a=.08+Math.sin(flap)*(calm?.071:.25+.63*fly);
 m[0]=Math.sin(a);m[1]=1-Math.cos(a);
 m[2]=(calm?.07:.32+.42*joy)*Math.sin(t*1.72);
 m[3]=(.32+.49*joy)*Math.sin(t*3.86);
 m[4]=calm?0:Math.pow(Math.max(0,Math.sin(t*2.7)),6);
 m[8]=voice;m[3]+=.12*voice;
 m[5]=.22+.78*joy;m[6]=calm?0:Math.sin(t*2.39);
 m[7]=Math.max(0,Math.sin(t*3.4))*joy;
 if(actor.face){
  actor.face.close.value=1-blink(t,3.8,.4);
  actor.face.joy.value=joy;actor.face.rim.value=.1+fly*.22;
 }
}
