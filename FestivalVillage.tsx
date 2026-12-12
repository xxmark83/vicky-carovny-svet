import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import type {Game} from './game';
import {signArch,offering} from './marketCraft';
import {stalls} from './lanternFair';
import {barrow,hedgehog,skyLantern,villager} from './fairArt';
import {distance} from './map';
import {groundHeight} from './terrain';
import {surfacePlane} from './walkSurface';
import {halo} from './glowTextures';
import {lightWeather} from './mist';
import {ease,pulse,shortest} from './wolfSong';
import {useHeroFadeMaterial} from './OcclusionMaterial';

const sides=[-1,1];
const front=new T.Vector3(0,0,1);
const damp=T.MathUtils.damp;
const options={vertexColors:true,roughness:.88};
type Props={game:Game;low:boolean;calm:boolean};

function Workshop({game,low,calm,index,fade}:Props&{index:number;fade:T.Material}){
 const p=stalls[index];
 const root=useRef<T.Group>(null),seller=useRef<T.Group>(null),head=useRef<T.Group>(null);
 const eyes=useRef<T.Mesh>(null),animal=useRef<T.Mesh>(null),shade=useRef<T.Mesh>(null);
 const hands=useRef<Array<T.Mesh|null>>([]),boots=useRef<Array<T.Mesh|null>>([]);
 const pos=useMemo(()=>new T.Vector3(p.x,groundHeight(p),p.z),[p]);
 const arch=useMemo(()=>signArch(index,low),[index,low]);
 const item=useMemo(()=>offering(index),[index]);
 const stand=useMemo(()=>barrow(index,low),[index,low]);
 const person=useMemo(()=>villager(index),[index]);
 const [glow,critter,paint,paper]=useMemo(()=>[halo(),hedgehog(),
  new T.MeshStandardMaterial(options),new T.MeshBasicMaterial({vertexColors:true})] as const,[]);
 const lanterns=useRef<T.InstancedMesh>(null);
 const [normal,temp]=useMemo(()=>[new T.Vector3(),new T.Object3D()],[]);
 const stride=useRef(0),flee=useRef(0);
 useEffect(()=>()=>arch.forEach(g=>g.dispose()),[arch]);
 useEffect(()=>()=>item.dispose(),[item]);
 useEffect(()=>()=>{stand.wood.dispose();stand.paper.dispose();},[stand]);
 useEffect(()=>()=>{Object.values(person).forEach(g=>g.dispose());},[person]);
 useEffect(()=>()=>{glow.dispose();critter.dispose();paint.dispose();paper.dispose();},[glow,critter,paint,paper]);
 useFrame(({camera,clock},dt)=>{
  const group=root.current!,actor=seller.current!,hog=animal.current!;
  const far=camera.position.distanceToSquared(pos);
  group.visible=far<(low?32:59)**2;
  if(!group.visible)return;
  const t=game.mode==='menu'?clock.elapsedTime:game.mode==='intro'?game.introTime:game.elapsed;
  const {rain,lamp}=lightWeather(game),done=game.fair.stars.has(index);
  const local=t+index*3.79,near=1-ease((distance(game.player,p)-3.8)/4.3);
  const delta=game.mode==='paused'?0:Math.min(.15,dt);
  const market=done?1.26:1;
  paper.color.setRGB(1+lamp*1.6*market,.87+.88*lamp*market,.81+.54*lamp);
  paint.emissive.setRGB(.079*lamp,.037*lamp,.022*lamp);
  // Pause for a greeting. In the rain, stay close to the canopy.
  const path=pulse(local%17,3,14,4)*(1-near)*(1-rain);
  const old=stride.current;
  stride.current=damp(old,path,4,delta);
  const u=stride.current,walking=Math.min(1,Math.abs(u-old)/Math.max(.001,delta)*3);
  const dx=-p.side*u*2.32,dz=.42*Math.sin(Math.PI*u)-u*.8;
  const plane=surfacePlane(game,{x:p.x+dx,z:p.z+dz},low);
  const h=plane.y-pos.y;
  const phase=u*15.7,step=Math.sin(phase)*walking;
  const yaw=Math.atan2(game.player.x-p.x-dx,game.player.z-p.z-dz);
  const facing=near>.35?yaw:walking>.15?-p.side*Math.sign(u-old)*1.33:-p.side*.21;
  actor.rotation.y+=shortest(facing-actor.rotation.y)*(1-Math.exp(-delta*6));
  actor.position.set(dx,h+.045*Math.abs(step),dz);
  shade.current!.position.set(dx,h+.042,dz);
  shade.current!.quaternion.setFromUnitVectors(front,normal.set(-plane.dx,1,-plane.dz).normalize());
  const smile=game.fair.release?.index===index?pulse(t-game.fair.release.at,0,4,.46):0;
  head.current!.rotation.set(-.092+.048*Math.sin(t*2.42),near*.164*Math.sin(local),.09*Math.sin(local*1.9));
  eyes.current!.scale.y=1-.96*pulse(local%4.17,2,2.18,.082);
  const wave=Math.max(near*pulse(local%6,.4,3.54,.59),smile)*(calm?.46:1);
  const welcome=near*(.53+.47*Math.sin(local*2.7+index))*(calm?.14:1);
  const nod=smile*(calm?.08:.31);
  head.current!.rotation.x+=nod*Math.cos(t*6)-welcome*.1;
  actor.rotation.z=near*.049*Math.sin(local*1.83);
  actor.scale.y=1+.016*Math.sin(local*3)+nod*.141*Math.abs(Math.sin(t*7));
  sides.forEach((s,j)=>{
   const arm=hands.current[j]!;
   arm.rotation.x=s===p.side?-.67-.6*near-.28*welcome+.17*step:.1+step*.52*s;
   arm.rotation.z=s*(.24+(s===-p.side?wave*(2.06+.39*Math.sin(10*local)):.13*welcome+smile*.55));
   boots.current[j]!.rotation.x=-s*step*.71;
  });
  // Each wild visitor sniffs around the other side of the door. It runs
  // towards cover when approached, then slowly ventures back out.
  hog.visible=far<(low?16:27)**2;
  if(hog.visible){
   const a=p.x-p.side*7.7,b=p.z+.92;
   const shy=distance(game.player,{x:a,z:b})<2.8||rain>.62;
   flee.current=damp(flee.current,shy?1:0,shy?2.32:.55,delta);
   const v=flee.current,walk=Math.sin(local*.88)*.78*(1-v);
   const x=a-p.side*(walk+v*2.3),z=b-v*1.56;
   hog.position.set(x-p.x,surfacePlane(game,{x,z},low).y-pos.y+.048*Math.abs(Math.sin(t*9)),z-p.z);
   hog.rotation.set(.084*Math.sin(local*4),-p.side*(Math.cos(local*.88)*1.24*(1-v)+v*2.1),0);
  }
  const halos=lanterns.current;
  if(halos){
   temp.quaternion.copy(camera.quaternion);
   temp.scale.setScalar(1.24+.74*lamp);
   stand.lamps.forEach(([x,y,z],i)=>{
    temp.position.set(x,y,z+.23);temp.updateMatrix();halos.setMatrixAt(i,temp.matrix);
   });
   halos.instanceMatrix.needsUpdate=true;
  }
 });
 return <group position={pos} ref={root}>
  <mesh geometry={arch[0]} material={fade} castShadow={!low} receiveShadow dispose={null}/>
  <mesh geometry={arch[1]} material={paper} dispose={null}/>
  <mesh geometry={stand.wood} material={fade} castShadow={!low} receiveShadow dispose={null}/>
  <mesh geometry={stand.paper} material={paper} dispose={null}/>
  {!low&&<instancedMesh ref={lanterns} args={[undefined,undefined,stand.lamps.length]} frustumCulled={false}>
   <planeGeometry/><meshBasicMaterial color={p.color} transparent opacity={.45}
    map={glow} depthWrite={false} blending={T.AdditiveBlending}/>
  </instancedMesh>}
  <mesh ref={shade} rotation={[-Math.PI/2,0,0]}>
   <planeGeometry args={[1.56,1.15]}/><meshBasicMaterial map={glow} color="#442017" transparent opacity={.58} depthWrite={false}/>
  </mesh>
  <group ref={seller} scale={1.18} dispose={null}>
   <mesh geometry={person.body} material={paint} castShadow={!low}/>
   <group position={[0,1.31,0]} ref={head}>
    <mesh geometry={person.face} material={paint} castShadow={!low}/>
    <mesh geometry={person.eyes} material={paint} position={[0,.036,0]} ref={eyes}/>
   </group>
   {sides.map((s,j)=><group key={j}>
    <mesh ref={o=>{hands.current[j]=o;}} position={[s*.352,.794,0]} geometry={person.arm} material={paint}>
     {s===p.side&&<mesh geometry={item} material={paint} position={[0,-.55,.147]} rotation={[1.16,0,0]}/>}
    </mesh>
    <mesh ref={o=>{boots.current[j]=o;}} position={[s*.18,.29,0]} geometry={person.foot} material={paint}/>
   </group>)}
  </group>
  <mesh ref={animal} geometry={critter} material={paint} castShadow={!low} dispose={null}/>
 </group>;
}

function Flight({game,low,calm}:Props){
 const n=calm?4:low?9:17;
 const lamps=useRef<T.InstancedMesh>(null),lights=useRef<T.InstancedMesh>(null);
 const queen=useRef<T.Group>(null);
 const [lamp,star,temp]=useMemo(()=>[skyLantern(),halo(true),new T.Object3D()] as const,[]);
 useEffect(()=>()=>{lamp.dispose();star.dispose();},[lamp,star]);
 useFrame(({camera})=>{
  const t=game.elapsed,release=game.fair.release;
  const sky=lamps.current!,glows=lights.current!,friend=queen.current!;
  const playing=game.mode==='playing'||game.mode==='paused';
  friend.visible=playing&&!game.fair.visit&&!game.trail.shot&&game.fair.complete&&!game.flying&&!game.landing;
  if(friend.visible){
   const a=game.cameraYaw+(calm?0:.26*Math.sin(t*1.5));
   const x=game.player.x+1.23*Math.cos(a),z=game.player.z-1.23*Math.sin(a);
   friend.position.set(x,game.floor(game.player)+game.player.y+2.18+(calm?0:.212*Math.sin(t*2.5)),z);
   friend.quaternion.copy(camera.quaternion);
   friend.children[0].scale.x=calm?1:.74+.26*Math.cos(t*18);
  }
  const age=release?t-release.at:10;
  sky.visible=glows.visible=!!release&&playing&&age>=0&&age<9;
  if(!release||!sky.visible)return;
  const p=stalls[release.index],base=groundHeight(p);
  let count=0;
  for(let i=0;i<n;i++){
   const a=i*2.4,r=age-i*2.65/n;
   if(r<0||r>=6.35)continue;
   const size=pulse(r,0,6.35,.67)*(.74+.26*Math.cos(i));
   const spread=1.1+r*.93;
   const lateral=Math.sin(a)*spread;
   temp.position.set(p.x+lateral+Math.sign(lateral||1)*1.02,base+2.32+r*(calm?.62:1.04+.22*Math.sin(i)),
    p.z+.5+Math.cos(a)*spread*.52);
   temp.rotation.set(.1*Math.cos(a+r),a,.16*Math.sin(a+r));
   temp.scale.setScalar(size);temp.updateMatrix();sky.setMatrixAt(count,temp.matrix);
   temp.quaternion.copy(camera.quaternion);temp.scale.setScalar(1.54*size);temp.updateMatrix();
   glows.setMatrixAt(count++,temp.matrix);
  }
  sky.count=glows.count=count;
  sky.instanceMatrix.needsUpdate=glows.instanceMatrix.needsUpdate=true;
 });
 return <>
  <instancedMesh ref={lamps} args={[lamp,undefined,n]} frustumCulled={false}>
   <meshBasicMaterial vertexColors color={[2.3,1.4,1]}/>
  </instancedMesh>
  <instancedMesh ref={lights} args={[undefined,undefined,n]} frustumCulled={false}>
   <planeGeometry/><meshBasicMaterial map={star} color="#ffac46" opacity={.45} transparent depthWrite={false} blending={T.AdditiveBlending}/>
  </instancedMesh>
  <group ref={queen} visible={false}>
   <group>{sides.map(d=><mesh key={d} position={[d*.137,.071,0]} scale={[.17,.071,.036]} rotation={[0,0,d*.51]}>
    <dodecahedronGeometry/><meshBasicMaterial color="#a4fff2"/></mesh>)}</group>
   <mesh><icosahedronGeometry args={[.127,1]}/><meshBasicMaterial color="#fff492"/></mesh>
   {sides.map(d=><mesh key={d} position={[d*.049,.013,.112]}><sphereGeometry args={[.02,6,6]}/><meshBasicMaterial color="#5a2847"/></mesh>)}
   {[-1,0,1].map(d=><mesh key={d} position={[d*.048,.151,0]} rotation={[0,0,-d*.25]}>
    <coneGeometry args={[.05,.14,5]}/><meshBasicMaterial color="#ffad2d"/></mesh>)}
   <mesh position={[0,0,-.076]}><planeGeometry args={[1.1,1.1]}/><meshBasicMaterial map={star} transparent opacity={.7}
    blending={T.AdditiveBlending} color="#ffe78d" depthWrite={false}/></mesh>
  </group>
 </>;
}

export function FestivalVillage(props:Props){
 const fade=useHeroFadeMaterial(props.game);
 fade.vertexColors=true;fade.side=T.DoubleSide;
 return <>{stalls.map((_,i)=><Workshop key={i} {...props} index={i} fade={fade}/>)}<Flight {...props}/></>;
}
