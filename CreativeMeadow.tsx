import {useMemo,useEffect,useRef,useLayoutEffect} from 'react';
import {useFrame} from '@react-three/fiber';
import type {ThreeEvent} from '@react-three/fiber';
import * as THREE from 'three';
import type {Game} from './game';
import {batchKey,paintMaterial} from './paintMaterial';
import {pattern,finishColor,noteCode} from './paint';
import {blockLight} from './blockLight';
import {design,stroke} from './plans';
import {SoilBox} from './DigSurface';
import {WorkshopMagic} from './WorkshopMagic';
import {WorkshopPreview} from './WorkshopPreview';
import {BASIN,MARBLE,GLASS,RUBY,ICEGEM,BUILD_KINDS,RAINBOW,firstOre,isGem,BUILD_LOT,HOUSE_BLUEPRINT,LANTERN_KIND,canRotatePiece} from './building';
import type {BuildCell} from './building';
import {Cubes,boxGeometry} from './Voxel';
import type {Block} from './world';
import {voxelGeometry} from './PopulationView';
import {Sign} from './Scenery';
import {meadowPieceGeometry} from './meadowPieces';
import {weatherForWorld} from './weather';
export function cubeTexture(kind:number,top:boolean){const canvas=document.createElement('canvas');canvas.width=canvas.height=16;const ctx=canvas.getContext('2d')!,c=new THREE.Color(BUILD_KINDS[kind].color);ctx.fillStyle=`#${c.getHexString()}`;ctx.fillRect(0,0,16,16);for(let y=0;y<16;y+=2)for(let x=0;x<16;x+=2){ctx.fillStyle=`rgba(${(x*7+y*3)%3?255:0},${(x*7+y*3)%3?255:0},${(x*7+y*3)%3?255:0},.08)`;ctx.fillRect(x,y,2,2);}if(kind===0&&!top){ctx.fillStyle='#b18c51';ctx.fillRect(0,4,16,12);ctx.fillStyle='#86bd4d';for(let x=0;x<16;x+=3)ctx.fillRect(x,3,2,3);}if(kind===1){ctx.strokeStyle='#8f6136';ctx.lineWidth=1;for(let y=3;y<16;y+=4){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(16,y);ctx.stroke();}if(top){ctx.strokeRect(3,3,10,10);ctx.strokeRect(6,6,4,4);}}if(kind===4){ctx.fillStyle='#7aaa4b';ctx.fillRect(0,0,16,16);for(const [x,y] of [[4,5],[11,10]]){ctx.fillStyle='#fff2b9';ctx.fillRect(x-2,y-1,5,3);ctx.fillRect(x-1,y-2,3,5);ctx.fillStyle='#efba41';ctx.fillRect(x,y,1,1);}}if(kind===5){ctx.fillStyle='#ffe477';ctx.beginPath();for(let j=0;j<10;j++){const a=j*Math.PI/5-Math.PI/2,r=j%2?2.5:6;const x=8+Math.cos(a)*r,y=8+Math.sin(a)*r;if(j===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.closePath();ctx.fill();}if(kind===6){ctx.strokeStyle='#d9f4ff';ctx.lineWidth=1;for(let y=3;y<16;y+=5){ctx.beginPath();for(let x=0;x<=16;x+=4){ctx.lineTo(x,y+(x/4%2?1.5:0));}ctx.stroke();}}if(kind===7){ctx.strokeStyle='#f0d8c4';ctx.lineWidth=1;for(let y=0;y<=16;y+=4){ctx.beginPath();ctx.moveTo(0,y+.5);ctx.lineTo(16,y+.5);ctx.stroke();for(let x=(y/4%2?0:4);x<16;x+=8){ctx.beginPath();ctx.moveTo(x+.5,y);ctx.lineTo(x+.5,y+4);ctx.stroke();}}}if(kind===8){ctx.fillStyle='#dfe9f3';for(const [x,y] of [[4,5],[11,4],[7,11],[13,12]]){ctx.beginPath();ctx.arc(x,y,2.6,0,Math.PI*2);ctx.fill();}}if(kind===9){ctx.fillStyle='#e9dcff';for(const [x,y] of [[3,4],[12,3],[8,9],[4,13],[13,12]]){ctx.fillRect(x,y-1,1,3);ctx.fillRect(x-1,y,3,1);}}if(kind===10){ctx.fillStyle='#fff3b0';ctx.fillRect(2,2,5,2);ctx.fillRect(2,2,2,5);ctx.fillStyle='#c98f17';ctx.fillRect(9,12,5,2);ctx.fillRect(12,9,2,5);}if(kind===11){ctx.fillStyle='#ffe58a';ctx.beginPath();ctx.arc(8,8,3.6,0,Math.PI*2);ctx.fill();for(let j=0;j<8;j++){const a=j*Math.PI/4;ctx.fillRect(Math.round(8+Math.cos(a)*6)-.5,Math.round(8+Math.sin(a)*6)-.5,1.5,1.5);}}// The joinery, inlaid tiles and split stone read from above as well as from the side.
 if(kind===1||kind===2){
  const wood=kind===1;
  ctx.fillStyle=wood?'#74452f':'#697585';ctx.fillRect(0,0,16,16);
  for(let y=0;y<16;y+=4)for(let x=(y%8?-4:0);x<16;x+=8){
   const variant=((x+8)*5+y*7)%3;
   ctx.fillStyle=(wood?['#c98b51','#dea769','#c78b4b']:['#a8b7c0','#b9bec2','#959fae'])[variant];
   ctx.fillRect(x,y,7,3);ctx.fillStyle='#fff4c654';ctx.fillRect(x,y,7,1);
   ctx.fillStyle=wood?'#8143258a':'#5f738057';ctx.fillRect(x+1,y+2,wood?4:2,1);
  }
 }
 if(kind===RAINBOW){
  const colors=['#ff6482','#ff9953','#ffdf53','#8de85c','#38dcce','#598aff','#ae76ff'];
  for(let i=0;i<16;i++)for(let j=0;j<16;j++){
   ctx.fillStyle=colors[Math.floor((i+j)/3)%7];ctx.fillRect(i,j,1,1);
  }
  ctx.fillStyle='#fff9db';ctx.fillRect(5,7,7,2);ctx.fillRect(7,5,2,7);ctx.fillRect(2,2,2,2);ctx.fillRect(12,12,2,2);
 }else if(kind>=firstOre&&kind<RAINBOW){
  const colors=['#154749','#173f69','#452566'],n=kind-firstOre;
  ctx.fillStyle=colors[n];ctx.fillRect(0,0,16,16);
  ctx.strokeStyle=n===2?'#ffcd77':'#f9edb4';ctx.lineWidth=1;ctx.strokeRect(1.5,1.5,13,13);
  ctx.save();ctx.translate(8,8);ctx.rotate(Math.PI/4);ctx.fillStyle=BUILD_KINDS[kind].color;ctx.fillRect(-5,-5,10,10);
  ctx.fillStyle='#ecfff6';ctx.fillRect(-2,-2,4,4);ctx.restore();
  ctx.fillStyle=['#7bffc3','#78e6ff','#d39bff'][n];
  for(const x of [3,12])for(const y of [3,12])ctx.fillRect(x,y,1,1);
  if(n===2){ctx.fillStyle='#f9d6ff';ctx.fillRect(7,3,2,10);ctx.fillRect(3,7,10,2);}
 }
 const box=(c:string,x:number,y:number,w=1,h=1)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
 if(kind===1){
  for(const [x,y] of [[3,5],[11,9],[7,13]]){box('#714128',x-1,y-1,4,3);box('#eda951',x,y,2);box('#f3c289',x-2,y+2,5);}
  box('#f5c27b',1,1,7);box('#956132',11,14,4);
 }else if(kind===2){
  for(let i=0;i<5;i++){box('#54596a',3+i%2,3+i);box('#5a7535',10+i,i%2,2,2);box('#96b844',11+i,i%3,1,2);}
  box('#81984d',0,10,3,2);box('#769043',1,12,2,1);box('#9fc55a',0,9,2,1);
 }else if(kind===0){
  for(let i=0;i<16;i+=3){box('#87d844',i,i%3,2,2);box('#568c34',i+1,2+i%4);if(!top)box('#e9c073',i,6,1,2+i%3);}
 }else if(kind===MARBLE||kind===7){
  for(let i=0;i<16;i++){const y=(Math.floor(4*Math.sin(i*.39))+i+6)%16;
   box(kind===7?'#812f284a':'#957ea970',i,y,1,2);
   if(kind===MARBLE)box('#fff7ea',i,y+1,1,1);
  }
 }else if(kind===BASIN||kind===6||kind===GLASS||kind===ICEGEM){
  for(let i=0;i<16;i++){box('#edffff9e',i,(i+2)%16);box('#97faff88',i,(i+4)%16,1,2);box('#fff8e9',i,(14-i+16)%16,1,i%3?1:2);}
  box('#ffffffab',1,1,14,1);box('#ffffffab',1,2,1,11);
 }else if(kind===RUBY){
  for(let i=0;i<6;i++){ctx.strokeStyle=['#a10942','#ff719c','#ffe4de'][i%3];ctx.strokeRect(i+.5,i+.5,15-2*i,15-2*i);}
 }
 ctx.fillStyle='#fff6ce36';ctx.fillRect(0,0,16,1);ctx.fillRect(0,0,1,16);
 ctx.fillStyle='#35263433';ctx.fillRect(0,15,16,1);ctx.fillRect(15,0,1,16);
 ctx.strokeStyle='rgba(60,57,36,.22)';ctx.strokeRect(.5,.5,15,15);const t=new THREE.CanvasTexture(canvas);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.colorSpace=THREE.SRGBColorSpace;return t;}
// Jewel facets and a bright central glint stay readable on the mobile profile.
export function cutGem(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=32;
 const p=canvas.getContext('2d')!;
 p.fillStyle='#a5a5a5';p.fillRect(0,0,32,32);
 for(const [x,z,r] of [[0,0,0],[32,0,1],[32,32,2],[0,32,3]]){
  p.save();p.translate(x,z);p.rotate(r*Math.PI/2);
  p.fillStyle=['#ffffff','#bebebe','#777777','#909090'][r];
  p.beginPath();p.moveTo(0,0);p.lineTo(32,0);p.lineTo(26,6);p.lineTo(6,6);p.fill();p.restore();
 }
 p.fillStyle='#eee';p.fillRect(7,7,18,18);p.fillStyle='#888';p.fillRect(8,8,16,16);
 p.translate(16,16);p.rotate(Math.PI/4);p.fillStyle='#fff';p.fillRect(-5,-5,10,10);
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;return tex;
}
export function blockFinish(kind:number,top:boolean){
 const map=cubeTexture(kind,top),water=kind===6||kind===BASIN,glass=kind===GLASS;
 const lit=kind===9||kind===RUBY||kind===ICEGEM||kind===RAINBOW||kind>=firstOre&&kind<RAINBOW;
 if(water||lit)map.wrapT=map.wrapS=THREE.RepeatWrapping;
 return new THREE.MeshStandardMaterial({map,roughness:water||glass?.18:lit?.34:.86,
  transparent:glass||water,opacity:glass?.56:water?.87:1,depthWrite:!glass,
  emissiveMap:lit?map:null,emissive:lit?'#fff4d8':'#000',emissiveIntensity:.38});
}
export function ripple(m:THREE.Material,kind:number,t:number){
 if(!(m instanceof THREE.MeshStandardMaterial)||!m.map)return;
 if(kind===6||kind===BASIN){m.map.offset.set(t*.09%1,t*.042%1);}
 if(m.emissiveMap&&kind>=9)m.emissiveIntensity=.33+Math.sin(t*2.7)*.15;
}
function BuildSpecies({cells,light,kind,onMove,onDown,onUp}:{cells:BuildCell[];light:ReturnType<typeof blockLight>;kind:number;onMove:(e:ThreeEvent<PointerEvent>,c?:BuildCell)=>void;onDown:(e:ThreeEvent<PointerEvent>,c?:BuildCell)=>void;onUp:(e:ThreeEvent<PointerEvent>,c?:BuildCell)=>void}){
 const ref=useRef<THREE.InstancedMesh>(null);
 const shape=meadowPieceGeometry[kind],motif=cells[0]?.finish===undefined?-1:pattern(cells[0].finish);
 const materials=useMemo(()=>{
  if(motif>=0)return paintMaterial(motif);
  if(isGem(kind)){
   const map=cutGem(),color=BUILD_KINDS[kind].color;
   return new THREE.MeshStandardMaterial({map,emissiveMap:map,color,emissive:color,emissiveIntensity:.65,roughness:.26});
  }
  if(shape)return new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82,emissive:kind===LANTERN_KIND?'#e59b3b':'#000000',emissiveIntensity:kind===LANTERN_KIND?.24:0});
  const side=blockFinish(kind,false);
  // Only grass needs a different top. All other cubes draw in one pass.
  if(kind!==0)return side;
  const top=new THREE.MeshStandardMaterial({map:cubeTexture(kind,true),roughness:.9});
  return [side,side,top,side,side,side];
 },[kind,shape,motif]);
 useFrame(({clock})=>{if(motif<0&&!Array.isArray(materials))ripple(materials,kind,clock.elapsedTime);});
 useEffect(()=>()=>{new Set(Array.isArray(materials)?materials:[materials]).forEach(m=>{if(m.emissiveMap!==m.map)m.emissiveMap?.dispose();m.map?.dispose();m.dispose();});},[materials]);
 useLayoutEffect(()=>{
  const mesh=ref.current!,o=new THREE.Object3D();
  cells.forEach((c,i)=>{
   o.position.set(BUILD_LOT.x+c.x+.5,c.y+.5,BUILD_LOT.z+c.z+.5);
   o.rotation.y=(c.turn??0)*Math.PI/2;
   o.updateMatrix();
   mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,light(c));
  });
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  mesh.count=cells.length;
  mesh.instanceMatrix.needsUpdate=true;
  mesh.computeBoundingSphere();
 },[cells,light]);
 return <instancedMesh ref={ref} args={[shape??boxGeometry,materials,2**Math.ceil(Math.log2(Math.max(8,cells.length)))]} castShadow receiveShadow onPointerMove={e=>onMove(e,cells[e.instanceId!])} onPointerDown={e=>onDown(e,cells[e.instanceId!])} onPointerUp={e=>onUp(e,cells[e.instanceId!])}/>;
}

function MeadowLanternLights({game}:{game:Game}){
 const lights=useRef<(THREE.PointLight|null)[]>([]);
 const lamps=useMemo(()=>game.build.cells.filter(c=>c.kind===LANTERN_KIND),[game.build.cells]);
 const nearest=useRef<(BuildCell|undefined)[]>([]);
 const distances=useRef<number[]>([]);
 useFrame(({camera})=>{
  const choices=nearest.current,ranges=distances.current;
  choices.length=ranges.length=0;
  for(const lamp of lamps){
   const dx=camera.position.x-(BUILD_LOT.x+lamp.x+.5),dy=camera.position.y-(lamp.y+.5),dz=camera.position.z-(BUILD_LOT.z+lamp.z+.5);
   const range=dx*dx+dy*dy+dz*dz;
   let i=0;
   while(i<ranges.length&&ranges[i]<range)i++;
   if(i>=lights.current.length)continue;
   choices.splice(i,0,lamp);
   ranges.splice(i,0,range);
   if(choices.length>lights.current.length){choices.pop();ranges.pop();}
  }
  const intensity=3+15*(1-weatherForWorld(game).daylight);
  lights.current.forEach((light,i)=>{
   if(!light)return;
   const cell=choices[i];
   light.intensity=cell?intensity:0;
   if(cell)light.position.set(BUILD_LOT.x+cell.x+.5,cell.y+.52,BUILD_LOT.z+cell.z+.5);
  });
 });
 if(!lamps.length)return null;
 return <>{[0,1,2].map(i=><pointLight key={i} ref={light=>{lights.current[i]=light;}} color="#ffbd72" intensity={0} distance={5.5} decay={2}/>)}</>;
}
export function CreativeMeadow({game,calm}:{game:Game;calm:boolean}){
 const ghost=useRef<THREE.Mesh>(null),outline=useRef<THREE.Mesh>(null),pointer=useRef<{x:number;y:number;lastX:number;lastY:number;id:number;dragged:boolean}|null>(null);const b=game.build,active=game.mode==='building';
 const batches=useMemo(()=>{
  const byKind=new Map<number,BuildCell[]>();
  for(const cell of b.cells){
   const key=batchKey(cell);let group=byKind.get(key);
   if(!group){group=[];byKind.set(key,group);}
   group.push(cell);
  }
  return [...byKind];
 },[b.cells]);
 const light=useMemo(()=>blockLight(b.cells),[b.cells]);
 const guide=useMemo(()=>HOUSE_BLUEPRINT.map(c=>({p:[BUILD_LOT.x+c.x+.5,c.y+.5,BUILD_LOT.z+c.z+.5] as [number,number,number],s:[1,1,1] as [number,number,number],c:BUILD_KINDS[c.kind].color})),[]),guideGeometry=useMemo(()=>voxelGeometry(guide,false,1),[guide]),guideMaterial=useMemo(()=>new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.4,depthWrite:false}),[]);
 useEffect(()=>()=>{guideMaterial.dispose();guideGeometry.dispose();},[guideMaterial,guideGeometry]);
 useEffect(()=>{if(!active)return;const move=(e:PointerEvent)=>{const p=pointer.current;if(!p||p.id!==e.pointerId||b.origin)return;if(Math.hypot(e.clientX-p.x,e.clientY-p.y)>9)p.dragged=true;if(p.dragged){const dx=(e.clientX-p.lastX)*.035*b.zoom,dz=(e.clientY-p.lastY)*.04*b.zoom,c=Math.cos(b.yaw),s=Math.sin(b.yaw);b.panBy(-dx*c-dz*s,dx*s-dz*c);}p.lastX=e.clientX;p.lastY=e.clientY;};const end=()=>{pointer.current=null;if(b.origin){b.origin=null;b.preview=[];}};window.addEventListener('pointermove',move);window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end);window.addEventListener('blur',end);return()=>{end();window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',end);window.removeEventListener('blur',end);};},[active,b]);
 const decor=useMemo(()=>{const blocks:Block[]=[],add=(x:number,y:number,z:number,s:Block['s'],c:string)=>blocks.push({p:[x,y,z],s,c});for(let i=0;i<=18;i+=3)for(const side of [-1,1]){const x=side<0?-38:-18,z=-2+i;add(x,.52,z,[.16,1,.16],'#b88e50');if(i<18)add(x,.7,z+1.5,[.1,.13,3],'#e0bb78');}for(let i=0;i<36;i++){const x=-38.6+(i%18)*1.2,z=i<18?-3:17.7;add(x,.35,z,[.07,.7,.07],'#5b963d');add(x,.72,z,[.4,.12,.4],i%3?'#ffda78':'#f2a3c8');add(x,.8,z,[.13,.1,.13],'#fff1b5');}for(let i=0;i<10;i++){add(-15+i*1.7,.055,15-i*.1,[1.25,.1,.9],i%2?'#d7c39a':'#bfae86');}return blocks;},[]);
 const target=(e:ThreeEvent<PointerEvent>,cell?:BuildCell):BuildCell=>{
  if(cell&&(b.erase||b.fill||b.paint==='brush'||b.paint==='bucket'))return {...cell};
  const turn={...(canRotatePiece(b.selected)?{turn:b.turn}:{}),...(b.paint==='place'?{finish:b.dye}:{})};
  if(cell){
   const n=e.face?.normal??new THREE.Vector3(0,1,0);
   const angle=(cell.turn??0)*Math.PI/2,cos=Math.cos(angle),sin=Math.sin(angle);
   return {x:cell.x+Math.round(n.x*cos+n.z*sin),y:cell.y+Math.round(n.y),z:cell.z+Math.round(n.z*cos-n.x*sin),kind:b.selected,...turn};
  }
  return {x:Math.floor(e.point.x-BUILD_LOT.x),y:0,z:Math.floor(e.point.z-BUILD_LOT.z),kind:b.selected,...turn};
 };
 const move=(e:ThreeEvent<PointerEvent>,cell?:BuildCell)=>{if(!active||b.plan)return;e.stopPropagation();b.hover=target(e,cell);if(b.origin)b.preview=stroke(b.origin,b.hover,b.brush);};
 const down=(e:ThreeEvent<PointerEvent>,cell?:BuildCell)=>{if(!active||pointer.current)return;e.stopPropagation();
  if(b.brush!=='block'){b.origin=target(e,cell);b.preview=stroke(b.origin,b.origin,b.brush);}
  pointer.current={x:e.nativeEvent.clientX,y:e.nativeEvent.clientY,lastX:e.nativeEvent.clientX,lastY:e.nativeEvent.clientY,id:e.pointerId,dragged:false};(e.target as unknown as {setPointerCapture:(id:number)=>void}).setPointerCapture(e.pointerId);};
 const up=(e:ThreeEvent<PointerEvent>,cell?:BuildCell)=>{if(!active)return;e.stopPropagation();const p=pointer.current;
  if(!p||p.id!==e.pointerId)return;
  pointer.current=null;
  if(b.origin){
   const cells=stroke(b.origin,target(e,cell),b.brush);
   b.origin=null;b.preview=[];
   if(b.stamp(cells))game.soundQueue.emit('construct',b.paint==='place'?noteCode(b.dye):b.selected);
   return;
  }
  if(p.dragged||Math.hypot(e.nativeEvent.clientX-p.x,e.nativeEvent.clientY-p.y)>9)return;const c=target(e,cell);
  if(b.plan){b.planCenter=c;b.preview=design(b.plan,c,b.turn);b.notice='Přesuň předlohu klepnutím nebo zvol Postavit.';return;}
  if(b.paint==='brush'||b.paint==='bucket'){
   if(!cell)b.notice='Klepni na hotovou kostku.';
   else if(b.colour(c))game.soundQueue.emit('construct',noteCode(b.dye));
  }else if(b.erase&&cell){
   if(b.remove(c))game.soundQueue.emit('unbuild',c.kind);
  }else if(!cell&&(b.erase||b.fill||b.pit(c))){
   const fill=!b.erase;
   if(b.dig(c,fill)){
    if(!fill&&b.pit(c)?.depth===3)game.book.find(game,c,true);
    game.soundQueue.emit(fill?'construct':'dig',b.pit(c)?.depth??0);
    if(b.flash?.prize)game.soundQueue.emit('treasure');
   }
  }else if(b.fill)b.notice='Klepni na jámu.';
  else if(b.place(c))game.soundQueue.emit('construct',c.finish!==undefined?noteCode(c.finish):c.kind);
  b.hover=null;};
 useFrame(()=>{if(!ghost.current||!outline.current)return;const h=b.hover;ghost.current.visible=outline.current.visible=active&&!!h&&!b.erase&&!b.fill&&!b.pit(h)&&!b.origin;if(!h)return;const valid=b.paint==='bucket'||b.paint==='brush'||(b.erase?!!b.at(h):b.canPlace(h));ghost.current.position.set(BUILD_LOT.x+h.x+.5,h.y+.5,BUILD_LOT.z+h.z+.5);outline.current.position.copy(ghost.current.position);ghost.current.geometry=outline.current.geometry=meadowPieceGeometry[h.kind]??boxGeometry;ghost.current.rotation.y=outline.current.rotation.y=(h.turn??0)*Math.PI/2;(ghost.current.material as THREE.MeshBasicMaterial).color.set(b.erase?'#f38cab':valid?b.paint?finishColor(b.dye):BUILD_KINDS[b.selected].color:'#ff6d6d');(outline.current.material as THREE.MeshBasicMaterial).color.set(valid?'#fff5bb':'#ff8c8c');});
 return <><Cubes blocks={decor}/><MeadowLanternLights game={game}/>{active&&b.preview.length>0&&<WorkshopPreview cells={b.preview} meadow valid={b.canStamp(b.preview)}/>}{active&&b.inspiration&&<mesh geometry={guideGeometry} material={guideMaterial}/>}<Sign text="Tvořivá louka" color="#ffcf72" position={[-15,0,18]}/><SoilBox p={[-28,-.155,7]} s={[18,.35,18]} color="#91bc60"/>{active&&<WorkshopMagic game={game} calm={calm} meadow/>}<mesh position={[-28,.02,7]} rotation={[-Math.PI/2,0,0]} onPointerMove={e=>move(e)} onPointerDown={down} onPointerUp={e=>up(e)} onPointerLeave={()=>{b.hover=null;}}><planeGeometry args={[18,18]}/><meshBasicMaterial visible={false} colorWrite={false} depthWrite={false}/></mesh>{active&&<gridHelper args={[18,18,'#e6eeb1','#afcf7e']} position={[-28,.035,7]}/>}{batches.map(([key,cells])=><BuildSpecies key={key} light={light} cells={cells} kind={cells[0].kind} onMove={move} onDown={down} onUp={up}/>)}<mesh ref={ghost} geometry={boxGeometry} scale={1.015} visible={false}><meshBasicMaterial transparent opacity={.45} depthWrite={false}/></mesh><mesh ref={outline} geometry={boxGeometry} scale={1.025} visible={false}><meshBasicMaterial color="#fff5bb" wireframe transparent opacity={.85} depthWrite={false}/></mesh></>;
}
