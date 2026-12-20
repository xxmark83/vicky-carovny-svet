import {StoryMesh,type Point3} from './storybookMesh';
const gold='#ffc152',berry='#ef5785',teal='#1598a6',cream='#fff0c9';
export function skyline(rank:number){
 const m=new StoryMesh();
 function turret(x:number,z:number,h:number,r:number,color:string){
  const at=(y:number):Point3=>[x,y,z];
  m.piece('rod',at(h/2-.2),[r,h+.4,r],cream);
  for(const y of [.35,h-.22,h])m.piece('rod',at(y),[r*1.05,.26,r*1.05],y===.35?'#997397':gold);
  for(let j=0;j<7;j++){
   const a=j*Math.PI*2/7;
   m.piece('cube',[x+Math.sin(a)*r*.83,h-1,z+Math.cos(a)*r*.83],[.27,.64,.14],'#4c4880',0,a);
   m.piece('gem',[x+Math.sin(a)*r*.88,h-.98,z+Math.cos(a)*r*.88],[.12,.21,.08],'#ffe37a',0,a);
  }
  m.piece('peak',at(h+r*1.23),[r*1.32,r*2.7,r*1.32],color);
  m.beam(at(h+r*2.3),at(h+r*2.7+.9),.056,gold);
  m.piece('gem',at(h+r*2.7+.98),[.16,.25,.16],gold);
  for(let i=0;i<6;i++)m.piece('cube',[x+.08+i*.14,h+r*2.7+.53+Math.sin(i)*.055,z],[.16,.51-i*.066,.048],i%2?berry:'#ff7d91');
 }
 // Outside the 18 × 18 building lot. Keep the centre clear for the player's own house.
 for(let i=0;i<rank;i++){
  const [x,z,h,r]=[[0,0,3.8,1.22],[-4,.4,3.2,1.06],[4,.4,3.2,1.06],[0,-3.3,6.6,1.54],
   [-7,-2.4,4,1.08],[7,-2.4,4,1.08],[0,-6,9,1.6]][i];
  turret(x,z,h,r,[berry,teal,'#8971dd','#4864c8','#f49052',teal,berry][i]);
  if(i===1||i===2){
   const side=Math.sign(x);
   m.piece('cube',[side*2,1.09,.2],[3,2.4,1.48],'#efccab');
   m.piece('cube',[side*2,2.37,.2],[3,.19,1.58],gold);
   for(let j=0;j<5;j++)m.piece('cube',[side*(.8+j*.56),2.6,.6],[.39,.51,.51],cream);
  }
 }
 return m.finish();
}
export function raft(){
 const m=new StoryMesh();
 for(let side=-1;side<=1;side+=2){
  m.piece('rod',[0,.19,side*3.92],[1.7,.66,1.63],'#875b43');
  m.piece('rod',[0,.54,side*3.92],[1.71,.23,1.61],'#8dd45c');
  for(let j=0;j<24;j++){
   const a=j*2.4,r=1.28+.21*Math.sin(j*4),x=Math.sin(a)*r,z=side*3.92+Math.cos(a)*r;
   m.piece('stone',[x,.62,z],[.2,.23,.19],j%3?'#509b5c':'#b0e766');
   if(j%3===0)m.piece('gem',[x,.85,z],[.1,.14,.12],j%2?berry:cream);
  }
  for(const s of [-1,1]){
   const x=s*1.28,z=side*3.26;
   m.piece('rod',[x,.76,z],[.116,1.56,.116],'#704328');
   m.piece('cube',[x,1.59,z],[.31,.45,.31],'#fff88e');
   m.piece('peak',[x,1.94,z],[.34,.31,.34],teal);
   m.piece('gem',[x,2.12,z],[.09,.14,.09],gold);
  }
 }
 // Tiny lily pads form two coloured eddies on the shallows.
 for(let j=0;j<20;j++){
  const a=j*2.4,x=(j%2?1:-1)*(2.05+.85*Math.cos(a)),z=2.7*Math.sin(a);
  const r=.21+Math.sin(j)*.082;
  m.piece('rod',[x,.56,z],[r,.025,r],j%3?'#5ea949':'#94ca5a');
  if(j%3===0){
   for(let k=0;k<6;k++){
    const u=k*Math.PI/3;
    m.piece('gem',[x+.083*Math.sin(u),.624,z+.083*Math.cos(u)],[.066,.093,.057],k%2?berry:'#ffa7ce',.67,u);
   }
   m.piece('gem',[x,.664,z],[.073,.1,.073],gold);
  }
 }
 // Chamfered boulders and sedges frame a shallow, temporary flood pool.
 for(let i=0;i<60;i++){
  const a=i/60*Math.PI*2;
  if(Math.abs(Math.sin(a))<.32)continue;
  const r=4.07+.15*Math.sin(i*9),x=Math.sin(a)*r,z=Math.cos(a)*r*1.28;
  m.piece('stone',[x,.16,z],[.45,.31,.54],['#476e78','#6e9a98','#81b76b'][i%3]);
  if(i%2)for(let k=-1;k<=1;k++)m.piece('gem',[x+k*.1,.49,z],[.08,.38,.07],'#a2db54',0,a,k*.43);
 }
 return m.finish();
}
export function burrow(){
 const m=new StoryMesh();
 m.piece('cube',[0,.28,0],[1.05,.56,.67],'#a45929');
 m.piece('cube',[0,.61,0],[1.13,.21,.76],'#f99437');
 for(const s of [-1,1])m.piece('cube',[s*.39,.41,0],[.1,.76,.81],gold);
 m.piece('gem',[0,.54,.41],[.18,.23,.1],'#73ffff');
 m.piece('gem',[0,1.26,0],[.26,.39,.26],gold);
 for(let i=0;i<4;i++)m.piece('stone',[Math.sin(i*1.6)*.47,.087,Math.cos(i*1.6)*.51],[.31,.25,.29],'#6baf50');
 return m.finish();
}
export function toyBunny(){
 const m=new StoryMesh();
 m.piece('round',[0,-.17,0],[.28,.28,.31],cream);
 m.piece('round',[0,.1,.1],[.31,.29,.26],cream);
 m.piece('stone',[0,.03,.35],[.05,.04,.05],berry);
 for(const side of [-1,1]){
  m.piece('round',[side*.14,.45,.06],[.09,.26,.09],cream,0,0,-.22*side);
  m.piece('stone',[side*.14,.47,.12],[.053,.17,.04],berry,0,0,-.22*side);
  m.piece('stone',[side*.13,.13,.33],[.045,.055,.04],'#331b3b');
  m.piece('round',[side*.156,-.38,.13],[.125,.1,.19],cream);
 }
 return m.finish();
}
