import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {Point3} from './storybookMesh';

const cream='#fff5cf',honey='#ffb226',jet='#23192c',teal='#107779';
// Bake smooth normals and a warm to cool gradient into each moving part.
// A shared pivot lets the entire row of flight feathers fan out in one draw.
class Down{
 parts:T.BufferGeometry[]=[];
 constructor(private low:boolean){}
 oval(p:Point3,s:Point3,tint:string,rx=0,ry=0,rz=0){
  const n=Math.max(...s)>.27?(this.low?12:22):(this.low?7:11);
  const g=new T.SphereGeometry(1,n,Math.ceil(n*.65));
  const color=new T.Color(tint),v=g.attributes.position,c=[];
  for(let i=0;i<v.count;i++){
   const h=v.getY(i)*.5+.5;
   c.push(color.r*(.82+.18*h),color.g*(.68+.32*h),color.b*(.61+.39*h));
  }
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));
  g.scale(...s);g.rotateX(rx);g.rotateZ(rz);g.rotateY(ry);g.translate(...p);
  this.parts.push(g);
 }
 finish(){
  const g=mergeGeometries(this.parts);
  this.parts.forEach(o=>o.dispose());
  g.computeBoundingSphere();return g;
 }
}

export function duckArt(adult:boolean,low:boolean){
 const body=new Down(low),face=new Down(low),eyes=new Down(low),wing=new Down(low);
 const bill=new Down(low),feet=new Down(low);
 const plumage=adult?'#ffe9c3':'#ffce38',fringe=adult?'#398e87':'#ffe584';
 body.oval([0,.398,-.083],[.384,.369,.539],plumage);
 body.oval([0,.407,.162],[.336,.327,.326],cream);
 for(let j=-1;j<2;j++)body.oval([j*.095,.546,-.526],[.098,.089,.261],j===0?fringe:plumage,.625,j*-.38);
 body.oval([0,.604,.097],[.33,.102,.36],adult?'#3e648e':teal,.18);
 body.oval([0,.572,.459],[.072,.081,.036],honey);
 face.oval([0,.01,0],[.413,.391,.399],plumage);
 face.oval([0,-.095,.055],[.421,.278,.383],adult?'#fff9e9':'#ffe17b');
 face.oval([0,-.15,.202],[.351,.194,.249],cream);
 face.oval([0,-.109,.453],[.181,.065,.141],'#ff8b21',.06);
 bill.oval([0,-.015,.083],[.153,.038,.128],'#ed6319');
 for(const d of [-1,1]){
  face.oval([d*.056,-.056,.499],[.014,.009,.025],'#ab5217',.1);
  face.oval([d*.309,-.091,.331],[.071,.037,.021],'#ff977b',0,d*.803);
  eyes.oval([d*.189,0,.369],[.086,.11,.053],jet,0,d*.49);
  eyes.oval([d*.196,-.042,.403],[.049,.045,.02],'#854629',0,d*.49);
  eyes.oval([d*.191-.023,.036,.424],[.027,.032,.017],'#ffffff');
  eyes.oval([d*.191+.021,-.039,.425],[.012,.013,.008],cream);
  face.oval([d*.193,.191,.297],[.063,.017,.024],adult?'#975138':'#c9761e',0,d*.57,-d*.14);
 }
 if(adult){
  // A fan of turquoise feathers and a five-petalled waterlily.
  for(let j=-1;j<=1;j++){
   face.oval([.088*j,.39,-.083],[.061,.205,.048],j===0?teal:'#72ccbc',-.47,0,-.36*j);
   face.oval([.133*j,.536,-.157],[.029,.041,.028],honey);
  }
  for(let k=0;k<5;k++){
   const a=k*Math.PI*.4;
   face.oval([.263+.067*Math.sin(a),.265+.067*Math.cos(a),.194],[.046,.075,.039],'#ff85aa',0,0,-a);
  }
  face.oval([.263,.265,.224],[.057,.059,.047],honey);
 }else{
  face.oval([-.04,.367,-.046],[.073,.176,.058],honey,-.66,0,.32);
  face.oval([.057,.35,-.061],[.066,.136,.049],'#ffe063',-.55,0,-.51);
 }
 wing.oval([.037,-.063,-.104],[.131,.219,.311],adult?teal:plumage,.27);
 for(let j=0;j<4;j++)wing.oval([.11,-.115+j*.049,-.224-j*.049],[.062,.062,.223],
  adult?['#23497a','#397597','#659eb1','#98ddca'][j]:j%2?fringe:honey,.41-j*.192);
 if(!low)for(let j=0;j<3;j++)wing.oval([.16,.007-.045*j,-.13-.027*j],[.02,.022,.069],cream,.11);
 feet.oval([0,-.032,0],[.039,.105,.041],'#eb6e1d');
 for(let i=-1;i<=1;i++)feet.oval([i*.036,-.1,.059],[.042,.032,.104],'#ff8311',0,.31*i);
 return {body:body.finish(),face:face.finish(),eyes:eyes.finish(),wing:wing.finish(),bill:bill.finish(),feet:feet.finish()};
}
