import {StoryMesh,type Point3} from './storybookMesh';
import {CASCADES,forestPoint} from './valleyLayout';
import {groundHeight} from './terrain';
import {random} from './map';

const cave=forestPoint({x:17,z:-40});
export const basins=[
 ...CASCADES.map(c=>({x:c.x,y:c.bottom+.1,z:c.z,width:c.width,length:18})),
 {x:cave.x,y:groundHeight(cave)+.05,z:cave.z-1.1,width:5.5,length:7.6}
];

export function riverBank(index:number,low:boolean){
 const {x,y,z,width,length}=basins[index],m=new StoryMesh(x,y,z),r=random(913+index);
 const half=width*.5,small=width<6;
 for(const side of [-1,1]){
  // Shallow steps of slate and moss break the straight edges of the cliffs.
  for(let i=0;i<(small?5:12);i++){
   const height=i*(small?1.1:1.55),px=side*(half+.44+r()*.65),pz=.3+r()*.45;
   const size=(small?.74:1.25)+r()*.4;
   m.piece('round',[px,height,pz-.96],[size,1.12*size,size*1.58],i%2?'#506b76':'#688488',0,r(),.19);
   m.piece('stone',[px,height+size*.81,pz-.73],[size*1.02,.37,size*1.21],'#699d52');
   for(let j=0;j<(low?3:9);j++)m.leaf([px+r()*1.25-.62,height+.87*size,pz+size*.24],r()*3,.86,-r()*1.31,.16,j%2?'#accd59':'#50965c',.19);
  }
  // The downstream edge turns sharply into a narrower stream. Keep every
  // new stone in the existing water footprint and below the walking surface.
  if(!small){
   const edge=random(index+42021);
   for(let i=0;i<9;i++){
    const offset=1.38+i*(half+1.35)/8;
    const px=side*offset,pz=length-.24-.54*edge(),s=.42+edge()*.52;
    m.piece('round',[px,-.08,pz],[s,.19+edge()*.16,s*.88],i%3?'#61928a':'#879f61',0,edge(),.07);
    if(i%2===0)for(let k=0;k<8;k++){
     m.leaf([px,.015,pz-.26],k*2.35,.2+edge()*.24,.18+edge()*.35,.044,k%2?'#8ac357':'#50965c',.16);
    }
    if(i%3===0){
     const pad:Point3=[px,.03,pz-1.08];
     m.piece('rod',pad,[.36,.039,.28],'#489760',0,i);
     for(let j=0;j<9;j++)m.leaf(pad,j*2.4,.09+edge()*.11,.05+edge()*.17,.063,j%2?'#ff8baf':'#ffcbd9',.04);
     m.piece('stone',[px,.13,pz-1.08],[.077,.091,.077],'#ffc759');
    }
   }
  }
  for(let i=0;i<(small?4:9);i++){
   const along=1+(length-2)*i/(small?4:9);
   const p:Point3=[side*(half+(small?.24:2.1)+r()*.4),-.14,along],s=small?.52:.83;
   m.piece('round',p,[s,.24+r()*.45,s*1.55],i%3?'#68958a':'#789b5f',.1,r());
   for(let j=0;j<(low?4:11);j++)m.leaf(p,j*2.39,.33+r()*.41,.35+r()*.67,.061,j%2?'#6caa5c':'#bad769',.29);
   if(i%2===0)for(let k=0;k<3;k++){
    const q:Point3=[p[0]+r()*.54-.27,.82+r()*.56,along+r()*.35];
    m.beam(p,q,.021,'#a5cf74');
    m.piece('rod',q,[.063,.31,.063],'#a85e3c');
   }
  }
  for(let i=0;i<(low?2:5);i++){
   const px=side*(half*(.48+r()*.5)),pz=(.34+r()*.59)*length;
   if(small&&side<0)continue;
   for(let j=0;j<3;j++){
    const s=.24+r()*.23;
    m.piece('rod',[px+j*.48-.44,.022+j*.012,pz+.36*Math.sin(j*2.1)],[s,.034,s*.94],['#479572','#83bf5b','#5ea959'][j],0,i);
   }
   for(let j=0;j<10;j++)m.leaf([px,.079,pz+.3],j*2.4,.15+r()*.14,.09+r()*.25,.096,j%2?'#ff8fc9':'#ffe6e2',.045);
   m.piece('stone',[px,.195,pz+.3],[.096,.125,.096],'#ffcd59');
  }
 }
 return m.finish();
}
