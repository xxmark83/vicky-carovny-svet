import type {StoryMesh,Point3} from './storybookMesh';

export function market(m:StoryMesh,glass:StoryMesh,index:number,palette:string[],low:boolean){
 const cream='#ffedbc',gold='#ecaa43',wood='#773b28';
 // A striped linen valance with a curved edge on each window.
 for(const side of [-1,1]){
  const cx=1.74*side;
  for(let i=0;i<9;i++){
   const x=cx+(i-4)*.221;
   const tint=i%2?cream:palette[1];
   m.piece('cube',[x,2.64,3.54],[.226,.075,.94],tint,.29);
   m.piece('cube',[x,2.4,3.99],[.226,.24,.082],tint);
   m.piece('stone',[x,2.31,4],[.132,.109,.04],tint);
  }
  for(const s of [-1,1])m.beam([cx+s*.92,2.06,3.1],[cx+s*.92,2.46,4],.036,wood);
  const x=side*3.48;
  m.beam([x,3.27,3.05],[x,3.27,4.14],.052,gold);
  m.beam([x,3.27,4.09],[x,2.38,4.09],.025,wood);
  m.piece('rod',[x,2.21,4.09],[.265,.28,.265],palette[2]);
  glass.piece('round',[x,2.19,4.09],[.224,.29,.224],'#ffe09b');
  m.piece('peak',[x,2.55,4.09],[.35,.29,.35],gold);
  m.piece('stone',[x,1.86,4.09],[.094,.14,.094],gold);
 }
 // A different rooftop silhouette above the lantern maker, fishmonger, gardener and rose cottage.
 const bell=index%2===0;
 if(bell){
  m.piece('cube',[0,6.37,1.3],[1.55,.18,1.35],wood);
  for(const x of [-.54,.54])for(const z of [.86,1.74])
   m.piece('cube',[x,6.93,z],[.12,1.04,.12],gold);
  m.piece('rod',[0,7.44,1.3],[1.05,.17,.98],cream);
  m.piece('peak',[0,8.07,1.3],[1.21,1.22,1.07],palette[0],0,Math.PI/8);
  m.piece('rod',[0,6.94,1.3],[.36,.6,.36],gold);
  m.piece('stone',[0,6.56,1.3],[.11,.12,.11],gold);
 }else{
  m.beam([0,5.9,1.3],[0,8.61,1.3],.057,gold);
  for(let i=0;i<8;i++)m.piece('cube',[.13+i*.204,8.12+i*.024,1.3+Math.sin(i*.89)*.12],[.249,.86-i*.095,.05],i===3?cream:palette[3]);
 }
 m.piece('stone',[0,8.78,1.3],[.127,.2,.127],gold);
 // Twin catenaries of colored glass, leaving a gap for the central rose window.
 for(const side of [-1,1]){
  const point=(u:number):Point3=>[side*(.06+3.94*u),5.63-1.82*u-1.02*Math.sin(u*Math.PI),4.09];
  for(let i=0;i<12;i++){
   m.beam(point(i/12),point((i+1)/12),.022,wood,.025);
   if(i%2!==1)continue;
   const [x,y,z]=point(i/12);
   const tint=[palette[3],'#ffe89e','#f99581','#92f3d9'][(i+index)%4];
   m.piece('rod',[x,y-.068,z],[.052,.124,.052],gold);
   glass.piece('stone',[x,y-.225,z],[.112,.158,.112],tint);
  }
 }
 if(low)return;
 // Baskets of pears and plums stand beside the existing planters.
 for(let k=0;k<2;k++){
  const side=k===0?-1:1,x=side*2.85,z=3.5;
  m.piece('rod',[x,.31,z],[.42,.66,.42],'#a96a39');
  for(const y of [.15,.37,.56])m.piece('rod',[x,y,z],[.456-y*.135,.065,.456-y*.135],gold);
  for(let j=0;j<10;j++){
   const t=j*2.4,r=j*.032;
   const p:Point3=[x+r*Math.cos(t),.76-j*.011,z+r*Math.sin(t)];
   m.piece('round',p,[.121,.132,.122],(index+k)%2?'#ee7141':'#c3d454');
   m.leaf([p[0],p[1]+.1,p[2]],t,.16,.03,.067,'#679147',.04);
  }
 }
}
