import {useLayoutEffect,useRef} from 'react';
import {InstancedMesh,Object3D,Color} from 'three';
import {boxGeometry} from './Voxel';
import {BUILD_KINDS,BUILD_LOT,type BuildCell} from './building';

const tmp=new Object3D(),tint=new Color(),hot=new Color('#ffead3');
// One non-interactive preview. The pointer still lands on the surface beneath it.
export function WorkshopPreview({cells,valid,meadow=false,glass=false}:{cells:BuildCell[];valid:boolean;meadow?:boolean;glass?:boolean}){
 const ref=useRef<InstancedMesh>(null);
 useLayoutEffect(()=>{
  const m=ref.current!;
  cells.forEach((c,i)=>{
   tmp.position.set(c.x+(meadow?BUILD_LOT.x+.5:0),c.y+.5,c.z+(meadow?BUILD_LOT.z+.5:0));
   tmp.scale.setScalar(glass?.968:.943);tmp.updateMatrix();m.setMatrixAt(i,tmp.matrix);
   m.setColorAt(i,valid?tint.set(BUILD_KINDS[c.kind].color).lerp(hot,.16):tint.set('#ff5144'));
  });
  m.count=cells.length;m.instanceMatrix.needsUpdate=true;
  if(m.instanceColor)m.instanceColor.needsUpdate=true;
  m.computeBoundingSphere();
 },[cells,valid,meadow,glass]);
 return <instancedMesh ref={ref} args={[boxGeometry,undefined,2**Math.ceil(Math.log2(Math.max(8,cells.length)))]} renderOrder={2}>
  <meshBasicMaterial transparent opacity={glass?.085:valid?.74:.52} depthWrite={false} toneMapped={false}/>
 </instancedMesh>;
}
