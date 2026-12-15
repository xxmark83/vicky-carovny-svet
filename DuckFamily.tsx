import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import type {Game} from './game';
import {familyAt,featherAt,lastStep,nest,shore} from './featherTrail';
import {basins} from './riverbank';
import {duckArt} from './duckArt';
import {distance} from './map';
import {surfacePlane} from './walkSurface';
import {ease,pulse,shortest} from './wolfSong';
import {halo} from './glowTextures';
import {StoryMesh} from './storybookMesh';
import {lightWeather} from './mist';

type Props={game:Game;low:boolean;calm:boolean};
const waterY=basins.at(-1)!.y;
const sign=[-1,1];

function Duck({game,low,calm,adult}:Props&{adult:boolean}){
 const root=useRef<T.Group>(null),head=useRef<T.Group>(null),eyes=useRef<T.Mesh>(null),bill=useRef<T.Mesh>(null);
 const wings=useRef<Array<T.Mesh|null>>([]),feet=useRef<Array<T.Mesh|null>>([]);
 const model=useMemo(()=>duckArt(adult,low),[adult,low]);
 const paint=useMemo(()=>new T.MeshStandardMaterial({roughness:.71,vertexColors:true}),[]);
 const shadow=useRef<T.Mesh>(null);
 const shade=useMemo(()=>halo(),[]);
 const init=useRef(true);
 useEffect(()=>()=>{Object.values(model).forEach(g=>g.dispose());},[model]);
 useEffect(()=>()=>{paint.dispose();shade.dispose();},[paint,shade]);
 useFrame(({camera},dt)=>{
  const o=root.current!,q=game.trail,t=game.elapsed;
  const age=q.shot?t-q.shot.at:Infinity;
  const {mother,child,hello,hop,swim,push}=familyAt(t,q.step,age);
  const p=adult?mother:child,water=adult?1:push;
  const d=Math.hypot(p.x-camera.position.x,p.z-camera.position.z);
  o.visible=d<(low?25:42);
  if(!o.visible){init.current=true;return;}
  const ground=surfacePlane(game,p,low).y;
  const walking=!adult&&q.running&&q.active;
  const scale=adult?1.31:.87;
  const phase=q.step*5.96,step=walking?Math.sin(phase):0;
  const lift=hop+(walking?.092*Math.abs(step):0);
  const afloat=waterY-.236*scale+.019*Math.sin(t*3.1+(adult?1.8:0));
  o.position.set(p.x,T.MathUtils.lerp(ground,afloat,water)+lift,p.z);
  const turnTo=Math.atan2(game.player.x-p.x,game.player.z-p.z);
  // The parent notices the approaching child, then turns back towards
  // the duckling as it enters the water. Give the head a slight lead.
  const approach=adult&&!calm&&!q.complete?(1-ease((distance(p,game.player)-3)/6))*(1-ease((q.step-15)/9)):0;
  const idle=.43+.16*Math.sin(t*.91);
  const attention=.86*Math.sin(turnTo-idle)*approach*ease(distance(p,game.player));
  const angle=adult?idle+attention*.48+.19*hello:q.complete?
   Math.PI+.19+(2.81-hello*.37)*swim:walking?Math.PI-(featherAt(q.step+1).x-p.x):
   distance(p,game.player)<7?turnTo:.34*Math.sin(t*.77);
  const delta=game.mode==='paused'?0:Math.min(dt,.2);
  o.rotation.y+=shortest(angle-o.rotation.y)*(init.current||q.shot?1:1-Math.exp(-delta*8));
  init.current=false;
  o.rotation.z=.061*step+.035*Math.sin(t*2.7)*water;
  const tilt=adult?-1:1;
  head.current!.rotation.set(.045*Math.sin(t*3.4)+hello*(adult?.096:-.125),
   adult?.16*Math.sin(t*1.72)+.18*hello+attention*.52:-hello*.18+.11*Math.cos(t*2.1),
   .078*Math.cos(t*1.93)+tilt*hello*.19);
  const blink=q.shot?0:pulse((t+(adult?1.6:.39))%4.17,1.4,1.59,.07);
  eyes.current!.scale.y=1-.90*Math.max(blink,hello*pulse(age,3.23,3.81,.22));
  const chirp=adult?pulse(age,1.04,2.4,.29):Math.max(pulse(age,.02,.72,.15),pulse(t%6,2.5,3.35,.2));
  bill.current!.rotation.x=chirp*(.21+.17*Math.sin(t*25));
  for(let j=0;j<2;j++){
   const flap=calm?0:hop*1.7+(walking?.44:adult?hello*.54:.06);
   wings.current[j]!.rotation.z=sign[j]*(.08+flap*(.79+.41*Math.sin(t*18)));
   feet.current[j]!.rotation.x=step*sign[j]*.79-hop*.62;
   feet.current[j]!.visible=water<.5;
  }
  const lamp=lightWeather(game).lamp;
  paint.emissive.setRGB(.073*lamp,.043*lamp,.029*lamp);
  shadow.current!.visible=water<.5;
  shadow.current!.position.y=(ground-o.position.y+.03)/scale;
 });
 return <group ref={root} scale={adult?1.31:.87} visible={false}>
  <mesh ref={shadow} rotation={[-Math.PI/2,0,0]}>
   <planeGeometry args={[1.45,1.45]}/><meshBasicMaterial transparent map={shade} color="#201831" opacity={.65} depthWrite={false}/>
  </mesh>
  <group dispose={null}>
   <mesh material={paint} geometry={model.body} castShadow={!low}/>
   <group ref={head} position={[0,.913,.163]}>
    <mesh material={paint} geometry={model.face} castShadow={!low}/>
    <mesh material={paint} ref={eyes} geometry={model.eyes} position={[0,.034,0]}/>
    <mesh material={paint} ref={bill} geometry={model.bill} position={[0,-.147,.389]}/>
   </group>
   {sign.map((s,i)=><group key={i}>
    <mesh material={paint} geometry={model.wing} ref={o=>{wings.current[i]=o;}} position={[.284*s,.503,-.023]} scale={[s,1,1]}/>
    <mesh material={paint} geometry={model.feet} ref={o=>{feet.current[i]=o;}} position={[.139*s,.133,-.048]}/>
   </group>)}
  </group>
 </group>;
}

export function goldenFeather(){
 const m=new StoryMesh();
 m.beam([0,-.37,0],[0,.354,0],.017,'#ffc035');
 for(let i=0;i<7;i++)for(const d of sign){
  const s=.118*Math.sin((i+1)*Math.PI/8);
  m.piece('stone',[d*s*.63,-.182+i*.079,0],[s,.054,.03],d>0?'#ffd647':'#fff3a4',0,0,d*.56);
 }
 return m.finish();
}

function Feathers({game,calm,low}:Props){
 const birds=useRef<T.InstancedMesh>(null),sparks=useRef<T.InstancedMesh>(null);
 const [feather,glint,o]=useMemo(()=>[goldenFeather(),halo(true),new T.Object3D()] as const,[]);
 useEffect(()=>()=>{feather.dispose();glint.dispose();},[feather,glint]);
 useFrame(({camera})=>{
  const q=game.trail,t=game.elapsed,at=q.shot?t-q.shot.at:-1;
  const flies=birds.current!,stars=sparks.current!;
  let n=0;
  function show(x:number,y:number,z:number,size:number,tip:number){
   o.position.set(x,y,z);
   o.quaternion.copy(camera.quaternion);o.rotateZ(tip);o.scale.setScalar(size);
   o.updateMatrix();flies.setMatrixAt(n,o.matrix);
   o.scale.setScalar(size*1.55);o.updateMatrix();stars.setMatrixAt(n++,o.matrix);
  }
  if(!q.complete&&distance(camera.position,q.point)<32){
   const wave=calm?0:Math.sin(t*2.64);
   if(q.step<0)show(nest.x,game.standing(nest)+1.62+wave*.109,nest.z,.83,.5+wave*.17);
   else for(let j=0;j<9;j++){
    const s=1+3*j;if(s<q.step+.2&&s!==lastStep)continue;
    const p=featherAt(s),size=.54*ease((s-q.step)/1.52);
    show(p.x,game.standing(p)+.98+.082*Math.cos(j+wave),p.z,size,.34+wave*.14);
   }
  }
  // The return of the golden feathers marks the family reunion.
  if(q.shot)for(let i=0;i<(calm?3:low?7:15);i++){
   const a=i*2.4+at*.69,age=at-2.95-i*.069;
   if(age<=0||age>2.42)continue;
   const r=1.02+age*.66;
   // Keep the falling feathers behind the eyes during the close-up.
   show(shore.x-.84+Math.cos(a)*r,.62+age*(calm?.45:1.04),-45.72+r*Math.sin(a)*.21,
    pulse(age,0,2.42,.51)*.39,.7*Math.sin(a));
  }
  flies.visible=stars.visible=n>0;flies.count=stars.count=n;
  if(n){flies.instanceMatrix.needsUpdate=stars.instanceMatrix.needsUpdate=true;}
 });
 return <>
  <instancedMesh ref={birds} args={[feather,undefined,16]} frustumCulled={false}>
   <meshBasicMaterial vertexColors color={[2.1,1.44,.83]}/>
  </instancedMesh>
  <instancedMesh ref={sparks} args={[undefined,undefined,16]} frustumCulled={false}>
   <planeGeometry/><meshBasicMaterial map={glint} color="#ffcf54" transparent opacity={.58} blending={T.AdditiveBlending} depthWrite={false}/>
  </instancedMesh>
 </>;
}

// A single burst on entry. End each ballistic arc at the water plane.
function Splash({game,low}:Props){
 const drops=useRef<T.InstancedMesh>(null);
 const o=useMemo(()=>new T.Object3D(),[]);
 useFrame(()=>{
  const shot=game.trail.shot,m=drops.current!;
  const t=shot?game.elapsed-shot.at-.98:-1;
  m.visible=t>=0&&t<1.17;
  if(!m.visible)return;
  let n=0;
  for(let i=0;i<(low?11:25);i++){
   const a=2.4*i,u=t-(i%3)*.035;
   const h=u*(2.1+(i%7)*.49-u*5);
   if(u<=0||h<=0)continue;
   const r=.18+u*(.87+.22*(i%4));
   o.position.set(21.89+r*Math.cos(a),waterY+h,-41.94+r*Math.sin(a));
   const size=Math.min(.046,h*.42)*(1-.11*(i%4));
   o.scale.set(size,size*(1.3+Math.abs(.5-u)*2),size);
   o.rotation.set(0,-a,Math.sin(u*6)*.53,'YXZ');
   o.updateMatrix();m.setMatrixAt(n++,o.matrix);
  }
  m.count=n;m.instanceMatrix.needsUpdate=true;
 });
 return <instancedMesh ref={drops} args={[undefined,undefined,25]} frustumCulled={false}>
  <icosahedronGeometry args={[1,0]}/><meshStandardMaterial color="#98ecff" roughness={.15} emissive="#6191a4"/>
 </instancedMesh>;
}

export function DuckFamily(props:Props){
 return <><Duck {...props} adult/><Duck {...props} adult={false}/><Feathers {...props}/>{!props.calm&&<Splash {...props}/>}</>;
}
