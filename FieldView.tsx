import {ToyRows,ToyLife,ToyLamp} from './CreatorModels';
import {part} from './creatorCatalog';
import {faceStep} from './creatorGeometry';
import {useParty} from './partyModels';
import {deposits} from './dreamCatalog';
import {useEffect,useLayoutEffect,useMemo,useRef} from 'react';
import {useFrame,type ThreeEvent} from '@react-three/fiber';
import * as T from 'three';
import type {Game} from './game';
import {boxGeometry} from './Voxel';
import {batchKey,paintMaterial} from './paintMaterial';
import {pattern,finishColor} from './paint';
import {buildSurface} from './buildSurface';
import {blockLight} from './blockLight';
import {WorkshopMagic} from './WorkshopMagic';
import {WorkshopPreview} from './WorkshopPreview';
import {canRotatePiece,isGem,LANTERN_KIND,type BuildCell} from './building';
import {meadowPieceGeometry} from './meadowPieces';
import {blockFinish,ripple,cutGem} from './CreativeMeadow';
import {areaOf,baseY,crystalOf,crystalPoint,oreOf,outcrop,mineSteps,pieces,type Area} from './worldCraft';
import {surfacePlane} from './walkSurface';

type Hit=ThreeEvent<PointerEvent>;
type Brush={move:(e:Hit,c?:BuildCell,grid?:boolean)=>void;down:(e:Hit,c?:BuildCell,grid?:boolean)=>void;up:(e:Hit,c?:BuildCell,grid?:boolean)=>void};
const turnAngle=Math.PI/2;
const offset=new T.Object3D();
const ground=(a:Area,p:BuildCell)=>surfacePlane({inCave:a==='cave',desert:a==='desert'},p,false);
function plinth(area:Area,c:BuildCell){
 if(c.y!==baseY(area,c))return 0;
 const floor=ground(area,c);
 return Math.max(0,c.y-floor.y+.5*(Math.abs(floor.dx)+Math.abs(floor.dz)));
}

function Exterior({cells,area,light,solid}:{cells:BuildCell[];area:Area;light:ReturnType<typeof blockLight>;solid:(p:Pick<BuildCell,'x'|'y'|'z'>)=>boolean}){
 const kind=cells[0].kind;
 const material=useMemo(()=>{
  const m=blockFinish(kind,false);m.vertexColors=true;return m;
 },[kind]);
 const shape=useMemo(()=>buildSurface(cells,solid,light,c=>plinth(area,c)),[area,cells,light,solid]);
 useEffect(()=>()=>{material.map?.dispose();material.dispose();},[material]);
 useEffect(()=>()=>shape.dispose(),[shape]);
 return <mesh geometry={shape} material={material} castShadow receiveShadow/>;
}
function Batch({kind,cells,area,brush,light,grid=false,empty=false}:{kind:number;light?:ReturnType<typeof blockLight>;cells:BuildCell[];area:Area;brush?:Brush;grid?:boolean;empty?:boolean}){
 const ref=useRef<T.InstancedMesh>(null);
 const motif=cells[0]?.finish===undefined?-1:pattern(cells[0].finish);
 const shape=meadowPieceGeometry[kind],crystal=motif<0&&isGem(kind);
 const material=useMemo(()=>{
  if(grid)return new T.MeshBasicMaterial({color:area==='cave'?'#adfbff':area==='desert'?'#fff5b4':'#dcffbf',transparent:true,opacity:empty?0:.24,depthWrite:false});
  if(motif>=0)return paintMaterial(motif);
  if(shape)return new T.MeshStandardMaterial({vertexColors:true,roughness:.8,emissive:kind===LANTERN_KIND?'#ff9b23':'#000',emissiveIntensity:.46});
  if(crystal){
   const map=cutGem();
   return new T.MeshStandardMaterial({map,emissiveMap:map,color:pieces[kind].color,emissive:pieces[kind].color,emissiveIntensity:.65,roughness:.26,metalness:.18});
  }
  return blockFinish(kind,kind===0);
 },[grid,area,shape,kind,crystal,empty,motif]);
 useFrame(({clock})=>{if(!grid&&motif<0)ripple(material,kind,clock.elapsedTime);});
 useEffect(()=>()=>{if('emissiveMap' in material&&material.emissiveMap!==material.map)material.emissiveMap?.dispose();material.map?.dispose();material.dispose();},[material]);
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
   }else if(!shape){
    const extension=plinth(area,c);
    offset.position.y-=extension*.5;offset.scale.y+=extension;
   }
   offset.updateMatrix();mesh.setMatrixAt(i,offset.matrix);
   if(light)mesh.setColorAt(i,light(c));
  });
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  mesh.count=cells.length;mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();
 },[cells,grid,area,crystal,shape,light]);
 return <instancedMesh ref={ref} args={[shape??boxGeometry,material,2**Math.ceil(Math.log2(Math.max(8,cells.length)))]} castShadow={!grid} receiveShadow={!grid}
  onPointerDown={brush?e=>brush.down(e,cells[e.instanceId!],grid):undefined} onPointerMove={brush?e=>brush.move(e,cells[e.instanceId!],grid):undefined}
  onPointerUp={brush?e=>brush.up(e,cells[e.instanceId!],grid):undefined}
  onPointerLeave={brush?e=>brush.move(e):undefined}/>;
}
function Deposit({area,game,calm}:{area:Area;game:Game;calm:boolean}){
 const ore=useParty(deposits[area]);
 const ref=useRef<T.Group>(null),p=crystalPoint(area),color=pieces[crystalOf(area)].color;
 const y=ground(area,{...p,y:0,kind:0}).y;
 useFrame(({clock})=>{
  if(ref.current)ref.current.position.y=.61+(calm?0:Math.sin(clock.elapsedTime*2.7)*.055);
 });
 const clickable=game.mode==='craft';
 return <group position={[p.x,y,p.z]} onPointerDown={clickable?e=>e.stopPropagation():undefined}
  onPointerUp={clickable?e=>{e.stopPropagation();if(e.delta<9)game.craft.mine(game);}:undefined}>
  <mesh position-y={.08} scale={[.82,.18,.66]}><dodecahedronGeometry args={[.8,0]}/><meshStandardMaterial color="#485260"/></mesh>
  <group ref={ref}>{ore?<primitive object={ore.scene} dispose={null} scale={1.44} position-y={-.55}/>: [-1,0,1].map(s=><mesh key={s} rotation-z={-s*.52} position={[s*.32,-Math.abs(s)*.18,.06]} scale={s===0?[.33,.75,.32]:[.22,.44,.22]}>
   <octahedronGeometry/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={.56} roughness={.15} flatShading/>
  </mesh>)}<mesh position={[.06,.87,.02]} scale={[.085,.16,.085]}><octahedronGeometry/><meshBasicMaterial color="#fff4b0"/></mesh></group>
  {clickable&&<mesh rotation-x={-Math.PI/2} position-y={.12}><ringGeometry args={[.65,.71,30]}/><meshBasicMaterial color="#ffdf72" side={T.DoubleSide}/></mesh>}
 </group>;
}
function Quarry({game,area}:{game:Game;area:Area}){
 const field=game.craft.field(game),p=outcrop(area),kind=oreOf(area);
 const y=ground(area,{...p,kind,y:0}).y;
 const active=game.mode==='craft';
 return <group position={[p.x,y,p.z]} onPointerDown={active?e=>e.stopPropagation():undefined}
  onPointerUp={active?e=>{e.stopPropagation();if(e.delta<9)game.craft.chip(game);}:undefined}>
  {[0,1,2].slice(field.chips).map(i=><group key={i} position={[(i-1)*.36,.32+(i===1?.2:0),0]} rotation-y={.45*i}>
   <mesh geometry={boxGeometry} scale={[.52,.68,.78]} castShadow receiveShadow><meshStandardMaterial color={['#53607c','#747484','#54546f'][i]}/></mesh>
   <mesh geometry={boxGeometry} position={[.03,.22,.05]} scale={[.28,.45,.82]} rotation-z={-.3+i*.24}>
    <meshStandardMaterial color={pieces[kind].color} emissive={pieces[kind].color} emissiveIntensity={1.3}/>
   </mesh>
  </group>)}
  {active&&<mesh rotation-x={-Math.PI/2} position-y={.09}><ringGeometry args={[.77,.85,28]}/><meshBasicMaterial color="#ffecab" side={T.DoubleSide}/></mesh>}
 </group>;
}
export function FieldLights({game}:{game:Game}){
 const cells=game.craft.field(game).cells;
 const lamps=useMemo(()=>cells.filter(c=>c.kind===LANTERN_KIND),[cells]);
 if(game.mode==='building')return null;
 return <><ToyLamp game={game}/>{!!lamps.length&&<LampLight cells={lamps} menu={game.mode==='menu'}/>}</>;
}
function LampLight({cells,menu}:{cells:BuildCell[];menu:boolean}){
 const light=useRef<T.PointLight>(null);
 useFrame(({camera})=>{
  const l=light.current!;let best=32*32;l.intensity=0;if(menu)return;
  for(const p of cells){
   const d=(p.x-camera.position.x)**2+(p.y-camera.position.y)**2+(p.z-camera.position.z)**2;
   if(d<best){best=d;l.position.set(p.x,p.y+.69,p.z);l.intensity=7;}
  }
 });
 return <pointLight ref={light} distance={5} decay={2} color="#ffbc5c"/>;
}
function Feedback({game}:{game:Game}){
 const ghost=useRef<T.Mesh>(null);
 const c=game.craft;
 useFrame(()=>{
  const h=c.hover,m=ghost.current!;
  m.visible=!!h&&!c.erase&&!c.fill&&!c.field(game).pit(h)&&!c.preview.length;
  if(h){
   m.position.set(h.x,h.y+.5,h.z);m.rotation.y=(h.turn??0)*turnAngle;
   m.geometry=meadowPieceGeometry[h.kind]??boxGeometry;
   const painting=c.paint==='brush'||c.paint==='bucket';
   (m.material as T.MeshBasicMaterial).color.set(painting?finishColor(c.dye):c.canPlace(game,h)?h.finish!==undefined?finishColor(h.finish):pieces[h.kind].color:'#ff6a63');
  }
 });
 return <mesh ref={ghost} scale={1.025} visible={false} geometry={boxGeometry}><meshBasicMaterial transparent opacity={.5} depthWrite={false}/></mesh>;
}
export function FieldView({game,calm}:{game:Game;calm:boolean}){
 const c=game.craft,area=areaOf(game),field=c.field(game),active=game.mode==='craft';
 const start=useRef<{x:number;id:number;y:number;yaw:number;first?:BuildCell}|null>(null);
 const angle=active?Math.round(c.yaw*10)/10:0,cut=active?c.cut:0;
 const centre=active?(c.anchor??c.focus??game.player):game.player;
 const px=Math.round(centre.x),pz=Math.round(centre.z);
 const inside=!active&&!!field.column(game.player)?.some(b=>b.y>=baseY(area,b)+2)&&!game.flying;
 const viewAngle=inside?Math.round(game.cameraYaw*6)/6:angle;
 const across=active||inside?px:0,along=active||inside?pz:0;
 const light=useMemo(()=>blockLight(field.cells),[field.cells]);
 const groups=useMemo(()=>{
  const byKind=new Map<number,BuildCell[]>(),glass:BuildCell[]=[];
  const sin=Math.sin(viewAngle),cos=Math.cos(viewAngle);
  const clipped=new Set<BuildCell>();
  if(active||inside)for(const b of field.cells){
   const h=b.y-baseY(area,b);
   if(cut&&h>=cut){clipped.add(b);continue;}
   const x=b.x-across,z=b.z-along;
   const near=x*sin+z*cos,side=Math.abs(x*cos-z*sin);
   if(!cut&&(!active||!c.focus&&!c.anchor)&&h>=1&&side<1.85&&near>=-.38&&near<8&&h+1>near*(active?1.03:.42)+.45){
    clipped.add(b);glass.push(b);
   }
  }
  // Internal faces are invisible on all six sides. Keep the exposed
  // neighbours when the roof is sliced off or a wall becomes transparent.
  const opaque=(cell:BuildCell|undefined)=>cell&&![6,27,31].includes(cell.kind)&&!clipped.has(cell)&&!meadowPieceGeometry[cell.kind]&&!isGem(cell.kind);
  const enclosed=(b:BuildCell)=>{
   const {x,y,z}=b;
   return opaque(field.at({...b,y:y+1}))&&opaque(field.at({...b,y:y-1}))&&
    opaque(field.at({...b,x:x+1}))&&opaque(field.at({...b,x:x-1}))&&
    opaque(field.at({...b,z:z+1}))&&opaque(field.at({...b,z:z-1}));
  };
  for(const block of field.cells){
   if(clipped.has(block)||field.cells.length>60&&opaque(block)&&enclosed(block))continue;
   const key=batchKey(block),list=byKind.get(key)??[];list.push(block);byKind.set(key,list);
  }
  const solid=(p:Pick<BuildCell,'x'|'y'|'z'>)=>!!opaque(field.at(p));
  return {visible:[...byKind],glass,solid};
 },[field,field.cells,active,inside,across,along,viewAngle,area,cut,c.focus,c.anchor]);
 const sites=useMemo(()=>active?c.candidates(game):[],[active,game,c,field,field.mined,field.chips]);
 const grid=useMemo(()=>sites.filter(p=>!field.at(p)&&!field.pit(p)),[sites,field,field.cells,field.pits]);
 const holes=useMemo(()=>sites.filter(p=>field.pit(p)),[sites,field,field.pits]);
 useEffect(()=>{
  if(!active)return;
  const move=(e:PointerEvent)=>{
   const p=start.current;
   if(p&&!p.first&&e.pointerId===p.id&&Math.abs(e.clientX-p.x)>8){c.yaw=p.yaw-(e.clientX-p.x)*.012;c.hover=null;}
  };
  const end=()=>{if(start.current?.first)c.preview=[];start.current=null;};
  window.addEventListener('pointermove',move);window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end);
  return ()=>{end();window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',end);};
 },[active,c]);
 if(game.mode==='menu'||game.mode==='building')return null;
 function target(e:Hit,cell:BuildCell,onGrid=false){
  if(c.erase||c.fill||c.paint==='brush'||c.paint==='bucket')return cell;
  const result:BuildCell={x:cell.x,y:cell.y,z:cell.z,kind:c.selected};
  if(c.paint==='place')result.finish=c.dye;
  if(canRotatePiece(c.selected))result.turn=c.turn;
  if(!onGrid){
   const n=e.face?.normal.clone()??new T.Vector3(0,1,0);
   n.applyAxisAngle(new T.Vector3(0,1,0),(cell.turn??0)*turnAngle);
   const step=faceStep(n.x,n.y,n.z);result.x+=step.x;result.y+=step.y;result.z+=step.z;
  }
  return result;
 }
 const brush:Brush|undefined=active?{
  down(e,cell,onGrid){
   e.stopPropagation();
   if(start.current&&start.current.id!==e.pointerId)return;
   const first=cell&&(c.tool==='line'||c.tool==='floor'||c.tool==='wall')?target(e,cell,onGrid):undefined;
   start.current={x:e.clientX,y:e.clientY,id:e.pointerId,yaw:c.yaw,first};
   if(first)c.trace(game,first,first);
  },
  move(e,cell,onGrid){
   if(cell)e.stopPropagation();
   if(c.tool==='plan')return;
   const point=cell?target(e,cell,onGrid):null,p=start.current;
   if(p?.first&&point&&p.id===e.pointerId){
    if(c.hover?.x!==point.x||c.hover?.z!==point.z)c.trace(game,p.first,point);
   }
   c.hover=point;
  },
  up(e,cell,onGrid){
   e.stopPropagation();const p=start.current;
   if(!p||p.id!==e.pointerId||!cell)return;
   start.current=null;
   const point=target(e,cell,onGrid);
   if(p.first){
    c.trace(game,p.first,point);c.commit(game);c.preview=[];return;
   }
   if(Math.hypot(e.clientX-p.x,e.clientY-p.y)>9)return;
   if(c.tool==='plan'){c.showPlan(game,point);return;}
   if(c.paint==='brush'||c.paint==='bucket'){
    if(onGrid)c.notice='Klepni na hotovou kostku.';else c.colour(game,point);
    return;
   }
   if(c.cut&&point.y-baseY(area,point)>=c.cut){c.notice='Nejdřív odkryj vyšší vrstvu.';return;}
   if(onGrid&&(c.erase||c.fill||field.pit(point))){
    c.dig(game,point,!c.erase);return;
   }
   if(c.fill){c.notice='Klepni na jámu.';return;}
   c.edit(game,point);
  }
 }:undefined;
 return <>
  {holes.length>0&&<Batch cells={holes} area={area} kind={0} brush={brush} grid empty/>}
  {grid.length>0&&<Batch cells={grid} area={area} kind={0} brush={brush} grid/>}
  <ToyLife game={game}/>
  {groups.visible.map(([key,cells])=>part(cells[0].kind)?<ToyRows key={key} cells={cells} game={game} down={brush?.down} move={brush?.move} up={brush?.up}/>:!active&&!inside&&cells.length>=24&&[1,2,7].includes(key)&&cells.every(b=>!b.turn)
   ?<Exterior key={key} cells={cells} area={area} light={light} solid={groups.solid}/>
   :<Batch key={key} light={light} cells={cells} kind={cells[0].kind} area={area} brush={brush}/>)}
  {!!groups.glass.length&&<WorkshopPreview cells={groups.glass} glass valid/>}
  {active&&!!c.preview.length&&<WorkshopPreview cells={c.preview} valid={c.validPreview}/>}
  {field.chips<mineSteps&&<Quarry game={game} area={area}/>}
  {!field.mined&&<Deposit game={game} area={area} calm={calm}/>}
  {active&&<><Feedback game={game}/><WorkshopMagic game={game} calm={calm} sites={grid}/></>}
 </>;
}
