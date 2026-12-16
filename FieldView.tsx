import {useEffect,useLayoutEffect,useMemo,useRef} from 'react';
import {useFrame,type ThreeEvent} from '@react-three/fiber';
import * as T from 'three';
import type {Game} from './game';
import {boxGeometry} from './Voxel';
import {canRotatePiece,LANTERN_KIND,type BuildCell} from './building';
import {meadowPieceGeometry} from './meadowPieces';
import {cubeTexture,cutGem} from './CreativeMeadow';
import {areaOf,baseY,crystalOf,crystalPoint,firstGem,pieces,type Area} from './worldCraft';
import {surfacePlane} from './walkSurface';

type Hit=ThreeEvent<PointerEvent>;
type Brush={move:(e:Hit,c?:BuildCell,grid?:boolean)=>void;down:(e:Hit)=>void;up:(e:Hit,c?:BuildCell,grid?:boolean)=>void};
const turnAngle=Math.PI/2;
const offset=new T.Object3D();
const ground=(a:Area,p:BuildCell)=>surfacePlane({inCave:a==='cave',desert:a==='desert'},p,false);
function Batch({kind,cells,area,brush,grid=false}:{kind:number;cells:BuildCell[];area:Area;brush?:Brush;grid?:boolean}){
 const ref=useRef<T.InstancedMesh>(null);
 const shape=meadowPieceGeometry[kind],crystal=kind>=firstGem;
 const material=useMemo(()=>{
  if(grid)return new T.MeshBasicMaterial({color:area==='cave'?'#adfbff':area==='desert'?'#fff5b4':'#dcffbf',transparent:true,opacity:.27,depthWrite:false});
  if(shape)return new T.MeshStandardMaterial({vertexColors:true,roughness:.8,emissive:kind===LANTERN_KIND?'#ff9b23':'#000',emissiveIntensity:.46});
  if(crystal){
   const map=cutGem();
   return new T.MeshStandardMaterial({map,emissiveMap:map,color:pieces[kind].color,emissive:pieces[kind].color,emissiveIntensity:.65,roughness:.26,metalness:.18});
  }
  return new T.MeshStandardMaterial({map:cubeTexture(kind,kind===0),roughness:.84});
 },[grid,area,shape,kind,crystal]);
 useEffect(()=>()=>{material.map?.dispose();material.dispose();},[material]);
 useLayoutEffect(()=>{
  const mesh=ref.current!,up=new T.Vector3(0,1,0),normal=new T.Vector3();
  cells.forEach((c,i)=>{
   offset.rotation.set(0,(c.turn??0)*turnAngle,0);offset.scale.setScalar(crystal?.966:1);
   offset.position.set(c.x,c.y+.5,c.z);
   if(grid){
    const floor=ground(area,c);
    offset.position.y=floor.y+.085;
    offset.quaternion.setFromUnitVectors(up,normal.set(-floor.dx,1,-floor.dz).normalize());
    offset.scale.set(.91,.033,.91);
   }else if(!shape&&c.y===baseY(area,c)){
    const floor=ground(area,c);
    const extension=Math.max(0,c.y-floor.y+.5*(Math.abs(floor.dx)+Math.abs(floor.dz)));
    offset.position.y-=extension*.5;offset.scale.y+=extension;
   }
   offset.updateMatrix();mesh.setMatrixAt(i,offset.matrix);
  });
  mesh.count=cells.length;mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();
 },[cells,grid,area,crystal,shape]);
 return <instancedMesh ref={ref} args={[shape??boxGeometry,material,cells.length]} castShadow={!grid} receiveShadow={!grid}
  onPointerDown={brush?.down} onPointerMove={brush?e=>brush.move(e,cells[e.instanceId!],grid):undefined}
  onPointerUp={brush?e=>brush.up(e,cells[e.instanceId!],grid):undefined}
  onPointerLeave={brush?e=>brush.move(e):undefined}/>;
}
function Deposit({area,game,calm}:{area:Area;game:Game;calm:boolean}){
 const ref=useRef<T.Group>(null),p=crystalPoint(area),color=pieces[crystalOf(area)].color;
 const y=ground(area,{...p,y:0,kind:0}).y;
 useFrame(({clock})=>{
  if(ref.current)ref.current.position.y=.61+(calm?0:Math.sin(clock.elapsedTime*2.7)*.055);
 });
 const clickable=game.mode==='craft';
 return <group position={[p.x,y,p.z]} onPointerDown={clickable?e=>e.stopPropagation():undefined}
  onPointerUp={clickable?e=>{e.stopPropagation();if(e.delta<9)game.craft.mine(game);}:undefined}>
  <mesh position-y={.08} scale={[.82,.18,.66]}><dodecahedronGeometry args={[.8,0]}/><meshStandardMaterial color="#485260"/></mesh>
  <group ref={ref}>{[-1,0,1].map(s=><mesh key={s} rotation-z={-s*.52} position={[s*.32,-Math.abs(s)*.18,.06]} scale={s===0?[.33,.75,.32]:[.22,.44,.22]}>
   <octahedronGeometry/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={.56} roughness={.15} flatShading/>
  </mesh>)}<mesh position={[.06,.87,.02]} scale={[.085,.16,.085]}><octahedronGeometry/><meshBasicMaterial color="#fff4b0"/></mesh></group>
  {clickable&&<mesh rotation-x={-Math.PI/2} position-y={.12}><ringGeometry args={[.65,.71,30]}/><meshBasicMaterial color="#ffdf72" side={T.DoubleSide}/></mesh>}
 </group>;
}
function LampLight({cells}:{cells:BuildCell[]}){
 const light=useRef<T.PointLight>(null);
 useFrame(({camera})=>{
  const l=light.current!;let best=32*32;l.intensity=0;
  for(const p of cells){
   const d=(p.x-camera.position.x)**2+(p.y-camera.position.y)**2+(p.z-camera.position.z)**2;
   if(d<best){best=d;l.position.set(p.x,p.y+.69,p.z);l.intensity=7;}
  }
 });
 return <pointLight ref={light} distance={5} decay={2} color="#ffbc5c"/>;
}
function Feedback({game,calm}:{game:Game;calm:boolean}){
 const ghost=useRef<T.Mesh>(null),sparks=useRef<T.InstancedMesh>(null);
 const c=game.craft,bright=useMemo(()=>new T.Color(),[]);
 useFrame(()=>{
  const h=c.hover,m=ghost.current!,s=sparks.current!;
  m.visible=!!h;
  if(h){
   m.position.set(h.x,h.y+.5,h.z);m.rotation.y=(h.turn??0)*turnAngle;
   m.geometry=meadowPieceGeometry[h.kind]??boxGeometry;
   (m.material as T.MeshBasicMaterial).color.set(c.erase?'#ff8479':c.canPlace(game,h)?pieces[h.kind].color:'#ff6a63');
  }
  const f=c.flash,t=f?(performance.now()-f.at)/550:2;
  s.visible=!!f&&t<1&&!calm;
  if(!f||!s.visible)return;
  for(let i=0;i<12;i++){
   const a=i*2.4,r=(.3+t*.72)*(f.remove?1-t:1);
   offset.position.set(f.x+r*Math.cos(a),f.y+.66+Math.sin(t*Math.PI)*(.6+i%3*.25),f.z+r*Math.sin(a));
   offset.scale.setScalar((1-t)*.13);offset.rotation.set(a,t*6,a+t*3);offset.updateMatrix();s.setMatrixAt(i,offset.matrix);
   s.setColorAt(i,bright.set(i%2?'#fff3a7':pieces[f.kind].color));
  }
  s.instanceMatrix.needsUpdate=true;if(s.instanceColor)s.instanceColor.needsUpdate=true;
 });
 return <><mesh ref={ghost} scale={1.025} visible={false} geometry={boxGeometry}><meshBasicMaterial transparent opacity={.5} depthWrite={false}/></mesh>
 <instancedMesh ref={sparks} args={[boxGeometry,undefined,12]} frustumCulled={false} visible={false}><meshBasicMaterial toneMapped={false}/></instancedMesh></>;
}
export function FieldView({game,calm}:{game:Game;calm:boolean}){
 const c=game.craft,area=areaOf(game),field=c.field(game),active=game.mode==='craft';
 const start=useRef<{x:number;id:number;y:number;yaw:number}|null>(null);
 const groups=useMemo(()=>{
  const byKind=new Map<number,BuildCell[]>();
  for(const block of field.cells){
   const list=byKind.get(block.kind)??[];list.push(block);byKind.set(block.kind,list);
  }
  return [...byKind];
 },[field.cells]);
 const grid=useMemo(()=>active?c.candidates(game).filter(p=>!field.at(p)):[],[active,game,c,field,field.cells,field.mined]);
 useEffect(()=>{
  if(!active)return;
  const move=(e:PointerEvent)=>{
   const p=start.current;
   if(p&&e.pointerId===p.id&&Math.abs(e.clientX-p.x)>8){c.yaw=p.yaw-(e.clientX-p.x)*.012;c.hover=null;}
  };
  const end=()=>{start.current=null;};
  window.addEventListener('pointermove',move);window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end);
  return ()=>{end();window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',end);};
 },[active,c]);
 if(game.mode==='menu'||game.mode==='building')return null;
 function target(e:Hit,cell:BuildCell,onGrid=false){
  if(c.erase)return cell;
  const result:BuildCell={x:cell.x,y:cell.y,z:cell.z,kind:c.selected};
  if(canRotatePiece(c.selected))result.turn=c.turn;
  if(!onGrid){
   const n=e.face?.normal.clone()??new T.Vector3(0,1,0);
   n.applyAxisAngle(new T.Vector3(0,1,0),(cell.turn??0)*turnAngle);
   result.x+=Math.round(n.x);result.y+=Math.round(n.y);result.z+=Math.round(n.z);
  }
  return result;
 }
 const brush:Brush|undefined=active?{
  down(e){e.stopPropagation();start.current={x:e.clientX,y:e.clientY,id:e.pointerId,yaw:c.yaw};},
  move(e,cell,onGrid){if(cell)e.stopPropagation();c.hover=cell?target(e,cell,onGrid):null;},
  up(e,cell,onGrid){
   e.stopPropagation();const p=start.current;start.current=null;
   if(!p||p.id!==e.pointerId||!cell||Math.hypot(e.clientX-p.x,e.clientY-p.y)>9)return;
   c.edit(game,target(e,cell,onGrid));
  }
 }:undefined;
 return <>
  {grid.length>0&&<Batch cells={grid} area={area} kind={0} brush={brush} grid/>}
  {groups.map(([kind,cells])=><Batch key={kind} cells={cells} kind={kind} area={area} brush={brush}/>)}
  {groups.map(([kind,cells])=>kind===LANTERN_KIND&&<LampLight key="lamp" cells={cells}/>)}
  {!field.mined&&<Deposit game={game} area={area} calm={calm}/>}
  {active&&<Feedback game={game} calm={calm}/>}
 </>;
}
