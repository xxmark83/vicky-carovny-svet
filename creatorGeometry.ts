import {BoxGeometry,Color,Float32BufferAttribute,Vector3,type BufferGeometry} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {isDoor,isTrack,type Piece} from './creatorCatalog';
// Grid-aware dimensions. Tall single pieces keep the same one-tile footprint.
export function sizeFor(p:Piece):[number,number,number]{
 const s=p.shape;
 if(s==='door')return [.98,1.98,.24];
 if(s==='arch'||s==='portal')return [1.32,2.13,.53];
 if(s==='gate'||s==='fence'||s==='hedge'||s==='wall')return [1,.92,.3];
 if(s==='window'||s==='round')return [.99,.99,.38];
 if(s==='roof')return [1,.52,1];
 if(s==='stairs')return [1,1,1];
 if(s==='ridge')return [1,.36,1];
 if(s==='bridge')return [1,.65,1];
 if(s==='rug'||isTrack(s))return [1,s==='rug'?.04:.115,1];
 if(s==='seat')return [.96,1.06,.87];
 if(s==='swing')return [1.67,2.22,1.22];
 if(s==='slide')return [1.18,1.72,2.4];
 if(s==='bounce')return [1.6,.38,1.6];
 if(s==='tree')return [1.27,1.72,1.24];
 if(s==='spire'||s==='flag'||s==='sign'||s==='lamp'&&p.family===4)return [.93,1.59,.88];
 if(s==='bed')return [.98,.76,1.45];
 if(s==='feed')return [.95,.59,.79];
 if(s==='ball'||s==='cake')return [.7,.62,.7];
 return [.96,.99,.94];
}
export function normalizeToy(g:BufferGeometry,p:Piece){
 const geo=g.clone();geo.computeBoundingBox();
 const bounds=geo.boundingBox!,sz=bounds.getSize(new Vector3()),mid=bounds.getCenter(new Vector3());
 const [w,h,d]=sizeFor(p),s=p.shape;
 const fit=isDoor(s)||isTrack(s)||['roof','stairs','bridge','fence','window','hedge','rug','wall','arch','swing','slide','seat','portal','round','bounce'].includes(s);
 const k=Math.min(w/sz.x,h/sz.y,d/sz.z);
 geo.translate(-mid.x,-bounds.min.y,-mid.z);
 if(fit)geo.scale(w/sz.x,h/sz.y,d/sz.z);else geo.scale(k,k,k);
 if(s==='ridge')geo.translate(0,.37,0);
 geo.translate(0,-.5,0);geo.computeBoundingBox();geo.computeBoundingSphere();return geo;
}
// Inexpensive, recognisable placement silhouettes, also used without a network.
export function creatorGeometry(p:Piece){
 const [w,h,d]=sizeFor(p),bits:BoxGeometry[]=[],s=p.shape;
 const box=(x:number,y:number,z:number,a:number,b:number,c:number,paint=p.color)=>{
  const g=new BoxGeometry(a,b,c).translate(x,y-.5,z),color=new Color(paint);
  const buffer=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<buffer.length;i+=3)color.toArray(buffer,i);
  g.setAttribute('color',new Float32BufferAttribute(buffer,3));bits.push(g);
 };
 const wood='#a05e3c',gold='#ffd162';
 if(s==='rock'){
  for(const x of [-.24,.24]){
   for(let j=-2;j<=2;j++)box(x,.08+.025*j*j,j*.19,.085,.075,.21,wood);
   for(const z of [-.25,.25])box(x,.31,z,.09,.38,.1,wood);
  }
  box(0,.52,0,.58,.31,.74,'#b86e39');box(0,.68,-.08,.61,.09,.4,'#16b6bf');
  box(0,.8,.25,.3,.49,.28,wood);box(0,1,.34,.36,.25,.33,'#f3a156');
  box(0,.965,.535,.31,.16,.17,'#ffe0ae');
  for(const x of [-.15,.15]){
   box(x,1.05,.41,.09,.075,.075,'#2c2131');box(x,1.16,.27,.078,.15,.13,wood);
   box(x*.53,.99,.624,.038,.035,.02,'#70342c');
   box(x*2,.68,0,.045,.18,.1,gold);
  }
  for(let i=0;i<5;i++)box(0,1.12-.069*i,.18-.018*i,.16,.1,.13,'#6b342f');
  for(let i=0;i<4;i++)box(0,.62-.07*i,-.41-.037*i,.13,.105,.15,'#65382d');
 }else if(s==='window'||s==='arch'||s==='portal'||s==='swing'||s==='round'){
  for(const a of [-1,1])box(a*(w*.5-.07),h/2,0,.14,h,.2,wood);
  box(0,h-.08,0,w,.16,.28);
  if(s==='window'||s==='round')box(0,h/2,0,w*.7,h*.76,.12,'#8bddeb');
  if(s==='swing')box(0,.52,0,.77,.13,.55,gold);
 }else if(isTrack(s)){
  for(let i=0;i<4;i++)box(0,.033,i*.25-.375,.86,.066,.136,wood);
  for(const a of [-1,1])box(a*.27,.09,0,.07,.07,1,'#a4bfcb');
 }else if(s==='roof'||s==='stairs'||s==='slide'){
  for(let i=0;i<4;i++)box(0,(i+1)*h/8,(.375-i*.25)*d,w,(i+1)*h/4,d/4);
 }else if(s==='seat'||s==='desk'||s==='bridge'){
  box(0,.43,0,w,.15,d);if(s==='seat')box(0,.75,-.33,w,.5,.18);
  for(const x of [-1,1])box(.36*x,.2,0,.1,.4,d*.75,wood);
 }else if(s==='flower'||s==='tree'||s==='lamp'||s==='spire'){
  box(0,.35*h,0,w*.28,h*.7,d*.28,wood);box(0,h*.72,0,w*.78,h*.56,d*.78,s==='lamp'?gold:p.color);
 }else{
  box(0,h*.5,0,w,h,d);if(isDoor(s))box(w*.31,h*.49,d*.53,.13,.13,.105,gold);
 }
 const g=mergeGeometries(bits)!;for(const b of bits)b.dispose();return g;
}
export function faceStep(x:number,y:number,z:number){
 if(Math.abs(y)>=Math.max(Math.abs(x),Math.abs(z)))return {x:0,y:Math.sign(y),z:0};
 return Math.abs(x)>Math.abs(z)?{x:Math.sign(x),y:0,z:0}:{x:0,y:0,z:Math.sign(z)};
}
