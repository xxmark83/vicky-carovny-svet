import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {Cubes,Box} from './Voxel';
import {SoilBox} from './DigSurface';
import {Water} from './Water';
import {panelCenter,panelLength,pool,spans} from './crystalBridge';
import type {Game} from './game';
import type {Block} from './world';
import {random} from './map';

const pond=[{p:[pool.x,-.14,(pool.near+pool.far)/2] as [number,number,number],w:pool.halfWidth*2,h:pool.near-pool.far}];
function grotto(){
 const r=random(171),stone:Block[]=[],shards:Block[]=[],stems:Block[]=[],caps:Block[]=[];
 for(let i=0;i<56;i++){
  const side=i%2?1:-1,back=i>=36;
  const x=back?8+(i-36)*.94:17+side*(8.7+r()*.7),z=back?-63.2:-45-Math.floor(i/2)*1.02;
  const crown=1.6+r()*3.5;
  stone.push({p:[x,3,z],s:[2.5,8,2],c:i%2?'#47586b':'#354c60',r:r()*.4},
   {p:[x,6.6,z],s:[4.6,crown,3],c:'#3c4762',r:r()*.65});
  for(let k=0;k<3;k++){
   const h=.55+r()**2*3.1,dx=back?r()-.5:-side*(1+r()*1.5);
   shards.push({p:[x+dx,h*.43,z+(back?1.4+r():r())],s:[.21+h*.19,h,.3+h*.18],
    c:['#4dcadf','#9b74eb','#69f4de','#7478de'][i%4],r:r()*3});
  }
 }
 for(let i=0;i<42;i++){
  const side=i%2?1:-1, x=17+side*(3.25+r()*3.85),z=-47-r()*14,h=.22+r()*.77;
  stems.push({p:[x,h*.5,z],s:[.13,h,.13],c:'#bbdbe5'});
  caps.push({p:[x,h,z],s:[h*.85,h*.47,h*.85],c:i%3?'#ae75f9':'#49e8ed'});
 }
 for(const side of [-1,1])for(let i=0;i<12;i++){
  const z=pool.near-.25-i*.5,x=pool.x+side*(pool.halfWidth+.13);
  stone.push({p:[x,0,z],s:[.46,.28+r()*.13,.54],c:i%2?'#74849b':'#556779',r:r()*.25});
  if(i%3===0)shards.push({p:[x,.14,z],s:[.17,.43,.21],c:'#73ede9'});
 }
 for(let i=0;i<22;i++){
  const a=i/21*Math.PI;
  stone.push({p:[17+Math.cos(a)*3.1,.2+Math.sin(a)*4.7,-60.8],s:[1,1.1,1.5],c:i%2?'#648091':'#485e75',r:r()*.28});
 }
 return {stone,shards,stems,caps};
}

function Section({index,game}:{index:number;game:Game}){
 const ref=useRef<T.Group>(null),p=panelCenter(index);
 const boards=useMemo(()=>Array.from({length:5},(_,i):Block=>({
  p:[0,-.076,(i-2)*panelLength/5],s:[pool.halfWidth*2,.15,panelLength/5-.022],
  c:i%2?'#d7aa75':'#b77851',
 })),[]);
 useFrame(()=>{
  const t=game.caveBoards===index+1?Math.max(0,game.boardGlow-.7)/.3:0;
  ref.current!.position.y=-.19*t;
  ref.current!.rotation.x=t*.12;
 });
 return <group ref={ref} position={[p.x,0,p.z]}>
  {index<game.caveBoards?<><Cubes blocks={boards}/>{[-1,1].map(side=>
   <Box key={side} p={[side*(pool.halfWidth-.15),.02,0]} s={[.065,.024,1.96]} c="#8affe7" glow={1.6}/>)}</>:
   index===game.caveBoards&&<mesh rotation-x={-Math.PI/2} position-y={.014}>
    <planeGeometry args={[pool.halfWidth*2-.1,1.92]}/><meshBasicMaterial color="#6fffdc" transparent opacity={.27} depthWrite={false}/>
   </mesh>}
 </group>;
}

export function CrystalCave({game}:{game:Game}){
 const {stone,shards,stems,caps}=useMemo(grotto,[]);
 const cutaway=useMemo(()=>stone.filter(b=>b.p[1]<3),[stone]);
 const assets=useMemo(()=>({
  cap:new T.SphereGeometry(.62,9,6,0,Math.PI*2,0,Math.PI/2),
  shard:new T.OctahedronGeometry(.63),
  rock:new T.DodecahedronGeometry(.79),
  rounded:new RoundedBoxGeometry(1,1,1,1,.08),
  crystal:new T.MeshPhysicalMaterial({roughness:.22,clearcoat:.65,emissive:'#435798',emissiveIntensity:.75}),
  fungi:new T.MeshStandardMaterial({roughness:.49,emissive:'#458bd6',emissiveIntensity:1.05,side:T.DoubleSide}),
 }),[]);
 useEffect(()=>()=>Object.values(assets).forEach(item=>item.dispose()),[assets]);
 const ring=useRef<T.Group>(null),light=useRef<T.PointLight>(null);
 useFrame(()=>{
  ring.current!.rotation.z=game.elapsed*.23;
  light.current!.intensity=game.caveBoards===spans?14+game.boardGlow*10:5+game.boardGlow*9;
  assets.crystal.emissiveIntensity=(game.caveBoards===spans?1.35:.72)+Math.sin(game.elapsed*1.6)*.12;
 });
 return <>
  <SoilBox p={[17,-.87,-54]} s={[20,.55,22]} color="#183a54"/>
  {game.mode!=='craft'&&<Box p={[17,6.65,-54]} s={[21,1,23]} c="#202d4d"/>}
  {game.mode!=='craft'&&<Box p={[17,3,-63.7]} s={[20,7,1]} c="#233b57"/>}
  <SoilBox p={[17,-.3,-48]} s={[19,.6,6]} color="#607389"/>
  <SoilBox p={[17,-.3,-60]} s={[19,.6,6]} color="#607389"/>
  {[-1,1].map(side=><SoilBox key={side} p={[17+side*5.75,-.3,-54]} s={[7.5,.6,6]} color="#536f86"/>)}
  <Cubes blocks={game.mode==='craft'?cutaway:stone} geometry={assets.rock}/>
  <Cubes blocks={shards} material={assets.crystal} geometry={assets.shard}/>
  <Cubes blocks={stems} geometry={assets.rounded}/>
  <Cubes blocks={caps} material={assets.fungi} geometry={assets.cap}/>
  <Water patches={pond} storybook/>
  {Array.from({length:spans},(_,i)=><Section key={i} index={i} game={game}/>)}
  <pointLight ref={light} position={[17,1.6,-54]} color="#35f4ff" distance={8}/>
  <group position={[17,2.1,-60.44]} ref={ring}>
   {[1.4,1.64].map(r=><mesh key={r}><torusGeometry args={[r,.036,5,36]}/><meshStandardMaterial color="#ffdb8d" emissive="#ffc65b" emissiveIntensity={1.75}/></mesh>)}
   {Array.from({length:8},(_,i)=><mesh key={i} position={[Math.sin(i*Math.PI/4)*1.52,Math.cos(i*Math.PI/4)*1.52,0]} rotation-z={-i*Math.PI/4}>
    <octahedronGeometry args={[.18]}/><meshStandardMaterial emissive="#83ffe5" emissiveIntensity={2}/>
   </mesh>)}
  </group>
 </>;
}
