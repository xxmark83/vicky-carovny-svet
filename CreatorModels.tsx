import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {useFrame} from '@react-three/fiber';
import {Color,InstancedMesh,MathUtils,MeshStandardMaterial,Object3D,Group,PointLight} from 'three';
import {useParty,type Role} from './partyModels';
import {BUILD_LOT,type BuildCell} from './building';
import {isDoor,isLight,part,firstPart} from './creatorCatalog';
import {normalizeToy} from './creatorGeometry';
import {meadowPieceGeometry} from './meadowPieces';
import {finishColor} from './paint';
import type {Game} from './game';
import type {ThreeEvent} from '@react-three/fiber';
type Hit=ThreeEvent<PointerEvent>;
type Handler=(e:Hit,c?:BuildCell)=>void;
const temp=new Object3D(),white=new Color(),lit=new Color('#ffce71');
export function ToyRows({cells,game,meadow=false,move,down,up}:{cells:BuildCell[];game:Game;meadow?:boolean;move?:Handler;down?:Handler;up?:Handler}){
 const ref=useRef<InstancedMesh>(null),p=part(cells[0].kind)!,id=p.kind-firstPart;
 const key=('toy'+String(id).padStart(2,'0')) as Role;
 const px=meadow?BUILD_LOT.x+.5:0,pz=meadow?BUILD_LOT.z+.5:0;
 const close=(range:number)=>game.mode==='building'||game.mode==='craft'||cells.some(c=>
  (game.player.x-c.x-px)**2+(game.player.z-c.z-pz)**2<range*range);
 const [detailed,detail]=useState(()=>close(36)),next=useRef(0);
 useFrame(({clock})=>{
  if(clock.elapsedTime<next.current)return;
  next.current=clock.elapsedTime+.38;
  const near=close(detailed?43:34);if(near!==detailed)detail(near);
 });
 const actor=useParty(!detailed||id===67?null:key);
 const shape=useMemo(()=>actor?normalizeToy(actor.surface.geometry,p):null,[actor,p]);
 const material=useMemo(()=>{
  const m=actor?actor.material.clone():new MeshStandardMaterial({vertexColors:true});
  m.roughness=.74;m.emissive.setRGB(.055,.041,.025);return m;
 },[actor]);
 useEffect(()=>()=>{shape?.dispose();material.dispose()},[shape,material]);
 const angles=useMemo(()=>new Float32Array(cells.length),[cells]);
 const draw=(dt:number)=>{
  const mesh=ref.current!;if(!mesh)return;
  const door=isDoor(p.shape),lamp=isLight(p.shape),play=game.mode==='playing';
  let dirty=!dt;
  for(let i=0;i<cells.length;i++){
   const c=cells[i],x=c.x+px,z=c.z+pz,base=(c.turn??0)*Math.PI/2;
   let yaw=base,dx=0,dz=0,tilt=0;
   if(p.shape==='swing'&&game.studio.ride?.site.original===c){
    // Leave the fixed posts still while the ropes pivot around the crossbar.
    if(dt&&angles[i]===1)continue;
    angles[i]=1;
    temp.scale.setScalar(0);temp.updateMatrix();mesh.setMatrixAt(i,temp.matrix);dirty=true;continue;
   }
   if((p.shape==='swing'||p.shape==='rock')&&dt&&angles[i]===0&&game.studio.ride?.site.original!==c)continue;
   if(p.shape==='swing'||p.shape==='rock')angles[i]=Number(game.studio.ride?.site.original===c);
   if(door){
    const target=(play&&!game.flying&&Math.hypot(game.player.x-x,game.player.z-z)<1.9||meadow&&game.living.doorVisitor(x,z))?1.51:0;
    const a=angles[i],b=dt?MathUtils.damp(a,target,12,dt):target;angles[i]=b;
    if(dt&&Math.abs(a-b)<.00001)continue;
    yaw+=b;dx=.48*(Math.cos(yaw)-Math.cos(base));dz=.48*(Math.sin(base)-Math.sin(yaw));
   }
   if(lamp&&dt){
    const value=game.studio.lit.has(c)?1:0;
    if(angles[i]===value)continue;angles[i]=value;
   }
   if(p.shape==='rock'&&game.studio.ride?.site.original===c)tilt=Math.sin(game.studio.ride.age*3.1)*.14;
   temp.position.set(x+dx,c.y+.5,z+dz);temp.scale.setScalar(1);
   temp.rotation.set(tilt,yaw,0,'YXZ');temp.updateMatrix();mesh.setMatrixAt(i,temp.matrix);
   const color=c.finish===undefined?white.setRGB(1,1,1):white.set(finishColor(c.finish));
   if(lamp&&game.studio.lit.has(c))color.copy(lit).multiplyScalar(3.2);
   mesh.setColorAt(i,color);dirty=true;
  }
  if(dirty){mesh.count=cells.length;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
   if(!dt){mesh.computeBoundingSphere();if(mesh.boundingSphere)mesh.boundingSphere.radius+=1.3;}
  }
 };
 useLayoutEffect(()=>draw(0),[cells,actor,shape,material,meadow]);
 useFrame((_,dt)=>{if(isDoor(p.shape)||isLight(p.shape)||p.shape==='swing'||p.shape==='rock')draw(dt);});
 return <instancedMesh ref={ref} args={[shape??meadowPieceGeometry[p.kind],material,2**Math.ceil(Math.log2(Math.max(8,cells.length)))]}
  castShadow receiveShadow onPointerDown={down?e=>down(e,cells[e.instanceId!]):undefined} onPointerUp={up?e=>up(e,cells[e.instanceId!]):undefined}
  onPointerMove={move?e=>move(e,cells[e.instanceId!]):undefined} onPointerLeave={move?e=>move(e):undefined}/>;
}
export function ToyLife({game:g}:{game:Game}){
 const train=useParty(g.studio.ride?.type==='train'?'loco':null),bunny=useParty(g.studio.visitor?'hare':null);
 const swing=useRef<Group>(null),ropes=useRef<Group>(null);
 const car=useRef<Group>(null),rabbit=useRef<Group>(null);
 const cells=g.craft.field(g).cells,meadow=g.build.cells;
 useFrame(()=>{
  const r=g.studio.ride,v=g.studio.visitor;
  if(swing.current)swing.current.visible=r?.type==='swing';
  if(r?.type==='swing'&&swing.current&&ropes.current){
   swing.current!.position.set(r.site.x,r.site.y,r.site.z);
   swing.current!.rotation.y=(r.site.turn??0)*Math.PI/2;
   ropes.current!.rotation.x=-Math.sin(r.age*3.1)*(g.calm?.25:.65);
  }
  car.current!.visible=r?.type==='train';
  if(r?.type==='train'){car.current!.position.set(g.player.x,r.site.y+.1,g.player.z);car.current!.rotation.y=g.player.yaw;}
  rabbit.current!.visible=!!v&&(cells.includes(v.original)||!g.desert&&!g.inCave&&meadow.includes(v.original));
  if(v){const t=g.elapsed-g.studio.arrival;const dz=.85+1.6*Math.max(0,1-t/2);
   rabbit.current!.position.set(v.x+.28,v.y+.12*Math.abs(Math.sin(t*7))*Math.max(0,1-t/3),v.z+dz);
   rabbit.current!.rotation.set(.08*Math.sin(t*4),Math.PI+.2*Math.sin(t*2),0);}
 });
 return <><group ref={car} visible={false}>{train?<primitive object={train.scene} dispose={null} scale={.9}/>:<mesh position-y={.29}><boxGeometry args={[.68,.56,.96]}/><meshStandardMaterial color="#cd4632"/></mesh>}</group>
 <group ref={rabbit} visible={false}>{bunny?<primitive object={bunny.scene} dispose={null} scale={.8}/>:<mesh position-y={.27}><sphereGeometry args={[.26,10,8]}/><meshStandardMaterial color="#ffeccc"/></mesh>}</group>
 {g.studio.ride?.type==='swing'&&<group ref={swing}>
  {[-1,1].map(side=><group key={side} position-x={side*.74}>
   {[-1,1].map(k=><mesh key={k} position={[0,1.04,k*.25]} rotation-x={-k*.236} castShadow>
    <cylinderGeometry args={[.067,.084,2.14,8]}/><meshStandardMaterial color="#c97732"/></mesh>)}
  </group>)}
  <mesh position-y={2.08} rotation-z={Math.PI/2}><cylinderGeometry args={[.098,.098,1.79,10]}/><meshStandardMaterial color="#22b8a5"/></mesh>
  <group ref={ropes} position-y={2.08}>
   {[-1,1].map(side=><mesh key={side} position={[side*.48,-.72,0]}><cylinderGeometry args={[.021,.021,1.44,6]}/><meshStandardMaterial color="#ffdd86"/></mesh>)}
   <mesh position-y={-1.44} castShadow><boxGeometry args={[1.06,.105,.51]}/><meshStandardMaterial color="#21c9ae"/></mesh>
  </group>
 </group>}
 </>;
}

// Keep the light attached across menu and gameplay when the save has lamps.
// Adding even an unlit light at play time recompiled the whole scene.
export function ToyLamp({game:g}:{game:Game}){
 const light=useRef<PointLight>(null);
 const cells=g.craft.field(g).cells,meadow=g.build.cells;
 const lamps=useMemo(()=>[...cells.filter(c=>isLight(part(c.kind)?.shape)).map(c=>({c,x:c.x,z:c.z})),
  ...(!g.desert&&!g.inCave?meadow.filter(c=>isLight(part(c.kind)?.shape)).map(c=>({c,x:BUILD_LOT.x+c.x+.5,z:BUILD_LOT.z+c.z+.5})):[])],[cells,meadow,g.desert,g.inCave]);
 useFrame(()=>{
  const l=light.current;if(!l)return;
  let d=15;l.intensity=0;
  for(const p of lamps)if(g.studio.lit.has(p.c)){
   const dist=Math.hypot(g.player.x-p.x,g.player.z-p.z);
   if(dist<d){d=dist;l.position.set(p.x,p.c.y+.87,p.z+.22);l.intensity=3.1;}
  }
 });
 return lamps.length?<pointLight ref={light} color="#ffb951" intensity={0} distance={5} decay={1.6}/>:null;
}
