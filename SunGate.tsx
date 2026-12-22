import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import type {Game} from './game';
import {useHeroFadeMaterial} from './OcclusionMaterial';
import {Cubes} from './Voxel';
import {random} from './map';
import type {Block} from './world';

// The medallion and the three inlaid stones mirror the three shrines in each world.
function masonry(desert:boolean){
 const body:Block[]=[],flowers:Block[]=[],trim:Block[]=[],lights:Block[]=[];
 const stone=desert?['#c47748','#e49d63','#ffe3aa']:['#546977','#87989a','#c8c6ae'];
 const roof=desert?'#124e69':'#23575b',gold='#ecb45c',r=random(1526);
 for(const side of [-1,1]){
  const x=side*4.25;
  if(desert)body.push({p:[x,-.85,0],s:[2.15,1.55,2],c:stone[0]});
  for(let i=0;i<8;i++){
   const w=i===0?1.95:i===1||i===7?1.65:1.28;
   body.push({p:[x,i*.64+.16,0],s:[w,.65,w*.92],c:stone[i%3===0?1:2]});
  }
  for(const height of [.74,1.27,4.35,4.87]){
   trim.push({p:[x,height,0],s:[1.78,.145,1.65],c:gold});
  }
  body.push({p:[x,2.77,.63],s:[.76,2.9,.12],c:roof});
  for(const dx of [-.38,.38])trim.push({p:[x+dx,2.76,.7],s:[.07,2.92,.1],c:gold});
  for(const y of [2.05,2.76,3.47])lights.push({p:[x,y,.74],s:[.18,.27,.12],c:'#fff1af'});
  for(let i=0;i<5;i++){
   const height=4.23+.46*i,offset=side*(3.52-i*.44);
   body.push({p:[offset,height,0],s:[.97,.55,1.08],c:stone[1+i%2]});
   trim.push({p:[offset,height-.25,0],s:[1,.11,1.12],c:gold});
  }
  for(let i=0;i<6;i++){
   const w=2.55-i*.36;
   body.push({p:[x,5.08+i*.39,0],s:[w,.42,w],c:i%2?roof:desert?'#23889a':'#39877a'});
   trim.push({p:[x,4.9+i*.39,0],s:[w+.08,.08,w+.08],c:gold});
  }
  trim.push({p:[x,7.44,0],s:[.16,1.1,.16],c:gold});
  lights.push({p:[x,7.87,0],s:[.3,.44,.3],c:'#fff3ae'});
  for(const dx of [2.45,5.68]){
   const anchor=side*dx,y=dx<3?4.05:3.52;
   trim.push({p:[anchor,y+.65,0],s:[.065,1.35,.065],c:gold});
   lights.push({p:[anchor,y,0],s:[.38,.64,.38],c:'#ffce77'});
   for(const dy of [-.35,.35])body.push({p:[anchor,y+dy,0],s:[.53,.1,.53],c:roof});
  }
  body.push({p:[side*5.31,4.85,0],s:[1.6,.24,.68],c:roof});
  if(!desert){
   for(let i=0;i<22;i++){
    const dx=r()*3.05-1.42,y=5.1+r()*.42,z=.4+r()*.92;
    flowers.push({p:[x+dx,y,z],s:[.68,.56,.58],c:i%3?'#3e7956':'#81a64f'});
    for(let j=0;j<1+Math.floor(r()*5);j++){
     const w=.34-.04*j;
     flowers.push({p:[x+dx+.09*Math.sin(j),y-.23*j,z+.12],s:[w,.3,w],c:['#ae5c95','#e786ae','#ffc5cc'][i%3]});
    }
   }
  }else{
   for(let i=0;i<6;i++){
    body.push({p:[side*(5.6+i*.29),4.78-i*.04,0],s:[.32,.22,.33],c:roof});
    flowers.push({p:[side*(5.6+i*.29),4.05-i*.1,0],s:[.29,1.25+i*.12,.07],c:i%2?'#c94939':'#e36a42'});
   }
  }
 }
 for(let i=-6;i<=6;i++){
  if(!desert&&Math.abs(i)<4)continue;
  const y=6.67-Math.abs(i)*.27;
  body.push({p:[i*.56,y,0],s:[.62,.65,1.2],c:roof});
  trim.push({p:[i*.56,y+.34,0],s:[.64,.13,1.38],c:gold});
 }
 return {body,trim,flowers,lights};
}

export function SunGate({game}:{game:Game}){
 const wall=useHeroFadeMaterial(game),metal=useHeroFadeMaterial(game),lit=useHeroFadeMaterial(game);
 metal.roughness=.36;metal.metalness=.42;lit.emissive.set('#ffbc4c');lit.emissiveIntensity=1.8;
 const {body,trim,flowers,lights}=useMemo(()=>masonry(game.desert),[game.desert]);
 const assets=useMemo(()=>({
  stone:new RoundedBoxGeometry(1,1,1,1,.047),
  leaves:new T.IcosahedronGeometry(.69,0),
 }),[]);
 useEffect(()=>()=>Object.values(assets).forEach(item=>item.dispose()),[assets]);
 const jewel=useRef<T.Mesh>(null),root=useRef<T.Group>(null);
 const origin=game.desert?{x:-6.74,z:0}:{x:0,z:-.5};
 useFrame(({camera})=>{
  root.current!.visible=camera.position.distanceTo(root.current!.position)<175;
  const time=game.elapsed+game.introTime;
  jewel.current!.rotation.y=time*.82;
  jewel.current!.position.y=(game.desert?5.44:6.14)+Math.sin(time*1.6)*.09;
 });
 return <group ref={root} position={[origin.x,game.floor(origin),origin.z]} rotation-y={game.desert?.398:0}>
  <Cubes blocks={body} material={wall} geometry={assets.stone}/>
  <Cubes blocks={trim} material={metal}/>
  <Cubes blocks={flowers} material={wall} geometry={game.desert?undefined:assets.leaves} castShadow={false}/>
  <Cubes blocks={lights} material={lit} castShadow={false}/>
  <mesh position={game.desert?[0,5.44,0]:[-4.25,6.14,.91]}><torusGeometry args={[.89,.116,6,16]}/><meshStandardMaterial color="#ffc260" roughness={.34} metalness={.38}/></mesh>
  <mesh ref={jewel} position={game.desert?[0,5.44,0]:[-4.25,6.14,.92]} scale={[.52,.72,.52]}><octahedronGeometry/><meshStandardMaterial color="#affff7" emissive="#22d6bc" emissiveIntensity={1.45} roughness={.18}/></mesh>
  {[-1,0,1].map((x,i)=><mesh key={i} position={game.desert?[x*.61,6.6-Math.abs(x)*.27,.66]:[4.25+x*.58,6.14-Math.abs(x)*.27,1]} rotation-z={Math.PI/4}>
   <boxGeometry args={[.29,.29,.12]}/><meshStandardMaterial color="#a6e2de" emissive="#39fff1" emissiveIntensity={game.shrines.has(i)?2.4:.05}/>
  </mesh>)}
 </group>;
}
