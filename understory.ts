import {StoryMesh,type Point3} from './storybookMesh';
import {random} from './map';

// One small repeating cluster, rotated and tinted independently at the
// roots of existing trees. All stems stay well below the player's knees.
export function understory(low:boolean){
 const m=new StoryMesh(),r=random(7018);
 for(let k=0;k<4;k++){
  const a=k*1.57+r()*.42,x=Math.cos(a),z=Math.sin(a);
  const p:Point3=[x*.79,.025,z*.79];
  m.beam([.42*x,.51,.42*z],p,.154,'#764831');
  m.beam(p,[1.34*x,-.05,1.34*z],.099,'#563829');
  m.piece('stone',[p[0],.115,p[2]],[.44,.15,.41],'#668731');
  for(let j=0;j<(low?6:15);j++)m.leaf(p,a+j*2.39,.26+r()*.49,.14+r()*.43,.065,j%2?'#3d8449':'#99b541',.145);
  // Three fans of folded sword ferns grow from shaded roots, with
  // sparse bluebell spikes catching sunlight above them.
  if(!low){
   const b:Point3=[x*1.35,.025,z*1.35];
   for(let j=0;j<8;j++){
    const angle=a-1.6+j*.43;
    m.leaf(b,angle,.4+.16*Math.cos(j),.25+.32*Math.sin(j*.42),.095,j%2?'#549e54':'#278265',.21);
   }
   if(k%2===0){
    const top:Point3=[x*1.43,.75,z*1.43];
    m.beam(b,top,.026,'#499357');
    for(let n=0;n<3;n++){
     const flower:Point3=[top[0]+z*(n%2?.07:-.07),top[1]-n*.108,top[2]+x*.07];
     m.piece('gem',flower,[.084,.13,.087],n?'#9386fd':'#e0c3ff',0,0,n%2?.42:-.42);
    }
   }
  }
  if(k%2===0)continue;
  for(let j=0;j<3;j++){
   const h=.208+j*.091;
   const q:Point3=[x*1.03+z*j*.25,h,z*1.03-x*j*.25];
   m.beam([q[0],-.07,q[2]],q,.051,'#ffecb3');
   m.piece('stone',q,[.178,.105,.17],j===1?'#ffc054':'#e45a39');
   if(!low)for(let f=0;f<3;f++)m.piece('gem',[q[0]+Math.sin(f*2.09)*.065,q[1]+.077,q[2]+Math.cos(f*2.09)*.065],[.025,.018,.025],'#fffab7');
  }
 }
 return m.finish();
}
