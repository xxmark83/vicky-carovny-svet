import {useEffect,useMemo,useRef} from 'react';
import {useFrame,type ThreeEvent} from '@react-three/fiber';
import * as T from 'three';
import {BUILD_LOT,type BuildCell} from './building';
import {wonders,type Wonder} from './dreamCatalog';
import {useParty} from './partyModels';
import {baseY} from './worldCraft';
import type {Game} from './game';

type Site={x:number;y:number;z:number;block:BuildCell;home:boolean;preview:boolean;distance:number};
type Props={game:Game;calm:boolean;low:boolean};

// One instanced draw per design. A filled save can't multiply the number of
// visible high-detail models indefinitely. Keep the nearest and the preview.
function Display({game:g,calm,low,sites,id}:Props&{sites:Site[];id:Wonder}){
 const asset=useParty(id);
 const cap=Math.min(sites.length,low?5:12);
 const state=useMemo(()=>({drawn:[] as Site[],o:new T.Object3D(),time:0}),[]);
 const mesh=useMemo(()=>{
  // A slow or missing download still leaves a visible, pickable marker.
  const geometry=asset?.surface.geometry??new T.OctahedronGeometry(.48).translate(0,.62,0);
  const material=asset?.material??new T.MeshStandardMaterial({color:0x9fe5ff,emissive:0x295bd4,flatShading:true});
  if(!geometry.boundingBox)geometry.computeBoundingBox();
  const box=geometry.boundingBox!,span=Math.max(box.max.x-box.min.x,box.max.z-box.min.z);
  const object=new T.InstancedMesh(geometry,material,cap);
  object.count=0;object.frustumCulled=false;object.castShadow=!low;object.receiveShadow=true;
  object.instanceMatrix.setUsage(T.DynamicDrawUsage);
  return {object,size:asset?Math.min(wonders[id].height,2.95/span):1.45,dispose(){
   object.dispose();
   if(!asset){geometry.dispose();material.dispose();}
  }};
 },[asset,cap,low,id]);
 useEffect(()=>()=>{mesh.dispose();},[mesh]);
 useFrame(({camera},dt)=>{
  const {drawn,o}=state,{object,size}=mesh;
  if(!calm&&g.mode!=='paused')state.time+=Math.min(.06,dt);
  const t=state.time;
  for(const s of sites){
   const dx=camera.position.x-s.x,dz=camera.position.z-s.z;
   s.distance=s.preview?-1:dx*dx+dz*dz;
  }
  if(sites.length>cap)sites.sort((a,b)=>a.distance-b.distance);
  drawn.length=0;
  for(const site of sites){
   if(site.distance>(low?38:68)**2)continue;
   const {x,y,z,block,preview}=site;
   const phase=t+x*.65+z,air=id==='skiff',spin=id==='orrery'||id==='carousel';
   const flash=site.home?g.build.flash:g.craft.flash;
   const appear=!calm&&(g.mode==='craft'||g.mode==='building')&&!preview&&flash&&flash.x===block.x&&flash.z===block.z&&!flash.remove&&flash.size===9?
    T.MathUtils.smoothstep(performance.now()-flash.at,0,490):1;
   o.position.set(x,y+(air?.46+Math.sin(phase*1.6)*.22:preview&&!calm?.064+.05*Math.sin(t*5):0),z);
   o.rotation.set(air?.037*Math.sin(t*1.5):0,Math.PI*.5*(block.facing??0)+(spin&&!preview?t*.72:0)+(1-appear)*Math.PI*1.5,0);
   o.scale.setScalar(size*Math.max(.001,appear+.18*Math.sin(Math.PI*appear)));
   o.updateMatrix();object.setMatrixAt(drawn.length,o.matrix);drawn.push(site);
   if(drawn.length===cap)break;
  }
  object.count=drawn.length;object.visible=object.count>0;
  if(object.count){object.instanceMatrix.needsUpdate=true;object.boundingSphere=null;}
 });
 const digging=g.mode==='craft'&&g.craft.erase||g.mode==='building'&&g.build.erase;
 return <primitive object={mesh.object} dispose={null}
  onPointerDown={digging?(e:ThreeEvent<PointerEvent>)=>e.stopPropagation():undefined}
  onPointerUp={digging?(e:ThreeEvent<PointerEvent>)=>{
   const s=state.drawn[e.instanceId??-1];
   if(!s||s.preview||s.home!==(g.mode==='building'))return;
   e.stopPropagation();
   if(e.delta>9)return;
   if(s.home){if(g.build.remove(s.block))g.soundQueue.emit('unbuild',s.block.kind);}
   else g.craft.edit(g,s.block);
  }:undefined}/>;
}

export function DreamVillage(props:Props){
 const g=props.game,f=g.craft.field(g),b=g.build,atHome=!g.desert&&!g.inCave;
 const preview=g.mode==='craft'?g.craft.preview:g.mode==='building'?b.preview:undefined;
 const cut=g.mode==='craft'?g.craft.cut:0;
 const displays=useMemo(()=>{
  const map=new Map<Wonder,Site[]>();
  const add=(cells:BuildCell[],home:boolean,preview=false)=>{
   for(const block of cells){
    const id=block.wonder;if(!id)continue;
    if(!home&&cut&&block.y-baseY(f.area,block)+1>=cut)continue;
    if(!map.has(id))map.set(id,[]);
    map.get(id)!.push({block,preview,home,distance:0,x:block.x+(home?BUILD_LOT.x+.5:0),y:block.y+1,z:block.z+(home?BUILD_LOT.z+.5:0)});
   }
  };
  if(preview)add(preview,g.mode==='building',true);
  add(f.cells,false);if(atHome)add(b.cells,true);
  return [...map];
 },[f.area,f.cells,b.cells,atHome,preview,cut,g.mode]);
 return <>{displays.map(([id,sites])=><Display key={id} {...props} id={id} sites={sites}/>)}</>;
}

export function HealingTreats({game:g,calm}:Omit<Props,'low'>){
 const model=useParty(g.desert?'tonic':'berry'),group=useRef<T.Group>(null);
 useFrame(({camera})=>{
  const t=calm?0:g.elapsed;
  group.current!.children.forEach((item,i)=>{
   const p=g.layout.heals[i];
   item.visible=!g.heals.has(i)&&Math.hypot(p.x-camera.position.x,p.z-camera.position.z)<55;
   if(!item.visible)return;
   item.position.y=g.floor(p)+.14+.09*Math.sin(t*2.7+i);
   item.rotation.y=Math.atan2(camera.position.x-p.x,camera.position.z-p.z)+.28*Math.sin(t*2+i);
  });
 });
 return <group ref={group}>{g.layout.heals.map((p,i)=><group key={i} position={[p.x,g.floor(p),p.z]}>
  {model?<mesh geometry={model.surface.geometry} material={model.material} scale={.84} dispose={null} castShadow/>:
   <mesh position-y={.35}><icosahedronGeometry args={[.36,1]}/><meshStandardMaterial color="#ff4661"/></mesh>}
  <mesh position-y={1.12} rotation-z={Math.PI/4}><octahedronGeometry args={[.084]}/><meshBasicMaterial color="#fff4b8"/></mesh>
 </group>)}</group>;
}
