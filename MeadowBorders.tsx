import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as T from 'three';
import {FOREST_FRINGES,type Game} from './game';
import {renderedGroundHeight} from './Ground';
import {clearOfBuild,meadowPatch,meadowPlants} from './meadowPlants';
import {instancePages} from './instancePages';

export function MeadowBorders({game,low}:{game:Game;low:boolean}){
 const meshes=useRef<T.InstancedMesh[]>([]);
 const artwork=useMemo(()=>{
  const plants=meadowPlants(FOREST_FRINGES,low),o=new T.Object3D(),color=new T.Color();
  const batches=[0,1,2].map(kind=>{
   const spots=plants.filter(p=>p.kind===kind);
   const page=instancePages(spots.length);
   const rows=spots.map((p,i)=>{
    o.position.set(p.x,renderedGroundHeight(p)-.022,p.z);
    o.rotation.y=p.angle;o.scale.setScalar(p.size);o.updateMatrix();
    o.matrix.toArray(page.transforms,i*16);color.set(p.tint).toArray(page.colors,i*3);
    return {p,bounds:new T.Sphere(o.position.clone(),1.7*p.size),open:true};
   });
   return {page,rows,geometry:meadowPatch(kind,low)};
  });
  return {batches,revision:-1,frustum:new T.Frustum(),vp:new T.Matrix4(),last:new T.Matrix4()};
 },[low,game]);
 useEffect(()=>()=>artwork.batches.forEach(b=>b.geometry.dispose()),[artwork]);
 useFrame(({camera})=>{
  const {frustum,vp,batches,last}=artwork;
  const changed=artwork.revision!==game.craft.revision;
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  if(!changed&&vp.equals(last))return;
  last.copy(vp);artwork.revision=game.craft.revision;
  frustum.setFromProjectionMatrix(vp,camera.coordinateSystem);
  const reach2=(low?52:92)**2,field=game.craft.fields.forest;
  batches.forEach(({page,rows},index)=>{
   let n=0;
   for(let i=0;i<rows.length;i++){
    const row=rows[i];
    if(changed)row.open=clearOfBuild(row.p,field);
    if(row.open&&row.bounds.center.distanceToSquared(camera.position)<reach2&&frustum.intersectsSphere(row.bounds))
     page.selected[n++]=i;
   }
   page.submit(meshes.current[index],n,false);
  });
 });
 return <>{artwork.batches.map(({geometry,rows},i)=><instancedMesh key={i} ref={ref=>{meshes.current[i]=ref!;}}
  args={[geometry,undefined,rows.length]} frustumCulled={false} receiveShadow>
  <meshStandardMaterial vertexColors side={T.DoubleSide} roughness={.95}/>
 </instancedMesh>)}</>;
}
