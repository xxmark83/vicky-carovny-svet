import type {InstancedMesh} from 'three';

// Only use on batches whose visibility is entirely determined by count.
// Avoid v180's binding preparation for zero instances, including shadows.
export function publishBatch(mesh:InstancedMesh,count:number,tints=false){
 mesh.visible=count>0;
 mesh.count=count;
 if(!count)return;
 mesh.instanceMatrix.needsUpdate=true;
 if(tints&&mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
}

// Keep main, reflected and orthographic shadow cameras independent. Rebuild
// only after changing membership, with slack for the shader's vertex wind.
export function refreshCasterBounds(mesh:InstancedMesh){
 if(!mesh.count)return;
 mesh.computeBoundingSphere();
 if(mesh.boundingSphere){
  mesh.boundingSphere.radius+=1;
  mesh.frustumCulled=true;
 }
}
