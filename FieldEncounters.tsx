import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import type {Game} from './game';
import {bunny,clover,stone,camel} from './outdoors';
import {StoryMesh} from './storybookMesh';
import {distance} from './map';

function sprig(){
 const m=new StoryMesh();
 m.beam([0,0,0],[0,.65,0],.04,'#458946');
 for(let i=0;i<3;i++){
  const a=2*Math.PI*i/3;
  const x=-Math.sin(a),y=Math.cos(a);
  for(const s of [-1,1]){
   m.piece('round',[.21*x+s*.076*y,.65+.21*y-s*.076*x,0],[.15,.22,.07],s<0?'#84e83c':'#53cc38',0,0,a-s*.36);
  }
  m.beam([0,.65,.053],[x*.21,.65+y*.21,.06],.018,'#d7f789');
 }
 for(const s of [-1,1])m.leaf([0,.05,0],s*1.6,.33,.2,.16,'#a6db4a');
 return m.finish();
}
function pebble(){
 const m=new StoryMesh();
 m.piece('stone',[0,.21,0],[.48,.33,.39],'#8293ac');
 m.piece('stone',[.18,.32,.11],[.23,.27,.25],'#b9ccdb');
 for(let j=0;j<6;j++)m.leaf([0,0,0],j*1.05,.68,.1,.13,'#6ab539');
 return m.finish();
}
function dromedary(){
 const b=new StoryMesh(),head=new StoryMesh();
 const fur='#e9a658',cream='#ffda91',dark='#623d34',brown='#b06a3b',blue='#00aaab';
 b.piece('round',[0,1.08,-.08],[.55,.55,1.04],fur);
 b.piece('round',[0,1.48,-.21],[.44,.58,.58],'#d78d48',-.21);
 b.piece('round',[0,1.87,-.25],[.23,.23,.29],brown);
 b.beam([0,1,.6],[0,2.1,1.08],.31,fur);
 b.piece('round',[0,1.13,.62],[.38,.42,.41],cream);
 for(const side of [-1,1]){
  for(const z of [-.68,.54]){
   const x=side*.29;
   b.piece('round',[x,.83,z],[.2,.46,.24],fur);
   b.beam([x,.11,z],[x,.83,z],.111,cream);
   b.piece('round',[x,.09,z+.045],[.145,.128,.21],dark);
  }
  // Embroidered saddle cloth, with the single hump left visible.
  b.piece('cube',[side*.478,1.2,-.12],[.095,.56,.94],blue,0,0,side*.13);
  b.piece('cube',[side*.524,1.19,-.12],[.072,.285,.285],'#ffda6d',.79,0,side*.13);
  for(let i=-1;i<=1;i++)b.piece('gem',[side*.512,.9,-.12+i*.32],[.052,.124,.053],'#ff6850');
 }
 b.beam([0,1.3,-.88],[0,.62,-1.16],.055,brown);
 b.piece('round',[0,.57,-1.17],[.084,.18,.082],dark);
 head.piece('round',[0,.08,.04],[.345,.35,.4],fur);
 head.piece('round',[0,-.035,.34],[.32,.22,.31],cream);
 head.piece('round',[0,-.134,.398],[.21,.069,.195],dark);
 head.piece('round',[0,-.168,.363],[.24,.099,.206],cream);
 for(const s of [-1,1]){
  head.piece('round',[s*.27,.33,-.105],[.094,.18,.113],brown,-.23,0,-s*.55);
  head.piece('round',[s*.248,.129,.247],[.082,.103,.08],dark);
  head.piece('round',[s*.27,.16,.31],[.029,.03,.028],'#fffef2');
  head.piece('round',[s*.106,.013,.608],[.045,.04,.034],brown);
 }
 for(let i=0;i<3;i++)head.piece('round',[(i-1)*.089,.36,.13],[.085,.129,.115],brown,.39,0,-.44);
 return [b.finish(),head.finish()];
}

// Two merged meshes per world. No textures, network requests or physics objects.
export function FieldEncounters({game:g,calm}:{game:Game;calm:boolean}){
 const root=useRef<T.Group>(null),a=useRef<T.Mesh>(null),b=useRef<T.Mesh>(null);
 const kit=useMemo(()=>g.desert?dromedary():[sprig(),pebble()],[g.desert]);
 useEffect(()=>()=>kit.forEach(geo=>geo.dispose()),[kit]);
 useFrame(({camera})=>{
  const group=root.current!,first=a.current!,second=b.current!,q=g.outdoors,t=g.elapsed;
  group.visible=g.nature.available&&(g.mode==='playing'||g.mode==='paused')&&!g.inCave&&!g.flying&&!g.landing&&
   (distance(g.player,g.desert?camel:bunny)<26||q.carrying);
  if(!group.visible)return;
  if(g.desert){
   group.position.set(camel.x,g.standing(camel),camel.z);group.rotation.y=1.86;
   const since=Math.min(4,t-q.camelAt);
   const nod=calm?0:Math.sin(t*1.6)*.04+(1-since/4)*Math.sin(since*4)*.185;
   second.position.set(0,2.04,1.08);
   second.rotation.set(.05+nod,T.MathUtils.clamp(Math.atan2(g.player.x-camel.x,g.player.z-camel.z)-1.86,-.77,.77),0,'YXZ');
   return;
  }
  group.position.set(0,0,0);group.rotation.y=0;
  const elapsed=t-q.fedAt;
  second.visible=!q.carrying&&!Number.isFinite(elapsed);
  second.position.set(stone.x,g.standing(stone),stone.z);
  first.visible=elapsed<1.6||elapsed===Infinity;
  if(!first.visible)return;
  const amount=elapsed===Infinity?1:1-T.MathUtils.smoothstep(elapsed,.5,1.59);
  const p=q.carrying?g.player:elapsed===Infinity?clover:bunny;
  const wave=calm?0:Math.sin(t*3)*.06;
  first.position.set(p.x,g.standing(p)+.15+wave,p.z);
  if(q.carrying){
   first.position.x+=.68*camera.matrixWorld.elements[0];first.position.z+=.68*camera.matrixWorld.elements[2];
   first.position.y+=1.03+g.player.y;
  }else if(p===bunny)first.position.y+=.36;
  first.rotation.y=Math.atan2(camera.position.x-p.x,camera.position.z-p.z);
  first.scale.setScalar(amount*(p===clover?1.13:.69));
 });
 return <group ref={root} visible={false}>
  <mesh ref={a} geometry={kit[0]} castShadow receiveShadow><meshStandardMaterial side={T.DoubleSide} vertexColors roughness={.83}/></mesh>
  <mesh ref={b} geometry={kit[1]} castShadow receiveShadow><meshStandardMaterial side={T.DoubleSide} vertexColors roughness={.85}/></mesh>
 </group>;
}
