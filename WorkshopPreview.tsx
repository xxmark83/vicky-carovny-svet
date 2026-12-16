import {useLayoutEffect,useMemo,useRef} from 'react';
import {InstancedMesh,Object3D,Color} from 'three';
import {meadowPieceGeometry} from './meadowPieces';
import {finishColor} from './paint';
import {boxGeometry} from './Voxel';
import {BUILD_KINDS,BUILD_LOT,type BuildCell} from './building';

const tmp=new Object3D(),tint=new Color(),hot=new Color('#ffead3');
type PreviewProps={cells:BuildCell[];valid:boolean;meadow?:boolean;glass?:boolean};
// Keep the cutaway in one cheap batch. Show the real stairs, roofs, fences and
// windows with their final rotation before the child confirms a blueprint.
export function WorkshopPreview(props:PreviewProps){
 const {cells,glass}=props;
 const parts=useMemo(()=>{
  const byShape=new Map<number,BuildCell[]>();
  for(const c of cells){
   const shape=!glass&&meadowPieceGeometry[c.kind]?c.kind:-1;
   let group=byShape.get(shape);
   if(!group){group=[];byShape.set(shape,group);}
   group.push(c);
  }
  return [...byShape];
 },[cells,glass]);
 return <>{parts.map(([kind,group])=><PreviewPart {...props} key={kind} kind={kind} cells={group}/>)}</>;
}
function PreviewPart({cells,valid,meadow=false,glass=false,kind}:PreviewProps&{kind:number}){
 const shape=meadowPieceGeometry[kind];
 const ref=useRef<InstancedMesh>(null);
 useLayoutEffect(()=>{
  const m=ref.current!;
  cells.forEach((c,i)=>{
   tmp.position.set(c.x+(meadow?BUILD_LOT.x+.5:0),c.y+.5,c.z+(meadow?BUILD_LOT.z+.5:0));
   tmp.rotation.y=(c.turn??0)*Math.PI/2;
   tmp.scale.setScalar(glass?.968:.965);tmp.updateMatrix();m.setMatrixAt(i,tmp.matrix);
   m.setColorAt(i,valid?c.finish!==undefined?tint.set(finishColor(c.finish)):shape?tint.set('#ffffff'):tint.set(BUILD_KINDS[c.kind].color).lerp(hot,.16):tint.set('#ff5144'));
  });
  m.count=cells.length;m.instanceMatrix.needsUpdate=true;
  if(m.instanceColor)m.instanceColor.needsUpdate=true;
  m.computeBoundingSphere();
 },[cells,valid,meadow,glass,shape]);
 return <instancedMesh ref={ref} args={[shape??boxGeometry,undefined,2**Math.ceil(Math.log2(Math.max(8,cells.length)))]} renderOrder={2}>
  <meshBasicMaterial vertexColors={!!shape&&valid} transparent opacity={glass?.085:valid?.74:.52} depthWrite={false} toneMapped={false}/>
 </instancedMesh>;
}
