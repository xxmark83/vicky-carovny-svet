import {Beacons} from './FlightMagic';
import {useParty} from './partyModels';
import {canopyLight} from './canopyLight';
import {CascadeGarden} from './CascadeGarden';
import {MirrorSource} from './MirrorSource';
import {basins} from './riverbank';
import {Storybook} from './Storybook';
import {surfaceDetail} from './surfaceDetail';
import {MeshBasicNodeMaterial} from 'three/webgpu';
import {attribute,dot,texture} from 'three/tsl';
import {weatherForWorld,atmosphereForWorld} from './weather';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {forestBridgeLayout,ravineStrata} from './forestBridgeLayout';
import {ValleyComposition} from './ValleyComposition';
import {ForestLook} from './ForestLook';
import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import {Landscape,CloudSky} from './Forest';
import {Water} from './Water';
import type {WaterPatch} from './Water';
import {Box,Cubes,RegionalCubes} from './Voxel';
import {SHRINES,CHEST,groundHeight} from './game';
import type {Game} from './game';
import type {Block} from './world';
import {BRIDGE,CASTLE,valleyElevation,forestPoint,CASCADES,VALLEY_FOOTBRIDGES} from './valleyLayout';
import {Sign} from './Scenery';

function RoyalCastle({game}:{game:Game}){
 const model=useParty('castle');
 const y=groundHeight(CASTLE),root=useRef<THREE.Group>(null);
 const center=useMemo(()=>new THREE.Vector3(),[]);
 useFrame(({camera,scene})=>{
  // The footprint spans 60 metres and the tallest spire reaches 42.
  // Never mask its shadow while the player is anywhere near the castle.
  const depth=-center.set(CASTLE.x,y+20,CASTLE.z-12).applyMatrix4(camera.matrixWorldInverse).z;
  root.current!.visible=!(scene.fog instanceof THREE.Fog)||depth<Math.max(100,scene.fog.far+46);
 });
 return <group ref={root} position={[CASTLE.x,y,CASTLE.z]}>
 <mesh position={[0,-.5,-12]} receiveShadow castShadow><cylinderGeometry args={[26,30,1,32]}/><meshStandardMaterial color="#b6b9a6" roughness={.95}/></mesh>
 {model?<primitive object={model.scene} dispose={null} position={[0,20.84,-17.1]} scale={[48,44,39]}/>:<>
 <Box p={[0,9,-15]} s={[23,18,15]} c="#f0dac4"/><Box p={[0,19,-15]} s={[25,2,17]} c="#fff0d4"/>
 <mesh position={[0,24,-15]} rotation={[0,Math.PI/4,0]} castShadow><coneGeometry args={[17,8,4]}/><meshStandardMaterial color="#d882ac" roughness={.6}/></mesh>
 {[3,8,13,18].map(h=><Box key={h} p={[0,h,-7.38]} s={[23.2,.25,.22]} c="#fff0d6"/>)}
 {[-9,-6,6,9].flatMap(x=>[5,11,16].map(h=><group key={`${x}:${h}`}><mesh position={[x,h,-7.25]}><capsuleGeometry args={[.65,1.6,4,8]}/><meshStandardMaterial color="#6c9ab0" roughness={.3}/></mesh><Box p={[x,h-1.35,-7.15]} s={[1.7,.22,.6]} c="#f9e3c2"/></group>))}
 {[-18,-9,0,9,18].map((x,i)=>{const h=i===2?37:i%2?29:23,z=i===2?-20:i%2?-15:-8;return <group key={x} position={[x,0,z]}>
 <mesh position={[0,h*.42,0]} castShadow receiveShadow><cylinderGeometry args={[i===2?4:3,i===2?4.8:3.6,h*.84,12]}/><meshStandardMaterial color={i%2?'#f4e1ca':'#e2cdb9'} roughness={.8}/></mesh>
 <mesh position={[0,h*.84,0]} castShadow><cylinderGeometry args={[4,3.6,1.1,12]}/><meshStandardMaterial color="#fff0d2"/></mesh>
 <mesh position={[0,h*.84+4.5,0]} castShadow><coneGeometry args={[i===2?6:4.8,9,12]}/><meshStandardMaterial color={i%2?'#b84c94':'#e28db8'} roughness={.48} metalness={.08}/></mesh>
 <mesh position={[0,h*.84+9.8,0]}><sphereGeometry args={[.35,8,6]}/><meshStandardMaterial color="#ffdb86" metalness={.5} roughness={.3}/></mesh>
 {[5,11,17,23].filter(a=>a<h*.8).map(a=><group key={a}><mesh position={[0,a,3.15]}><capsuleGeometry args={[.65,1.5,4,8]}/><meshStandardMaterial color="#698ca4" roughness={.3}/></mesh><Box p={[0,a+.2,3.75]} s={[.12,2.4,.12]} c="#f9ddb2"/></group>)}
 </group>;})}
 <mesh position={[0,3.3,-6.8]}><capsuleGeometry args={[2,3,4,12]}/><meshStandardMaterial color="#71566f"/></mesh>
 </>}
 <Beacons game={game} points={model?[[-9.6,31.1,-10.2],[8.83,25.9,-10.5],[6.43,42.4,-17.56]]:[[-18,29.9,-8],[18,29.9,-8],[0,41.7,-20]]}/>
 {[-1,1].map(side=><group key={side}><Box p={[side*9,1.5,5]} s={[7,3,7]} c="#b5b9a4"/><Box p={[side*9,3.1,5]} s={[7.3,.3,7.3]} c="#95b968"/>{Array.from({length:5},(_,i)=><mesh key={i} position={[side*9+(i%3-1)*1.6,3.6,4+Math.floor(i/3)*1.7]}><sphereGeometry args={[.65,8,6]}/><meshStandardMaterial color={i%2?'#ef9ec8':'#fff0b2'}/></mesh>)}</group>)}
 <Sign text="Auriho zámek" color="#ffcf86" position={[-5,.2,12]}/>
 </group>;}
function ValleyWaters({low,game,calm}:{low:boolean;game:Game;calm:boolean}){const rockGeometry=useMemo(()=>new THREE.DodecahedronGeometry(.7,1),[]);useEffect(()=>()=>rockGeometry.dispose(),[rockGeometry]);const patches=useMemo(()=>{const p:WaterPatch[]=[];for(const c of CASCADES){p.push({p:[c.x,(c.top+c.bottom)/2,c.z],w:c.width,h:c.top-c.bottom,fall:true},{p:[c.x,c.top+.05,c.z-8],w:c.width+2,h:16},{p:[c.x,c.bottom+.1,c.z+9],w:c.width+7,h:18,pool:true});}
 // A continuous visible watercourse between each cascade, descending with the valley.
 for(let i=0;i<CASCADES.length-1;i++){const a=CASCADES[i],b=CASCADES[i+1],n=26;for(let j=0;j<n;j++){const t=j/n;p.push({p:[a.x+(b.x-a.x)*t,a.bottom+(b.top-a.bottom)*t+.04,a.z+18+(b.z-a.z-27)*t],w:8,h:Math.abs(b.z-a.z)/n+2});}}
 p.push({p:[0,valleyElevation(BRIDGE.z)-12.8,BRIDGE.z],w:400,h:10});
 return p;},[]);const rocks=useMemo(()=>{const b:Block[]=[];for(const c of CASCADES)for(let i=0;i<18;i++){const side=i%2?1:-1,x=c.x+side*(c.width*.55+(i%3)*2.1),z=c.z-3-Math.floor(i/6)*3,h=c.top-c.bottom+5; b.push({p:[x,c.bottom+h*.45,z],s:[5.5,h,6],c:['#889b94','#a1aaa0','#788c8b'][i%3],r:side*.15});b.push({p:[x,c.top+1,z],s:[6,1.8,6],c:'#6b9c4b'});}return b;},[]);
 return <><RegionalCubes blocks={rocks} geometry={rockGeometry}/><Water patches={patches} storybook game={game} low={low}/><CascadeSpray low={low} game={game} calm={calm}/><CascadeGarden game={game} low={low}/></>;
}
function ValleyBridge({low,game}:{low:boolean;game:Game}){
 const wood=useMemo(()=>surfaceDetail('wood'),[]),stone=useMemo(()=>surfaceDetail('stone'),[]);
 useEffect(()=>()=>{wood.dispose();stone.dispose();},[wood,stone]);
 useFrame((_,dt)=>{
  const rain=atmosphereForWorld(game).rain;
  const planks=wood.material;
  planks.roughness=THREE.MathUtils.damp(planks.roughness,.89-.6*rain,1,dt);
  planks.color.setScalar(.78+planks.roughness*.24);
 });
 const {boards,masonry,lanterns}=useMemo(forestBridgeLayout,[]);
 const banks=useMemo(ravineStrata,[]);
 const beveled=useMemo(()=>new RoundedBoxGeometry(1,1,1,1,.065),[]);
 const glow=useMemo(()=>new THREE.MeshStandardMaterial({emissive:'#ffbc63',emissiveIntensity:1.6,roughness:.48}),[]);
 useEffect(()=>()=>{beveled.dispose();glow.dispose();},[beveled,glow]);
 const shape=low?undefined:beveled;
 return <>
  <Cubes blocks={banks} geometry={shape} castShadow={false}/>
  <Cubes blocks={masonry} geometry={shape} material={stone.material}/>
  <Cubes blocks={boards} material={wood.material} geometry={shape}/>
  <Cubes blocks={lanterns} material={glow} castShadow={false}/>
 </>;
}
function Footbridges(){
 const boards=useMemo(()=>{
  const blocks:Block[]=[];
  for(const p of VALLEY_FOOTBRIDGES){
   for(let i=0;i<27;i++)blocks.push({p:[p.x-13+i,p.y,p.z],s:[.96,.35,5.7],c:i%2?'#b78f5d':'#d0af7b'});
   for(const side of [-1,1]){
    const z=p.z+side*2.6;
    blocks.push({p:[p.x,p.y+1.3,z],s:[27,.16,.16],c:'#dfc58d'});
    for(const x of [-12,-6,0,6,12])blocks.push({p:[p.x+x,p.y+.7,z],s:[.2,1.5,.2],c:'#997246'});
   }
  }
  return blocks;
 },[]);
 return <Cubes blocks={boards}/>;
}
function CaveCascade({game,low}:{game:Game;low:boolean}){
 const p=useMemo(()=>forestPoint({x:17,z:-40}),[]),y=groundHeight(p);
 const geometry=useMemo(()=>new THREE.IcosahedronGeometry(.65,2),[]),mossGeometry=useMemo(()=>new THREE.IcosahedronGeometry(.6,1),[]);
 const material=useMemo(()=>new THREE.MeshStandardMaterial({color:'#9daaa1',roughness:.97}),[]);
 useEffect(()=>()=>{geometry.dispose();mossGeometry.dispose();material.dispose();},[geometry,mossGeometry,material]);
 const rocks=useMemo(()=>{const back=forestPoint({x:17,z:-52}),b:Block[]=[{p:[back.x,groundHeight(back)+7.3,back.z],s:[9,16,11],c:'#869990',r:.2}];for(const side of [-1,1])for(let i=0;i<8;i++)b.push({p:[p.x+side*(3.4+i*.36),y+2.5+i*.85,p.z-3.2-i*.45],s:[3.8+(i%3)*.45,5.1+(i%2),4.6],c:i%2?'#9eaaa1':'#7d9089',r:side*i*.17});for(let i=0;i<5;i++)b.push({p:[p.x-4+i*2,y+9.6+Math.sin(i)*.35,p.z-6],s:[3.9,2,4.8],c:'#879c8c',r:i*.25});return b;},[p,y]);
 const moss=useMemo(()=>rocks.filter((_,i)=>i%2===0).map(b=>({...b,p:[b.p[0],b.p[1]+b.s[1]*.5-.15,b.p[2]] as Block['p'],s:[b.s[0]*1.08,.45,b.s[2]*.9] as Block['s'],c:'#7f9e47'})),[rocks]);
 const water=useMemo(()=>[{p:[p.x,y+4.575,p.z-1.1] as [number,number,number],w:5.5,h:9.05,fall:true},{p:[p.x,y+.05,p.z+2.7] as [number,number,number],w:7,h:7.6,pool:true}],[p,y]);
 return <><Cubes blocks={rocks} geometry={geometry} material={material}/><Cubes blocks={moss} geometry={mossGeometry}/><Water patches={water} cove storybook game={game} low={low}/></>;
}
// Two soft masks share one texture sample and one draw. Red is a billow of
// mist with an irregular edge, green a much denser bead of splash water.
function sprayBatch(count:number){
 const pixels=new Uint8Array(64*64*4);
 for(let j=0;j<64;j++)for(let i=0;i<64;i++){
  const x=(i-31.5)/32,y=(j-31.5)/32,r=x*x+y*y,at=(j*64+i)*4;
  const billow=Math.sin(9*x+Math.sin(7*y))*Math.cos(8*y-3*x);
  const curls=Math.sin(21*x+4*y)*Math.sin(17*y-3*x);
  pixels[at]=Math.round(255*Math.min(1,Math.max(0,1-r)**2*(.76+.23*billow+.1*curls)));
  pixels[at+1]=Math.round(255*(1-THREE.MathUtils.smoothstep(r,.06,.57)));
  pixels[at+3]=255;
 }
 const masks=new THREE.DataTexture(pixels,64,64);
 masks.generateMipmaps=true;masks.minFilter=THREE.LinearMipmapLinearFilter;masks.magFilter=THREE.LinearFilter;
 masks.needsUpdate=true;
 const weights=new THREE.InstancedBufferAttribute(new Float32Array(count*2),2);
 const geometry=new THREE.PlaneGeometry();
 geometry.setAttribute('sprayWeights',weights);
 const material=new MeshBasicNodeMaterial({transparent:true,depthWrite:false});
 material.opacityNode=dot(texture(masks).rg,attribute('sprayWeights','vec2'));
 return {geometry,material,weights,dispose(){geometry.dispose();material.dispose();masks.dispose();}};
}

function CascadeSpray({low,game,calm}:{low:boolean;game:Game;calm:boolean}){
 const ref=useRef<THREE.InstancedMesh>(null),o=useMemo(()=>new THREE.Object3D(),[]);
 // Matrices plus both mask weights still fit the old 16 / 42 matrix budget.
 const budget=low?14:36,count=budget*basins.length;
 const batch=useMemo(()=>sprayBatch(count),[count]);
 const plumes=useMemo(()=>basins.map(({x,y,z,width})=>{
  const scale=Math.min(1.95,width/5.5);
  const seeds=Array.from({length:budget},(_,i)=>{
   const seed=Math.sin(i*17.73+x),side=Math.sin(i*2.4);
   return {seed,side,origin:x+side*width*.46,life:(.7+.17*seed)*Math.sqrt(scale)};
  });
  return {x,y,z,scale,seeds};
 }),[budget]);
 useEffect(()=>()=>batch.dispose(),[batch]);
 useFrame(({camera,clock})=>{
  const mesh=ref.current!;let n=0;
  const elapsed=game.mode==='menu'?clock.elapsedTime:game.mode==='intro'?game.introTime:game.elapsed+game.portalTime;
  const time=calm?elapsed*.22:elapsed;
  const w=weatherForWorld(game),sun=w.daylight*(1-w.overcast*.55);
  batch.material.color.setRGB(.28+.7*sun,.55+.54*sun,.74+.39*sun);
  o.quaternion.copy(camera.quaternion);
  for(const {x,y,z,scale,seeds} of plumes){
   const distance=Math.hypot(x-camera.position.x,z-camera.position.z);
   if(distance>=95)continue;
   const fade=1-THREE.MathUtils.smoothstep(distance,73,95);
   for(let i=0;i<budget;i++){
    const {seed,side,origin,life}=seeds[i];
    const drop=i%3===2;
    if(drop&&(calm||distance>36))continue;
    let mist=0,spark=0;
    if(drop){
     // Ballistic droplets start and return at water level, with g = 9.81.
     const t=(time/life+i*.137)%1;
     const height=4.905*life*life*t*(1-t);
     o.position.set(origin+t*seed*.56,y+.035+height,z+.17+t*life*(1.9+.57*side));
     const size=(.105+.04*seed)*scale;
     o.scale.set(size,size*(1+Math.abs(2*t-1)*1.6),1);
     spark=.91*fade*(1-THREE.MathUtils.smoothstep(distance,22,36))*Math.min(1,t*10,(1-t)*9);
    }else{
     // Mist expands while rising and dispersing. Alternate a low, dense
     // impact roll with lighter spray drifting up the face of the falls.
     const high=i%3===1,t=(time*(high?.31:.64)+i*.38197+seed*.04+1)%1;
     const rise=high?t*(1.57+.56*seed):t*(1-t)*(1.12+.36*seed);
     o.position.set(origin+t*(seed+.27)*scale,y+scale*(.11+rise),
      z+.26+t*scale*(high?.96:1.75));
     const size=scale*(1.02+.22*seed+t*1.34);
     o.scale.set(size*1.13,size*(high?.94:.58),1);
     mist=fade*(high?.23:.54)*(low?1.38:1)*THREE.MathUtils.smoothstep(t,0,.18)*(1-THREE.MathUtils.smoothstep(t,.28,1));
    }
    const clear=THREE.MathUtils.smoothstep(o.position.distanceToSquared(camera.position),.49,6.25);
    batch.weights.setXY(n,mist*clear,spark*clear);
    o.updateMatrix();mesh.setMatrixAt(n++,o.matrix);
   }
  }
  mesh.visible=n>0;mesh.count=n;
  if(n){mesh.instanceMatrix.needsUpdate=true;batch.weights.needsUpdate=true;}
 });
 return <instancedMesh ref={ref} renderOrder={1.5} args={[batch.geometry,batch.material,count]} frustumCulled={false}/>;
}
export function ValleyWorld({game,low,calm}:{game:Game;low:boolean;calm:boolean}){
 const canopy=useMemo(canopyLight,[]);
 useEffect(()=>()=>canopy.dispose(),[canopy]);
 useFrame(()=>canopy.update(game,calm));
 return <><Landscape game={game} low={low} calm={calm} canopyLight={canopy}/><ForestLook game={game} low={low} canopyLight={canopy}/><CloudSky/><RoyalCastle game={game}/><ValleyComposition/><MirrorSource><ValleyWaters low={low} game={game} calm={calm}/><ValleyBridge game={game} low={low}/><Footbridges/><Storybook game={game} low={low} calm={calm}/><CaveCascade game={game} low={low}/></MirrorSource>{SHRINES.map((p,i)=><Sign key={i} text={['Světlo údolí','Píseň vodopádů','Zámecká zahrada'][i]} position={[p.x+5,groundHeight(p),p.z-4]} color="#e7c88a"/>)}<Sign text="Cesta k Auriho zámku" position={[5,0,2]} color="#f4cf8c"/><Sign text="Zámecká zahrada" position={[CHEST.x+6,groundHeight(CHEST),CHEST.z+9]} color="#f4b5d7"/></>;}
