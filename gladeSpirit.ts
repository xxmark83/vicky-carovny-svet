import {MathUtils} from 'three';
import {StoryMesh,type Point3} from './storybookMesh';

export const gladeRadius=16.5;
export const glades=[
 {x:4.08,z:7.54,yaw:-1.07},
 {x:-5.7,z:-26,yaw:1.04},
 {x:56.3,z:-224.7,yaw:.98},
 {x:141,z:-310,yaw:.89}
];

// All body parts are in metres, facing +Z. Split only at moving joints.
export function hartMeshes(){
 const body=new StoryMesh(),head=new StoryMesh(),ears=new StoryMesh(),antlers=new StoryMesh(),tail=new StoryMesh();
 const russet='#b35b33',copper='#d98547',honey='#efb562',ivory='#fff1ce',mahogany='#652f27';
 body.piece('round',[0,1.05,0],[.386,.453,.82],copper,-.04);
 body.piece('round',[0,1.06,-.48],[.41,.481,.47],russet);
 body.piece('round',[0,.907,.014],[.31,.327,.73],ivory);
 body.piece('round',[0,1.15,.42],[.371,.5,.456],copper);
 // White throat, flared winter ruff and overlapping shoulders.
 body.piece('round',[0,1.54,.59],[.28,.627,.331],russet,.37);
 body.piece('round',[0,1.52,.766],[.265,.543,.242],ivory,.34);
 for(const side of [-1,1]){
  for(let j=0;j<4;j++)body.leaf([side*.156,1.77-j*.108,.825-j*.055],side>0?.5:2.66,
   .19,-.38,.13,j%2?'#ffd391':ivory,.01);
  for(let i=0;i<8;i++){
   const z=-.6+i*.135,y=1.19+.108*Math.sin(i*2.7);
   const x=(z<-.32?.388:.372)-.069*Math.abs(Math.sin(i*1.35));
   body.piece('stone',[side*x,y,z],[.045,.049,.067],ivory);
  }
  for(const front of [true,false]){
   const x=side*.205,z=(front?.47:-.545)+side*.069;
   const hip:Point3=[x,1.066,z],knee:Point3=[x*1.11,.58,z+(front?-.042:.17)];
   const heel:Point3=[x*1.14,.32,z-(front?.045:.116)];
   const foot:Point3=[x*1.18,.096,z+(front?.01:-.095)];
   body.piece('round',hip,[.161,front?.36:.451,front?.204:.299],front?copper:russet);
   body.beam(hip,knee,front?.115:.147,copper);
   body.beam(knee,heel,.089,russet);body.beam(heel,foot,.074,ivory);
   body.piece('stone',[foot[0],.083,foot[2]+.024],[.089,.091,.143],mahogany);
  }
 }
 tail.piece('round',[0,.107,-.119],[.131,.144,.235],ivory,.69);
 tail.piece('round',[0,.16,-.089],[.128,.128,.187],copper,.8);
 head.piece('round',[0,.047,.125],[.36,.391,.404],copper);
 head.piece('round',[0,-.061,.254],[.299,.25,.36],honey);
 head.piece('round',[0,-.141,.522],[.2,.162,.213],ivory);
 head.piece('round',[0,-.089,.681],[.126,.085,.081],'#332439');
 head.piece('stone',[-.043,-.063,.747],[.032,.013,.012],ivory);
 head.piece('gem',[0,.229,.465],[.072,.13,.046],ivory,.42);
 for(const s of [-1,1]){
  head.piece('round',[s*.248,.032,.377],[.111,.136,.096],mahogany,0,s*.64);
  head.piece('round',[s*.265,.036,.419],[.082,.1,.078],'#261e35');
  head.piece('stone',[s*.274,.081,.485],[.03,.032,.03],'#ffffe9');
  head.piece('stone',[s*.252,.195,.349],[.078,.033,.039],ivory,0,s*.75,-s*.2);
  ears.piece('round',[s*.372,.36,.065],[.146,.318,.106],russet,0,.03,-s*.92);
  ears.piece('round',[s*.38,.37,.133],[.094,.235,.071],'#ffb490',0,.03,-s*.92);
  const a:Point3=[s*.18,.31,.043],b:Point3=[s*.285,.64,-.07],c:Point3=[s*.58,.9,-.127];
  antlers.beam(a,b,.055,'#b96520');antlers.beam(b,c,.044,'#ffc451');
  antlers.beam(c,[s*.634,1.16,-.194],.028,'#fff797');
  antlers.beam(b,[s*.196,.96,.092],.033,'#ffdb6c');
  antlers.beam(c,[s*.83,1.02,-.087],.023,'#ffdd65');
  antlers.beam([s*.406,.744,-.096],[s*.386,1.14,-.035],.023,'#ffe690');
  for(const [x,y,z] of [[.64,1.16,-.194],[.196,.96,.092],[.83,1.02,-.087],[.386,1.14,-.035]]){
   antlers.piece('gem',[s*x,y,z],[.049,.109,.042],'#fff4b0',.18,0,-s*.25);
  }
  for(let i=0;i<4;i++)head.leaf([s*.16,.28,.194],s>0?i*.42:Math.PI-i*.42,
   .235,.046+i*.024,.077,i%2?'#3e8973':'#7bbc5c',.036);
 }
 antlers.piece('gem',[0,.353,.4],[.079,.128,.074],'#53ffef');
 return [body,head,ears,antlers,tail].map(part=>part.finish());
}

export function spiritPose(x:number,z:number,yaw:number,t:number,calm:boolean){
 const d=Math.hypot(x,z);
 const approach=1-MathUtils.smoothstep(d,4.4,11);
 const turn=Math.atan2(x,z)-yaw;
 const watch=MathUtils.clamp(Math.sin(turn)*1.24,-.84,.84)*MathUtils.smoothstep(Math.cos(turn),-1,-.38);
 const visibility=MathUtils.smoothstep(d,1.31,2.65)*(1-MathUtils.smoothstep(d,12.5,gladeRadius));
 const browse=(1-approach)*(.5+.5*Math.cos(t*1.13));
 return {visibility,approach,
  tilt:(calm?.1:.46)*browse+Math.sin(t*1.64)*.038,
  turn:watch*(.23+approach*.77)+Math.sin(t*1.12)*.063};
}
