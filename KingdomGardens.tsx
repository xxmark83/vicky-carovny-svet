import {useEffect,useMemo} from 'react';
import {DoubleSide} from 'three';
import {StoryMesh,type Point3} from './storybookMesh';
import {CASTLE} from './valleyLayout';
import {groundHeight} from './terrain';
import {FOREST_COTTAGES} from './forestPlaces';
import {cottageBase} from './valleyCraft';
import {random} from './map';
import type {Game} from './game';
import {useHeroFadeMaterial} from './OcclusionMaterial';

function blossom(m:StoryMesh,p:Point3,s:number,tint:string,a:number){
 const [x,y,z]=p;
 for(let j=0;j<5;j++){
  const t=a+j*Math.PI*.4;
  m.piece('stone',[x+Math.cos(t)*s*.68,y+Math.sin(t)*s*.58,z-Math.sin(t)*s*.24],[s*.55,s*.42,s*.4],tint,-.28,0,t);
 }
 m.piece('stone',[x,y+s*.08,z+s*.24],[s*.39,s*.38,s*.38],'#ffcf51');
}
function entrance(low:boolean){
 const m=new StoryMesh(),r=random(18532);
 for(const side of [-1,1]){
  const x=side<0?-3.23:3.32,z=side<0?8.52:8.56,y=side<0?3.54:3.57;
  const point=(u:number):Point3=>[x+side*u*2.15,y+1.31+1.5*u-.26*Math.sin(u*Math.PI),z-.44*u];
  m.beam([x,y+.56,z],point(0),.033,'#65472c');
  for(let i=0;i<9;i++){
   const p=point(i/9);
   m.beam(p,point((i+1)/9),.089,'#624227');
   m.leaf(p,r()*Math.PI,.38,-.29,.109,i%2?'#74ac42':'#a5cd40');
   if(i%3===0)blossom(m,p,.119,'#ffc6d1',i);
  }
  for(let i=0;i<3;i++)m.piece('gem',[x,y+.64+i*.2,z],[.067,.083,.067],'#febc47');
  // Clusters are baked once along the cherry trees' outer canopy. Keep
  // a clear central arch for the player, wolf and view down the trail.
  const cx=side<0?-5.7:6.5,cz=side<0?-8.6:-12;
  for(let i=0;i<(low?12:24);i++){
   const a=i*2.4,d=1.22+r()*2.2,bx=cx+Math.cos(a)*d,bz=cz+Math.sin(a)*d*.78,by=6.83+r()-.52*d;
   const tint=['#ffafce','#f48cb8','#ffa4c3','#ffcfdc'][i%4];
   m.piece('round',[bx,by,bz],[.82+r()*.54,.64,.92],tint,.1,a,.18);
   for(let j=0;j<5;j++){
    const u=j*2.4+a;
    m.piece('stone',[bx+.81*Math.sin(u),by-r()*.6,bz+.72*Math.cos(u)],[.26,.24,.31],j%2?tint:'#ffe1db',0,a);
   }
  }
 }
 return m.finish();
}
function millBank(){
 const mill=FOREST_COTTAGES[1],m=new StoryMesh(mill.x,cottageBase(mill),mill.z);
 // A shallow stone apron covers the tall exposed masonry on the downslope.
 for(const side of [-1,1]){
  for(let i=0;i<13;i++){
   const j=i%5,x=side*(1.16+j*.52),y=-.3-Math.floor(i/5)*.58,z=3.12+Math.sin(j*.73)*.23;
   m.piece('stone',[x,y,z],[.64,.53,.56],i%2?'#788e8b':'#9caaa0',.18,i);
   for(let k=0;k<4;k++)m.leaf([x,y+.24,z+.32],k*.94,.47,.12,.12,k%2?'#609940':'#99b84e');
   if(i%3===0)blossom(m,[x,y+.36,z+.52],.16,i%2?'#fff5b4':'#ffb291',i);
  }
  m.beam([side*.94,-1.3,4.61],[side*.94,.45,3.05],.07,'#8e5e3a');
 }
 for(let i=0;i<8;i++)m.piece('cube',[0,-.17-i*.27,3+i*.255],[1.81,.32,.32],i%2?'#936238':'#b17f4b');
 return m.finish();
}
function roseCourt(low:boolean){
 const m=new StoryMesh(0,groundHeight(CASTLE),CASTLE.z),r=random(819);
 for(const side of [-1,1]){
  const x=side*9;
  for(let i=0;i<16;i++){
   const a=i*Math.PI/8,px=x+Math.sin(a)*3.16,pz=5+Math.cos(a)*3.16;
   for(const [h,w,tint] of [[.28,.97,'#c7ab8f'],[.74,.81,'#fff0c8'],[1.04,.93,'#ebb45c'],[1.2,1.04,'#fff4d8']] as const)
    m.piece('cube',[px,h,pz],[1.28,h===.28?.66:h===.74?.47:.17,w],tint,0,a);
   m.piece('round',[px,1.4,pz],[.92,.56,.81],i%2?'#427c54':'#629853',0,a);
   for(let j=0;j<(low?2:5);j++){
    const u=a+r()*.31,bx=x+Math.sin(u)*3.52,bz=5+Math.cos(u)*3.52;
    const p:Point3=[bx,1.61+r()*.45,bz];
    m.leaf(p,u,.42,.13,.14,'#adc94c');
    blossom(m,p,.15+r()*.13,['#fa658f','#ffc1c8','#fff5d5'][j%3],u);
   }
  }
  m.piece('rod',[x,.77,5],[3.55,1.6,3.55],'#42704a');
  for(let j=0;j<3;j++){
   const w=2.73-j*.65;
   m.piece('round',[x,1.81+j*1.77,5],[w,1.48,w],['#43845a','#72a849','#a2c151'][j],0,j);
   for(let k=0;k<14;k++){
    const a=k*2.4;
    blossom(m,[x+Math.sin(a)*w*.88,1.88+j*1.77+r()*.73,5+Math.cos(a)*w*.88],.19,k%2?'#fff7b2':'#ffb7d5',a);
   }
  }
  m.piece('gem',[x,7.15,5],[.41,.84,.41],'#ffc04c');
 }
 return m.finish();
}

export function KingdomGardens({game,low}:{game:Game;low:boolean}){
 const beds=useMemo(()=>[entrance(low),roseCourt(low),millBank()],[low]);
 const material=useHeroFadeMaterial(game);
 material.vertexColors=true;material.side=DoubleSide;
 useEffect(()=>()=>beds.forEach(b=>b.dispose()),[beds]);
 return <>{beds.map(g=><mesh key={g.uuid} geometry={g} material={material} receiveShadow dispose={null}/>)}</>;
}
